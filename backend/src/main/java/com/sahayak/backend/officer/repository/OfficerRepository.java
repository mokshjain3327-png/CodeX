package com.sahayak.backend.officer.repository;

import java.util.List;
import com.sahayak.backend.officer.dto.OfficerQueueItem;
import com.sahayak.backend.officer.dto.ReturnReasonDto;

public interface OfficerRepository {

    List<OfficerQueueItem> findPendingApplications();

    List<ReturnReasonDto> findReturnReasons();
}
