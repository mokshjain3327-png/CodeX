import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock3,
  FileSearch,
  Files,
  Filter,
  History,
  Landmark,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  TriangleAlert,
  RotateCcw,
  X,
} from "lucide-react";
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

type Application = {
  id: string;
  applicant: string;
  initials: string;
  scheme: "Post-Matric SC Scholarship" | "PM-KISAN";
  institute: string;
  date: string;
  dateValue: number;
  stage: "Document Review" | "Institute Verification" | "Eligibility Check" | "Payment Approval";
  waitingDays: number;
  status: "Pending" | "Verified" | "Returned" | "Delayed";
};

const navItems = [
  { label: "Overview", icon: LayoutDashboard, target: "overview" },
  { label: "Applications", icon: Files, target: "applications" },
  { label: "Root Cause Analysis", icon: FileSearch, target: "root-cause" },
  { label: "Escalations", icon: TriangleAlert, target: "recurring-issues" },
  { label: "Institute Notices", icon: Building2, target: "recurring-issues" },
  { label: "Audit History", icon: History, target: "applications" },
];

const processData = [
  { day: "01 Sep", received: 10, processed: 8 },
  { day: "05 Sep", received: 14, processed: 12 },
  { day: "10 Sep", received: 12, processed: 13 },
  { day: "15 Sep", received: 16, processed: 14 },
  { day: "20 Sep", received: 13, processed: 15 },
  { day: "25 Sep", received: 18, processed: 16 },
  { day: "30 Sep", received: 13, processed: 18 },
];

const rootCauseData = [
  { name: "Income certificate", value: 4, fill: "#2563eb" },
  { name: "Bank details", value: 3, fill: "#4f7ff1" },
  { name: "Aadhaar mismatch", value: 2, fill: "#7ea4f7" },
  { name: "Institute verification", value: 2, fill: "#a9c1fb" },
  { name: "Land records", value: 1, fill: "#cfddfd" },
];

const firstNames = [
  "Ananya",
  "Rameshwar",
  "Priyanka",
  "Mohammad",
  "Suraj",
  "Kavita",
  "Deepak",
  "Neha",
  "Vikram",
  "Sushila",
  "Amit",
  "Poonam",
];
const lastNames = [
  "Kumari",
  "Singh",
  "Paswan",
  "Ansari",
  "Kumar",
  "Devi",
  "Yadav",
  "Mishra",
  "Das",
  "Verma",
  "Sinha",
  "Prasad",
];
const scholarshipInstitutes = [
  "S.N. Sinha College, Jehanabad",
  "Govt. Arts College, Patna",
  "R.K. College, Madhubani",
  "Nalanda College, Bihar Sharif",
];
const kisanInstitutes = [
  "District Agri. Office, Gaya",
  "Block Agri. Office, Nalanda",
  "Krishi Bhawan, Patna",
  "Block Agri. Office, Vaishali",
];
const stages: Application["stage"][] = [
  "Document Review",
  "Institute Verification",
  "Eligibility Check",
  "Payment Approval",
];
const statusPattern: Application["status"][] = [
  "Pending",
  "Verified",
  "Verified",
  "Returned",
  "Pending",
  "Verified",
  "Delayed",
  "Verified",
];

const applications: Application[] = Array.from({ length: 96 }, (_, index) => {
  const scheme =
    index < 38 || index % 2 === 0 ? "Post-Matric SC Scholarship" : "PM-KISAN";
  const applicant = `${firstNames[index % firstNames.length]} ${
    lastNames[(index * 5 + Math.floor(index / firstNames.length)) % lastNames.length]
  }`;
  const waitingDays = 2 + ((index * 7) % 43);
  const submitted = new Date(2024, 9, 1 - waitingDays);
  const institute =
    index < 38
      ? "S.N. Sinha College, Jehanabad"
      : scheme === "Post-Matric SC Scholarship"
        ? scholarshipInstitutes[index % scholarshipInstitutes.length]
        : kisanInstitutes[index % kisanInstitutes.length];

  return {
    id: `SSA-2024-${93841 - index}`,
    applicant,
    initials: applicant
      .split(" ")
      .map((name) => name[0])
      .join(""),
    scheme,
    institute,
    date: submitted.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    dateValue: submitted.getTime(),
    stage: stages[index % stages.length],
    waitingDays,
    status: statusPattern[index % statusPattern.length],
  };
});

