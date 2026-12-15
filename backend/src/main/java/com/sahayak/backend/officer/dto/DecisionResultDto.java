package com.sahayak.backend.officer.dto;

public record DecisionResultDto(
    ApplicationRecordDto application,
    AuditEventDto auditEvent
) {}
