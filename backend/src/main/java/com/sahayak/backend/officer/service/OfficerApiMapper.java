package com.sahayak.backend.officer.service;

import com.sahayak.backend.officer.dto.DecisionPayloadDto;
import com.sahayak.backend.officer.dto.OfficerDecisionRequest;
import com.sahayak.backend.officer.model.OfficerAction;
import com.sahayak.backend.officer.exception.InvalidOfficerRequestException;

public final class OfficerApiMapper {

    private OfficerApiMapper() {}

    public static OfficerAction toDatabaseAction(String decision) {

        if (decision == null) {
            throw new InvalidOfficerRequestException(
                "Decision is required."
            );
        }

        return switch (decision) {
            case "ACCEPT" -> OfficerAction.APPROVE;
            case "RETURN" -> OfficerAction.RETURN;
            default -> throw new InvalidOfficerRequestException(
                "Unsupported officer decision."
            );
        };
    }

    public static String toFrontendAction(OfficerAction action) {

        return switch (action) {
            case APPROVE -> "ACCEPT";
            case RETURN -> "RETURN";
        };
    }

    public static OfficerDecisionRequest toInternalRequest(
            Long pathApplicationId,
            DecisionPayloadDto payload,
            String trustedOfficerId) {

        if (payload == null) {
            throw new InvalidOfficerRequestException(
                "Decision payload is required."
            );
        }

        Long applicationId;

        try {
            applicationId = Long.valueOf(payload.applicationId());
        } catch (NumberFormatException ex) {
            throw new InvalidOfficerRequestException(
                "Invalid application ID."
            );
        }

        if (!applicationId.equals(pathApplicationId)) {
            throw new InvalidOfficerRequestException(
                "Application ID does not match request path."
            );
        }

        OfficerAction action = toDatabaseAction(payload.decision());

        OfficerDecisionRequest request = new OfficerDecisionRequest(
            applicationId,
            action,
            action == OfficerAction.RETURN
                ? payload.reasonCode()
                : null,
            payload.notes(),
            trustedOfficerId
        );

        OfficerRequestValidator.validate(request);

        return request;
    }
}
