package com.sahayak.backend.officer.controller;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import com.sahayak.backend.officer.dto.*;
import com.sahayak.backend.officer.service.OfficerApiService;

@RestController
@RequestMapping("/api/officer")
public class OfficerController {

    private final OfficerApiService officerApiService;

    public OfficerController(OfficerApiService officerApiService) {
        this.officerApiService = officerApiService;
    }

    @GetMapping("/applications")
    public List<ApplicationRecordDto> getApplications() {

        return officerApiService.getApplications();
    }

    @GetMapping("/applications/{id}")
    public ApplicationRecordDto getApplication(
            @PathVariable("id") Long id) {

        return officerApiService.getApplication(id);
    }

    @PostMapping("/applications/{id}/decision")
    public DecisionResultDto decide(
            @PathVariable("id") Long id,
            @RequestBody DecisionPayloadDto payload,
            Principal principal) {

        if (principal == null ||
                principal.getName() == null ||
                principal.getName().isBlank()) {

            throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authenticated officer identity is required."
            );
        }

        return officerApiService.decide(
            id,
            payload,
            principal.getName()
        );
    }

    @GetMapping("/audit-events")
    public List<AuditEventDto> getAuditEvents() {

        return officerApiService.getAuditEvents();
    }

    @GetMapping("/return-reasons")
    public List<ReturnReasonDto> getReturnReasons() {

        return officerApiService.getReturnReasons();
    }

    @GetMapping("/capabilities")
    public CapabilitiesDto getCapabilities() {

        return officerApiService.getCapabilities();
    }
}
