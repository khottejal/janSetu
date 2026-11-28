package com.jansetu.workforce.dto;

public record KillSwitchStateDto(
        boolean paused,
        String reason,
        String updatedAt,
        String updatedBy,
        int districtHourlyPostsUsed,
        int districtHourlyPostsCap
) {}
