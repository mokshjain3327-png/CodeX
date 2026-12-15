package com.sahayak.backend.officer.dto;

public record CapabilitiesDto(
    boolean aiDraftingEnabled,
    boolean ocrExtractionEnabled,
    boolean noticeWorkflowSupported,
    String source
) {}