const statusStyles: Record<Application["status"], string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Returned: "bg-orange-50 text-orange-700 ring-orange-200",
  Delayed: "bg-red-50 text-red-700 ring-red-200",
};

function Card({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`panel ${className}`}>
      {children}
    </section>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-xl">
      {label && <p className="mb-2 text-xs font-semibold text-slate-500">{label}</p>}
      {payload.map((item) => (
        <div key={item.name} className="flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
          <span className="capitalize text-slate-500">{item.name}</span>
          <span className="ml-auto font-bold text-slate-800">{item.value}</span>
        </div>
      ))}
    </div>
  );
}

function Modal({
  application,
  onClose,
}: {
  application: Application;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-6">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-blue-700">
              <ShieldCheck size={12} /> Synthetic demo record
            </div>
            <h2 className="text-xl font-bold text-slate-950">Application case</h2>
            <p className="mt-1 font-mono text-sm text-slate-500">{application.id}</p>
          </div>
          <button onClick={onClose} className="icon-button" aria-label="Close case details">
            <X size={19} />
          </button>
        </div>
        <div className="grid gap-5 p-6 sm:grid-cols-2">
          {[
            ["Applicant", application.applicant],
            ["Current status", application.status],
            ["Scheme", application.scheme],
            ["Submitted", application.date],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
              <p className="mt-1.5 text-sm font-semibold leading-5 text-slate-800">{value}</p>
            </div>
          ))}
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Institute</p>
            <p className="mt-1.5 text-sm font-semibold text-slate-800">{application.institute}</p>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:col-span-2">
            <div className="flex gap-3">
              <Sparkles className="mt-0.5 text-blue-600" size={18} />
              <div>
                <p className="text-sm font-bold text-slate-900">Officer intelligence summary</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  Automated checks are complete. Review the attached certificate fields before
                  taking action. No live citizen data is used in this demo.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
          <button onClick={onClose} className="secondary-button">
            Close
          </button>
          <button onClick={onClose} className="primary-button">
            Open case workspace <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

function ApplicationsPage({
  data,
  search,
  setSearch,
  onViewCase,
}: {
  data: Application[];
  search: string;
  setSearch: (value: string) => void;
  onViewCase: (application: Application) => void;
}) {
  const [schemeFilter, setSchemeFilter] = useState("All schemes");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [instituteFilter, setInstituteFilter] = useState("All institutes");
  const [stageFilter, setStageFilter] = useState("All stages");
  const [sortOrder, setSortOrder] = useState("pending-oldest");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const institutes = useMemo(
    () => Array.from(new Set(data.map((application) => application.institute))).sort(),
    [data],
  );

  const summary = useMemo(
    () => ({
      total: data.length,
      pending: data.filter((application) => application.status === "Pending").length,
      returned: data.filter((application) => application.status === "Returned").length,
      delayed: data.filter((application) => application.status === "Delayed").length,
    }),
    [data],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data
      .filter((application) => {
        const matchesSearch =
          !query ||
          application.applicant.toLowerCase().includes(query) ||
          application.id.toLowerCase().includes(query);
        return (
          matchesSearch &&
          (schemeFilter === "All schemes" || application.scheme === schemeFilter) &&
          (statusFilter === "All statuses" || application.status === statusFilter) &&
          (instituteFilter === "All institutes" || application.institute === instituteFilter) &&
          (stageFilter === "All stages" || application.stage === stageFilter)
        );
      })
      .sort((a, b) => {
        if (sortOrder === "pending-oldest") {
          if (a.status === "Pending" && b.status !== "Pending") return -1;
          if (a.status !== "Pending" && b.status === "Pending") return 1;
          if (a.status === "Pending" && b.status === "Pending") return b.waitingDays - a.waitingDays;
          return b.dateValue - a.dateValue;
        }
        if (sortOrder === "oldest") return a.dateValue - b.dateValue;
        if (sortOrder === "waiting") return b.waitingDays - a.waitingDays;
        return b.dateValue - a.dateValue;
      });
  }, [data, search, schemeFilter, statusFilter, instituteFilter, stageFilter, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const startResult = filtered.length ? (currentPage - 1) * pageSize + 1 : 0;
  const endResult = Math.min(currentPage * pageSize, filtered.length);

  const changeFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setSchemeFilter("All schemes");
    setStatusFilter("All statuses");
    setInstituteFilter("All institutes");
    setStageFilter("All stages");
    setSortOrder("pending-oldest");
    setPage(1);
  };

  const queueCards = [
    {
      label: "Total applications",
      value: summary.total,
      detail: "Across both schemes",
      icon: Files,
      style: "bg-blue-50 text-blue-600",
    },
    {
      label: "Pending verification",
      value: summary.pending,
      detail: "Sorted by oldest wait",
      icon: Clock3,
      style: "bg-amber-50 text-amber-600",
    },
    {
      label: "Returned",
      value: summary.returned,
      detail: "Awaiting correction",
      icon: RotateCcw,
      style: "bg-orange-50 text-orange-600",
    },
    {
      label: "Delayed",
      value: summary.delayed,
      detail: "Outside service window",
      icon: TriangleAlert,
      style: "bg-red-50 text-red-600",
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-7 lg:p-9">
      <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">
              <CircleDot size={10} className="fill-blue-600" /> Live queue demo
            </span>
            <span className="text-xs text-slate-400">Synthetic records only</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Application management
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Review, prioritize and process welfare applications from one consolidated queue.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
          <ShieldCheck size={16} />
          <span>
            <strong>{summary.pending}</strong> applications require verification
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {queueCards.map(({ label, value, detail, icon: Icon, style }) => (
          <Card key={label} className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{value}</p>
                <p className="mt-1 text-[10px] text-slate-400">{detail}</p>
              </div>
              <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${style}`}>
                <Icon size={19} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <h2 className="section-title">Application queue</h2>
              <p className="section-subtitle">
                Pending applications are prioritized by longest waiting duration
              </p>
            </div>
            <label className="relative w-full lg:w-72">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={15}
              />
              <input
                value={search}
                onChange={(event) => changeFilter(setSearch, event.target.value)}
                placeholder="Search applicant or application ID"
                className="control w-full pl-9"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <select
              value={schemeFilter}
              onChange={(event) => changeFilter(setSchemeFilter, event.target.value)}
              className="control w-full"
              aria-label="Filter by scheme"
            >
              <option>All schemes</option>
              <option>Post-Matric SC Scholarship</option>
              <option>PM-KISAN</option>
            </select>
            <select
              value={statusFilter}
              onChange={(event) => changeFilter(setStatusFilter, event.target.value)}
              className="control w-full"
              aria-label="Filter by status"
            >
              <option>All statuses</option>
              <option>Pending</option>
              <option>Verified</option>
              <option>Returned</option>
              <option>Delayed</option>
            </select>
            <select
              value={instituteFilter}
              onChange={(event) => changeFilter(setInstituteFilter, event.target.value)}
              className="control w-full"
              aria-label="Filter by institute"
            >
              <option>All institutes</option>
              {institutes.map((institute) => (
                <option key={institute}>{institute}</option>
              ))}
            </select>
            <select
              value={stageFilter}
              onChange={(event) => changeFilter(setStageFilter, event.target.value)}
              className="control w-full"
              aria-label="Filter by processing stage"
            >
              <option>All stages</option>
              {stages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
            <select
              value={sortOrder}
              onChange={(event) => changeFilter(setSortOrder, event.target.value)}
              className="control w-full"
              aria-label="Sort applications"
            >
              <option value="pending-oldest">Pending wait: oldest first</option>
              <option value="waiting">All wait: longest first</option>
              <option value="oldest">Submission: oldest first</option>
              <option value="newest">Submission: newest first</option>
            </select>
            <button onClick={clearFilters} className="secondary-button justify-center">
              <RotateCcw size={14} /> Clear filters
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1220px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                {[
                  "Application ID",
                  "Applicant",
                  "Scheme",
                  "Institute",
                  "Submitted",
                  "Current stage",
                  "Waiting",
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
              {visibleRows.map((application) => {
                const overdue =
                  application.waitingDays > 21 &&
                  (application.status === "Pending" || application.status === "Delayed");
                return (
                  <tr
                    key={application.id}
                    className={`group transition-colors ${
                      overdue ? "bg-red-50/35 hover:bg-red-50/60" : "hover:bg-blue-50/30"
                    }`}
                  >
                    <td className="px-4 py-3.5 pl-6">
                      <div className="flex items-center gap-2">
                        {overdue && (
                          <span title="Overdue application">
                            <TriangleAlert size={14} className="shrink-0 text-red-500" />
                          </span>
                        )}
                        <span className="font-mono text-[11px] font-semibold text-blue-700">
                          {application.id}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[9px] font-bold text-slate-600">
                          {application.initials}
                        </div>
                        <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
                          {application.applicant}
                        </span>
                      </div>
                    </td>
                    <td className="max-w-[170px] px-4 py-3.5 text-[11px] leading-5 text-slate-600">
                      {application.scheme}
                    </td>
                    <td className="max-w-[190px] px-4 py-3.5 text-[11px] leading-5 text-slate-500">
                      {application.institute}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[11px] text-slate-500">
                      {application.date}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex whitespace-nowrap rounded-md bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                        {application.stage}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span
                        className={`text-xs font-bold ${overdue ? "text-red-600" : "text-slate-600"}`}
                      >
                        {application.waitingDays} days
                      </span>
                      {overdue && (
                        <p className="mt-0.5 text-[9px] font-semibold uppercase text-red-500">
                          Overdue
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[application.status]}`}
                      >
                        {application.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 pr-6 text-right">
                      <button onClick={() => onViewCase(application)} className="view-button">
                        View Case <ChevronRight size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!visibleRows.length && (
          <div className="grid place-items-center px-5 py-16 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <FileSearch size={23} />
            </div>
            <p className="mt-4 text-sm font-bold text-slate-800">No matching applications</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-slate-400">
              No synthetic records match the selected criteria. Clear the filters to return to the
              full queue.
            </p>
            <button onClick={clearFilters} className="secondary-button mt-4">
              <RotateCcw size={14} /> Clear all filters
            </button>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:px-6">
          <p className="text-[11px] text-slate-500">
            Showing <strong className="text-slate-700">{startResult}–{endResult}</strong> of{" "}
            <strong className="text-slate-700">{filtered.length}</strong> results
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
              className="pagination-button"
              aria-label="Previous page"
            >
              <ChevronLeft size={15} />
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1)
              .filter(
                (pageNumber) =>
                  pageNumber === 1 ||
                  pageNumber === totalPages ||
                  Math.abs(pageNumber - currentPage) <= 1,
              )
              .map((pageNumber, index, visiblePages) => (
                <span key={pageNumber} className="contents">
                  {index > 0 && pageNumber - visiblePages[index - 1] > 1 && (
                    <span className="px-1 text-xs text-slate-400">…</span>
                  )}
                  <button
                    onClick={() => setPage(pageNumber)}
                    className={`pagination-button ${
                      currentPage === pageNumber ? "pagination-button-active" : ""
                    }`}
                  >
                    {pageNumber}
                  </button>
                </span>
              ))}
            <button
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              disabled={currentPage === totalPages}
              className="pagination-button"
              aria-label="Next page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </Card>

      <footer className="flex flex-col items-center justify-between gap-2 py-7 text-[10px] text-slate-400 sm:flex-row">
        <p>Scheme Sahayak · Officer Intelligence Portal</p>
        <p className="flex items-center gap-1.5">
          <ShieldCheck size={12} /> Demo environment · Synthetic data only · No citizen records
        </p>
      </footer>
    </div>
  );
}

export default function App() {
  const [activeNav, setActiveNav] = useState("Overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [scheme, setScheme] = useState("All schemes");
  const [status, setStatus] = useState("All statuses");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState("Last 30 days");
  const [selectedCase, setSelectedCase] = useState<Application | null>(null);
  const [clusterOpen, setClusterOpen] = useState(false);
  const [notice, setNotice] = useState(false);

  const dashboardData = useMemo(
    () =>
      applications.filter((application) => {
        const matchesScheme = scheme === "All schemes" || application.scheme === scheme;
        const matchesRange =
          dateRange === "Last 7 days"
            ? application.waitingDays <= 7
            : dateRange === "Last 30 days"
              ? application.waitingDays <= 30
              : true;
        return matchesScheme && matchesRange;
      }),
    [scheme, dateRange],
  );

  const dashboardSummary = useMemo(
    () => ({
      total: dashboardData.length,
      pending: dashboardData.filter((application) => application.status === "Pending").length,
      returned: dashboardData.filter((application) => application.status === "Returned").length,
      delayed: dashboardData.filter((application) => application.status === "Delayed").length,
      verified: dashboardData.filter((application) => application.status === "Verified").length,
    }),
    [dashboardData],
  );

  const statusData = [
    { name: "Verified", value: dashboardSummary.verified, color: "#2563eb" },
    { name: "Pending", value: dashboardSummary.pending, color: "#f59e0b" },
    { name: "Returned", value: dashboardSummary.returned, color: "#f97316" },
    { name: "Delayed", value: dashboardSummary.delayed, color: "#ef4444" },
  ];

  const kpis = [
    {
      label: "Total Applications",
      value: dashboardSummary.total.toString(),
      change: "100%",
      note: "synthetic records in view",
      icon: Files,
      iconStyle: "bg-blue-50 text-blue-600",
      trend: "up",
    },
    {
      label: "Pending Verification",
      value: dashboardSummary.pending.toString(),
      change: `${Math.round((dashboardSummary.pending / Math.max(dashboardSummary.total, 1)) * 100)}%`,
      note: "of applications in view",
      icon: Clock3,
      iconStyle: "bg-amber-50 text-amber-600",
      trend: "down",
    },
    {
      label: "Returned Applications",
      value: dashboardSummary.returned.toString(),
      change: `${Math.round((dashboardSummary.returned / Math.max(dashboardSummary.total, 1)) * 100)}%`,
      note: "require correction",
      icon: ArrowDownRight,
      iconStyle: "bg-orange-50 text-orange-600",
      trend: "good",
    },
    {
      label: "Delayed Applications",
      value: dashboardSummary.delayed.toString(),
      change: dashboardSummary.delayed.toString(),
      note: "need immediate action",
      icon: TriangleAlert,
      iconStyle: "bg-red-50 text-red-600",
      trend: "alert",
    },
  ];

  const filteredApplications = useMemo(
    () =>
      applications.filter((application) => {
        const matchesScheme = scheme === "All schemes" || application.scheme === scheme;
        const matchesStatus = status === "All statuses" || application.status === status;
        const query = search.toLowerCase();
        const matchesSearch =
          !query ||
          application.applicant.toLowerCase().includes(query) ||
          application.id.toLowerCase().includes(query) ||
          application.institute.toLowerCase().includes(query);
        return matchesScheme && matchesStatus && matchesSearch;
      }),
    [scheme, status, search],
  );

  const goTo = (label: string, target: string) => {
    setActiveNav(label);
    setSidebarOpen(false);
    if (label !== "Applications") {
      window.setTimeout(
        () =>
          document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" }),
        0,
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f6fb] text-slate-900">
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col bg-[#071a39] text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[92px] items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/40">
            <Landmark size={21} />
          </div>
          <div>
            <p className="text-[15px] font-bold leading-tight tracking-tight">Scheme Sahayak</p>
            <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.15em] text-blue-200/75">
              Officer Intelligence
            </p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto text-slate-400 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
          <div className="space-y-1">
            {navItems.map(({ label, icon: Icon, target }) => (
              <button
                key={label}
                onClick={() => goTo(label, target)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition-all ${
                  activeNav === label
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/25"
                    : "text-slate-300 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={18} strokeWidth={activeNav === label ? 2.4 : 1.8} />
                <span>{label}</span>
                {label === "Escalations" && (
                  <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    {applications.filter((application) => application.status === "Delayed").length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </nav>

        <div className="mx-4 mb-4 rounded-2xl border border-white/10 bg-white/[0.055] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Activity size={15} className="text-emerald-400" />
            <span className="text-xs font-semibold">System operational</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-[98%] rounded-full bg-emerald-400" />
          </div>
          <p className="mt-2 text-[10px] text-slate-400">Last data sync · 2 min ago</p>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl p-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
              AS
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">Arjun Sharma</p>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">District Welfare Officer</p>
            </div>
            <MoreHorizontal size={17} className="text-slate-500" />
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          className="fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <main className="min-h-screen lg:ml-[264px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
          <button
            onClick={() => setSidebarOpen(true)}
            className="icon-button mr-3 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <span>Portal</span>
              <ChevronRight size={12} />
              <span className="truncate text-slate-600">{activeNav}</span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <label className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search application..."
                className="h-10 w-56 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
              />
            </label>
            <button
              onClick={() => setNotice((value) => !value)}
              className="icon-button relative"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-red-500 ring-2 ring-white" />
            </button>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden items-center gap-2 sm:flex">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                AS
              </div>
              <ChevronDown size={14} className="text-slate-400" />
            </div>
          </div>
          {notice && (
            <div className="absolute right-4 top-16 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl sm:right-7">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-bold">Notifications</p>
                <span className="text-[10px] font-bold text-blue-600">1 NEW</span>
              </div>
              <div className="flex gap-3 rounded-xl bg-red-50 p-3">
                <AlertCircle className="mt-0.5 shrink-0 text-red-500" size={16} />
                <p className="text-xs leading-5 text-slate-600">
                  {applications.filter((application) => application.status === "Delayed").length} delayed
                  applications have crossed the escalation threshold.
                </p>
              </div>
            </div>
          )}
        </header>

        {activeNav === "Applications" ? (
          <ApplicationsPage
            data={applications}
            search={search}
            setSearch={setSearch}
            onViewCase={setSelectedCase}
          />
        ) : (
        <div className="mx-auto max-w-[1600px] p-4 sm:p-7 lg:p-9">
          <section id="overview" className="scroll-mt-24">
            <div className="mb-7 flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-blue-700">
                    <CircleDot size={10} className="fill-blue-600" /> Demo environment
                  </span>
                  <span className="text-xs text-slate-400">Synthetic data only</span>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
                  Welcome, Officer Arjun
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Here’s the welfare application intelligence brief for your district.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={scheme}
                  onChange={(event) => setScheme(event.target.value)}
                  className="control min-w-[170px]"
                  aria-label="Filter by scheme"
                >
                  <option>All schemes</option>
                  <option>Post-Matric SC Scholarship</option>
                  <option>PM-KISAN</option>
                </select>
                <label className="relative">
                  <CalendarDays
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <select
                    value={dateRange}
                    onChange={(event) => setDateRange(event.target.value)}
                    className="control pl-9"
                    aria-label="Select date range"
                  >
                    <option>Last 30 days</option>
                    <option>Last 7 days</option>
                    <option>This quarter</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {kpis.map(({ label, value, change, note, icon: Icon, iconStyle, trend }) => (
                <Card key={label} className="relative overflow-hidden p-4 sm:p-5">
                  <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-50" />
                  <div className="relative flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-500">{label}</p>
                      <p className="mt-3 text-[29px] font-bold tracking-tight text-slate-950">{value}</p>
                    </div>
                    <div className={`grid h-10 w-10 place-items-center rounded-xl ${iconStyle}`}>
                      <Icon size={19} strokeWidth={2} />
                    </div>
                  </div>
                  <div className="relative mt-3 flex items-center gap-1.5 text-[11px]">
                    {trend === "up" && <ArrowUpRight size={13} className="text-emerald-600" />}
                    {trend === "down" && <ArrowDownRight size={13} className="text-amber-600" />}
                    {trend === "good" && <TrendingUp size={13} className="text-emerald-600" />}
                    {trend === "alert" && <AlertCircle size={13} className="text-red-500" />}
                    <span
                      className={`font-bold ${
                        trend === "alert"
                          ? "text-red-600"
                          : trend === "down"
                            ? "text-amber-600"
                            : "text-emerald-600"
                      }`}
                    >
                      {change}
                    </span>
                    <span className="text-slate-400">{note}</span>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <Card className="min-w-0 p-5 sm:p-6">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="section-title">Application processing</h2>
                  <p className="section-subtitle">Daily received vs. processed applications</p>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-500">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-blue-600" /> Received
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" /> Processed
                  </span>
                </div>
              </div>
              <div className="h-[235px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={processData} margin={{ top: 10, right: 8, left: -22, bottom: 0 }}>
                    <CartesianGrid stroke="#e9eef6" strokeDasharray="4 4" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line type="monotone" dataKey="received" stroke="#2563eb" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} />
                    <Line type="monotone" dataKey="processed" stroke="#10b981" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5 sm:p-6">
              <div>
                <h2 className="section-title">Status distribution</h2>
                <p className="section-subtitle">All applications in selected period</p>
              </div>
              <div className="mt-2 flex flex-col items-center gap-2 sm:flex-row xl:flex-col 2xl:flex-row">
                <div className="relative h-[190px] w-[200px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} dataKey="value" innerRadius={61} outerRadius={78} paddingAngle={3} stroke="none">
                        {statusData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                    <span className="text-2xl font-bold text-slate-950">{dashboardSummary.total}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Total</span>
                  </div>
                </div>
                <div className="grid w-full grid-cols-2 gap-x-5 gap-y-3">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      <div>
                        <p className="text-[10px] font-medium text-slate-400">{item.name}</p>
                        <p className="text-sm font-bold text-slate-800">{item.value.toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
            <Card id="root-cause" className="scroll-mt-24 p-5 sm:p-6">
              <div className="mb-5 flex items-start justify-between">
                <div>
                  <h2 className="section-title">Root-cause intelligence</h2>
                  <p className="section-subtitle">Top reasons for returned applications</p>
                </div>
                <button onClick={() => goTo("Root Cause Analysis", "root-cause")} className="text-button">
                  Full analysis <ChevronRight size={14} />
                </button>
              </div>
              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rootCauseData} layout="vertical" margin={{ left: 8, right: 18, top: 2, bottom: 0 }}>
                    <CartesianGrid stroke="#edf1f7" strokeDasharray="4 4" horizontal={false} />
                    <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis type="category" dataKey="name" width={115} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }} />
                    <Tooltip cursor={{ fill: "#f8fafc" }} content={<ChartTooltip />} />
                    <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={14}>
                      {rootCauseData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card id="recurring-issues" className="scroll-mt-24 overflow-hidden">
              <div className="border-b border-slate-100 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="section-title">Institute-wise recurring issues</h2>
                    <p className="section-subtitle">Clusters detected by anomaly monitoring</p>
                  </div>
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-red-600">
                    3 active
                  </span>
                </div>
              </div>
              <div className="bg-gradient-to-r from-blue-50/90 to-white p-5 sm:p-6">
                <div className="flex gap-4">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-200">
                    <TriangleAlert size={19} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-slate-950">Income certificate mismatch</p>
                      <span className="rounded-md bg-blue-600 px-2 py-1 text-[10px] font-bold text-white">38 cases</span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-600">S.N. Sinha College, Jehanabad</p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      The same certificate format is failing income validation across a synthetic application cluster.
                    </p>
                    <button onClick={() => setClusterOpen((value) => !value)} className="primary-button mt-4">
                      <FileSearch size={15} /> {clusterOpen ? "Hide investigation" : "Investigate Cluster"}
                    </button>
                  </div>
                </div>
                {clusterOpen && (
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-blue-100 bg-white p-3 shadow-sm">
                    {[
                      ["38", "Linked cases"],
                      ["92%", "Confidence"],
                      [
                        `${Math.max(
                          ...applications
                            .slice(0, 38)
                            .filter((application) => application.status === "Pending")
                            .map((application) => application.waitingDays),
                        )}d`,
                        "Oldest pending",
                      ],
                    ].map(([value, label]) => (
                      <div key={label} className="text-center">
                        <p className="text-sm font-bold text-slate-900">{value}</p>
                        <p className="mt-0.5 text-[9px] text-slate-400">{label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="divide-y divide-slate-100 px-5 sm:px-6">
                {[
                  ["Bank account inactive", "District Agri. Office, Gaya", "14"],
                  ["Aadhaar name mismatch", "R.K. College, Madhubani", "9"],
                ].map(([issue, institute, count]) => (
                  <div key={issue} className="flex items-center gap-3 py-3.5">
                    <div className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-700">{issue}</p>
                      <p className="mt-0.5 truncate text-[10px] text-slate-400">{institute}</p>
                    </div>
                    <span className="text-xs font-bold text-slate-500">{count}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card id="applications" className="mt-5 scroll-mt-24 overflow-hidden">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:p-6 lg:flex-row lg:items-center">
              <div>
                <h2 className="section-title">Recent applications</h2>
                <p className="section-subtitle">Review and manage the latest application activity</p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search ID, applicant..."
                    className="control w-full pl-9 sm:w-52"
                  />
                </label>
                <label className="relative">
                  <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                  <select value={status} onChange={(event) => setStatus(event.target.value)} className="control w-full pl-9 sm:w-40">
                    <option>All statuses</option>
                    <option>Pending</option>
                    <option>Verified</option>
                    <option>Returned</option>
                    <option>Delayed</option>
                  </select>
                </label>
                <button
                  onClick={() => {
                    setSearch("");
                    setStatus("All statuses");
                    setScheme("All schemes");
                  }}
                  className="secondary-button justify-center"
                >
                  <SlidersHorizontal size={14} /> Reset
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left">
                    {["Application ID", "Applicant", "Scheme", "Institute", "Submitted", "Status", ""].map((heading) => (
                      <th key={heading} className="px-5 py-3 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400 first:pl-6 last:pr-6">
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApplications.slice(0, 5).map((application) => (
                    <tr key={application.id} className="group transition-colors hover:bg-blue-50/30">
                      <td className="px-5 py-4 pl-6 font-mono text-[11px] font-semibold text-blue-700">{application.id}</td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                            {application.initials}
                          </div>
                          <span className="text-xs font-semibold text-slate-800">{application.applicant}</span>
                        </div>
                      </td>
                      <td className="max-w-[170px] px-5 py-4 text-xs leading-5 text-slate-600">{application.scheme}</td>
                      <td className="max-w-[180px] px-5 py-4 text-xs leading-5 text-slate-500">{application.institute}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{application.date}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${statusStyles[application.status]}`}>
                          {application.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 pr-6 text-right">
                        <button onClick={() => setSelectedCase(application)} className="view-button">
                          View Case <ChevronRight size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filteredApplications.length && (
                <div className="grid place-items-center px-5 py-16 text-center">
                  <div className="grid h-12 w-12 place-items-center rounded-full bg-slate-100 text-slate-400">
                    <Search size={20} />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-700">No applications found</p>
                  <p className="mt-1 text-xs text-slate-400">Try adjusting your search or filters.</p>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
              <p className="text-[11px] text-slate-400">
                Showing{" "}
                <span className="font-bold text-slate-600">
                  {Math.min(filteredApplications.length, 5)}
                </span>{" "}
                of {applications.length} applications
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveNav("Applications");
                }}
                className="text-button"
              >
                View all applications <ChevronRight size={14} />
              </button>
            </div>
          </Card>

          <footer className="flex flex-col items-center justify-between gap-2 py-7 text-[10px] text-slate-400 sm:flex-row">
            <p>Scheme Sahayak · Officer Intelligence Portal</p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck size={12} /> Demo environment · Synthetic data only · No citizen records
            </p>
          </footer>
        </div>
        )}
      </main>

      {selectedCase && <Modal application={selectedCase} onClose={() => setSelectedCase(null)} />}
    </div>
  );
}
