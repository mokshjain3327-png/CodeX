import {
  DEFAULT_DEMO_CAPABILITIES,
  RETURN_REASON_MAP,
} from "@/config/appConfig";
import { createSyntheticDemoFixtures } from "@/mocks/syntheticDataset";
import { ServiceError, type OfficerDataAdapter } from "@/services/officerService";
import type {
  ApplicationRecord,
  ApplicationStatus,
  AuditEvent,
  DecisionPayload,
  InstituteNotice,
  NoticeSendPayload,
  ProcessingStage,
  WorkspaceSnapshot,
} from "@/types/officer";

const NEXT_STAGE_MAP: Record<ProcessingStage, ProcessingStage | null> = {
  "Document Review": "Institute Verification",
  "Institute Verification": "Eligibility Check",
  "Eligibility Check": "Payment Approval",
  "Payment Approval": null,
};

function cloneSnapshot(snapshot: WorkspaceSnapshot): WorkspaceSnapshot {
  return structuredClone(snapshot);
}

/**
 * Isolated Demo Mode adapter.
 * - Starts completely EMPTY on initialisation (zero-data-first architecture).
 * - Populates synthetic fixtures only on explicit user trigger (`loadDemoFixtures`).
 * - Supports full simulated officer decision & notice workflows in memory.
 */
export class DemoOfficerAdapter implements OfficerDataAdapter {
  readonly mode = "demo" as const;

  private state: WorkspaceSnapshot = {
    applications: [],
    auditEvents: [],
    notices: [],
    capabilities: { ...DEFAULT_DEMO_CAPABILITIES },
  };

  private inFlightDecisionIds = new Set<string>();

  async fetchWorkspace(signal?: AbortSignal): Promise<WorkspaceSnapshot> {
    if (signal?.aborted) {
      throw new ServiceError("Request aborted.", "ABORTED");
    }
    return cloneSnapshot(this.state);
  }

  async loadDemoFixtures(): Promise<WorkspaceSnapshot> {
    const fixtures = createSyntheticDemoFixtures();
    this.state = {
      applications: fixtures.applications,
      auditEvents: fixtures.auditEvents,
      notices: fixtures.notices,
      capabilities: { ...DEFAULT_DEMO_CAPABILITIES },
    };
    return cloneSnapshot(this.state);
  }

  async resetDemoFixtures(): Promise<WorkspaceSnapshot> {
    this.state = {
      applications: [],
      auditEvents: [],
      notices: [],
      capabilities: { ...DEFAULT_DEMO_CAPABILITIES },
    };
    return cloneSnapshot(this.state);
  }

