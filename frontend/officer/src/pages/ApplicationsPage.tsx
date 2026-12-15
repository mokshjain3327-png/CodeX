import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  FileSearch,
  Files,
  RotateCcw,
  Search,
  TriangleAlert,
} from "lucide-react";
import { PROCESSING_STAGES, SUPPORTED_SCHEMES } from "@/config/appConfig";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, EmptyState, StatusBadge } from "@/components/ui";
import {
  getStageWaitingDays,
  isApplicationDelayed,
} from "@/utils/analytics";
import { formatShortDate, isWithinDateRange, type DateRangePreset } from "@/utils/date";

export function ApplicationsPage() {
  const {
    applications,
    dataMode,
    isApiDataUnavailable,
    refresh,
    switchDataMode,
    loadDemoData,
    openCase,
    filterPreset,
    clearFilterPreset,
    summary,
  } = useOfficerWorkspace();

  const [search, setSearch] = useState("");
  const [schemeFilter, setSchemeFilter] = useState("All schemes");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [instituteFilter, setInstituteFilter] = useState("All institutes");
  const [stageFilter, setStageFilter] = useState("All stages");
  const [dateRange, setDateRange] = useState<DateRangePreset>("all");
  const [delayedOnly, setDelayedOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<
    "pending-oldest" | "waiting-desc" | "submitted-oldest" | "submitted-newest"
  >("pending-oldest");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  // Apply drill-down filter preset from Overview KPI cards
  useEffect(() => {
    if (!filterPreset) return;
    if (filterPreset.scheme !== undefined) setSchemeFilter(filterPreset.scheme);
    if (filterPreset.status !== undefined) setStatusFilter(filterPreset.status);
    if (filterPreset.institute !== undefined) setInstituteFilter(filterPreset.institute);
    if (filterPreset.stage !== undefined) setStageFilter(filterPreset.stage);
    if (filterPreset.dateRange !== undefined) {
      setDateRange(filterPreset.dateRange as DateRangePreset);
    }
    if (filterPreset.delayedOnly !== undefined) setDelayedOnly(filterPreset.delayedOnly);
    if (filterPreset.search !== undefined) setSearch(filterPreset.search);
    setPage(1);
    clearFilterPreset();
  }, [filterPreset, clearFilterPreset]);

  const availableInstitutes = useMemo(
    () =>
      Array.from(
        new Set(
          applications
            .map((app) => app.institute)
            .filter((inst): inst is string => Boolean(inst)),
        ),
      ).sort(),
    [applications],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return applications
      .filter((app) => {
        const matchesSearch =
          !query ||
          app.applicantName.toLowerCase().includes(query) ||
          app.id.toLowerCase().includes(query);
        if (!matchesSearch) return false;

        if (schemeFilter !== "All schemes" && app.scheme !== schemeFilter) return false;
        if (statusFilter !== "All statuses" && app.status !== statusFilter) return false;
        if (instituteFilter === "__NONE__" && app.institute !== null) return false;
        if (
          instituteFilter !== "All institutes" &&
          instituteFilter !== "__NONE__" &&
          app.institute !== instituteFilter
        ) {
          return false;
        }
        if (stageFilter !== "All stages" && app.stage !== stageFilter) return false;
        if (!isWithinDateRange(app.submittedAt, dateRange)) return false;
        if (delayedOnly && !isApplicationDelayed(app)) return false;

        return true;
      })
      .sort((a, b) => {
        const aWait = getStageWaitingDays(a);
        const bWait = getStageWaitingDays(b);

        if (sortOrder === "pending-oldest") {
          if (a.status === "Pending" && b.status !== "Pending") return -1;
          if (a.status !== "Pending" && b.status === "Pending") return 1;
          if (a.status === "Pending" && b.status === "Pending") return bWait - aWait;
          return Date.parse(b.submittedAt) - Date.parse(a.submittedAt);
        }
        if (sortOrder === "waiting-desc") {
          return bWait - aWait;
        }
        if (sortOrder === "submitted-oldest") {
          return Date.parse(a.submittedAt) - Date.parse(b.submittedAt);
        }
        return Date.parse(b.submittedAt) - Date.parse(a.submittedAt);
      });
  }, [
    applications,
    search,
    schemeFilter,
    statusFilter,
    instituteFilter,
    stageFilter,
    dateRange,
    delayedOnly,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const startResult = filtered.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endResult = Math.min(currentPage * pageSize, filtered.length);

  const resetAllFilters = () => {
    setSearch("");
    setSchemeFilter("All schemes");
    setStatusFilter("All statuses");
    setInstituteFilter("All institutes");
    setStageFilter("All stages");
    setDateRange("all");
    setDelayedOnly(false);
    setSortOrder("pending-oldest");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Application Queue
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, and review welfare scheme applications across processing stages.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700">
            Total: <strong>{isApiDataUnavailable ? "—" : summary.total}</strong>
          </span>
          <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 font-semibold text-amber-800">
            Pending: <strong>{isApiDataUnavailable ? "—" : summary.pending}</strong>
          </span>
          <span className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700">
            Delayed: <strong>{isApiDataUnavailable ? "—" : summary.delayed}</strong>
          </span>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 p-4 sm:p-6">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <h2 className="section-title">Consolidated queue</h2>
              <p className="section-subtitle">
                Default sort prioritizes oldest pending applications by stage waiting duration
              </p>
            </div>
            <label className="relative w-full lg:w-80">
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
                placeholder="Search applicant name or Application ID"
                className="control w-full pl-9"
                aria-label="Search by applicant name or application ID"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <select
              value={schemeFilter}
              onChange={(e) => {
                setSchemeFilter(e.target.value);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by scheme"
            >
              <option>All schemes</option>
              {SUPPORTED_SCHEMES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by status"
            >
              <option>All statuses</option>
              <option>Pending</option>
              <option>Verified</option>
              <option>Returned</option>
              <option>Completed</option>
              <option>Delayed</option>
            </select>

            <select
              value={instituteFilter}
              onChange={(e) => {
                setInstituteFilter(e.target.value);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by institute"
            >
              <option>All institutes</option>
              <option value="__NONE__">Not applicable (PM-KISAN / Direct)</option>
              {availableInstitutes.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>

            <select
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by processing stage"
            >
              <option>All stages</option>
              {PROCESSING_STAGES.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>

            <select
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as DateRangePreset);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Filter by submission date range"
            >
              <option value="all">All submission dates</option>
              <option value="7d">Submitted in last 7 days</option>
              <option value="30d">Submitted in last 30 days</option>
              <option value="90d">Submitted in last 90 days</option>
            </select>

            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value as typeof sortOrder);
                setPage(1);
              }}
              className="control w-full"
              aria-label="Sort applications"
            >
              <option value="pending-oldest">Oldest pending first</option>
              <option value="waiting-desc">Stage waiting: longest first</option>
              <option value="submitted-oldest">Submission: oldest first</option>
              <option value="submitted-newest">Submission: newest first</option>
            </select>

            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[11px] border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={delayedOnly}
                onChange={(e) => {
                  setDelayedOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <span>Delayed applications only</span>
            </label>

            <button
              type="button"
              onClick={resetAllFilters}
              className="secondary-button justify-center"
            >
              <RotateCcw size={14} /> Clear filters
            </button>
          </div>
        </div>

        {isApiDataUnavailable ? (
          <EmptyState
            icon={TriangleAlert}
            title="Backend data unavailable"
            description="The application queue could not be loaded because the backend request failed. Retry refresh or switch to Demo Mode."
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
        ) : applications.length === 0 ? (
          <EmptyState
            icon={Files}
            title="Application queue is empty"
            description={
              dataMode === "demo"
                ? "No synthetic records are currently loaded. Use Load Demo Data to populate test applications."
                : "No applications were returned by the backend."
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
            icon={FileSearch}
            title="No matching applications"
            description="No records match the active search and filter criteria. Clear filters to view the full queue."
            action={
              <button onClick={resetAllFilters} className="secondary-button">
                <RotateCcw size={14} /> Clear all filters
              </button>
            }
          />
        ) : (
          <>
            {/* Mobile / small tablet card layout */}
            <div className="divide-y divide-slate-100 md:hidden">
              {visibleRows.map((app) => {
                const delayed = isApplicationDelayed(app);
                const waitDays = getStageWaitingDays(app);
                return (
                  <div
                    key={app.id}
                    className={`space-y-3 p-4 ${delayed ? "bg-red-50/35" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {delayed && (
                            <TriangleAlert size={14} className="shrink-0 text-red-500" />
                          )}
                          <span className="font-mono text-xs font-bold text-blue-700">
                            {app.id}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-bold text-slate-900">
                          {app.applicantName}
                        </p>
                        <p className="text-xs text-slate-500">{app.scheme}</p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          Stage
                        </span>
                        <p className="font-medium text-slate-800">{app.stage}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          Stage wait
                        </span>
                        <p className={`font-bold ${delayed ? "text-red-600" : "text-slate-800"}`}>
                          {waitDays} days {delayed ? "(Delayed)" : ""}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          Submitted
                        </span>
                        <p>{formatShortDate(app.submittedAt)}</p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase text-slate-400">
                          Institute
                        </span>
                        <p className="truncate">
                          {app.institute ?? "Not applicable"}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => openCase(app.id)}
                      className="view-button min-h-[40px] w-full justify-center"
                    >
                      View Case <ChevronRight size={14} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Desktop / tablet table layout */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[1040px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                    {[
                      "Application ID",
                      "Applicant",
                      "Scheme",
                      "Institute",
                      "Submitted",
                      "Current stage",
                      "Stage wait",
                      "Status",
                      "",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 first:pl-6 last:pr-6"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleRows.map((app) => {
                    const delayed = isApplicationDelayed(app);
                    const waitDays = getStageWaitingDays(app);
                    return (
                      <tr
                        key={app.id}
                        className={`transition-colors ${
                          delayed
                            ? "bg-red-50/35 hover:bg-red-50/60"
                            : "hover:bg-blue-50/30"
                        }`}
                      >
                        <td className="px-4 py-3.5 pl-6">
                          <div className="flex items-center gap-2">
                            {delayed && (
                              <span title="Exceeds stage SLA threshold">
                                <TriangleAlert size={14} className="shrink-0 text-red-500" />
                              </span>
                            )}
                            <span className="font-mono text-[11px] font-semibold text-blue-700">
                              {app.id}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                              {app.initials}
                            </div>
                            <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
                              {app.applicantName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">{app.scheme}</td>
                        <td className="max-w-[200px] px-4 py-3.5 text-xs text-slate-500">
                          {app.institute ?? (
                            <span className="italic text-slate-400">
                              Not applicable (Direct)
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatShortDate(app.submittedAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">
                            {app.stage}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span
                            className={`text-xs font-bold ${
                              delayed ? "text-red-600" : "text-slate-700"
                            }`}
                          >
                            {waitDays} days
                          </span>
                          {delayed && (
                            <p className="text-[9px] font-bold uppercase text-red-500">
                              Delayed
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-3.5 pr-6 text-right">
                          <button
                            onClick={() => openCase(app.id)}
                            className="view-button"
                          >
                            View Case <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{startResult}–{endResult}</strong> of{" "}
              <strong className="text-slate-800">{filtered.length}</strong> results
            </span>
            <label className="flex items-center gap-2">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="control h-8 min-w-[70px] py-0 text-xs"
                aria-label="Rows per page"
              >
                {[5, 10, 20, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="pagination-button"
              aria-label="Previous page"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1)
              .filter(
                (n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1,
              )
              .map((n, index, list) => (
                <span key={n} className="contents">
                  {index > 0 && n - list[index - 1] > 1 && (
                    <span className="px-1 text-xs text-slate-400">…</span>
                  )}
                  <button
                    onClick={() => setPage(n)}
                    className={`pagination-button ${
                      currentPage === n ? "pagination-button-active" : ""
                    }`}
                  >
                    {n}
                  </button>
                </span>
              ))}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="pagination-button"
              aria-label="Next page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}
