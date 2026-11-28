package com.jansetu.workforce.entity;

public record KillSwitchConfigEntity(
        boolean paused,
        String reason,
        String updatedAt,
        String updatedBy
) {}
