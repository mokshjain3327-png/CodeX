import {
  PROVISIONAL_STAGE_SLA_DAYS,
  RETURN_REASON_MAP,
} from "@/config/appConfig";
import type {
  ApplicationRecord,
  ApplicationStatus,
  CapabilitiesConfig,
  DataMode,
  EscalationItem,
  OfficerNotification,
  ProcessingStage,
  RecurrenceConfig,
  ReturnEventRecord,
  RootCauseCluster,
  SchemeName,
} from "@/types/officer";
import {
  formatShortDate,
  getDaysSince,
  isWithinDateRange,
  type DateRangePreset,
} from "@/utils/date";

export function isApplicationResolved(status: ApplicationStatus): boolean {
  return status === "Completed" || status === "Verified";
}

export function getStageThresholdDays(application: ApplicationRecord): number {
  if (application.backendEscalation?.thresholdDays !== undefined) {
    return application.backendEscalation.thresholdDays;
  }
  return PROVISIONAL_STAGE_SLA_DAYS[application.stage] ?? 10;
}

export function getStageWaitingDays(
  application: ApplicationRecord,
  referenceDate: Date = new Date(),
): number {
  return getDaysSince(application.stageEnteredAt, referenceDate);
}

export function isApplicationDelayed(
  application: ApplicationRecord,
  referenceDate: Date = new Date(),
): boolean {
  if (application.status === "Completed") return false;
  if (application.status === "Delayed") return true;
  if (application.backendEscalation) {
    return application.backendEscalation.overdueDays > 0;
  }
  if (isApplicationResolved(application.status)) return false;
  return getStageWaitingDays(application, referenceDate) > getStageThresholdDays(application);
}

export interface DashboardKPIs {
  total: number;
  pending: number;
  returned: number;
  verified: number;
  completed: number;
  delayed: number;
}

export function computeDashboardKPIs(
  applications: ApplicationRecord[],
  referenceDate: Date = new Date(),
): DashboardKPIs {
  let pending = 0;
  let returned = 0;
  let verified = 0;
  let completed = 0;
  let delayed = 0;

  for (const app of applications) {
    if (app.status === "Pending") pending += 1;
    else if (app.status === "Returned") returned += 1;
    else if (app.status === "Verified") verified += 1;
    else if (app.status === "Completed") completed += 1;

    if (isApplicationDelayed(app, referenceDate)) {
      delayed += 1;
    }
  }

  return {
    total: applications.length,
    pending,
    returned,
    verified,
    completed,
    delayed,
  };
}

export interface StatusDistributionSlice {
  name: string;
  value: number;
  color: string;
}

/**
 * Computes mutually exclusive lifecycle status slices for the donut chart.
 * Delayed cases overlap with Pending/Returned and are intentionally NOT added
 * as an overlapping pie slice unless the backend explicitly returns status="Delayed".
 */
export function computeMutuallyExclusiveStatusDistribution(
  applications: ApplicationRecord[],
): StatusDistributionSlice[] {
  const counts: Record<ApplicationStatus, number> = {
    Verified: 0,
    Pending: 0,
    Returned: 0,
    Completed: 0,
    Delayed: 0,
  };

  for (const app of applications) {
    counts[app.status] = (counts[app.status] ?? 0) + 1;
  }

  const base: StatusDistributionSlice[] = [
    { name: "Verified", value: counts.Verified, color: "#2563eb" },
    { name: "Pending", value: counts.Pending, color: "#f59e0b" },
    { name: "Returned", value: counts.Returned, color: "#f97316" },
    { name: "Completed", value: counts.Completed, color: "#10b981" },
  ];

  if (counts.Delayed > 0) {
    base.push({ name: "Delayed (Status)", value: counts.Delayed, color: "#ef4444" });
  }

  return base;
}

export interface ProcessingTrendPoint {
  dateKey: string;
  label: string;
  received: number;
  processed: number;
}

/**
 * Derives daily received vs processed counts directly from application submission
 * and officer decision/completion timestamps. Returns [] when empty.
 */
