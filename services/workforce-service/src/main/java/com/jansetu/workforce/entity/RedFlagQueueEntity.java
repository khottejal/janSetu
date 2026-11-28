package com.jansetu.workforce.entity;

public record RedFlagQueueEntity(
        String semanticIssueId,
        String queueStatus,
        String reasonCode,
        String explanation,
        String onSiteProofMediaKey,
        String officerId,
        String officerName,
        String officerDesignation,
        double officerLatitude,
        double officerLongitude,
        double geofenceDistanceMeters,
        String flaggedAt
) {}
