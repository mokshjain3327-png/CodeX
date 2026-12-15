import type {
  CapabilitiesConfig,
  NavSection,
  ProcessingStage,
  RecurrenceConfig,
  ReturnReasonCode,
  SchemeName,
} from "@/types/officer";

export const DEMO_OFFICER_PROFILE = {
  id: "OFF-DEMO-041",
  name: "Arjun Sharma",
  initials: "AS",
  role: "District Welfare Officer",
  district: "Jehanabad / Patna Cluster (Demo)",
  isDemoIdentity: true,
} as const;

export const SUPPORTED_SCHEMES: SchemeName[] = [
  "Post-Matric SC Scholarship",
  "PM-KISAN",
];

export const PROCESSING_STAGES: ProcessingStage[] = [
  "Document Review",
  "Institute Verification",
  "Eligibility Check",
  "Payment Approval",
];

/**
 * Provisional SLA thresholds (in days) from stage-entry timestamp.
 * In API mode, backend escalation thresholds take precedence when supplied.
 */
export const PROVISIONAL_STAGE_SLA_DAYS: Record<ProcessingStage, number> = {
  "Document Review": 7,
  "Institute Verification": 14,
  "Eligibility Check": 10,
  "Payment Approval": 7,
};

export const DEFAULT_RECURRENCE_CONFIG: RecurrenceConfig = {
  minReturnEvents: 2,
  minDistinctApplications: 2,
  groupByStage: true,
};

export interface ReturnReasonMeta {
  code: ReturnReasonCode;
  label: string;
  suggestedInvestigation: string;
}

export const RETURN_REASON_CATALOG: ReturnReasonMeta[] = [
  {
    code: "INCOME_CERT_FORMAT",
    label: "Income certificate format or authority mismatch",
    suggestedInvestigation:
      "Inspect whether an issuing office or institute portal is providing an outdated certificate format or unverified signatory seal.",
  },
  {
    code: "BANK_IFSC_INACTIVE",
    label: "Bank account / IFSC inactive or NPCI unmapped",
    suggestedInvestigation:
      "Review whether multiple applicants at the same block/district office require DBT seeding or updated IFSC branch codes after bank mergers.",
  },
  {
    code: "AADHAAR_NAME_MISMATCH",
    label: "Demographic name mismatch across submitted records",
    suggestedInvestigation:
      "Check whether institute admission records use abbreviated initials that differ from verified identity/bank records.",
  },
  {
    code: "INSTITUTE_BONAFIDE_PENDING",
    label: "Institute bonafide or fee-structure attestation missing",
    suggestedInvestigation:
      "Verify whether the institute nodal officer has uploaded current-session fee receipts and bonafide endorsement.",
  },
  {
    code: "LAND_RECORD_INCOMPLETE",
    label: "Land ownership / Khata-Khesra record incomplete",
    suggestedInvestigation:
      "Review revenue circle record attachment completeness for PM-KISAN mutation and parcel verification.",
  },
  {
    code: "ATTENDANCE_BELOW_THRESHOLD",
    label: "Attendance declaration incomplete or below scheme norm",
    suggestedInvestigation:
      "Confirm whether semester attendance logs were uploaded by the institute before eligibility screening.",
  },
];

export const RETURN_REASON_MAP: Record<ReturnReasonCode, ReturnReasonMeta> =
  RETURN_REASON_CATALOG.reduce(
    (acc, item) => {
      acc[item.code] = item;
      return acc;
    },
    {} as Record<ReturnReasonCode, ReturnReasonMeta>,
  );

export interface NavItemConfig {
  section: NavSection;
  path: string;
}

export const NAV_ROUTES: NavItemConfig[] = [
  { section: "Overview", path: "/officer" },
  { section: "Applications", path: "/officer/applications" },
  { section: "Root Cause Analysis", path: "/officer/root-cause" },
  { section: "Escalations", path: "/officer/escalations" },
  { section: "Institute Notices", path: "/officer/notices" },
  { section: "Audit History", path: "/officer/audit" },
];

export function resolveSectionFromPath(pathname: string): NavSection {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  const exact = NAV_ROUTES.find((item) => item.path === normalized);
  if (exact) return exact.section;
  if (normalized === "/" || normalized === "") return "Overview";
  const prefixMatch = NAV_ROUTES.find(
    (item) => item.path !== "/officer" && normalized.startsWith(item.path),
  );
  return prefixMatch ? prefixMatch.section : "Overview";
}

function parseClampedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export const ENV_CONFIG = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, ""),
  defaultDataMode: import.meta.env.VITE_DEFAULT_DATA_MODE === "api" ? "api" : "demo",
  apiTimeoutMs: parseClampedInt(import.meta.env.VITE_API_TIMEOUT_MS, 10_000, 1_000, 120_000),
  apiMaxGetRetries: parseClampedInt(import.meta.env.VITE_API_MAX_GET_RETRIES, 2, 0, 4),
  aiDraftingEnabled: import.meta.env.VITE_AI_DRAFTING_ENABLED === "true",
  ocrExtractionEnabled: import.meta.env.VITE_OCR_ENABLED === "true",
} as const;

/**
 * Authentication endpoints are deliberately opt-in. No production authentication
 * contract exists in the current frontend, so these values must be supplied by
 * the backend team before real officer login can succeed.
 */
export const AUTH_CONFIG = {
  loginEndpoint: (import.meta.env.VITE_AUTH_LOGIN_ENDPOINT ?? "").trim(),
  sessionEndpoint: (import.meta.env.VITE_AUTH_SESSION_ENDPOINT ?? "").trim(),
  logoutEndpoint: (import.meta.env.VITE_AUTH_LOGOUT_ENDPOINT ?? "").trim(),
} as const;

export const DEFAULT_DEMO_CAPABILITIES: CapabilitiesConfig = {
  aiDraftingEnabled: ENV_CONFIG.aiDraftingEnabled,
  ocrExtractionEnabled: ENV_CONFIG.ocrExtractionEnabled,
  noticeWorkflowSupported: true,
  source: "demo-config",
};

/**
 * Provisional REST endpoint descriptors for Spring Boot integration.
 * These are documented integration targets and are only invoked when
 * DataMode is explicitly switched to "api" and VITE_API_BASE_URL is configured.
 */
export const PROVISIONAL_ENDPOINTS = {
  workspace: "/api/officer/workspace",
  applications: "/api/officer/applications",
  applicationDecision: (id: string) =>
    `/api/officer/applications/${encodeURIComponent(id)}/decision`,
  auditHistory: "/api/officer/audit-events",
  notices: "/api/officer/notices",
  capabilities: "/api/officer/capabilities",
} as const;
