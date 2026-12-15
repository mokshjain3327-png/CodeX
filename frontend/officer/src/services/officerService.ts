import type {
  ApplicationRecord,
  AuditEvent,
  CapabilitiesConfig,
  DecisionPayload,
  InstituteNotice,
  NoticeSendPayload,
  WorkspaceSnapshot,
} from "@/types/officer";

export type ServiceErrorCode =
  | "NOT_CONFIGURED"
  | "NETWORK"
  | "TIMEOUT"
  | "HTTP"
  | "INVALID_RESPONSE"
  | "VALIDATION"
  | "UNSUPPORTED"
  | "ABORTED";

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly status?: number;

  constructor(message: string, code: ServiceErrorCode, status?: number) {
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