export function computeProcessingTrend(
  applications: ApplicationRecord[],
): ProcessingTrendPoint[] {
  if (!applications.length) return [];

  const buckets = new Map<string, { received: number; processed: number }>();

  const touch = (iso: string, field: "received" | "processed") => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return;
    const key = parsed.toISOString().slice(0, 10);
    const current = buckets.get(key) ?? { received: 0, processed: 0 };
    current[field] += 1;
    buckets.set(key, current);
  };

  for (const app of applications) {
    touch(app.submittedAt, "received");
    for (const event of app.history) {
      if (
        event.type === "ACCEPTED" ||
        event.type === "RETURNED" ||
        event.type === "COMPLETED"
      ) {
        touch(event.timestamp, "processed");
      }
    }
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, counts]) => ({
      dateKey,
      label: formatShortDate(`${dateKey}T00:00:00Z`),
      received: counts.received,
      processed: counts.processed,
    }));
}

export interface RootCauseBarItem {
  reasonCode: string;
  name: string;
  affectedApplications: number;
  returnEvents: number;
  fill: string;
}

const BAR_SHADES = ["#2563eb", "#4f7ff1", "#7ea4f7", "#a9c1fb", "#cfddfd", "#dbeafe"];

export function computeRootCauseBarSummary(
  applications: ApplicationRecord[],
  dateRange: DateRangePreset = "all",
  referenceDate: Date = new Date(),
): RootCauseBarItem[] {
  const grouped = new Map<string, { appIds: Set<string>; events: number }>();

  for (const app of applications) {
    for (const ev of app.returnEvents) {
      if (!isWithinDateRange(ev.timestamp, dateRange, referenceDate)) continue;
      const entry = grouped.get(ev.reasonCode) ?? {
        appIds: new Set<string>(),
        events: 0,
      };
      entry.appIds.add(ev.applicationId);
      entry.events += 1;
      grouped.set(ev.reasonCode, entry);
    }
  }

  return Array.from(grouped.entries())
    .map(([reasonCode, data]) => {
      const meta = RETURN_REASON_MAP[reasonCode as keyof typeof RETURN_REASON_MAP];
      return {
        reasonCode,
        name: meta ? meta.label : reasonCode,
        affectedApplications: data.appIds.size,
        returnEvents: data.events,
      };
    })
    .sort((a, b) => b.affectedApplications - a.affectedApplications || b.returnEvents - a.returnEvents)
    .map((item, idx) => ({
      ...item,
      fill: BAR_SHADES[Math.min(idx, BAR_SHADES.length - 1)],
    }));
}

