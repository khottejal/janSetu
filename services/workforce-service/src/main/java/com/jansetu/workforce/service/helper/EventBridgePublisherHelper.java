package com.jansetu.workforce.service.helper;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.eventbridge.EventBridgeClient;
import software.amazon.awssdk.services.eventbridge.model.PutEventsRequest;
import software.amazon.awssdk.services.eventbridge.model.PutEventsRequestEntry;
import software.amazon.awssdk.services.scheduler.SchedulerClient;
import software.amazon.awssdk.services.scheduler.model.*;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Component
public class EventBridgePublisherHelper implements EventBridgePublisher {
    private static final DateTimeFormatter SCHEDULE_FMT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss").withZone(ZoneOffset.UTC);

    private final EventBridgeClient eventBridge;
    private final SchedulerClient scheduler;
    private final ObjectMapper objectMapper;
    private final String eventBusName;
    private final String schedulerRoleArn;
    private final String votingEvaluateLambdaArn;

    public EventBridgePublisherHelper(
            EventBridgeClient eventBridge,
            SchedulerClient scheduler,
            ObjectMapper objectMapper,
            @Value("${jansetu.aws.event-bus-name}") String eventBusName,
            @Value("${jansetu.aws.scheduler-role-arn:}") String schedulerRoleArn,
            @Value("${jansetu.aws.voting-evaluate-lambda-arn:}") String votingEvaluateLambdaArn
    ) {
        this.eventBridge = eventBridge;
        this.scheduler = scheduler;
        this.objectMapper = objectMapper;
        this.eventBusName = eventBusName;
        this.schedulerRoleArn = schedulerRoleArn;
        this.votingEvaluateLambdaArn = votingEvaluateLambdaArn;
    }

    public void publishDomainEvent(String detailType, Map<String, Object> detail) {
        if (eventBusName == null || eventBusName.isBlank()) {
            throw new IllegalStateException("EVENT_BUS_NAME is required to publish workforce events.");
        }
        String detailJson;
        try {
            detailJson = objectMapper.writeValueAsString(detail);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Unable to serialize workforce event " + detailType + ".", ex);
        }
        var response = eventBridge.putEvents(PutEventsRequest.builder()
                .entries(PutEventsRequestEntry.builder()
                        .eventBusName(eventBusName)
                        .source("jansetu.workforce")
                        .detailType(detailType)
                        .detail(detailJson)
                        .build())
                .build());
        if (response.failedEntryCount() != null && response.failedEntryCount() > 0) {
            throw new IllegalStateException(
                    "EventBridge rejected " + response.failedEntryCount() + " workforce event(s) of type " + detailType + "."
            );
        }
    }

    public void scheduleVotingEvaluation(String semanticIssueId, Instant triggerAt) {
        if (schedulerRoleArn == null || schedulerRoleArn.isBlank()
                || votingEvaluateLambdaArn == null || votingEvaluateLambdaArn.isBlank()) {
            throw new IllegalStateException(
                    "EVENTBRIDGE_SCHEDULER_ROLE_ARN and VOTING_EVALUATE_FUNCTION_ARN are required to schedule voting."
            );
        }
        String safeName = ("vote-" + semanticIssueId + "-" + triggerAt.getEpochSecond())
                .replaceAll("[^A-Za-z0-9_.-]", "-");
        safeName = safeName.substring(0, Math.min(60, safeName.length()));
        String payload;
        try {
            payload = objectMapper.writeValueAsString(Map.of(
                    "action", "EVALUATE_VOTING",
                    "semanticIssueId", semanticIssueId
            ));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Unable to serialize voting evaluation schedule.", ex);
        }

        scheduler.createSchedule(CreateScheduleRequest.builder()
                .name(safeName)
                .scheduleExpression("at(" + SCHEDULE_FMT.format(triggerAt) + ")")
                .scheduleExpressionTimezone("UTC")
                .flexibleTimeWindow(FlexibleTimeWindow.builder()
                        .mode(FlexibleTimeWindowMode.OFF)
                        .build())
                .actionAfterCompletion(ActionAfterCompletion.DELETE)
                .target(Target.builder()
                        .arn(votingEvaluateLambdaArn)
                        .roleArn(schedulerRoleArn)
                        .input(payload)
                        .build())
                .build());
    }
}