  async submitDecision(
    payload: DecisionPayload,
    officerId: string,
  ): Promise<{ application: ApplicationRecord; auditEvent: AuditEvent }> {
    if (this.inFlightDecisionIds.has(payload.applicationId)) {
      throw new ServiceError(
        "Duplicate submission blocked: a decision is already being recorded for this application.",
        "VALIDATION",
      );
    }

    this.inFlightDecisionIds.add(payload.applicationId);

    try {
      // Brief deterministic micro-delay to verify loading states and duplicate guard in UI
      await new Promise((resolve) => setTimeout(resolve, 180));

      const targetIndex = this.state.applications.findIndex(
        (app) => app.id === payload.applicationId,
      );
      if (targetIndex === -1) {
        throw new ServiceError(
          `Application ${payload.applicationId} was not found in the active demo workspace.`,
          "VALIDATION",
        );
      }

      const current = this.state.applications[targetIndex];
      if (current.status === "Completed") {
        throw new ServiceError(
          "Completed applications cannot be modified in this simulated workflow.",
          "VALIDATION",
        );
      }

      if (current.status === "Verified" && payload.decision === "ACCEPT") {
        throw new ServiceError(
          "This application already has a recorded simulated acceptance.",
          "VALIDATION",
        );
      }

      if (payload.decision === "RETURN" && !payload.reasonCode) {
        throw new ServiceError(
          "Please select a valid return reason code before returning the application.",
          "VALIDATION",
        );
      }

      const nowIso = new Date().toISOString();
      const previousStatus: ApplicationStatus = current.status;
      const notes = payload.notes?.trim() || undefined;

      let updated: ApplicationRecord;
      let auditEvent: AuditEvent;

      if (payload.decision === "ACCEPT") {
        const nextStage = NEXT_STAGE_MAP[current.stage];
        const resultingStatus: ApplicationStatus =
          current.stage === "Payment Approval" ? "Verified" : "Verified";
        const decisionRecord = {
          id: `DEC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          decision: "ACCEPT" as const,
          officerId,
          timestamp: nowIso,
          previousStatus,
          resultingStatus,
          notes,
          isSimulated: true,
        };

        const historyEntries = [
          ...current.history,
          {
            id: `HIST-${Date.now()}-1`,
            timestamp: nowIso,
            type: "ACCEPTED" as const,
            stage: current.stage,
            actorId: officerId,
            actorRole: "Officer" as const,
            summary: nextStage
              ? `Simulated officer acceptance recorded at ${current.stage}; queued for ${nextStage} (non-official demo action).`
              : `Simulated final officer verification recorded at ${current.stage} (non-official demo action).`,
            fromStatus: previousStatus,
            toStatus: resultingStatus,
            notes,
          },
        ];

        updated = {
          ...current,
          status: resultingStatus,
          previousDecisions: [...current.previousDecisions, decisionRecord],
          history: historyEntries,
        };

        auditEvent = {
          eventId: `AUD-DEMO-${Date.now().toString().slice(-6)}`,
          officerId,
          applicationId: current.id,
          action: "SIMULATED_ACCEPT",
          timestamp: nowIso,
          previousStatus,
          resultingStatus,
          notes,
          isSimulated: true,
        };
      } else {
        const reasonCode = payload.reasonCode!;
        const reasonLabel = RETURN_REASON_MAP[reasonCode]?.label ?? reasonCode;
        const resultingStatus: ApplicationStatus = "Returned";

        const decisionRecord = {
          id: `DEC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          decision: "RETURN" as const,
          officerId,
          timestamp: nowIso,
          previousStatus,
          resultingStatus,
          reasonCode,
          notes,
          isSimulated: true,
        };

        const returnEvent = {
          id: `RET-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          applicationId: current.id,
          scheme: current.scheme,
          institute: current.institute,
          stage: current.stage,
          reasonCode,
          timestamp: nowIso,
          officerId,
          notes,
        };

        updated = {
          ...current,
          status: resultingStatus,
          stageEnteredAt: nowIso,
          previousDecisions: [...current.previousDecisions, decisionRecord],
          returnEvents: [...current.returnEvents, returnEvent],
          history: [
            ...current.history,
            {
              id: `HIST-${Date.now()}-2`,
              timestamp: nowIso,
              type: "RETURNED",
              stage: current.stage,
              actorId: officerId,
              actorRole: "Officer",
              summary: `Returned for correction (${reasonCode}: ${reasonLabel}).`,
              fromStatus: previousStatus,
              toStatus: resultingStatus,
              reasonCode,
              notes,
            },
          ],
        };

        auditEvent = {
          eventId: `AUD-DEMO-${Date.now().toString().slice(-6)}`,
          officerId,
          applicationId: current.id,
          action: "SIMULATED_RETURN",
          timestamp: nowIso,
          previousStatus,
          resultingStatus,
          reasonCode,
          notes,
          isSimulated: true,
        };
      }

      this.state.applications[targetIndex] = updated;
      this.state.auditEvents = [auditEvent, ...this.state.auditEvents];

      return {
        application: structuredClone(updated),
        auditEvent: structuredClone(auditEvent),
      };
    } finally {
      this.inFlightDecisionIds.delete(payload.applicationId);
    }
  }

  async sendNotice(
    payload: NoticeSendPayload,
    officerId: string,
  ): Promise<{ notice: InstituteNotice; auditEvent: AuditEvent }> {
    await new Promise((resolve) => setTimeout(resolve, 150));

    if (!payload.subject.trim() || !payload.body.trim()) {
      throw new ServiceError("Notice subject and body cannot be empty.", "VALIDATION");
    }

    const nowIso = new Date().toISOString();
    const notice: InstituteNotice = {
      id: `NTC-DEMO-${Date.now().toString().slice(-6)}`,
      clusterId: payload.clusterId,
      issueTitle: payload.issueTitle,
      reasonCode: payload.reasonCode,
      scheme: payload.scheme,
      institute: payload.institute,
      recipientLabel: payload.recipientLabel,
      recipientContactInfo: null, // Never fabricate recipient contact details
      subject: payload.subject.trim(),
      body: payload.body.trim(),
      generationMode: payload.generationMode,
      status: "Simulated Sent",
      createdAt: nowIso,
      sentAt: nowIso,
      officerId,
      evidenceApplicationIds: [...payload.evidenceApplicationIds],
      returnEventCount: payload.returnEventCount,
      isSimulated: true,
    };

    const auditEvent: AuditEvent = {
      eventId: `AUD-DEMO-${Date.now().toString().slice(-6)}`,
      officerId,
      applicationId: payload.evidenceApplicationIds[0] ?? "CLUSTER-NOTICE",
      action: "NOTICE_SENT_SIMULATED",
      timestamp: nowIso,
      notes: `Simulated notice ${notice.id} recorded for ${payload.recipientLabel} (${payload.evidenceApplicationIds.length} linked applications).`,
      isSimulated: true,
    };

    this.state.notices = [notice, ...this.state.notices];
    this.state.auditEvents = [auditEvent, ...this.state.auditEvents];

    return {
      notice: structuredClone(notice),
      auditEvent: structuredClone(auditEvent),
    };
  }
}
