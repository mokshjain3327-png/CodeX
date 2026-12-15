import {
  ChevronRight,
  Clock3,
  Database,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { PROVISIONAL_STAGE_SLA_DAYS } from "@/config/appConfig";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, EmptyState, StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/utils/date";

export function EscalationsPage() {
  const {
    escalations,
    applications,
    dataMode,
    isApiDataUnavailable,
    refresh,
    switchDataMode,
    loadDemoData,
    openCase,
  } = useOfficerWorkspace();

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Escalation Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Unresolved applications exceeding their configured stage-entry SLA thresholds.
            Completed and verified cases are excluded; records are never auto-mutated.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-800">
          <TriangleAlert size={15} className="text-red-600" />
          <span>
            <strong>{isApiDataUnavailable ? "—" : escalations.length}</strong> unresolved escalation
            {escalations.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Provisional SLA Threshold Reference */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <Clock3 size={15} className="text-blue-600" />
            <span>
              Stage SLA Thresholds (Calculated from stage-entry timestamp ·{" "}
              {dataMode === "api"
                ? "Backend escalation thresholds preferred"
                : "Provisional demo configuration"}
              )
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck size={13} className="text-emerald-600" /> Completed & Verified
            applications excluded
          </span>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(PROVISIONAL_STAGE_SLA_DAYS).map(([stage, days]) => (
            <div
              key={stage}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            >
              <span className="font-medium text-slate-700">{stage}</span>
              <span className="font-bold text-slate-900">{days} days</span>
            </div>
          ))}
        </div>
      </Card>

      {isApiDataUnavailable ? (
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="Backend data unavailable"
            description="Escalation status could not be evaluated because the backend request failed. Retry refresh or switch to Demo Mode."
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
      ) : escalations.length === 0 ? (
        <Card>
          <EmptyState
            icon={TriangleAlert}
            title="No delayed applications requiring escalation"
            description={
              applications.length === 0
                ? "The operational dataset is empty. Load Demo Data or connect a backend to monitor SLA escalations."
                : "All unresolved applications are currently within their configured processing-stage thresholds."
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
        <div className="space-y-4">
          {escalations.map((item) => (
            <Card key={item.applicationId} className="p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-700">
                      {item.applicationId}
                    </span>
                    <StatusBadge status={item.status} />
                    <span className="rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-bold uppercase text-red-700 ring-1 ring-inset ring-red-200">
                      +{item.overdueDays} day{item.overdueDays === 1 ? "" : "s"} overdue
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-slate-950">
                    {item.applicantName} ·{" "}
                    <span className="font-medium text-slate-600">{item.scheme}</span>
                  </h2>

                  <p className="text-xs text-slate-600">{item.reasonForEscalation}</p>

                  <div className="grid gap-3 pt-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Current Stage
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {item.currentStage}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Stage Entry
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {formatDateTime(item.stageEnteredAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Waiting / Threshold
                      </p>
                      <p className="mt-0.5 font-bold text-red-600">
                        {item.waitingDays}d / {item.thresholdDays}d
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Institute
                      </p>
                      <p className="mt-0.5 font-semibold text-slate-800">
                        {item.institute ?? "Not applicable (Direct)"}
                      </p>
                    </div>
                  </div>

                  {item.recentHistory.length > 0 && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                      <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        Recent stage & case history
                      </p>
                      <ul className="space-y-1 text-[11px] text-slate-600">
                        {item.recentHistory.map((h) => (
                          <li key={h.id} className="flex flex-wrap justify-between gap-2">
                            <span>
                              <strong>{h.type}:</strong> {h.summary}
                            </span>
                            <span className="text-slate-400">
                              {formatDateTime(h.timestamp)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="shrink-0">
                  <button
                    onClick={() => openCase(item.applicationId)}
                    className="primary-button w-full justify-center lg:w-auto"
                  >
                    View Case <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
