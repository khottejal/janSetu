package com.jansetu.workforce.dto;

public record RedFlagQueueItemDto(
        String semanticIssueId,
        String departmentCode,
        String category,
        String reportedAddress,
        double latitude,
        double longitude,
        int reporterCredibilityScore,
        String reporterMaskedId,
        int evidenceCount,
        WorkOrderDto.MediaPreview citizenMedia,
        String officerName,
        String officerDesignation,
        String reasonCode,
        String explanation,
        String onSiteProofUrl,
        double officerLatitude,
        double officerLongitude,
        double geofenceDistanceMeters,
        String flaggedAt
) {}
