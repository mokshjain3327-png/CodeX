export type SchemeName = "Post-Matric SC Scholarship" | "PM-KISAN";

export type ProcessingStage =
  | "Document Review"
  | "Institute Verification"
  | "Eligibility Check"
  | "Payment Approval";

export type ApplicationStatus =
  | "Pending"
  | "Verified"
  | "Returned"
  | "Completed"
  | "Delayed";

export type RuleAssessmentState = "MET" | "NOT_MET" | "NEEDS_VERIFICATION";

export type DocumentVerificationStatus =
  | "Verified"
  | "Mismatch"
  | "Pending"
  | "Missing"
  | "Unavailable";

export type ReturnReasonCode =
  | "INCOME_CERT_FORMAT"
  | "BANK_IFSC_INACTIVE"
  | "AADHAAR_NAME_MISMATCH"
  | "INSTITUTE_BONAFIDE_PENDING"
  | "LAND_RECORD_INCOMPLETE"
  | "ATTENDANCE_BELOW_THRESHOLD";

export type DataMode = "demo" | "api";

export type LoadState = "idle" | "loading" | "ready" | "error";

export type NavSection =
  | "Overview"
  | "Applications"
  | "Root Cause Analysis"
  | "Escalations"
  | "Institute Notices"
  | "Audit History";

export interface DocumentItem {
  id: string;
  name: string;
  category: string;
  verificationStatus: DocumentVerificationStatus;
  verifiedAt?: string;
  remarks?: string;
  syntheticRef?: string;
}

export interface RuleAssessment {
  ruleId: string;
  ruleTitle: string;
  state: RuleAssessmentState;
  detail: string;
  officialSourceUrl?: string;
  lastVerifiedAt?: string;
}

export type HistoryEventType =
  | "SUBMITTED"
  | "STAGE_ENTERED"
  | "VERIFICATION_CHECK"
  | "RETURNED"
  | "RESUBMITTED"
  | "ACCEPTED"
  | "COMPLETED";

export interface ApplicationHistoryEvent {
  id: string;
  timestamp: string;
  type: HistoryEventType;
  stage?: ProcessingStage;
  actorId: string;
  actorRole: "Applicant" | "System" | "Officer" | "Institute";
  summary: string;
  fromStatus?: ApplicationStatus;
  toStatus?: ApplicationStatus;
  reasonCode?: ReturnReasonCode;
  notes?: string;
}

export interface ReturnEventRecord {
  id: string;
  applicationId: string;
  scheme: SchemeName;
  institute: string | null;
  stage: ProcessingStage;
  reasonCode: ReturnReasonCode;
  timestamp: string;
  officerId: string;
  notes?: string;
}

export interface OfficerDecisionSummary {
  id: string;
  decision: "ACCEPT" | "RETURN";
  officerId: string;
  timestamp: string;
  previousStatus: ApplicationStatus;
  resultingStatus: ApplicationStatus;
  reasonCode?: ReturnReasonCode;
  notes?: string;
  isSimulated: boolean;
}

export interface ApplicationRecord {
  id: string;
  applicantName: string;
  applicantMaskedRef: string;
  initials: string;
  scheme: SchemeName;
  institute: string | null;
  district: string;
  submittedAt: string;
  stageEnteredAt: string;
  completedAt?: string;
  stage: ProcessingStage;
  status: ApplicationStatus;
  documents: DocumentItem[];
  documentVerificationSummary?: string;
  ruleAssessments: RuleAssessment[];
  previousDecisions: OfficerDecisionSummary[];
  history: ApplicationHistoryEvent[];
  returnEvents: ReturnEventRecord[];
  /** Optional backend-provided escalation metadata when running in API mode */
  backendEscalation?: {
    thresholdDays: number;
    overdueDays: number;
    reason: string;
  };
}

export interface AuditEvent {
  eventId: string;
  officerId: string;
  applicationId: string;
  action: "SIMULATED_ACCEPT" | "SIMULATED_RETURN" | "BACKEND_DECISION" | "NOTICE_SENT_SIMULATED";
  timestamp: string;
  previousStatus?: ApplicationStatus;
  resultingStatus?: ApplicationStatus;
  reasonCode?: ReturnReasonCode;
  notes?: string;
  isSimulated: boolean;
}

export interface RootCauseCluster {
  id: string;
  reasonCode: ReturnReasonCode;
  issueTitle: string;
  scheme: SchemeName;
  institute: string | null;
  stage: ProcessingStage | null;
  affectedApplicationIds: string[];
  returnEventCount: number;
  periodStart: string;
  periodEnd: string;
  observedEvidence: string;
  suggestedInvestigation: string;
}

export interface EscalationItem {
  applicationId: string;
  applicantName: string;
  scheme: SchemeName;
  institute: string | null;
  currentStage: ProcessingStage;
  status: ApplicationStatus;
  stageEnteredAt: string;
  waitingDays: number;
  thresholdDays: number;
  overdueDays: number;
  reasonForEscalation: string;
  recentHistory: ApplicationHistoryEvent[];
}

export interface InstituteNotice {
  id: string;
  clusterId: string;
  issueTitle: string;
  reasonCode: ReturnReasonCode;
  scheme: SchemeName;
  institute: string | null;
  recipientLabel: string;
  recipientContactInfo: string | null;
  subject: string;
  body: string;
  generationMode: "deterministic-template" | "ai-assisted";
  status: "Simulated Sent";
  createdAt: string;
  sentAt: string;
  officerId: string;
  evidenceApplicationIds: string[];
  returnEventCount: number;
  isSimulated: boolean;
}

export interface CapabilitiesConfig {
  aiDraftingEnabled: boolean;
  ocrExtractionEnabled: boolean;
  noticeWorkflowSupported: boolean;
  source: "demo-config" | "backend-config";
}

export interface OfficerNotification {
  id: string;
  severity: "info" | "warning" | "error";
  title: string;
  description: string;
  targetSection?: NavSection;
}

export interface DecisionPayload {
  applicationId: string;
  decision: "ACCEPT" | "RETURN";
  reasonCode?: ReturnReasonCode;
  notes?: string;
}

export interface NoticeSendPayload {
  clusterId: string;
  issueTitle: string;
  reasonCode: ReturnReasonCode;
  scheme: SchemeName;
  institute: string | null;
  recipientLabel: string;
  subject: string;
  body: string;
  generationMode: "deterministic-template" | "ai-assisted";
  evidenceApplicationIds: string[];
  returnEventCount: number;
}

export interface WorkspaceSnapshot {
  applications: ApplicationRecord[];
  auditEvents: AuditEvent[];
  notices: InstituteNotice[];
  capabilities: CapabilitiesConfig;
  noticeFetchError?: string | null;
  backendProvidedAt?: string;
}

export interface RecurrenceConfig {
  minReturnEvents: number;
  minDistinctApplications: number;
  groupByStage: boolean;
}

export interface ApplicationsFilterPreset {
  scheme?: string;
  status?: string;
  institute?: string;
  stage?: string;
  dateRange?: string;
  delayedOnly?: boolean;
  search?: string;
}