export function computeRootCauseClusters(
  applications: ApplicationRecord[],
  config: RecurrenceConfig,
  filters?: {
    scheme?: string;
    institute?: string;
    reasonCode?: string;
    dateRange?: DateRangePreset;
  },
  referenceDate: Date = new Date(),
): RootCauseCluster[] {
  const dateRange = filters?.dateRange ?? "all";
  const allEvents: ReturnEventRecord[] = [];

  for (const app of applications) {
    for (const ev of app.returnEvents) {
      if (!isWithinDateRange(ev.timestamp, dateRange, referenceDate)) continue;
      if (filters?.scheme && filters.scheme !== "All schemes" && ev.scheme !== filters.scheme) {
        continue;
      }
      if (filters?.institute && filters.institute !== "All institutes") {
        const instLabel = ev.institute ?? "Direct / No Institute (PM-KISAN)";
        if (instLabel !== filters.institute) continue;
      }
      if (
        filters?.reasonCode &&
        filters.reasonCode !== "All reasons" &&
        ev.reasonCode !== filters.reasonCode
      ) {
        continue;
      }
      allEvents.push(ev);
    }
  }

  const groups = new Map<
    string,
    {
      scheme: SchemeName;
      institute: string | null;
      reasonCode: ReturnEventRecord["reasonCode"];
      stage: ProcessingStage | null;
      appIds: Set<string>;
      events: ReturnEventRecord[];
    }
  >();

  for (const ev of allEvents) {
    const instKey = ev.institute ?? "__NONE__";
    const stageKey = config.groupByStage ? ev.stage : "__ALL_STAGES__";
    const key = `${ev.scheme}::${instKey}::${ev.reasonCode}::${stageKey}`;
    const existing = groups.get(key) ?? {
      scheme: ev.scheme,
      institute: ev.institute,
      reasonCode: ev.reasonCode,
      stage: config.groupByStage ? ev.stage : null,
      appIds: new Set<string>(),
      events: [],
    };
    existing.appIds.add(ev.applicationId);
    existing.events.push(ev);
    groups.set(key, existing);
  }

  const clusters: RootCauseCluster[] = [];

  for (const [key, group] of groups.entries()) {
    const distinctApps = group.appIds.size;
    const totalEvents = group.events.length;
    if (
      totalEvents < config.minReturnEvents ||
      distinctApps < config.minDistinctApplications
    ) {
      continue;
    }

    const sortedTimestamps = group.events
      .map((e) => e.timestamp)
      .sort((a, b) => Date.parse(a) - Date.parse(b));

    const periodStart = sortedTimestamps[0];
    const periodEnd = sortedTimestamps[sortedTimestamps.length - 1];
    const meta = RETURN_REASON_MAP[group.reasonCode];
    const scopeLabel = group.institute
      ? `${group.institute} (${group.scheme})`
      : `${group.scheme} (Direct / District-level)`;

    clusters.push({
      id: key,
      reasonCode: group.reasonCode,
      issueTitle: meta?.label ?? group.reasonCode,
      scheme: group.scheme,
      institute: group.institute,
      stage: group.stage,
      affectedApplicationIds: Array.from(group.appIds),
      returnEventCount: totalEvents,
      periodStart,
      periodEnd,
      observedEvidence: `Observed ${totalEvents} return event(s) across ${distinctApps} distinct application(s) in ${scopeLabel}${
        group.stage ? ` during ${group.stage}` : ""
      } between ${formatShortDate(periodStart)} and ${formatShortDate(periodEnd)}. Pattern indicates a recurring operational signal requiring review, not confirmed root causation.`,
      suggestedInvestigation:
        meta?.suggestedInvestigation ??
        "Inspect supporting application documents and verify field consistency.",
    });
  }

  return clusters.sort(
    (a, b) =>
      b.affectedApplicationIds.length - a.affectedApplicationIds.length ||
      b.returnEventCount - a.returnEventCount,
  );
}

export function computeEscalations(
  applications: ApplicationRecord[],
  referenceDate: Date = new Date(),
): EscalationItem[] {
  const items: EscalationItem[] = [];

  for (const app of applications) {
    // Exclude Completed and Verified (resolved) applications from escalation monitoring.
    if (isApplicationResolved(app.status)) continue;

    const thresholdDays = getStageThresholdDays(app);
    const waitingDays = getStageWaitingDays(app, referenceDate);
    const overdueDays =
      app.backendEscalation?.overdueDays ?? Math.max(0, waitingDays - thresholdDays);

    if (overdueDays <= 0 && app.status !== "Delayed") continue;

    const reasonForEscalation =
      app.backendEscalation?.reason ??
      `Unresolved at ${app.stage} for ${waitingDays} days (exceeds provisional ${thresholdDays}-day stage threshold by ${overdueDays} day${overdueDays === 1 ? "" : "s"}).`;

    items.push({
      applicationId: app.id,
      applicantName: app.applicantName,
      scheme: app.scheme,
      institute: app.institute,
      currentStage: app.stage,
      status: app.status,
      stageEnteredAt: app.stageEnteredAt,
      waitingDays,
      thresholdDays,
      overdueDays,
      reasonForEscalation,
      recentHistory: app.history.slice(-3).reverse(),
    });
  }

  return items.sort((a, b) => b.overdueDays - a.overdueDays || b.waitingDays - a.waitingDays);
}

