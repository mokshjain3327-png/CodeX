import { useEffect } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  X,
} from "lucide-react";
import { formatDateTime } from "@/utils/date";
import type {
  ApplicationStatus,
  DataMode,
  DocumentVerificationStatus,
  LoadState,
  RuleAssessmentState,
} from "@/types/officer";

export function Card({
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

export const STATUS_BADGE_STYLES: Record<ApplicationStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Returned: "bg-orange-50 text-orange-700 ring-orange-200",
  Completed: "bg-slate-100 text-slate-700 ring-slate-300",
  Delayed: "bg-red-50 text-red-700 ring-red-200",
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold ring-1 ring-inset ${
        STATUS_BADGE_STYLES[status] ?? "bg-slate-100 text-slate-700 ring-slate-200"
      }`}
    >
      {status}
    </span>
  );
}

export function RuleStateBadge({ state }: { state: RuleAssessmentState }) {
  const styles: Record<RuleAssessmentState, string> = {
    MET: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    NOT_MET: "bg-red-50 text-red-700 ring-red-200",
    NEEDS_VERIFICATION: "bg-amber-50 text-amber-700 ring-amber-200",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${styles[state]}`}
    >
      {state}
    </span>
  );
}

export function DocStatusBadge({ status }: { status: DocumentVerificationStatus }) {
  const styles: Record<DocumentVerificationStatus, string> = {
    Verified: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Mismatch: "bg-red-50 text-red-700 ring-red-200",
    Pending: "bg-amber-50 text-amber-700 ring-amber-200",
    Missing: "bg-orange-50 text-orange-700 ring-orange-200",
    Unavailable: "bg-slate-100 text-slate-600 ring-slate-200",
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export function ChartTooltip({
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

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center px-5 py-12 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={22} />
      </div>
      <p className="mt-3.5 text-sm font-bold text-slate-800">{title}</p>
      <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>
      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function WorkspaceStatusBanner({
  dataMode,
  loadState,
  isOnline,
  error,
  noticeFetchError,
  isStale,
  hasData,
  lastRefreshedAt,
  backendProvidedAt,
  onRetry,
  onLoadDemo,
  onResetDemo,
  onSwitchToDemo,
}: {
  dataMode: DataMode;
  loadState: LoadState;
  isOnline: boolean;
  error: string | null;
  noticeFetchError: string | null;
  isStale: boolean;
  hasData: boolean;
  lastRefreshedAt: string | null;
  backendProvidedAt: string | null;
  onRetry: () => void;
  onLoadDemo: () => void;
  onResetDemo: () => void;
  onSwitchToDemo: () => void;
}) {
  return (
    <div className="space-y-3">
      {!isOnline && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-300 bg-slate-900 px-4 py-3 text-white"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <WifiOff size={16} className="shrink-0 text-amber-400" />
            <span>
              <strong>Browser offline:</strong> Network connectivity is unavailable.
              {dataMode === "api"
                ? " Retaining last fetched workspace in memory; decision submissions and notice sending are disabled."
                : " Local Demo Mode remains accessible."}
            </span>
          </div>
        </div>
      )}

      {loadState === "error" && error && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-red-900 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert size={19} className="mt-0.5 shrink-0 text-red-600" />
            <div className="min-w-0">
              <p className="text-xs font-bold">
                {dataMode === "api"
                  ? isStale
                    ? "Backend refresh failed — displaying stale workspace data"
                    : "Backend request failed — records could not be verified"
                  : "Workspace error"}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-red-700">
                {error}
                {isStale
                  ? ` Retaining last successfully fetched snapshot in memory (client fetch: ${
                      lastRefreshedAt ? formatDateTime(lastRefreshedAt) : "unknown"
                    }). Decision submissions and notice sending are disabled until refreshed.`
                  : " No fabricated zero statistics or synthetic fallback records are displayed."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={onRetry} className="secondary-button border-red-200 text-red-800">
              <RefreshCw size={13} /> Retry
            </button>
            {dataMode === "api" && (
              <button onClick={onSwitchToDemo} className="primary-button">
                Switch to Demo Mode
              </button>
            )}
          </div>
        </div>
      )}

      {isStale && loadState !== "error" && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle size={16} className="shrink-0 text-amber-600" />
            <span>
              <strong>Stale data warning:</strong> Displaying last successful client-fetched
              snapshot ({lastRefreshedAt ? formatDateTime(lastRefreshedAt) : "unknown"}).
              {backendProvidedAt
                ? ` Backend timestamp: ${formatDateTime(backendProvidedAt)}.`
                : ""}{" "}
              Mutations are disabled until refreshed.
            </span>
          </div>
          <button onClick={onRetry} className="secondary-button border-amber-200 text-amber-900">
            <RefreshCw size={13} /> Refresh now
          </button>
        </div>
      )}

      {noticeFetchError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <AlertTriangle size={16} className="shrink-0 text-amber-600" />
            <span>
              <strong>Notice-fetch failure:</strong> {noticeFetchError}
            </span>
          </div>
          <button onClick={onRetry} className="secondary-button border-amber-200 text-amber-900">
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {dataMode === "demo" && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/75 px-4 py-3 text-slate-800 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs">
            <ShieldCheck size={17} className="mt-0.5 shrink-0 text-blue-600" />
            <p className="leading-5">
              <strong className="text-blue-800">Demo Mode active:</strong>{" "}
              {hasData
                ? "Synthetic demonstration records are loaded. Officer decisions, audit events, and notices are simulated locally and are not official government approvals."
                : "Operational dataset starts empty. Load synthetic fixtures to explore simulated workflows, or connect a Spring Boot backend in API Mode."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {!hasData ? (
              <button onClick={onLoadDemo} className="primary-button">
                <Database size={14} /> Load Demo Data
              </button>
            ) : (
              <button onClick={onResetDemo} className="secondary-button">
                Reset Demo Data
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmTone = "primary",
  busy = false,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  confirmTone?: "primary" | "danger";
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div className="flex items-start gap-3">
            <div
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                confirmTone === "danger"
                  ? "bg-red-50 text-red-600"
                  : "bg-blue-50 text-blue-600"
              }`}
            >
              <AlertCircle size={18} />
            </div>
            <div>
              <h3 id="confirm-dialog-title" className="text-sm font-bold text-slate-950">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
            </div>
          </div>
          <button
            onClick={onCancel}
            disabled={busy}
            className="icon-button h-8 w-8"
            aria-label="Close confirmation dialog"
          >
            <X size={16} />
          </button>
        </div>
        <div className="flex justify-end gap-2.5 bg-slate-50 px-5 py-3.5">
          <button onClick={onCancel} disabled={busy} className="secondary-button">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`primary-button ${
              confirmTone === "danger" ? "bg-red-600 hover:bg-red-700" : ""
            } disabled:cursor-not-allowed disabled:opacity-60`}
          >
            {busy ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
