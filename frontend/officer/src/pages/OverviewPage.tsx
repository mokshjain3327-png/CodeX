import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock3,
  Database,
  FileSearch,
  Files,
  RefreshCw,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { SUPPORTED_SCHEMES } from "@/config/appConfig";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, ChartTooltip, EmptyState, StatusBadge } from "@/components/ui";
import {
  computeDashboardKPIs,
  computeMutuallyExclusiveStatusDistribution,
  computeProcessingTrend,
  computeRootCauseBarSummary,
  computeRootCauseClusters,
  getStageWaitingDays,
  isApplicationDelayed,
} from "@/utils/analytics";
import { formatShortDate, isWithinDateRange, type DateRangePreset } from "@/utils/date";

export function OverviewPage() {
  const {
    applications,
    recurrenceConfig,
    loadState,
    dataMode,
    isApiDataUnavailable,
    refresh,
    loadDemoData,
    switchDataMode,
    navigateTo,
    openCase,
  } = useOfficerWorkspace();

  const [schemeFilter, setSchemeFilter] = useState<string>("All schemes");
  const [dateRange, setDateRange] = useState<DateRangePreset>("30d");

  const filteredApps = useMemo(
    () =>
      applications.filter((app) => {
        const matchesScheme =
          schemeFilter === "All schemes" || app.scheme === schemeFilter;
        const matchesDate = isWithinDateRange(app.submittedAt, dateRange);
        return matchesScheme && matchesDate;
      }),
    [applications, schemeFilter, dateRange],
  );

  const kpisSummary = useMemo(() => computeDashboardKPIs(filteredApps), [filteredApps]);
  const statusData = useMemo(
    () => computeMutuallyExclusiveStatusDistribution(filteredApps),
    [filteredApps],
  );
  const processTrend = useMemo(() => computeProcessingTrend(filteredApps), [filteredApps]);
  const rootCauseBars = useMemo(
    () => computeRootCauseBarSummary(filteredApps, dateRange),
    [filteredApps, dateRange],
  );
  const clusters = useMemo(
    () =>
      computeRootCauseClusters(filteredApps, recurrenceConfig, {
        scheme: schemeFilter,
        dateRange,
      }),
    [filteredApps, recurrenceConfig, schemeFilter, dateRange],
  );

  const recentApps = useMemo(
    () =>
      [...filteredApps]
        .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))
        .slice(0, 5),
    [filteredApps],
  );

  const dateLabel =
    dateRange === "7d"
      ? "Last 7 days"
      : dateRange === "30d"
        ? "Last 30 days"
        : dateRange === "90d"
          ? "Last 90 days"
          : "All recorded dates";

  const kpiCards = [
    {
      label: "Total Applications",
      value: kpisSummary.total,
      note:
        kpisSummary.total === 0
          ? "No records in active view"
          : `${kpisSummary.verified} verified · ${kpisSummary.completed} completed`,
      icon: Files,
      iconStyle: "bg-blue-50 text-blue-600",
      preset: { scheme: schemeFilter, dateRange, status: "All statuses", delayedOnly: false },
    },
    {
      label: "Pending Verification",
      value: kpisSummary.pending,
      note:
        kpisSummary.total === 0
          ? "0 pending cases"
          : `${Math.round((kpisSummary.pending / kpisSummary.total) * 100)}% of applications in view`,
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-600",
      preset: { scheme: schemeFilter, dateRange, status: "Pending", delayedOnly: false },
    },
    {
      label: "Returned Applications",
      value: kpisSummary.returned,
      note:
        kpisSummary.total === 0
          ? "0 returned cases"
          : `${Math.round((kpisSummary.returned / kpisSummary.total) * 100)}% awaiting correction`,
      icon: RotateCcw,
      iconStyle: "bg-orange-50 text-orange-600",
      preset: { scheme: schemeFilter, dateRange, status: "Returned", delayedOnly: false },
    },
    {
      label: "Delayed Applications",
      value: kpisSummary.delayed,
      note: "Exceeding stage SLA (may overlap Pending/Returned)",
      icon: TriangleAlert,
      iconStyle: "bg-red-50 text-red-600",
      preset: { scheme: schemeFilter, dateRange, status: "All statuses", delayedOnly: true },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            District Welfare Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Operational queue summary, SLA monitoring, and return cluster intelligence for{" "}
            {dateLabel.toLowerCase()}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={schemeFilter}
            onChange={(event) => setSchemeFilter(event.target.value)}
            className="control min-w-[180px] flex-1 sm:flex-none"
            aria-label="Filter dashboard by scheme"
          >
            <option>All schemes</option>
            {SUPPORTED_SCHEMES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>

          <label className="relative flex-1 sm:flex-none">
            <CalendarDays
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <select
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as DateRangePreset)}
              className="control w-full pl-9"
              aria-label="Filter dashboard by date range"
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All dates</option>
            </select>
          </label>

          <button
            onClick={() => void refresh()}
            disabled={loadState === "loading"}
            className="secondary-button"
          >
            <RefreshCw size={14} className={loadState === "loading" ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map(({ label, value, note, icon: Icon, iconStyle, preset }) => (
          <button
            key={label}
            type="button"
            disabled={isApiDataUnavailable}
            onClick={() => navigateTo("Applications", preset)}
            className="panel group relative overflow-hidden p-4 text-left transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-75 disabled:hover:translate-y-0 sm:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-500">{label}</p>
                <p className="mt-2.5 text-[28px] font-bold tracking-tight text-slate-950">
                  {isApiDataUnavailable ? "—" : value}
                </p>
              </div>
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${iconStyle}`}>
                <Icon size={19} strokeWidth={2} />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="truncate">
                {isApiDataUnavailable ? "Backend data unavailable" : note}
              </span>
              <ChevronRight
                size={14}
                className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600"
              />
            </div>
          </button>
        ))}
      </div>

      {isApiDataUnavailable ? (
        <Card className="p-6">
          <EmptyState
            icon={TriangleAlert}
            title="Backend data unavailable — statistics withheld"
            description="The officer backend request failed before a verified snapshot could be retrieved. Zero statistics are intentionally withheld to avoid misrepresenting an API outage as zero applications."
            action={
              <>
                <button onClick={() => void refresh()} className="secondary-button">
                  <RefreshCw size={14} /> Retry API Refresh
                </button>
                <button onClick={() => switchDataMode("demo")} className="primary-button">
                  Switch to Demo Mode
                </button>
              </>
            }
          />
        </Card>
      ) : (
        <>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Card className="min-w-0 p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="section-title">Application processing trend</h2>
              <p className="section-subtitle">
                Derived from actual submission and decision timestamps in view
              </p>
            </div>
            {processTrend.length > 0 && (
              <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-600" /> Received
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Processed events
                </span>
              </div>
            )}
          </div>

          {processTrend.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No processing activity to chart"
              description={
                dataMode === "demo"
                  ? "Load the synthetic demo dataset or connect an API backend to visualize daily received and processed application events."
                  : "No application events were returned for the selected scheme and date range."
              }
              action={
                dataMode === "demo" && applications.length === 0 ? (
                  <button onClick={() => void loadDemoData()} className="primary-button">
                    <Database size={14} /> Load Demo Data
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={processTrend} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid stroke="#e9eef6" strokeDasharray="4 4" vertical={false} />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="received"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="processed"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <div>
            <h2 className="section-title">Status distribution</h2>
            <p className="section-subtitle">
              Mutually exclusive lifecycle statuses (excludes overlapping Delayed flag)
            </p>
          </div>

          {kpisSummary.total === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No status distribution available"
              description="All status counts are 0 for the current filter scope."
            />
          ) : (
            <div className="mt-3 flex flex-col items-center gap-3 sm:flex-row xl:flex-col 2xl:flex-row">
              <div className="relative h-[190px] w-[200px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      dataKey="value"
                      innerRadius={60}
                      outerRadius={78}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {statusData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <span className="text-2xl font-bold text-slate-950">{kpisSummary.total}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    Total
                  </span>
                </div>
              </div>
              <div className="grid w-full grid-cols-2 gap-x-4 gap-y-3">
                {statusData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <div>
                      <p className="text-[10px] font-medium text-slate-400">{item.name}</p>
                      <p className="text-sm font-bold text-slate-800">{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="section-title">Root-cause summary</h2>
              <p className="section-subtitle">
                Distinct affected applications grouped by observed return reason
              </p>
            </div>
            <button
              onClick={() => navigateTo("Root Cause Analysis")}
              className="text-button"
            >
              Full analysis <ChevronRight size={14} />
            </button>
          </div>

          {rootCauseBars.length === 0 ? (
            <EmptyState
              icon={FileSearch}
              title="No return reasons recorded"
              description="No application return events exist in the selected scheme and date window."
            />
          ) : (
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rootCauseBars}
                  layout="vertical"
                  margin={{ left: 6, right: 18, top: 4, bottom: 0 }}
                >
                  <CartesianGrid stroke="#edf1f7" strokeDasharray="4 4" horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="reasonCode"
                    width={145}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }}
                  />
                  <Tooltip cursor={{ fill: "#f8fafc" }} content={<ChartTooltip />} />
                  <Bar
                    dataKey="affectedApplications"
                    name="Distinct applications"
                    radius={[0, 6, 6, 0]}
                    barSize={16}
                  >
                    {rootCauseBars.map((entry) => (
                      <Cell key={entry.reasonCode} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="section-title">Recurring issue clusters</h2>
                <p className="section-subtitle">
                  Observed groups meeting configured recurrence thresholds
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                {clusters.length} active
              </span>
            </div>
          </div>

          {clusters.length === 0 ? (
            <EmptyState
              icon={TriangleAlert}
              title="No recurring issues detected"
              description="No return patterns currently meet the configured recurrence thresholds for this filter scope."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {clusters.slice(0, 3).map((cluster, idx) => (
                <div
                  key={cluster.id}
                  className={`p-5 ${idx === 0 ? "bg-gradient-to-r from-blue-50/80 to-white" : ""}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900">{cluster.issueTitle}</p>
                      <p className="mt-0.5 text-xs font-medium text-slate-600">
                        {cluster.institute ?? `${cluster.scheme} · Direct / No Institute`}
                      </p>
                    </div>
                    <span className="rounded-md bg-blue-600 px-2 py-1 text-[10px] font-bold text-white">
                      {cluster.affectedApplicationIds.length} apps · {cluster.returnEventCount} events
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    {cluster.observedEvidence}
                  </p>
                </div>
              ))}
              <div className="flex justify-end px-5 py-3.5">
                <button
                  onClick={() => navigateTo("Root Cause Analysis")}
                  className="text-button"
                >
                  Inspect evidence & clusters <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h2 className="section-title">Recent applications</h2>
            <p className="section-subtitle">
              Most recently submitted applications in the current view
            </p>
          </div>
          <button
            onClick={() => navigateTo("Applications")}
            className="text-button"
          >
            View all applications ({applications.length}) <ChevronRight size={14} />
          </button>
        </div>

        {recentApps.length === 0 ? (
          <EmptyState
            icon={Files}
            title="No applications loaded"
            description="Applications matching the selected filter will appear here once loaded from the backend or Demo Mode fixtures."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                  {[
                    "Application ID",
                    "Applicant",
                    "Scheme",
                    "Institute",
                    "Stage",
                    "Submitted",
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
                {recentApps.map((app) => {
                  const delayed = isApplicationDelayed(app);
                  const waitDays = getStageWaitingDays(app);
                  return (
                    <tr key={app.id} className="transition-colors hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 pl-6 font-mono text-[11px] font-semibold text-blue-700">
                        {app.id}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-800">
                        {app.applicantName}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{app.scheme}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {app.institute ?? "Not applicable (Direct)"}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {app.stage} ({waitDays}d)
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {formatShortDate(app.submittedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={app.status} />
                          {delayed && (
                            <span className="rounded bg-red-50 px-1.5 py-0.5 text-[9px] font-bold uppercase text-red-600">
                              Delayed
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 pr-6 text-right">
                        <button onClick={() => openCase(app.id)} className="view-button">
                          View Case <ChevronRight size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
        </>
      )}
    </div>
  );
}
