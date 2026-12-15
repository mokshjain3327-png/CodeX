import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  History,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, EmptyState } from "@/components/ui";
import { formatDateTime, isWithinDateRange, type DateRangePreset } from "@/utils/date";

export function AuditHistoryPage() {
  const {
    auditEvents,
    applications,
    dataMode,
    isApiDataUnavailable,
    refresh,
    switchDataMode,
    loadDemoData,
    openCase,
  } = useOfficerWorkspace();

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All actions");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const appIdSet = useMemo(
    () => new Set(applications.map((app) => app.id)),
    [applications],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditEvents
      .filter((ev) => {
        const matchesQuery =
          !q ||
          ev.eventId.toLowerCase().includes(q) ||
          ev.applicationId.toLowerCase().includes(q) ||
          ev.officerId.toLowerCase().includes(q) ||
          (ev.reasonCode ?? "").toLowerCase().includes(q) ||
          (ev.notes ?? "").toLowerCase().includes(q);
        if (!matchesQuery) return false;
        if (actionFilter !== "All actions" && ev.action !== actionFilter) return false;
        if (!isWithinDateRange(ev.timestamp, dateRange)) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  }, [auditEvents, search, actionFilter, dateRange]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const startResult = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endResult = Math.min(currentPage * pageSize, filtered.length);

  const resetFilters = () => {
    setSearch("");
    setActionFilter("All actions");
    setDateRange("all");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Audit History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Searchable log of officer decisions and simulated notice events.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
          <ShieldCheck size={15} className="text-blue-600" />
          <span>
            {dataMode === "demo"
              ? "Demo Mode: in-memory simulated audit log (not immutable storage)"
              : "API Mode: backend-sourced audit records"}
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 p-4 sm:p-6">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <label className="relative lg:col-span-2">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search Event ID, Application ID, Officer ID, reason or notes"
                className="control w-full pl-9"
              />
            </label>

            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by audit action"
            >
              <option>All actions</option>
              <option value="SIMULATED_ACCEPT">SIMULATED_ACCEPT</option>
              <option value="SIMULATED_RETURN">SIMULATED_RETURN</option>
              <option value="NOTICE_SENT_SIMULATED">NOTICE_SENT_SIMULATED</option>
              <option value="BACKEND_DECISION">BACKEND_DECISION</option>
            </select>

            <div className="flex gap-2">
              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value as DateRangePreset);
                  setPage(1);
                }}
                className="control flex-1"
                aria-label="Filter audit events by date range"
              >
                <option value="all">All dates</option>
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
              </select>
              <button onClick={resetFilters} className="secondary-button">
                <RotateCcw size={14} /> Clear
              </button>
            </div>
          </div>
        </div>

        {isApiDataUnavailable ? (
          <EmptyState
            icon={History}
            title="Backend audit history unavailable"
            description="Audit events could not be loaded because the backend request failed. Retry refresh or switch to Demo Mode."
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
        ) : auditEvents.length === 0 ? (
          <EmptyState
            icon={History}
            title="No audit events recorded"
            description={
              dataMode === "demo"
                ? "Load Demo Data or record a simulated decision in Demo Mode to populate audit events."
                : "No audit events were returned by the backend."
            }
            action={
              dataMode === "demo" ? (
                <button onClick={() => void loadDemoData()} className="primary-button">
                  <Database size={14} /> Load Demo Data
                </button>
              ) : undefined
            }
          />
        ) : visibleRows.length === 0 ? (
          <EmptyState
            icon={History}
            title="No matching audit events"
            description="Adjust your search query or filters to view matching audit entries."
            action={
              <button onClick={resetFilters} className="secondary-button">
                Reset filters
              </button>
            }
          />
        ) : (
          <>
            <div className="divide-y divide-slate-100 md:hidden">
              {visibleRows.map((ev) => (
                <div key={ev.eventId} className="space-y-2 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-slate-800">{ev.eventId}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {ev.action}
                    </span>
                  </div>
                  <p className="text-slate-500">{formatDateTime(ev.timestamp)}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-600">Officer: {ev.officerId}</span>
                    {appIdSet.has(ev.applicationId) ? (
                      <button
                        onClick={() => openCase(ev.applicationId)}
                        className="font-mono font-bold text-blue-600 underline"
                      >
                        {ev.applicationId}
                      </button>
                    ) : (
                      <span className="font-mono text-slate-700">{ev.applicationId}</span>
                    )}
                  </div>
                  {ev.previousStatus && ev.resultingStatus && (
                    <p className="text-slate-700">
                      Status: {ev.previousStatus} → <strong>{ev.resultingStatus}</strong>
                    </p>
                  )}
                  {ev.reasonCode && (
                    <p className="font-mono text-[11px] font-semibold text-orange-700">
                      Reason: {ev.reasonCode}
                    </p>
                  )}
                  {ev.notes && <p className="text-slate-600">{ev.notes}</p>}
                </div>
              ))}
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                    {[
                      "Event ID",
                      "Timestamp",
                      "Officer ID",
                      "Application ID",
                      "Action",
                      "Status Transition",
                      "Reason Code",
                      "Notes",
                    ].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 first:pl-6 last:pr-6"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {visibleRows.map((ev) => (
                    <tr key={ev.eventId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 pl-6 font-mono text-[11px] font-semibold text-slate-700">
                        {ev.eventId}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                        {formatDateTime(ev.timestamp)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600">
                        {ev.officerId}
                      </td>
                      <td className="px-4 py-3.5">
                        {appIdSet.has(ev.applicationId) ? (
                          <button
                            onClick={() => openCase(ev.applicationId)}
                            className="font-mono text-[11px] font-bold text-blue-700 hover:underline"
                          >
                            {ev.applicationId}
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-600">
                            {ev.applicationId}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                          {ev.action}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-700">
                        {ev.previousStatus && ev.resultingStatus
                          ? `${ev.previousStatus} → ${ev.resultingStatus}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-orange-700">
                        {ev.reasonCode ?? "—"}
                      </td>
                      <td className="max-w-[260px] px-4 py-3.5 pr-6 text-slate-600">
                        {ev.notes ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:px-6">
          <p className="text-xs text-slate-500">
            Showing <strong className="text-slate-800">{startResult}–{endResult}</strong> of{" "}
            <strong className="text-slate-800">{filtered.length}</strong> events
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="pagination-button"
              aria-label="Previous audit page"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="px-2 text-xs font-semibold text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="pagination-button"
              aria-label="Next audit page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