export function buildDeterministicNoticeTemplate(
  cluster: RootCauseCluster,
  supportingApps: ApplicationRecord[],
): { subject: string; body: string; recipientLabel: string } {
  const recipientLabel = cluster.institute
    ? `Nodal Officer, ${cluster.institute}`
    : `District / Block Verification Desk (${cluster.scheme})`;

  const subject = `[Scheme Sahayak Advisory] Review of recurring ${cluster.reasonCode} returns (${cluster.affectedApplicationIds.length} applications)`;

  const sampleIds = supportingApps
    .slice(0, 6)
    .map((app) => `- ${app.id} (${app.stage}, current status: ${app.status})`)
    .join("\n");

  const body = [
    `To: ${recipientLabel}`,
    `Scheme: ${cluster.scheme}`,
    `Observed Period: ${formatShortDate(cluster.periodStart)} to ${formatShortDate(cluster.periodEnd)}`,
    "",
    "Subject: Operational review requested for recurring application return pattern",
    "",
    "Dear Nodal Officer / Verification Team,",
    "",
    `During routine monitoring in Scheme Sahayak, ${cluster.returnEventCount} return event(s) affecting ${cluster.affectedApplicationIds.length} distinct application(s) were observed under reason code ${cluster.reasonCode} (${cluster.issueTitle}).`,
    "",
    "Observed supporting application references:",
    sampleIds || `- ${cluster.affectedApplicationIds.join(", ")}`,
    "",
    "Suggested verification check:",
    cluster.suggestedInvestigation,
    "",
    "Note: This advisory is generated from observed workflow patterns for operational inspection. Please verify individual records before taking corrective action.",
    "",
    "Regards,",
    "District Welfare Office (Simulated Demo Notice)",
  ].join("\n");

  return { subject, body, recipientLabel };
}

export function buildAiAssistedNoticeTemplate(
  cluster: RootCauseCluster,
  supportingApps: ApplicationRecord[],
): { subject: string; body: string; recipientLabel: string } {
  const base = buildDeterministicNoticeTemplate(cluster, supportingApps);
  return {
    ...base,
    subject: `[AI-Assisted Draft] ${base.subject}`,
    body: `${base.body}\n\n[Drafting Note: Structured using simulated AI assistance based strictly on observed cluster metrics; requires officer verification before sending.]`,
  };
}

export function deriveNotifications(params: {
  dataMode: DataMode;
  isOnline: boolean;
  error: string | null;
  noticeFetchError: string | null;
  isStale: boolean;
  escalations: EscalationItem[];
  clusters: RootCauseCluster[];
  capabilities: CapabilitiesConfig;
}): OfficerNotification[] {
  const list: OfficerNotification[] = [];

  if (!params.isOnline) {
    list.push({
      id: "notif-offline",
      severity: "error",
      title: "Browser offline",
      description:
        params.dataMode === "api"
          ? "Network connectivity lost. Mutations are disabled until connection returns."
          : "Network connectivity lost. Local Demo Mode remains inspectable.",
    });
  }

  if (params.error) {
    list.push({
      id: "notif-api-error",
      severity: "error",
      title: params.dataMode === "api" ? "Backend request failed" : "Workspace error",
      description: params.error,
    });
  }

  if (params.noticeFetchError) {
    list.push({
      id: "notif-notice-error",
      severity: "warning",
      title: "Notice history fetch failed",
      description: params.noticeFetchError,
      targetSection: "Institute Notices",
    });
  }

  if (params.isStale) {
    list.push({
      id: "notif-stale",
      severity: "warning",
      title: "Stale workspace snapshot",
      description:
        "Displaying last successful client-fetched snapshot in memory. Decisions and notices are disabled until refreshed.",
    });
  }

  if (params.escalations.length > 0) {
    list.push({
      id: "notif-escalations",
      severity: "warning",
      title: `${params.escalations.length} SLA escalation${params.escalations.length === 1 ? "" : "s"} active`,
      description: `Unresolved applications have exceeded their configured stage threshold.`,
      targetSection: "Escalations",
    });
  }

  if (params.clusters.length > 0) {
    list.push({
      id: "notif-clusters",
      severity: "info",
      title: `${params.clusters.length} recurring return cluster${params.clusters.length === 1 ? "" : "s"} detected`,
      description: `Root-cause monitoring grouped ${params.clusters.reduce((sum, c) => sum + c.returnEventCount, 0)} return events across affected records.`,
      targetSection: "Root Cause Analysis",
    });
  }

  if (!params.capabilities.aiDraftingEnabled) {
    list.push({
      id: "notif-template-mode",
      severity: "info",
      title: "Deterministic template mode active",
      description:
        "AI notice drafting is disabled or unavailable; all core officer workflows operate deterministically.",
    });
  }

  return list;
}
