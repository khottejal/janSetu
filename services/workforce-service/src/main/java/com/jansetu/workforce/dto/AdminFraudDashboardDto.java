package com.jansetu.workforce.dto;

import java.util.List;
import java.util.Map;

public record AdminFraudDashboardDto(
        List<RedFlagQueueItemDto> queue,
        KillSwitchStateDto killSwitch,
        List<Map<String, Object>> directory,
        List<Map<String, Object>> slaBenchmarks
) {}
