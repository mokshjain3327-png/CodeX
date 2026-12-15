package com.sahayak.backend.officer.service;

import java.util.List;
import java.util.Objects;

import com.sahayak.backend.officer.dto.*;
import com.sahayak.backend.officer.repository.*;
import com.sahayak.backend.officer.model.OfficerAction;

public class OfficerApiService {

    private final DefaultOfficerService officerService;

    private final JdbcOfficerApplicationRepository
        applicationRepository;

    public OfficerApiService(
            DefaultOfficerService officerService,
            JdbcOfficerApplicationRepository applicationRepository) {

        this.officerService =
            Objects.requireNonNull(officerService);

        this.applicationRepository =
            Objects.requireNonNull(applicationRepository);
    }

    public List<ApplicationRecordDto> getApplications() {

        return applicationRepository.findAll();
    }

    public ApplicationRecordDto getApplication(Long id) {

        return applicationRepository.findById(id);
    }

    public List<AuditEventDto> getAuditEvents() {

        return officerService.getAuditEvents();
    }

    public List<ReturnReasonDto> getReturnReasons() {

        return officerService.getReturnReasons();
    }

    public CapabilitiesDto getCapabilities() {

        return officerService.getCapabilities();
    }

    public DecisionResultDto decide(
            Long applicationId,
            DecisionPayloadDto payload,
            String trustedOfficerId) {

        OfficerDecisionRequest request =
            OfficerApiMapper.toInternalRequest(
                applicationId,
                payload,
                trustedOfficerId
            );

        OfficerDecisionResponse response =
            officerService.decide(request);

        ApplicationRecordDto application =
            applicationRepository.findById(applicationId);

        boolean returned =
            request.action() == OfficerAction.RETURN;

        AuditEventDto auditEvent = new AuditEventDto(
            String.valueOf(response.auditId()),
            request.officerId(),
            String.valueOf(applicationId),
            "BACKEND_DECISION",
            response.decidedAt().toString(),
            "Pending",
            returned ? "Returned" : "Completed",
            returned ? request.reasonCode() : null,
            request.note(),
            false
        );

        return new DecisionResultDto(
            application,
            auditEvent
        );
    }
}
