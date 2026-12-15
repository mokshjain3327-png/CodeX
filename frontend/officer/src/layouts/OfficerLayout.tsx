import { useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  Building2,
  ChevronRight,
  Database,
  FileSearch,
  Files,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { ConfirmDialog, WorkspaceStatusBanner } from "@/components/ui";
import type { NavSection } from "@/types/officer";
import { formatRelativeTime } from "@/utils/date";

const NAV_META: Array<{
  section: NavSection;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { section: "Overview", icon: LayoutDashboard },
  { section: "Applications", icon: Files },
  { section: "Root Cause Analysis", icon: FileSearch },
  { section: "Escalations", icon: TriangleAlert },
  { section: "Institute Notices", icon: Building2 },
  { section: "Audit History", icon: History },
];

export function OfficerLayout({
  children,
  onLogout,
}: {
  children: React.ReactNode;
  onLogout: () => void;
}) {
  const { officer, isDemoSession } = useAuth();
  const {
    activeSection,
    navigateTo,
    dataMode,
    switchDataMode,
    loadState,
    isOnline,
    error,
    noticeFetchError,
    isStale,
    lastRefreshedAt,
    backendProvidedAt,
    applications,
    escalations,
    clusters,
    auditEvents,
    notifications,
    refresh,
    loadDemoData,
    resetDemoData,
    hasDemoDataLoaded,
  } = useOfficerWorkspace();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [confirmLoadDemoOpen, setConfirmLoadDemoOpen] = useState(false);
  const [confirmResetDemoOpen, setConfirmResetDemoOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSidebarOpen(false);
        setNoticeOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!officer) return null;

  const getBadgeCount = (section: NavSection): number | null => {
    if (section === "Escalations" && escalations.length > 0) return escalations.length;
    if (section === "Root Cause Analysis" && clusters.length > 0) return clusters.length;
    if (section === "Applications" && applications.length > 0) return applications.length;
    if (section === "Audit History" && auditEvents.length > 0) return auditEvents.length;
    return null;
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f3f6fb] text-slate-900">
      <aside
        aria-label="Primary sidebar navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-66 flex-col bg-[#071a39] text-white shadow-2xl transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-21 items-center gap-3 border-b border-white/10 px-6">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/40">
            <Landmark size={21} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight tracking-tight">
              Scheme Sahayak
            </p>
            <p className="mt-1 truncate text-[10px] font-medium uppercase tracking-[0.15em] text-blue-200/75">
              Officer Intelligence
            </p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Workspace
          </p>
          <div className="space-y-1">
            {NAV_META.map(({ section, icon: Icon }) => {
              const badge = getBadgeCount(section);
              const isActive = activeSection === section;
              return (
                <button
                  key={section}
                  onClick={() => {
                    navigateTo(section);
                    setSidebarOpen(false);
                  }}
                  aria-current={isActive ? "page" : undefined}
                  className={`group flex min-h-10.5 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-950/25"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon size={18} strokeWidth={isActive ? 2.4 : 1.8} />
                  <span className="truncate">{section}</span>
                  {badge !== null && (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        section === "Escalations"
                          ? "bg-red-500 text-white"
                          : isActive
                            ? "bg-white/20 text-white"
                            : "bg-white/10 text-slate-200"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="mb-2.5 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              Data Source
            </p>
            <div className="mx-1 grid grid-cols-2 gap-1 rounded-xl bg-white/6 p-1">
              <button
                onClick={() => switchDataMode("demo")}
                className={`rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                  dataMode === "demo"
                    ? "bg-blue-600 text-white shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Demo Mode
              </button>
              <button
                onClick={() => switchDataMode("api")}
                disabled={isDemoSession}
                title={
                  isDemoSession
                    ? "Demo sessions are intentionally isolated from API Mode."
                    : undefined
                }
                className={`rounded-lg px-2.5 py-2 text-[11px] font-bold transition ${
                  dataMode === "api"
                    ? "bg-blue-600 text-white shadow"
                    : "text-slate-300 hover:text-white"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                API Mode
              </button>
            </div>

            {dataMode === "demo" && (
              <div className="mt-3 space-y-2 px-1">
                <button
                  onClick={() => setConfirmLoadDemoOpen(true)}
                  className="flex min-h-9 w-full items-center justify-center gap-2 rounded-xl border border-blue-400/30 bg-blue-500/15 px-3 py-2 text-[11px] font-bold text-blue-100 transition hover:bg-blue-500/25"
                >
                  <Database size={14} /> Load Demo Data
                </button>
                {hasDemoDataLoaded && (
                  <button
                    onClick={() => setConfirmResetDemoOpen(true)}
                    className="flex min-h-9 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw size={13} /> Reset Demo Data
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>

        <div className="mx-4 mb-3 rounded-2xl border border-white/10 bg-white/5.5 p-3.5">
          <div className="flex items-center gap-2">
            {dataMode === "demo" ? (
              <ShieldCheck size={15} className="shrink-0 text-blue-300" />
            ) : (
              <Server
                size={15}
                className={`shrink-0 ${
                  loadState === "error" ? "text-red-400" : "text-emerald-400"
                }`}
              />
            )}
            <span className="truncate text-xs font-semibold">
              {dataMode === "demo"
                ? hasDemoDataLoaded
                  ? "Demo fixtures loaded"
                  : "Demo Mode (Empty)"
                : loadState === "error"
                  ? "API connection failed"
                  : loadState === "loading"
                    ? "Syncing backend..."
                    : "API Mode active"}
            </span>
          </div>
          <p className="mt-1.5 text-[10px] text-slate-400">
            Client fetch · {formatRelativeTime(lastRefreshedAt)}
          </p>
          {!isOnline && (
            <p className="mt-1 text-[10px] font-bold text-amber-300">Browser offline</p>
          )}
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/4 p-2.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
              {officer.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-xs font-semibold">{officer.name}</p>
                <span className="rounded bg-blue-500/30 px-1.5 py-0.5 text-[9px] font-bold uppercase text-blue-100">
                  {isDemoSession ? "Demo ID" : "Verified"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-[10px] text-slate-400">
                {officer.role}
              </p>
            </div>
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

      <div className="min-h-screen lg:ml-66">
        <header className="sticky top-0 z-20 flex min-h-18 flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-white/95 px-4 py-2 backdrop-blur-xl sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              onClick={() => setSidebarOpen(true)}
              className="icon-button shrink-0 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <span>Officer Portal</span>
                <ChevronRight size={12} />
                <span className="truncate font-semibold text-slate-700">{activeSection}</span>
              </div>
              <p className="truncate text-sm font-bold text-slate-950 sm:text-base">
                {activeSection}
              </p>
            </div>
          </div>

          <div className="relative flex items-center gap-2 sm:gap-3">
            {!isOnline && (
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                Offline
              </span>
            )}

            {isStale && (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-300">
                Stale
              </span>
            )}

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                dataMode === "demo"
                  ? "bg-blue-50 text-blue-700 ring-blue-200"
                  : loadState === "error"
                    ? "bg-red-50 text-red-700 ring-red-200"
                    : "bg-emerald-50 text-emerald-700 ring-emerald-200"
              }`}
            >
              {dataMode === "demo" ? "Demo Mode" : "API Mode"}
            </span>

            <span
              className="hidden text-[11px] text-slate-500 md:inline"
              title={
                lastRefreshedAt
                  ? `Client-side fetch timestamp (${new Date(lastRefreshedAt).toLocaleString()}). Not an authoritative backend clock.`
                  : "No successful fetch recorded yet"
              }
            >
              Client fetch:{" "}
              <strong className="text-slate-700">
                {formatRelativeTime(lastRefreshedAt)}
              </strong>
            </span>

            <button
              onClick={() => void refresh()}
              disabled={loadState === "loading"}
              className="secondary-button h-10 min-h-10 px-3"
              aria-label="Refresh workspace data"
            >
              <RefreshCw size={14} className={loadState === "loading" ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              onClick={() => setNoticeOpen((value) => !value)}
              className="icon-button relative"
              aria-label="Toggle alerts and notifications"
              aria-expanded={noticeOpen}
            >
              <Bell size={18} />
              {notifications.length > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {notifications.length}
                </span>
              )}
            </button>

            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-[10px] font-bold text-white">
                {officer.initials}
              </div>
              <div className="hidden text-left xl:block">
                <p className="text-[11px] font-bold leading-none text-slate-800">
                  {officer.name}
                </p>
                <p className="mt-0.5 text-[10px] leading-none text-slate-400">
                  {isDemoSession ? "Demo Profile" : "Officer Session"}
                </p>
              </div>
            </div>

            <button
              onClick={onLogout}
              className="icon-button"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut size={18} />
            </button>

            {noticeOpen && (
              <div
                role="region"
                aria-label="Derived notifications"
                className="absolute right-0 top-12 z-30 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">Workspace Alerts</p>
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    {notifications.length} derived
                  </span>
                </div>
                {notifications.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    No active alerts for the current dataset.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {notifications.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-xl p-3 text-xs ${
                          item.severity === "error"
                            ? "bg-red-50 text-red-800"
                            : item.severity === "warning"
                              ? "bg-amber-50 text-amber-900"
                              : "bg-blue-50 text-blue-900"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <AlertCircle size={15} className="mt-0.5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold">{item.title}</p>
                            <p className="mt-0.5 leading-5 opacity-90">{item.description}</p>
                            {item.targetSection && (
                              <button
                                onClick={() => {
                                  navigateTo(item.targetSection!);
                                  setNoticeOpen(false);
                                }}
                                className="mt-1.5 text-[11px] font-bold underline"
                              >
                                Open {item.targetSection}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 sm:p-7 lg:p-9">
          <div className="mb-5">
            <WorkspaceStatusBanner
              dataMode={dataMode}
              loadState={loadState}
              isOnline={isOnline}
              error={error}
              noticeFetchError={noticeFetchError}
              isStale={isStale}
              hasData={applications.length > 0}
              lastRefreshedAt={lastRefreshedAt}
              backendProvidedAt={backendProvidedAt}
              onRetry={() => void refresh()}
              onLoadDemo={() => setConfirmLoadDemoOpen(true)}
              onResetDemo={() => setConfirmResetDemoOpen(true)}
              onSwitchToDemo={() => switchDataMode("demo")}
            />
          </div>

          {children}

          <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200/70 py-6 text-[11px] text-slate-400 sm:flex-row">
            <p>Scheme Sahayak · Officer Intelligence Portal (PS04 — Team CodeX)</p>
            <p className="flex items-center gap-1.5 text-center">
              <ShieldCheck size={13} />
              {dataMode === "demo"
                ? "Demo environment · Synthetic records only · No real citizen or Aadhaar data"
                : "API Mode · Authoritative backend connection"}
            </p>
          </footer>
        </main>
      </div>

      <ConfirmDialog
        open={confirmLoadDemoOpen}
        title="Load synthetic demonstration dataset?"
        description="This will populate the local Demo Mode workspace with synthetic applications, rule assessments, return clusters, escalations, audit events, and a sample notice. No real citizen records are used."
        confirmLabel="Load Demo Data"
        onCancel={() => setConfirmLoadDemoOpen(false)}
        onConfirm={() => {
          setConfirmLoadDemoOpen(false);
          void loadDemoData();
        }}
      />

      <ConfirmDialog
        open={confirmResetDemoOpen}
        title="Reset demonstration dataset?"
        description="This clears all synthetic applications, simulated decisions, audit events, and notices back to an empty operational state."
        confirmLabel="Reset Demo Data"
        confirmTone="danger"
        onCancel={() => setConfirmResetDemoOpen(false)}
        onConfirm={() => {
          setConfirmResetDemoOpen(false);
          void resetDemoData();
        }}
      />
    </div>
  );
}
