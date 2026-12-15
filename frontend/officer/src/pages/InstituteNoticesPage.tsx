import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Database,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import { Card, ConfirmDialog, EmptyState } from "@/components/ui";
import {
  buildAiAssistedNoticeTemplate,
  buildDeterministicNoticeTemplate,
} from "@/utils/analytics";
import { formatDateTime } from "@/utils/date";

export function InstituteNoticesPage() {
  const {
    clusters,
    applications,
    notices,
    noticeFetchError,
    isApiDataUnavailable,
    mutationsBlockedReason,
    capabilities,
    dataMode,
    loadDemoData,
    refresh,
    switchDataMode,
    sendNotice,
    openCase,
    preselectedClusterIdForNotice,
    clearPreselectedCluster,
  } = useOfficerWorkspace();

  const [selectedClusterId, setSelectedClusterId] = useState<string>("");
  const [generationMode, setGenerationMode] = useState<
    "deterministic-template" | "ai-assisted"
  >("deterministic-template");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (preselectedClusterIdForNotice) {
      setSelectedClusterId(preselectedClusterIdForNotice);
      clearPreselectedCluster();
    } else if (!selectedClusterId && clusters.length > 0) {
      setSelectedClusterId(clusters[0].id);
    }
  }, [
    preselectedClusterIdForNotice,
    clearPreselectedCluster,
    clusters,
    selectedClusterId,
  ]);

  const selectedCluster = useMemo(
    () => clusters.find((c) => c.id === selectedClusterId) ?? null,
    [clusters, selectedClusterId],
  );

  const supportingApps = useMemo(() => {
    if (!selectedCluster) return [];
    const set = new Set(selectedCluster.affectedApplicationIds);
    return applications.filter((app) => set.has(app.id));
  }, [applications, selectedCluster]);

  const recipientLabel = selectedCluster
    ? selectedCluster.institute
      ? `Nodal Officer, ${selectedCluster.institute}`
      : `District / Block Verification Desk (${selectedCluster.scheme})`
    : "No cluster selected";

  const handleGenerateDraft = (mode: "deterministic-template" | "ai-assisted") => {
    if (!selectedCluster) return;
    setGenerationMode(mode);
    const draft =
      mode === "ai-assisted" && capabilities.aiDraftingEnabled
        ? buildAiAssistedNoticeTemplate(selectedCluster, supportingApps)
        : buildDeterministicNoticeTemplate(selectedCluster, supportingApps);
    setSubject(draft.subject);
    setBody(draft.body);
    setFeedback(null);
  };

  useEffect(() => {
    if (selectedCluster) {
      const modeToUse =
        generationMode === "ai-assisted" && capabilities.aiDraftingEnabled
          ? "ai-assisted"
          : "deterministic-template";
      const draft =
        modeToUse === "ai-assisted"
          ? buildAiAssistedNoticeTemplate(selectedCluster, supportingApps)
          : buildDeterministicNoticeTemplate(selectedCluster, supportingApps);
      setSubject(draft.subject);
      setBody(draft.body);
    } else {
      setSubject("");
      setBody("");
    }
    // Only auto-regenerate when selectedCluster changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCluster?.id]);

  const apiUnsupported =
    dataMode === "api" && !capabilities.noticeWorkflowSupported;

  const handleSendConfirmed = async () => {
    if (!selectedCluster || sending) return;
    setConfirmOpen(false);
    setSending(true);
    setFeedback(null);
    try {
      const result = await sendNotice({
        clusterId: selectedCluster.id,
        issueTitle: selectedCluster.issueTitle,
        reasonCode: selectedCluster.reasonCode,
        scheme: selectedCluster.scheme,
        institute: selectedCluster.institute,
        recipientLabel,
        subject,
        body,
        generationMode,
        evidenceApplicationIds: selectedCluster.affectedApplicationIds,
        returnEventCount: selectedCluster.returnEventCount,
      });
      setFeedback({
        type: "success",
        message: `Simulated notice ${result.notice.id} recorded and logged in Audit History (${result.auditEvent.eventId}). No real email or external message was dispatched.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to record notice.",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-[28px]">
            Institute Notices
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Draft and review simulated advisory notices grounded in observed recurring issue
            clusters. No real external emails or SMS are sent.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
          <ShieldCheck size={15} className="text-blue-600" />
          <span>
            AI drafting:{" "}
            <strong>
              {capabilities.aiDraftingEnabled
                ? "Enabled (simulated)"
                : "Unavailable — using deterministic template"}
            </strong>
          </span>
        </div>
      </div>

      {isApiDataUnavailable ? (
        <Card className="p-6">
          <EmptyState
            icon={AlertCircle}
            title="Backend data unavailable"
            description="Institute notices and cluster evidence cannot be loaded because the backend request failed. Retry refresh or switch explicitly to Demo Mode."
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
      ) : apiUnsupported ? (
        <Card className="p-6">
          <EmptyState
            icon={Building2}
            title="Notice dispatch disabled in current API configuration"
            description="The connected backend capabilities endpoint reported that the institute notice workflow is not enabled. Switch to Demo Mode to test simulated notice drafting and logging."
          />
        </Card>
      ) : clusters.length === 0 ? (
        <Card className="p-6">
          <EmptyState
            icon={Building2}
            title="No recurring issue clusters available for notice drafting"
            description={
              applications.length === 0
                ? "Load Demo Data or connect a backend with recurring return clusters to draft an institute advisory notice."
                : "No clusters currently meet the recurrence thresholds configured in Root-Cause Intelligence."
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
        <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
          <Card className="space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="section-title">Compose simulated notice</h2>
              <p className="section-subtitle">
                Select a recurring issue, verify evidence, and edit the generated draft
              </p>
            </div>

            {feedback && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-red-200 bg-red-50 text-red-900"
                }`}
              >
                {feedback.type === "success" ? (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-600" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="notice-cluster-select"
                className="mb-1.5 block text-xs font-bold text-slate-800"
              >
                Recurring issue cluster
              </label>
              <select
                id="notice-cluster-select"
                value={selectedClusterId}
                onChange={(e) => setSelectedClusterId(e.target.value)}
                className="control w-full"
              >
                {clusters.map((cluster) => (
                  <option key={cluster.id} value={cluster.id}>
                    {cluster.reasonCode} —{" "}
                    {cluster.institute ?? `${cluster.scheme} (Direct)`} (
                    {cluster.affectedApplicationIds.length} apps)
                  </option>
                ))}
              </select>
            </div>

            {selectedCluster && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">Recipient & Evidence Summary</p>
                  <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800">
                    {generationMode === "ai-assisted"
                      ? "AI-Assisted Draft"
                      : "Deterministic Template"}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-700">
                  <strong>Recipient:</strong> {recipientLabel}
                </p>
                <p className="mt-0.5 text-slate-500">
                  <strong>Contact details:</strong> Not fabricated in Demo Mode (backend
                  directory required for real delivery)
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-600">Supporting cases:</span>
                  {selectedCluster.affectedApplicationIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => openCase(id)}
                      className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-blue-700 hover:bg-blue-50"
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleGenerateDraft("deterministic-template")}
                className="secondary-button"
              >
                Regenerate deterministic template
              </button>
              {capabilities.aiDraftingEnabled && (
                <button
                  type="button"
                  onClick={() => handleGenerateDraft("ai-assisted")}
                  className="secondary-button border-blue-200 text-blue-700"
                >
                  <Sparkles size={14} /> Generate AI-assisted draft
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="notice-subject-input"
                className="mb-1.5 block text-xs font-bold text-slate-800"
              >
                Notice subject
              </label>
              <input
                id="notice-subject-input"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="control w-full"
              />
            </div>

            <div>
              <label
                htmlFor="notice-body-textarea"
                className="mb-1.5 block text-xs font-bold text-slate-800"
              >
                Editable notice body
              </label>
              <textarea
                id="notice-body-textarea"
                rows={10}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white p-3.5 font-sans text-xs leading-5 text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
              />
            </div>

            {mutationsBlockedReason && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                <span>{mutationsBlockedReason}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                disabled={
                  !selectedCluster ||
                  !subject.trim() ||
                  !body.trim() ||
                  sending ||
                  Boolean(mutationsBlockedReason)
                }
                onClick={() => setConfirmOpen(true)}
                className="primary-button disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={14} /> {sending ? "Recording..." : "Confirm Simulated Send"}
              </button>
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="section-title">Notice history</h2>
                <p className="section-subtitle">
                  Simulated advisories recorded in this session
                </p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-700">
                {notices.length} sent (sim)
              </span>
            </div>

            {noticeFetchError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-600" />
                <span>
                  <strong>Failed to fetch notice history:</strong> {noticeFetchError}
                </span>
              </div>
            )}

            {notices.length === 0 ? (
              <EmptyState
                icon={Building2}
                title="No simulated notices sent yet"
                description="Confirmed simulated notices will appear here and create corresponding entries in Audit History."
              />
            ) : (
              <div className="space-y-3">
                {notices.map((notice) => (
                  <div
                    key={notice.id}
                    className="rounded-xl border border-slate-200 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-700">
                        {notice.id}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                        {notice.status}
                      </span>
                    </div>
                    <p className="mt-1.5 font-bold text-slate-900">{notice.subject}</p>
                    <p className="mt-1 text-slate-600">{notice.recipientLabel}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {formatDateTime(notice.sentAt)} · Mode:{" "}
                      {notice.generationMode === "ai-assisted"
                        ? "AI-assisted"
                        : "Deterministic template"}{" "}
                      · {notice.evidenceApplicationIds.length} linked apps
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm simulated notice dispatch?"
        description={`Record a simulated advisory notice to "${recipientLabel}" referencing ${
          selectedCluster?.affectedApplicationIds.length ?? 0
        } distinct applications? No real external communication is sent.`}
        confirmLabel="Record Simulated Send"
        busy={sending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleSendConfirmed()}
      />
    </div>
  );
}
