package com.jansetu.workforce.dto;

import java.util.List;

public record DeptAnalyticsDto(
        int activeTickets,
        int resolvedThisWeek,
        double aiSlaCompliancePercent,
        double avgFixHours,
        double avgAiEstimatedHours,
        int breachRiskCount,
        int unviewedWarningCount,
        List<WeeklyTrendPoint> weeklyTrend,
        List<JeLeaderboardRow> jeLeaderboard,
        List<HotspotRow> hotspots
) {
    public record WeeklyTrendPoint(String day, int resolved, int breached) {}
    public record JeLeaderboardRow(String officerId, String name, String wardOrBlock, int slaPercent, double avgHours, int resolvedCount) {}
    public record HotspotRow(String corridor, String officeCode, int count, String severity) {}
}
