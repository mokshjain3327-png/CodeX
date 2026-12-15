package com.sahayak.backend.officer.dto;

import java.time.LocalDateTime;
import com.sahayak.backend.officer.model.ApplicationStage;
import com.sahayak.backend.officer.model.ApplicationStatus;

public record OfficerQueueItem(
    Long applicationId,
    Long citizenId,
    String citizenName,
    String schemeId,
    String schemeName,
    Long instituteId,
    String instituteName,
    ApplicationStage stage,
    ApplicationStatus status,
    LocalDateTime createdAt,
    LocalDateTime stageEnteredAt,
    long daysWaiting
) {}
