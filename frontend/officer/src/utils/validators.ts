import { PROCESSING_STAGES, SUPPORTED_SCHEMES } from "@/config/appConfig";
import { ServiceError } from "@/services/officerService";
import type {
  ApplicationRecord,
  ApplicationStatus,
  AuditEvent,
  CapabilitiesConfig,
  InstituteNotice,
} from "@/types/officer";

const VALID_STATUSES = new Set<ApplicationStatus>([
  "Pending",
  "Verified",
  "Returned",
  "Completed",
  "Delayed",
]);

const VALID_SCHEMES = new Set<string>(SUPPORTED_SCHEMES);
const VALID_STAGES = new Set<string>(PROCESSING_STAGES);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertNonEmptyString(
  obj: Record<string, unknown>,
  field: string,
  context: string,
): string {
  const val = obj[field];
  if (typeof val !== "string" || val.trim().length === 0) {
    throw new ServiceError(
      `Malformed backend response: ${context}.${field} must be a non-empty string.`,
      "INVALID_RESPONSE",
    );
  }
  return val;
}

function assertArrayField(
  obj: Record<string, unknown>,
  field: string,
  context: string,
): unknown[] {
  const val = obj[field];
  if (!Array.isArray(val)) {
    throw new ServiceError(
      `Malformed backend response: ${context}.${field} must be an array.`,
      "INVALID_RESPONSE",
    );
  }
  return val;
}

export function validateApplicationRecord(
  raw: unknown,
  context = "application",
): ApplicationRecord {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      `Malformed backend response: ${context} must be an object.`,
      "INVALID_RESPONSE",
    );
  }

  assertNonEmptyString(raw, "id", context);
  assertNonEmptyString(raw, "applicantName", context);
  const scheme = assertNonEmptyString(raw, "scheme", context);
  if (!VALID_SCHEMES.has(scheme)) {
    throw new ServiceError(
      `Malformed backend response: ${context}.scheme "${scheme}" is unsupported.`,
      "INVALID_RESPONSE",
    );
  }

  const stage = assertNonEmptyString(raw, "stage", context);
  if (!VALID_STAGES.has(stage)) {
    throw new ServiceError(
      `Malformed backend response: ${context}.stage "${stage}" is invalid.`,
      "INVALID_RESPONSE",
    );
  }

  const status = assertNonEmptyString(raw, "status", context);
  if (!VALID_STATUSES.has(status as ApplicationStatus)) {
    throw new ServiceError(
      `Malformed backend response: ${context}.status "${status}" is invalid.`,
      "INVALID_RESPONSE",
    );
  }

  assertNonEmptyString(raw, "submittedAt", context);
  assertNonEmptyString(raw, "stageEnteredAt", context);

  if (
    raw.institute !== null &&
    raw.institute !== undefined &&
    typeof raw.institute !== "string"
  ) {
    throw new ServiceError(
      `Malformed backend response: ${context}.institute must be a string or null.`,
      "INVALID_RESPONSE",
    );
  }

  assertArrayField(raw, "documents", context);
  assertArrayField(raw, "ruleAssessments", context);
  assertArrayField(raw, "previousDecisions", context);
  assertArrayField(raw, "history", context);
  assertArrayField(raw, "returnEvents", context);

  return raw as unknown as ApplicationRecord;
}

export function validateApplicationsResponse(raw: unknown): ApplicationRecord[] {
  if (!Array.isArray(raw)) {
    throw new ServiceError(
      "Malformed backend response: /applications must return a JSON array.",
      "INVALID_RESPONSE",
    );
  }
  return raw.map((item, idx) => validateApplicationRecord(item, `applications[${idx}]`));
}

export function validateAuditEvent(raw: unknown, context = "auditEvent"): AuditEvent {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      `Malformed backend response: ${context} must be an object.`,
      "INVALID_RESPONSE",
    );
  }
  assertNonEmptyString(raw, "eventId", context);
  assertNonEmptyString(raw, "officerId", context);
  assertNonEmptyString(raw, "applicationId", context);
  assertNonEmptyString(raw, "action", context);
  assertNonEmptyString(raw, "timestamp", context);
  return raw as unknown as AuditEvent;
}

export function validateAuditEventsResponse(raw: unknown): AuditEvent[] {
  if (!Array.isArray(raw)) {
    throw new ServiceError(
      "Malformed backend response: /audit-events must return a JSON array.",
      "INVALID_RESPONSE",
    );
  }
  return raw.map((item, idx) => validateAuditEvent(item, `auditEvents[${idx}]`));
}

export function validateNoticeRecord(raw: unknown, context = "notice"): InstituteNotice {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      `Malformed backend response: ${context} must be an object.`,
      "INVALID_RESPONSE",
    );
  }
  assertNonEmptyString(raw, "id", context);
  assertNonEmptyString(raw, "subject", context);
  assertNonEmptyString(raw, "body", context);
  assertNonEmptyString(raw, "recipientLabel", context);
  assertNonEmptyString(raw, "sentAt", context);
  assertArrayField(raw, "evidenceApplicationIds", context);
  return raw as unknown as InstituteNotice;
}

export function validateNoticesResponse(raw: unknown): InstituteNotice[] {
  if (!Array.isArray(raw)) {
    throw new ServiceError(
      "Malformed backend response: /notices must return a JSON array.",
      "INVALID_RESPONSE",
    );
  }
  return raw.map((item, idx) => validateNoticeRecord(item, `notices[${idx}]`));
}

export function validateCapabilitiesResponse(raw: unknown): CapabilitiesConfig {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      "Malformed backend response: /capabilities must return a JSON object.",
      "INVALID_RESPONSE",
    );
  }
  if (
    typeof raw.aiDraftingEnabled !== "boolean" ||
    typeof raw.ocrExtractionEnabled !== "boolean" ||
    typeof raw.noticeWorkflowSupported !== "boolean"
  ) {
    throw new ServiceError(
      "Malformed backend response: /capabilities must include boolean flags aiDraftingEnabled, ocrExtractionEnabled, and noticeWorkflowSupported.",
      "INVALID_RESPONSE",
    );
  }
  return {
    aiDraftingEnabled: raw.aiDraftingEnabled,
    ocrExtractionEnabled: raw.ocrExtractionEnabled,
    noticeWorkflowSupported: raw.noticeWorkflowSupported,
    source: "backend-config",
  };
}

export function validateDecisionResponse(raw: unknown): {
  application: ApplicationRecord;
  auditEvent: AuditEvent;
} {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      "Malformed backend response: decision endpoint must return an object containing application and auditEvent.",
      "INVALID_RESPONSE",
    );
  }
  return {
    application: validateApplicationRecord(raw.application, "decision.application"),
    auditEvent: validateAuditEvent(raw.auditEvent, "decision.auditEvent"),
  };
}

export function validateNoticeSendResponse(raw: unknown): {
  notice: InstituteNotice;
  auditEvent: AuditEvent;
} {
  if (!isPlainObject(raw)) {
    throw new ServiceError(
      "Malformed backend response: notice send endpoint must return an object containing notice and auditEvent.",
      "INVALID_RESPONSE",
    );
  }
  return {
    notice: validateNoticeRecord(raw.notice, "noticeSend.notice"),
    auditEvent: validateAuditEvent(raw.auditEvent, "noticeSend.auditEvent"),
  };
}
