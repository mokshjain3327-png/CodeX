package com.sahayak.backend.officer.service;

import java.util.List;

import com.sahayak.backend.officer.dto.OfficerQueueItem;
import com.sahayak.backend.officer.dto.OfficerDecisionRequest;
import com.sahayak.backend.officer.dto.OfficerDecisionResponse;
import com.sahayak.backend.officer.dto.ReturnReasonDto;

public interface OfficerService {

    List<OfficerQueueItem> getPendingApplications();

    OfficerDecisionResponse decide(
        OfficerDecisionRequest request
    );

    List<ReturnReasonDto> getReturnReasons();
}
