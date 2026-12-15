package com.sahayak.backend.officer.service;

import com.sahayak.backend.officer.dto.OfficerDecisionRequest;
import com.sahayak.backend.officer.model.OfficerAction;
import com.sahayak.backend.officer.exception.InvalidOfficerRequestException;

public final class OfficerRequestValidator {

    private OfficerRequestValidator() {}

    public static void validate(OfficerDecisionRequest request) {

        if (request == null) {
            throw new InvalidOfficerRequestException(
                "Decision request is required."
            );
        }

        if (request.applicationId() == null
                || request.applicationId() <= 0) {
            throw new InvalidOfficerRequestException(
                "A valid application ID is required."
            );
        }

        if (request.action() == null) {
            throw new InvalidOfficerRequestException(
                "Officer action is required."
            );
        }

        if (request.officerId() == null
                || request.officerId().isBlank()
                || request.officerId().length() > 40) {
            throw new InvalidOfficerRequestException(
                "A valid officer ID is required."
            );
        }

        if (request.action() == OfficerAction.RETURN
                && (request.reasonCode() == null
                || request.reasonCode().isBlank())) {
            throw new InvalidOfficerRequestException(
                "Return reason is mandatory."
            );
        }

        if (request.reasonCode() != null
                && request.reasonCode().length() > 40) {
            throw new InvalidOfficerRequestException(
                "Return reason exceeds 40 characters."
            );
        }

        if (request.note() != null
                && request.note().length() > 1000) {
            throw new InvalidOfficerRequestException(
                "Decision note exceeds 1000 characters."
            );
        }
    }
}
