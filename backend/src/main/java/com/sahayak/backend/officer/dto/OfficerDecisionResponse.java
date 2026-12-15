package com.sahayak.backend.officer.dto;

import java.time.LocalDateTime;
import com.sahayak.backend.officer.model.ApplicationStage;
import com.sahayak.backend.officer.model.ApplicationStatus;

public record OfficerDecisionResponse(
    Long decisionId,
    Long applicationId,
    ApplicationStage newStage,
    ApplicationStatus newStatus,
    LocalDateTime decidedAt,
    Long auditId
) {}
