package com.sahayak.backend.officer.dto;

import java.util.List;

public record ApplicationRecordDto(
    String id,
    String applicantName,
    String applicantMaskedRef,
    String initials,
    String scheme,
    String institute,
    String district,
    String submittedAt,
    String stageEnteredAt,
    String completedAt,
    String stage,
    String status,
    List<DocumentDto> documents,
    String documentVerificationSummary,
    List<RuleAssessmentDto> ruleAssessments,
    List<DecisionSummaryDto> previousDecisions,
    List<HistoryEventDto> history,
    List<ReturnEventDto> returnEvents
) {

    public record DocumentDto(
        String id,
        String name,
        String category,
        String verificationStatus,
        String verifiedAt,
        String remarks,
        String syntheticRef
    ) {}

    public record RuleAssessmentDto(
        String ruleId,
        String ruleTitle,
        String state,
        String detail,
        String officialSourceUrl,
        String lastVerifiedAt
    ) {}

    public record DecisionSummaryDto(
        String id,
        String decision,
        String officerId,
        String timestamp,
        String previousStatus,
        String resultingStatus,
        String reasonCode,
        String notes,
        boolean isSimulated
    ) {}

    public record HistoryEventDto(
        String id,
        String timestamp,
        String type,
        String stage,
        String actorId,
        String actorRole,
        String summary,
        String fromStatus,
        String toStatus,
        String reasonCode,
        String notes
    ) {}

    public record ReturnEventDto(
        String id,
        String applicationId,
        String scheme,
        String institute,
        String stage,
        String reasonCode,
        String timestamp,
        String officerId,
        String notes
    ) {}
}
