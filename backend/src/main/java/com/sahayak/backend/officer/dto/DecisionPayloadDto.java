package com.sahayak.backend.officer.dto;

public record DecisionPayloadDto(
    String applicationId,
    String decision,
    String reasonCode,
    String notes,
    String officerId
) {}
