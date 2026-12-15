import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  FileCheck2,
  History,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { RETURN_REASON_CATALOG } from "@/config/appConfig";
import { useOfficerWorkspace } from "@/context/OfficerContext";
import {
  ConfirmDialog,
  DocStatusBadge,
  RuleStateBadge,
  StatusBadge,
} from "@/components/ui";
import type { ReturnReasonCode } from "@/types/officer";
import {
  getStageThresholdDays,
  getStageWaitingDays,
  isApplicationDelayed,
} from "@/utils/analytics";
import { formatDateTime } from "@/utils/date";

export function CaseDetailModal() {
  const {
    selectedCase,
    closeCase,
    dataMode,
    mutationsBlockedReason,
    submitDecision,
    submittingDecisionIds,
    capabilities,
  } = useOfficerWorkspace();

  const [decisionAction, setDecisionAction] = useState<"ACCEPT" | "RETURN">("ACCEPT");
  const [reasonCode, setReasonCode] = useState<ReturnReasonCode | "">("");
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setDecisionAction("ACCEPT");
    setReasonCode("");
    setNotes("");
    setValidationError(null);
    setFeedback(null);
    setConfirmOpen(false);
  }, [selectedCase?.id]);

  useEffect(() => {
    if (!selectedCase) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !confirmOpen) closeCase();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedCase, confirmOpen, closeCase]);

  if (!selectedCase) return null;

  const isBusy = Boolean(submittingDecisionIds[selectedCase.id]);
  const waitDays = getStageWaitingDays(selectedCase);
  const thresholdDays = getStageThresholdDays(selectedCase);
  const delayed = isApplicationDelayed(selectedCase);
  const isCompleted = selectedCase.status === "Completed";
  const alreadyVerified = selectedCase.status === "Verified";

  const handlePrepareSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);
    setFeedback(null);

    if (isBusy) return;

    if (decisionAction === "ACCEPT" && alreadyVerified) {
      setValidationError(
        "This application already has a recorded acceptance/verification status.",
      );
      return;
    }

    if (decisionAction === "RETURN" && !reasonCode) {
      setValidationError(
        "A valid return reason code is mandatory when returning an application for correction.",
      );
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmDecision = async () => {
    setConfirmOpen(false);
    setValidationError(null);
    setFeedback(null);

    try {
      const result = await submitDecision({
        applicationId: selectedCase.id,
        decision: decisionAction,
        reasonCode: decisionAction === "RETURN" ? (reasonCode as ReturnReasonCode) : undefined,
        notes: notes.trim() || undefined,
      });

      setFeedback({
        type: "success",
        message:
          decisionAction === "ACCEPT"
            ? `Simulated acceptance recorded (${result.auditEvent.eventId}). Queue, dashboard KPIs, escalations, and audit history have been synchronized.`
            : `Application returned for correction under ${reasonCode} (${result.auditEvent.eventId}). Root-cause clusters, KPIs, and audit history updated.`,
      });
      setReasonCode("");
      setNotes("");
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to record decision.",
      });
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-modal-title"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget && !isBusy) closeCase();
        }}
      >
        <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
                  <ShieldCheck size={12} />
                  {dataMode === "demo" ? "Synthetic demo record" : "Backend record"}
                </span>
                <StatusBadge status={selectedCase.status} />
                {delayed && (
                  <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-red-700 ring-1 ring-inset ring-red-200">
                    Exceeds stage SLA ({waitDays}d / {thresholdDays}d)
                  </span>
                )}
              </div>
              <h2 id="case-modal-title" className="text-lg font-bold text-slate-950 sm:text-xl">
                {selectedCase.applicantName}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-slate-500">
                {selectedCase.id} · Ref: {selectedCase.applicantMaskedRef}
              </p>
            </div>
            <button
              onClick={closeCase}
              disabled={isBusy}
              className="icon-button shrink-0"
              aria-label="Close case details"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
            {/* Core application metadata */}
            <div className="grid gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Scheme
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {selectedCase.scheme}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Institute
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {selectedCase.institute ?? "Not applicable (PM-KISAN Direct)"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  District
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {selectedCase.district}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Submitted timestamp
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {formatDateTime(selectedCase.submittedAt)}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Current processing stage
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {selectedCase.stage}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  Stage waiting duration
                </p>
                <p className={`mt-1 text-xs font-bold ${delayed ? "text-red-600" : "text-slate-900"}`}>
                  {waitDays} days (entered {formatDateTime(selectedCase.stageEnteredAt)})
                </p>
              </div>
            </div>

            {/* Document checklist */}
            <section>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileCheck2 size={16} className="text-blue-600" /> Document Checklist &
                  Verification
                </h3>
                <span className="text-[11px] text-slate-400">
                  OCR extraction:{" "}
                  {capabilities.ocrExtractionEnabled ? "Enabled" : "Disabled / Manual review"}
                </span>
              </div>

              {selectedCase.documentVerificationSummary && (
                <p className="mb-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  {selectedCase.documentVerificationSummary}
                </p>
              )}

              {selectedCase.documents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                  No document verification records supplied for this application.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {selectedCase.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-col justify-between gap-2 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800">{doc.name}</p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {doc.category}
                          {doc.syntheticRef ? ` · Ref ${doc.syntheticRef}` : ""}
                          {doc.verifiedAt ? ` · Checked ${formatDateTime(doc.verifiedAt)}` : ""}
                        </p>
                        {doc.remarks && (
                          <p className="mt-1 text-[11px] text-slate-600">{doc.remarks}</p>
                        )}
                      </div>
                      <DocStatusBadge status={doc.verificationStatus} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Rule-wise assessment */}
            <section>
              <h3 className="mb-2.5 text-sm font-bold text-slate-900">
                Rule-wise Assessment
              </h3>
              {selectedCase.ruleAssessments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                  No rule assessment outcomes have been supplied by the verification backend.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedCase.ruleAssessments.map((rule) => (
                    <div
                      key={rule.ruleId}
                      className="rounded-xl border border-slate-200 p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            <span className="font-mono text-slate-500">{rule.ruleId}</span> ·{" "}
                            {rule.ruleTitle}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{rule.detail}</p>
                        </div>
                        <RuleStateBadge state={rule.state} />
                      </div>
                      {(rule.officialSourceUrl || rule.lastVerifiedAt) && (
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          {rule.lastVerifiedAt && (
                            <span>Last verified: {formatDateTime(rule.lastVerifiedAt)}</span>
                          )}
                          {rule.officialSourceUrl && (
                            <a
                              href={rule.officialSourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                            >
                              Official scheme portal <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Officer decision workflow */}
            <section className="rounded-2xl border border-blue-200 bg-blue-50/45 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-950">
                    Officer Decision Workflow{" "}
                    {dataMode === "demo" ? "(Simulated)" : "(Backend)"}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {dataMode === "demo"
                      ? "Actions recorded here are local demo simulations and do not represent official government approval or guaranteed eligibility."
                      : "Decisions are submitted to the authoritative Spring Boot backend."}
                  </p>
                </div>
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`mb-4 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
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

              {isCompleted ? (
                <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                  This application is marked <strong>Completed</strong> and is locked against
                  further officer decisions.
                </p>
              ) : (
                <form onSubmit={handlePrepareSubmit} className="space-y-4">
                  {mutationsBlockedReason && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
                    >
                      <AlertCircle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                      <span>{mutationsBlockedReason}</span>
                    </div>
                  )}

                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDecisionAction("ACCEPT");
                        setValidationError(null);
                      }}
                      disabled={alreadyVerified || Boolean(mutationsBlockedReason) || isBusy}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        decisionAction === "ACCEPT"
                          ? "border-blue-600 bg-blue-600 text-white shadow"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <CheckCircle2 size={15} />
                      Record simulated acceptance
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDecisionAction("RETURN");
                        setValidationError(null);
                      }}
                      disabled={Boolean(mutationsBlockedReason) || isBusy}
                      className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                        decisionAction === "RETURN"
                          ? "border-orange-600 bg-orange-600 text-white shadow"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <RotateCcw size={15} />
                      Return for correction
                    </button>
                  </div>

                  {decisionAction === "RETURN" && (
                    <div>
                      <label
                        htmlFor="return-reason-select"
                        className="mb-1.5 block text-xs font-bold text-slate-800"
                      >
                        Return reason code <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="return-reason-select"
                        value={reasonCode}
                        onChange={(e) => {
                          setReasonCode(e.target.value as ReturnReasonCode | "");
                          setValidationError(null);
                        }}
                        className="control w-full"
                      >
                        <option value="">Select a mandatory return reason code...</option>
                        {RETURN_REASON_CATALOG.map((item) => (
                          <option key={item.code} value={item.code}>
                            {item.code} — {item.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="officer-decision-notes"
                      className="mb-1.5 block text-xs font-bold text-slate-800"
                    >
                      Officer notes (optional)
                    </label>
                    <textarea
                      id="officer-decision-notes"
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add verification observations or correction guidance..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>

                  {validationError && (
                    <p
                      role="alert"
                      className="flex items-center gap-2 text-xs font-semibold text-red-700"
                    >
                      <AlertCircle size={14} /> {validationError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isBusy || Boolean(mutationsBlockedReason)}
                      className="primary-button disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isBusy
                        ? "Recording decision..."
                        : decisionAction === "ACCEPT"
                          ? "Confirm Simulated Acceptance"
                          : "Confirm Return for Correction"}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Previous decisions & Chronological history */}
            <div className="grid gap-5 lg:grid-cols-2">
              <section>
                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Clock3 size={15} className="text-slate-500" /> Previous Decisions (
                  {selectedCase.previousDecisions.length})
                </h3>
                {selectedCase.previousDecisions.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                    No prior officer decisions recorded.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedCase.previousDecisions
                      .slice()
                      .reverse()
                      .map((dec) => (
                        <div
                          key={dec.id}
                          className="rounded-xl border border-slate-200 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">
                              {dec.decision} ({dec.previousStatus} → {dec.resultingStatus})
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {formatDateTime(dec.timestamp)}
                            </span>
                          </div>
                          {dec.reasonCode && (
                            <p className="mt-1 font-mono text-[11px] font-semibold text-orange-700">
                              Reason: {dec.reasonCode}
                            </p>
                          )}
                          {dec.notes && (
                            <p className="mt-1 text-slate-600">{dec.notes}</p>
                          )}
                          <p className="mt-1 text-[10px] text-slate-400">
                            Officer: {dec.officerId}
                            {dec.isSimulated ? " · Simulated decision" : ""}
                          </p>
                        </div>
                      ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <History size={15} className="text-slate-500" /> Chronological History (
                  {selectedCase.history.length})
                </h3>
                {selectedCase.history.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500">
                    No timeline events recorded.
                  </p>
                ) : (
                  <ol className="space-y-2">
                    {selectedCase.history
                      .slice()
                      .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))
                      .map((ev) => (
                        <li
                          key={ev.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <span className="font-bold text-slate-800">{ev.type}</span>
                            <span className="text-[10px] text-slate-400">
                              {formatDateTime(ev.timestamp)}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-600">{ev.summary}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {ev.actorRole} ({ev.actorId})
                            {ev.stage ? ` · ${ev.stage}` : ""}
                          </p>
                        </li>
                      ))}
                  </ol>
                )}
              </section>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 bg-slate-50 px-5 py-3.5 sm:px-6">
            <button onClick={closeCase} disabled={isBusy} className="secondary-button">
              Close Case
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={
          decisionAction === "ACCEPT"
            ? "Confirm simulated acceptance?"
            : "Confirm return for correction?"
        }
        description={
          decisionAction === "ACCEPT"
            ? `Record simulated acceptance for ${selectedCase.id} (${selectedCase.applicantName})? This updates demo state and audit history and does not issue official government approval.`
            : `Return ${selectedCase.id} (${selectedCase.applicantName}) for correction under reason code ${reasonCode}? This will update application status, root-cause metrics, and audit history.`
        }
        confirmLabel={
          decisionAction === "ACCEPT" ? "Record Acceptance" : "Return Application"
        }
        confirmTone={decisionAction === "RETURN" ? "danger" : "primary"}
        busy={isBusy}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmDecision()}
      />
    </>
  );
}
