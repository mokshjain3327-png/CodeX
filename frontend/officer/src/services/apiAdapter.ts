import {
  ENV_CONFIG,
  PROVISIONAL_ENDPOINTS,
} from "@/config/appConfig";
import { ServiceError, type OfficerDataAdapter } from "@/services/officerService";
import type {
  ApplicationRecord,
  AuditEvent,
  CapabilitiesConfig,
  DecisionPayload,
  InstituteNotice,
  NoticeSendPayload,
  WorkspaceSnapshot,
} from "@/types/officer";

/**
 * Typed HTTP adapter for the Spring Boot Officer Backend.
 * - Never falls back to synthetic data on error.
 * - Deduplicates concurrent workspace fetches and guards against stale responses.
 */
export class ApiOfficerAdapter implements OfficerDataAdapter {
  readonly mode = "api" as const;
  private inFlightWorkspace: Promise<WorkspaceSnapshot> | null = null;
  private inFlightDecisionKeys = new Set<string>();
  private latestRequestSeq = 0;

  private ensureBaseUrl(): string {
    if (!ENV_CONFIG.apiBaseUrl) {
      throw new ServiceError(
        "API mode is active, but VITE_API_BASE_URL is not configured. Configure the backend URL in .env or switch to Demo Mode.",
        "NOT_CONFIGURED",
      );
    }
    return ENV_CONFIG.apiBaseUrl;
  }

  private async requestJson<T>(
    path: string,
    init?: RequestInit,
  ): Promise<T> {
    const baseUrl = this.ensureBaseUrl();
    const url = `${baseUrl}${path}`;

    let response: Response;
    try {
      response = await fetch(url, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(init?.headers ?? {}),
        },
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ServiceError("Request was cancelled.", "ABORTED");
      }
      throw new ServiceError(
        `Unable to reach officer backend at ${baseUrl}. Verify the Spring Boot server is running and CORS is enabled.`,
        "NETWORK",
      );
    }

    if (!response.ok) {
      let detail = response.statusText || "Request failed";
      try {
        const body = (await response.json()) as { message?: string; error?: string };
        detail = body.message || body.error || detail;
      } catch {
        // Ignore non-JSON error payloads
      }
      throw new ServiceError(`Backend returned ${response.status}: ${detail}`, "HTTP", response.status);
    }

    return (await response.json()) as T;
  }

  async fetchWorkspace(signal?: AbortSignal): Promise<WorkspaceSnapshot> {
    if (this.inFlightWorkspace) {
      return this.inFlightWorkspace;
    }

    const requestSeq = ++this.latestRequestSeq;

    const promise = (async (): Promise<WorkspaceSnapshot> => {
      const [applications, auditEvents, capabilities] = await Promise.all([
        this.requestJson<ApplicationRecord[]>(PROVISIONAL_ENDPOINTS.applications, {
          method: "GET",
          signal,
        }),
        this.requestJson<AuditEvent[]>(PROVISIONAL_ENDPOINTS.auditHistory, {
          method: "GET",
          signal,
        }),
        this.requestJson<CapabilitiesConfig>(PROVISIONAL_ENDPOINTS.capabilities, {
          method: "GET",
          signal,
        }).catch(
          (): CapabilitiesConfig => ({
            aiDraftingEnabled: false,
            ocrExtractionEnabled: false,
            noticeWorkflowSupported: false,
            source: "backend-config",
          }),
        ),
      ]);

      let notices: InstituteNotice[] = [];
      if (capabilities.noticeWorkflowSupported) {
        notices = await this.requestJson<InstituteNotice[]>(
          PROVISIONAL_ENDPOINTS.notices,
          { method: "GET", signal },
        ).catch(() => []);
      }

      if (requestSeq !== this.latestRequestSeq) {
        throw new ServiceError("Superseded by a newer refresh request.", "ABORTED");
      }

      return {
        applications: Array.isArray(applications) ? applications : [],
        auditEvents: Array.isArray(auditEvents) ? auditEvents : [],
        notices: Array.isArray(notices) ? notices : [],
        capabilities: {
          ...capabilities,
          source: "backend-config",
        },
        backendProvidedAt: new Date().toISOString(),
      };
    })();

    this.inFlightWorkspace = promise;
    try {
      return await promise;
    } finally {
      if (this.inFlightWorkspace === promise) {
        this.inFlightWorkspace = null;
      }
    }
  }

  async submitDecision(
    payload: DecisionPayload,
    officerId: string,
  ): Promise<{ application: ApplicationRecord; auditEvent: AuditEvent }> {
    if (payload.decision === "RETURN" && !payload.reasonCode) {
      throw new ServiceError(
        "A valid return reason code is required when returning an application.",
        "VALIDATION",
      );
    }

    const lockKey = `${payload.applicationId}:${payload.decision}`;
    if (this.inFlightDecisionKeys.has(lockKey)) {
      throw new ServiceError(
        "A decision submission for this application is already in progress.",
        "VALIDATION",
      );
    }

    this.inFlightDecisionKeys.add(lockKey);
    try {
      return await this.requestJson<{
        application: ApplicationRecord;
        auditEvent: AuditEvent;
      }>(PROVISIONAL_ENDPOINTS.applicationDecision(payload.applicationId), {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          officerId,
        }),
      });
    } finally {
      this.inFlightDecisionKeys.delete(lockKey);
    }
  }

  async sendNotice(
    payload: NoticeSendPayload,
    officerId: string,
  ): Promise<{ notice: InstituteNotice; auditEvent: AuditEvent }> {
    return this.requestJson<{ notice: InstituteNotice; auditEvent: AuditEvent }>(
      PROVISIONAL_ENDPOINTS.notices,
      {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          officerId,
        }),
      },
    );
  }
}
