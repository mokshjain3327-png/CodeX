import type {
  ApplicationRecord,
  AuditEvent,
  CapabilitiesConfig,
  DecisionPayload,
  InstituteNotice,
  NoticeSendPayload,
  WorkspaceSnapshot,
} from "@/types/officer";

export class ServiceError extends Error {
  readonly code: "NOT_CONFIGURED" | "NETWORK" | "HTTP" | "VALIDATION" | "UNSUPPORTED" | "ABORTED";
  readonly status?: number;

  constructor(
    message: string,
    code: "NOT_CONFIGURED" | "NETWORK" | "HTTP" | "VALIDATION" | "UNSUPPORTED" | "ABORTED",
    status?: number,
  ) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.status = status;
  }
}

export interface OfficerDataAdapter {
  readonly mode: "demo" | "api";
  fetchWorkspace(signal?: AbortSignal): Promise<WorkspaceSnapshot>;
  submitDecision(
    payload: DecisionPayload,
    officerId: string,
  ): Promise<{ application: ApplicationRecord; auditEvent: AuditEvent }>;
  sendNotice(
    payload: NoticeSendPayload,
    officerId: string,
  ): Promise<{ notice: InstituteNotice; auditEvent: AuditEvent }>;
  loadDemoFixtures?(): Promise<WorkspaceSnapshot>;
  resetDemoFixtures?(): Promise<WorkspaceSnapshot>;
  getCapabilities?(): Promise<CapabilitiesConfig>;
}
