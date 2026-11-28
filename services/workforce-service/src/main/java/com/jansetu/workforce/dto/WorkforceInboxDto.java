package com.jansetu.workforce.dto;

import java.util.List;

public record WorkforceInboxDto(
        List<WorkOrderDto> items,
        DeptAnalyticsDto analytics
) {}
