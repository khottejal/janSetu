package com.jansetu.workforce.entity;

public record TeamMemberEntity(
        String userId,
        String officerId,
        String name,
        String designation,
        String role,
        String deptCode,
        String officeId,
        String districtCode,
        int activeAssignedCount
) {}
