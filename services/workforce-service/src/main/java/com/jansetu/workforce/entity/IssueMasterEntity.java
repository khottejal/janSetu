package com.jansetu.workforce.entity;

import java.util.List;
import java.util.Map;

public record IssueMasterEntity(
        String semanticIssueId,
        String status,
        String deptCode,
        String departmentName,
        String subcategory,
        String severity,
        String reportedAddress,
        double latitude,
        double longitude,
        String districtCode,
        String officeId,
        String officeName,
        String hierarchyType,
        String deptHeadUserId,
        String officeHeadUserId,
        String reportedByUserId,
        int supportCount,
        int evidenceCount,
        int aiEstimatedHours,
        long aiDeadlineAt,
        String aiResolutionDeadline,
        String createdAt,
        String viewedAt,
        String resolvedAt,
        String delegatedToOfficerId,
        String delegatedToName,
        String internalDirective,
        String mediaType,
        String processedKey,
        String thumbnailKey,
        String socialMediaPostUrl,
        boolean dlpActive,
        List<Map<String, String>> timeline
) {}
