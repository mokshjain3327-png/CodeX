package com.sahayak.backend.officer.service;

import java.util.List;
import java.util.Objects;

import com.sahayak.backend.officer.dto.*;
import com.sahayak.backend.officer.repository.*;

public class DefaultOfficerService implements OfficerService {

    private final OfficerRepository officerRepository;

    private final JdbcOfficerDecisionRepository decisionRepository;

    private final JdbcOfficerAuditRepository auditRepository;

    public DefaultOfficerService(
            OfficerRepository officerRepository,
            JdbcOfficerDecisionRepository decisionRepository,
            JdbcOfficerAuditRepository auditRepository) {

        this.officerRepository =
            Objects.requireNonNull(officerRepository);

        this.decisionRepository =
            Objects.requireNonNull(decisionRepository);

        this.auditRepository =
            Objects.requireNonNull(auditRepository);
    }

    @Override
    public List<OfficerQueueItem> getPendingApplications() {

        return officerRepository.findPendingApplications();
    }

    @Override
    public OfficerDecisionResponse decide(
            OfficerDecisionRequest request) {

        OfficerRequestValidator.validate(request);

        return decisionRepository.decide(request);
    }

    @Override
    public List<ReturnReasonDto> getReturnReasons() {

        return officerRepository.findReturnReasons();
    }

    public List<AuditEventDto> getAuditEvents() {

        return auditRepository.findAll();
    }

    public CapabilitiesDto getCapabilities() {

        return new CapabilitiesDto(
            false,
            false,
            false,
            "backend-config"
        );
    }
}
