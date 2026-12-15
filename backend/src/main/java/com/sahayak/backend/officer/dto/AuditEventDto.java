package com.sahayak.backend.officer.dto;

public record AuditEventDto(
    String eventId,
    String officerId,
    String applicationId,
    String action,
    String timestamp,
    String previousStatus,
    String resultingStatus,
    String reasonCode,
    String notes,
    boolean isSimulated
) {}
