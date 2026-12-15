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
import {
  validateApplicationsResponse,
  validateAuditEventsResponse,
  validateCapabilitiesResponse,
  validateDecisionResponse,
  validateNoticeSendResponse,
  validateNoticesResponse,
} from "@/utils/validators";

const TRANSIENT_HTTP_STATUSES = new Set([408, 429, 500, 502, 503, 504]);

function isTransientError(error: unknown): boolean {
  if (!(error instanceof ServiceError)) return false;
  if (error.code === "TIMEOUT" || error.code === "NETWORK") return true;
  if (error.code === "HTTP" && error.status !== undefined) {
    return TRANSIENT_HTTP_STATUSES.has(error.status);
  }
  return false;
}

function sleepAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new ServiceError("Request was cancelled.", "ABORTED"));
  }
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new ServiceError("Request was cancelled.", "ABORTED"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Typed HTTP adapter for the Spring Boot Officer Backend.
 * - Never falls back to synthetic data on error.
 * - Enforces configurable request timeouts and abort cancellation.
 * - Retries transient GET failures only with bounded exponential backoff (POST never retries).
 * - Validates API responses at runtime and rejects malformed payloads.
 * - Locks concurrent decisions strictly by applicationId.
 */
export class ApiOfficerAdapter implements OfficerDataAdapter {
  readonly mode = "api" as const;
  private inFlightWorkspace: Promise<WorkspaceSnapshot> | null = null;
  private inFlightWorkspaceSignal: AbortSignal | undefined;
  private inFlightDecisionAppIds = new Set<string>();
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

  private async executeSingleRequest<T>(
    path: string,
    init: RequestInit,
    validate: (raw: unknown) => T,
  ): Promise<T> {
    const baseUrl = this.ensureBaseUrl();
    const url = `${baseUrl}${path}`;

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new ServiceError(
        "Browser is offline. Network requests cannot be completed until connectivity returns.",
        "NETWORK",
      );
    }

    const callerSignal = init.signal ?? undefined;
    if (callerSignal?.aborted) {
      throw new ServiceError("Request was cancelled.", "ABORTED");
    }

    const attemptController = new AbortController();
    let timedOut = false;

    const onCallerAbort = () => {
      attemptController.abort();
    };
    callerSignal?.addEventListener("abort", onCallerAbort, { once: true });

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, ENV_CONFIG.apiTimeoutMs);

    try {
      const response = await fetch(url, {
        ...init,
        signal: attemptController.signal,
        headers: {
          "Content-Type": "application/json",
          ...(init.headers ?? {}),
        },
      });

      // Keep timeout and cancellation active while reading the response body.
      const body = await response.text();
      if (callerSignal?.aborted) {
        throw new ServiceError("Request was cancelled.", "ABORTED");
      }
      if (timedOut) {
        throw new ServiceError(`Request to ${path} timed out after ${ENV_CONFIG.apiTimeoutMs}ms.`, "TIMEOUT");
      }

      if (!response.ok) {
        let detail = response.statusText || "Request failed";
        try {
          const parsed = JSON.parse(body);
          if (typeof parsed?.message === "string") detail = parsed.message;
          else if (typeof parsed?.error === "string") detail = parsed.error;
        } catch {
          // Non-JSON error responses retain the HTTP status message.
        }
        throw new ServiceError(`Backend returned ${response.status}: ${detail}`, "HTTP", response.status);
      }

      let rawPayload: unknown;
      try {
        rawPayload = JSON.parse(body);
      } catch {
        throw new ServiceError(`Malformed backend response: ${path} did not return valid JSON.`, "INVALID_RESPONSE");
      }
      return validate(rawPayload);
    } catch (error) {
      if (callerSignal?.aborted) {
        throw new ServiceError("Request was cancelled.", "ABORTED");
      }
      if (timedOut) {
        throw new ServiceError(`Request to ${path} timed out after ${ENV_CONFIG.apiTimeoutMs}ms.`, "TIMEOUT");
      }
      if (error instanceof ServiceError) throw error;
      throw new ServiceError(
        `Unable to reach officer backend at ${baseUrl}. Verify the Spring Boot server is running and CORS is enabled.`,
        "NETWORK",
      );
    } finally {
      window.clearTimeout(timeoutId);
      callerSignal?.removeEventListener("abort", onCallerAbort);
    }
  }

  private async requestJson<T>(
    path: string,
    init: RequestInit,
    validate: (raw: unknown) => T,
  ): Promise<T> {
    const method = (init.method ?? "GET").toUpperCase();
    // Strict invariant: NEVER automatically retry POST or non-GET requests.
    const maxRetries = method === "GET" ? ENV_CONFIG.apiMaxGetRetries : 0;

    let attempt = 0;
    while (true) {
      try {
        return await this.executeSingleRequest(path, init, validate);
      } catch (error) {
        if (error instanceof ServiceError && error.code === "ABORTED") {
          throw error;
        }
        const canRetry =
          method === "GET" && attempt < maxRetries && isTransientError(error);
        if (!canRetry) {
          throw error;
        }
        const backoffMs = 400 * 2 ** attempt;
        attempt += 1;
        await sleepAbortable(backoffMs, init.signal ?? undefined);
      }
    }
  }

  async fetchWorkspace(signal?: AbortSignal): Promise<WorkspaceSnapshot> {
    if (signal?.aborted) {
      throw new ServiceError("Request was cancelled.", "ABORTED");
    }
    if (this.inFlightWorkspace && this.inFlightWorkspaceSignal === signal) {
      return this.inFlightWorkspace;
    }

    const requestSeq = ++this.latestRequestSeq;

    const promise = (async (): Promise<WorkspaceSnapshot> => {
      const [applications, auditEvents, capabilities] = await Promise.all([
        this.requestJson<ApplicationRecord[]>(
          PROVISIONAL_ENDPOINTS.applications,
          { method: "GET", signal },
          validateApplicationsResponse,
        ),
        this.requestJson<AuditEvent[]>(
          PROVISIONAL_ENDPOINTS.auditHistory,
          { method: "GET", signal },
          validateAuditEventsResponse,
        ),
        this.requestJson<CapabilitiesConfig>(
          PROVISIONAL_ENDPOINTS.capabilities,
          { method: "GET", signal },
          validateCapabilitiesResponse,
        ).catch((err): CapabilitiesConfig => {
          if (err instanceof ServiceError && err.code === "ABORTED") {
            throw err;
          }
          // Only fall back to conservative disabled capabilities if endpoint is unimplemented (404/501)
          if (
            err instanceof ServiceError &&
            err.code === "HTTP" &&
            (err.status === 404 || err.status === 501)
          ) {
            return {
              aiDraftingEnabled: false,
              ocrExtractionEnabled: false,
              noticeWorkflowSupported: false,
              source: "backend-config",
            };
          }
          throw err;
        }),
      ]);

      let notices: InstituteNotice[] = [];
      let noticeFetchError: string | null = null;
      if (capabilities.noticeWorkflowSupported) {
        try {
          notices = await this.requestJson<InstituteNotice[]>(
            PROVISIONAL_ENDPOINTS.notices,
            { method: "GET", signal },
            validateNoticesResponse,
          );
        } catch (err) {
          if (err instanceof ServiceError && err.code === "ABORTED") {
            throw err;
          }
          noticeFetchError =
            err instanceof Error
              ? err.message
              : "Failed to fetch institute notices from backend.";
        }
      }

      if (signal?.aborted || requestSeq !== this.latestRequestSeq) {
        throw new ServiceError("Superseded by a newer refresh request.", "ABORTED");
      }

      return {
        applications,
        auditEvents,
        notices,
        noticeFetchError,
        capabilities,
      };
    })();

    this.inFlightWorkspace = promise;
    this.inFlightWorkspaceSignal = signal;
    try {
      return await promise;
    } finally {
      if (this.inFlightWorkspace === promise) {
        this.inFlightWorkspace = null;
        this.inFlightWorkspaceSignal = undefined;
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

    // Lock strictly by applicationId so simultaneous conflicting decisions cannot run concurrently.
    if (this.inFlightDecisionAppIds.has(payload.applicationId)) {
      throw new ServiceError(
        `A decision submission for application ${payload.applicationId} is already in progress.`,
        "VALIDATION",
      );
    }

    this.inFlightDecisionAppIds.add(payload.applicationId);
    try {
      return await this.requestJson(
        PROVISIONAL_ENDPOINTS.applicationDecision(payload.applicationId),
        {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            officerId,
          }),
        },
        validateDecisionResponse,
      );
    } finally {
      this.inFlightDecisionAppIds.delete(payload.applicationId);
    }
  }

  async sendNotice(
    payload: NoticeSendPayload,
    officerId: string,
  ): Promise<{ notice: InstituteNotice; auditEvent: AuditEvent }> {
    return this.requestJson(
      PROVISIONAL_ENDPOINTS.notices,
      {
        method: "POST",
        body: JSON.stringify({
          ...payload,
          officerId,
        }),
      },
      validateNoticeSendResponse,
    );
  }
}
