package com.jansetu.workforce.dto;

public record TeamOfficerDto(
        String officerId,
        String name,
        String designation,
        String departmentCode,
        String officeId,
        String officeName,
        int activeAssignedCount
) {}
