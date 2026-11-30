package com.jansetu.workforce.dto;

import java.util.List;
import java.util.Map;

public record WorkOrderDto(
        String semanticIssueId,
        String status,
        String departmentCode,
        String category,
        String subcategory,
        String severity,
        String reportedAddress,
        double latitude,
        double longitude,
        String officeId,
        String officeName,
        String hierarchyType,
        int supportCount,
        int evidenceCount,
        int aiEstimatedHours,
        String aiResolutionDeadline,
        String createdAt,
        String viewedAt,
        String delegatedToOfficerId,
        String delegatedToName,
        String internalDirective,
        MediaPreview beforeMedia,
        String socialMediaPostUrl,
        boolean dlpFlagged,
        List<Map<String, String>> timeline
) {
    public record MediaPreview(String type, String url, String thumbnail) {}
}
