import { useMemo, useState } from "react";
import {
  Building2,
  ChevronRight,
  Database,
  FileSearch,
  Info,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  RETURN_REASON_CATALOG,
  SUPPORTED_SCHEMES,
} from "@/config/appConfig";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, EmptyState, StatusBadge } from "@/components/ui";
import type { RootCauseCluster } from "@/types/officer";
import { computeRootCauseClusters } from "@/utils/analytics";
import { formatDateTime, formatShortDate, type DateRangePreset } from "@/utils/date";

export function RootCausePage() {
  const {
    applications,
    recurrenceConfig,
    setRecurrenceConfig,
    dataMode,
    isApiDataUnavailable,
    refresh,
    switchDataMode,
    loadDemoData,
    openCase,
    openNoticeForCluster,
  } = useOfficerWorkspace();

  const [schemeFilter, setSchemeFilter] = useState("All schemes");
  const [instituteFilter, setInstituteFilter] = useState("All institutes");
  const [reasonFilter, setReasonFilter] = useState("All reasons");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [evidenceCluster, setEvidenceCluster] = useState<RootCauseCluster | null>(null);

  const instituteOptions = useMemo(() => {
    const set = new Set<string>();
    for (const app of applications) {
      for (const ev of app.returnEvents) {
        set.add(ev.institute ?? "Direct / No Institute (PM-KISAN)");
      }
    }
    return Array.from(set).sort();
  }, [applications]);

  const filteredClusters = useMemo(
    () =>
      computeRootCauseClusters(applications, recurrenceConfig, {
        scheme: schemeFilter,
        institute: instituteFilter,
        reasonCode: reasonFilter,
        dateRange,
      }),
    [applications, recurrenceConfig, schemeFilter, instituteFilter, reasonFilter, dateRange],
  );

  const totalDistinctAffectedAllClusters = useMemo(() => {
    const ids = new Set<string>();
    for (const cluster of filteredClusters) {
      for (const id of cluster.affectedApplicationIds) ids.add(id);
    }
    return ids.size;
  }, [filteredClusters]);

  const totalReturnEventsAllClusters = useMemo(
    () => filteredClusters.reduce((sum, c) => sum + c.returnEventCount, 0),
    [filteredClusters],
  );

  const evidenceApps = useMemo(() => {
    if (!evidenceCluster) return [];
    const idSet = new Set(evidenceCluster.affectedApplicationIds);
    return applications.filter((app) => idSet.has(app.id));
  }, [applications, evidenceCluster]);

  const resetFilters = () => {
    setSchemeFilter("All schemes");
    setInstituteFilter("All institutes");
    setReasonFilter("All reasons");
    setDateRange("all");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Root-Cause Intelligence
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Dynamic clustering of recurring return events with deduplicated affected application
            counts and verifiable supporting evidence.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700">
            Clusters: <strong>{isApiDataUnavailable ? "—" : filteredClusters.length}</strong>
          </span>
          <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 font-semibold text-blue-800">
            Distinct affected apps:{" "}
            <strong>{isApiDataUnavailable ? "—" : totalDistinctAffectedAllClusters}</strong>
          </span>
          <span className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 font-semibold text-orange-800">
            Return events:{" "}
            <strong>{isApiDataUnavailable ? "—" : totalReturnEventsAllClusters}</strong>
          </span>
        </div>
      </div>

      {/* Filters + Provisional Threshold Config */}
      <Card className="p-4 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={schemeFilter}
            onChange={(e) => setSchemeFilter(e.target.value)}
            className="control w-full"
            aria-label="Filter clusters by scheme"
          >
            <option>All schemes</option>
            {SUPPORTED_SCHEMES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>

          <select
            value={instituteFilter}
            onChange={(e) => setInstituteFilter(e.target.value)}
            className="control w-full"
            aria-label="Filter clusters by institute"
          >
            <option>All institutes</option>
            {instituteOptions.map((inst) => (
              <option key={inst}>{inst}</option>
            ))}
          </select>

          <select
            value={reasonFilter}
            onChange={(e) => setReasonFilter(e.target.value)}
            className="control w-full"
            aria-label="Filter clusters by return reason"
          >
            <option>All reasons</option>
            {RETURN_REASON_CATALOG.map((r) => (
              <option key={r.code} value={r.code}>
                {r.code}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
            className="control w-full"
            aria-label="Filter clusters by period"
          >
            <option value="all">All recorded periods</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>

          <button onClick={resetFilters} className="secondary-button justify-center">
            <RotateCcw size={14} /> Clear filters
          </button>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 lg:flex-row lg:items-center">
          <div className="flex items-start gap-2 text-xs text-slate-600">
            <SlidersHorizontal size={15} className="mt-0.5 shrink-0 text-blue-600" />
            <div>
              <p className="font-bold text-slate-800">
                Recurrence Thresholds (Provisional Demo Configuration)
              </p>
              <p className="text-[11px] text-slate-500">
                Observed patterns flag operational correlation for review and do not establish
                verified causation.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <span>Min distinct apps:</span>
              <select
                value={recurrenceConfig.minDistinctApplications}
                onChange={(e) =>
                  setRecurrenceConfig((prev) => ({
                    ...prev,
                    minDistinctApplications: Number(e.target.value),
                  }))
                }
                className="control h-8 min-w-[66px] py-0"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <span>Min return events:</span>
              <select
                value={recurrenceConfig.minReturnEvents}
                onChange={(e) =>
                  setRecurrenceConfig((prev) => ({
                    ...prev,
                    minReturnEvents: Number(e.target.value),
                  }))
                }
                className="control h-8 min-w-[66px] py-0"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex cursor-pointer items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={recurrenceConfig.groupByStage}
                onChange={(e) =>
                  setRecurrenceConfig((prev) => ({
                    ...prev,
                    groupByStage: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>Group by processing stage</span>
            </label>
          </div>
        </div>
      </Card>

      {isApiDataUnavailable ? (
        <Card>
          <EmptyState
            icon={FileSearch}
            title="Backend data unavailable"
            description="Root-cause clusters could not be computed because the backend request failed. Retry refresh or switch to Demo Mode."
            action={
              <>
                <button onClick={() => void refresh()} className="secondary-button">
                  Retry
                </button>
                <button onClick={() => switchDataMode("demo")} className="primary-button">
                  Switch to Demo Mode
                </button>
              </>
            }
          />
        </Card>
      ) : filteredClusters.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileSearch}
            title="No recurring issues match current criteria"
            description={
              applications.length === 0
                ? "The operational dataset is empty. Load Demo Data or connect a backend API to analyze return clusters."
                : "No return groups met the configured recurrence thresholds and active filters."
            }
            action={
              applications.length === 0 && dataMode === "demo" ? (
                <button onClick={() => void loadDemoData()} className="primary-button">
                  <Database size={14} /> Load Demo Data
                </button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {filteredClusters.map((cluster) => (
            <Card key={cluster.id} className="flex flex-col justify-between p-5 sm:p-6">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-flex rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700">
                      {cluster.reasonCode}
                    </span>
                    <h2 className="mt-2 text-base font-bold text-slate-950">
                      {cluster.issueTitle}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-slate-600">
                      {cluster.institute ?? `${cluster.scheme} · Direct / No Institute`}
                      {cluster.stage ? ` · ${cluster.stage}` : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white">
                      {cluster.affectedApplicationIds.length} distinct apps
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                      {cluster.returnEventCount} return event(s)
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] font-medium text-slate-400">
                  Observed period: {formatShortDate(cluster.periodStart)} –{" "}
                  {formatShortDate(cluster.periodEnd)} · Scheme: {cluster.scheme}
                </p>

                <div className="mt-4 space-y-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      Observed evidence (factual counts)
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-700">
                      {cluster.observedEvidence}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-800">
                      <Info size={12} /> Suggested investigation (non-causal)
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-700">
                      {cluster.suggestedInvestigation}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500">
                    Supporting records:
                  </span>
                  {cluster.affectedApplicationIds.map((appId) => (
                    <button
                      key={appId}
                      onClick={() => openCase(appId)}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] font-bold text-blue-700 hover:border-blue-300 hover:bg-blue-50"
                    >
                      {appId}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  onClick={() => setEvidenceCluster(cluster)}
                  className="primary-button"
                >
                  <FileSearch size={14} /> View Evidence
                </button>
                <button
                  onClick={() => openNoticeForCluster(cluster.id)}
                  className="secondary-button"
                >
                  <Building2 size={14} /> Draft Notice <ChevronRight size={14} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Evidence Inspection Modal */}
      {evidenceCluster && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="evidence-modal-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEvidenceCluster(null);
          }}
        >
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
              <div>
                <span className="font-mono text-[11px] font-bold text-blue-700">
                  {evidenceCluster.reasonCode}
                </span>
                <h2 id="evidence-modal-title" className="mt-1 text-lg font-bold text-slate-950">
                  Supporting Evidence: {evidenceCluster.issueTitle}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {evidenceCluster.affectedApplicationIds.length} distinct applications ·{" "}
                  {evidenceCluster.returnEventCount} return events (repeated returns counted
                  in event total without duplicating applications)
                </p>
              </div>
              <button
                onClick={() => setEvidenceCluster(null)}
                className="icon-button"
                aria-label="Close evidence view"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
              {evidenceApps.map((app) => {
                const matchingReturns = app.returnEvents.filter(
                  (ev) => ev.reasonCode === evidenceCluster.reasonCode,
                );
                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-slate-200 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold text-blue-700">{app.id}</span>
                        <span className="mx-2 text-slate-300">·</span>
                        <span className="font-bold text-slate-900">{app.applicantName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={app.status} />
                        <button
                          onClick={() => {
                            setEvidenceCluster(null);
                            openCase(app.id);
                          }}
                          className="view-button"
                        >
                          View Case <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2.5">
                      {matchingReturns.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600"
                        >
                          <span>
                            Return event <strong>{ev.id}</strong> at {ev.stage}
                            {ev.notes ? ` — "${ev.notes}"` : ""}
                          </span>
                          <span className="text-slate-400">
                            {formatDateTime(ev.timestamp)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
              <button
                onClick={() => setEvidenceCluster(null)}
                className="secondary-button"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const id = evidenceCluster.id;
                  setEvidenceCluster(null);
                  openNoticeForCluster(id);
                }}
                className="primary-button"
              >
                Draft Notice for Cluster
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
