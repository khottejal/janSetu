package com.jansetu.workforce.service.helper;

import java.time.Instant;
import java.util.Map;

public interface EventBridgePublisher {
    void publishDomainEvent(String detailType, Map<String, Object> detail);
    void scheduleVotingEvaluation(String semanticIssueId, Instant triggerAt);
}
