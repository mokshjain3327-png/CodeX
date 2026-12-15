package com.sahayak.backend.officer.dto;

import com.sahayak.backend.officer.model.OfficerAction;

public record OfficerDecisionRequest(
    Long applicationId,
    OfficerAction action,
    String reasonCode,
    String note,
    String officerId
) {}
