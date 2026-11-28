package com.jansetu.workforce.repository.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.KillSwitchConfigEntity;
import com.jansetu.workforce.entity.RedFlagQueueEntity;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;

import java.io.IOException;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Repository
public class DynamoAdminGovernanceRepositoryImpl implements AdminGovernanceRepository {

    private final DynamoDbClient ddb;
    private final ObjectMapper objectMapper;
    private final String tableName;

    public DynamoAdminGovernanceRepositoryImpl(
            DynamoDbClient ddb,
            ObjectMapper objectMapper,
            @Value("${jansetu.aws.dynamo-table-name}") String tableName
    ) {
        this.ddb = ddb;
        this.objectMapper = objectMapper;
        this.tableName = tableName;
    }

    @Override
    public List<RedFlagQueueEntity> listPendingRedFlags() {
        var resp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk AND begins_with(GSI1_SK, :prefix)")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.adminFraudQueueGsi1Pk()),
                        ":prefix", AttributeValue.fromS("PENDING#")
                ))
                .scanIndexForward(false)
                .build());

        return resp.items().stream().map(m -> new RedFlagQueueEntity(
                str(m, "semanticIssueId", ""),
                "PENDING",
                str(m, "reasonCode", "DUPLICATE_MALICIOUS"),
                str(m, "explanation", ""),
                str(m, "onSiteProofMediaKey", ""),
                str(m, "officerId", ""),
                str(m, "officerName", "Field Officer"),
                str(m, "officerDesignation", "Junior Engineer"),
                num(m, "officerLatitude", 0),
                num(m, "officerLongitude", 0),
                num(m, "geofenceDistanceMeters", 0),
                str(m, "flaggedAt", "")
        )).toList();
    }

    @Override
    public KillSwitchConfigEntity getKillSwitchConfig() {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.globalConfigPk()),
                        "SK", AttributeValue.fromS(DynamoKeys.socialKillSwitchSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return new KillSwitchConfigEntity(false, "Default active policy", Instant.now().toString(), "SYSTEM");
        }
        var item = resp.item();
        boolean paused = item.containsKey("paused") && Boolean.TRUE.equals(item.get("paused").bool());
        return new KillSwitchConfigEntity(
                paused,
                str(item, "reason", "Active"),
                str(item, "updatedAt", Instant.now().toString()),
                str(item, "updatedBy", "ADMIN")
        );
    }

    @Override
    public KillSwitchConfigEntity updateKillSwitchConfig(boolean paused, String reason, String updatedBy, String nowIso) {
        ddb.putItem(PutItemRequest.builder()
                .tableName(tableName)
                .item(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.globalConfigPk()),
                        "SK", AttributeValue.fromS(DynamoKeys.socialKillSwitchSk()),
                        "paused", AttributeValue.fromBool(paused),
                        "reason", AttributeValue.fromS(reason),
                        "updatedBy", AttributeValue.fromS(updatedBy),
                        "updatedAt", AttributeValue.fromS(nowIso)
                ))
                .build());
        return new KillSwitchConfigEntity(paused, reason, nowIso, updatedBy);
    }

    @Override
    public int getReporterReputationScore(String reportedByUserId) {
        if (reportedByUserId == null || reportedByUserId.isBlank()) {
            return 100;
        }
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.userPk(reportedByUserId)),
                        "SK", AttributeValue.fromS(DynamoKeys.profileSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return 100;
        }
        return (int) num(resp.item(), "reputationScore", 100);
    }

    @Override
    public void discardRedFlaggedIssue(
            IssueMasterEntity issue, String discardReason, String auditNotes,
            boolean penalizeReporter, String adminName, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("DISCARDED"),
                "actor", AttributeValue.fromS("Admin " + adminName + " discarded: " + discardReason),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        List<TransactWriteItem> txItems = new ArrayList<>();
        // Keep sparse GSI3_PK removed forever on DISCARDED!
        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                ))
                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, discardReason = :dr, " +
                        "adminAuditNotes = :an, timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                        "REMOVE GSI3_PK, GSI3_SK")
                .expressionAttributeNames(Map.of("#st", "status"))
                .expressionAttributeValues(Map.of(
                        ":st", AttributeValue.fromS("DISCARDED"),
                        ":g1", AttributeValue.fromS("DISCARDED#" + nowEpoch),
                        ":g2", AttributeValue.fromS(issue.deptCode() + "#DISCARDED"),
                        ":dr", AttributeValue.fromS(discardReason),
                        ":an", AttributeValue.fromS(auditNotes == null ? "" : auditNotes),
                        ":empty", AttributeValue.fromL(List.of()),
                        ":entry", entryList
                ))
                .build()).build());

        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
                ))
                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                .expressionAttributeNames(Map.of("#st", "status"))
                .expressionAttributeValues(Map.of(
                        ":st", AttributeValue.fromS("DISCARDED"),
                        ":g1", AttributeValue.fromS(issue.deptCode() + "#DISCARDED#" + nowEpoch)
                ))
                .build()).build());

        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.redFlagSk())
                ))
                .updateExpression("SET GSI1_SK = :g1, verdict = :v, reviewedBy = :rb, reviewedAt = :ra")
                .expressionAttributeValues(Map.of(
                        ":g1", AttributeValue.fromS("DISCARDED#" + nowEpoch),
                        ":v", AttributeValue.fromS("DISCARDED"),
                        ":rb", AttributeValue.fromS(adminName),
                        ":ra", AttributeValue.fromS(nowIso)
                ))
                .build()).build());

        if (penalizeReporter && issue.reportedByUserId() != null && !issue.reportedByUserId().isBlank()) {
            txItems.add(TransactWriteItem.builder().update(Update.builder()
                    .tableName(tableName)
                    .key(Map.of(
                            "PK", AttributeValue.fromS(DynamoKeys.userPk(issue.reportedByUserId())),
                            "SK", AttributeValue.fromS(DynamoKeys.profileSk())
                    ))
                    .updateExpression("ADD reputationScore :penalty")
                    .expressionAttributeValues(Map.of(":penalty", AttributeValue.fromN("-20")))
                    .build()).build());
        }

        ddb.transactWriteItems(TransactWriteItemsRequest.builder().transactItems(txItems).build());
    }

    @Override
    public void dismissRedFlagToWorkInProgress(
            IssueMasterEntity issue, String auditNotes, String adminName, String nowIso, long nowEpoch
    ) {
        long deadlineEpoch = issue.aiDeadlineAt() > 0 ? issue.aiDeadlineAt() : (nowEpoch + 48L * 3600L);
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("WORK_IN_PROGRESS"),
                "actor", AttributeValue.fromS("Admin " + adminName + " dismissed Red Flag -> Resumed SLA"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        // CRITICAL: RE-ATTACH sparse GSI3_PK = SLA#PENDING so SLA tracker resumes monitoring!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                                ))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "GSI3_PK = :g3pk, GSI3_SK = :g3sk, adminAuditNotes = :an, " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry)")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.ofEntries(
                                        Map.entry(":st", AttributeValue.fromS("WORK_IN_PROGRESS")),
                                        Map.entry(":g1", AttributeValue.fromS("WORK_IN_PROGRESS#" + nowEpoch)),
                                        Map.entry(":g2", AttributeValue.fromS(issue.deptCode() + "#WORK_IN_PROGRESS")),
                                        Map.entry(":g3pk", AttributeValue.fromS(DynamoKeys.slaGsi3Pk())),
                                        Map.entry(":g3sk", AttributeValue.fromS(String.valueOf(deadlineEpoch))),
                                        Map.entry(":an", AttributeValue.fromS(auditNotes == null ? "" : auditNotes)),
                                        Map.entry(":empty", AttributeValue.fromL(List.of())),
                                        Map.entry(":entry", entryList)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
                                ))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_IN_PROGRESS"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#WORK_IN_PROGRESS#" + nowEpoch)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.redFlagSk())
                                ))
                                .updateExpression("SET GSI1_SK = :g1, verdict = :v, reviewedBy = :rb, reviewedAt = :ra")
                                .expressionAttributeValues(Map.of(
                                        ":g1", AttributeValue.fromS("DISMISSED#" + nowEpoch),
                                        ":v", AttributeValue.fromS("DISMISSED"),
                                        ":rb", AttributeValue.fromS(adminName),
                                        ":ra", AttributeValue.fromS(nowIso)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public int getDistrictHourlySocialPostsUsed(String districtCode) {
        String hourBucket = DateTimeFormatter.ofPattern("yyyyMMddHH")
                .withZone(ZoneOffset.UTC)
                .format(Instant.now());
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS("RATELIMIT#SOCIAL#" + districtCode + "#" + hourBucket),
                        "SK", AttributeValue.fromS("COUNTER")
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return 0;
        }
        return (int) num(resp.item(), "postCount", 0);
    }

    @Override
    public List<Map<String, Object>> loadJurisdictionDirectoryRows() {
        List<Map<String, Object>> rows = new ArrayList<>();
        var resource = new ClassPathResource("office_directory.json");
        try (var input = resource.getInputStream()) {
            Map<String, Object> directory = objectMapper.readValue(input, new TypeReference<>() {});
            for (var entry : directory.entrySet()) {
                if (!(entry.getValue() instanceof Map<?, ?> deptMap)) continue;
                String deptCode = entry.getKey();
                for (var officeEntry : deptMap.entrySet()) {
                    if (!(officeEntry.getValue() instanceof Map<?, ?> officeObj)) continue;
                    String officeId = String.valueOf(officeEntry.getKey());
                    rows.add(Map.of(
                            "officeId", officeId,
                            "officeName", String.valueOf(officeObj.get("officeName")),
                            "departmentCode", deptCode,
                            "headOfficer", String.valueOf(officeObj.get("officeHeadName")),
                            "designation", String.valueOf(officeObj.get("officeHeadDesignation")),
                            "officialHandles", officeObj.get("socialHandles") != null ? officeObj.get("socialHandles") : List.of(),
                            "slaCapPercent", 90
                    ));
                }
            }
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to load office directory resource.", ex);
        }
        return rows;
    }

    private static String str(Map<String, AttributeValue> m, String key, String fallback) {
        var av = m.get(key);
        return (av != null && av.s() != null) ? av.s() : fallback;
    }

    private static double num(Map<String, AttributeValue> m, String key, double fallback) {
        var av = m.get(key);
        if (av != null && av.n() != null) {
            return Double.parseDouble(av.n());
        }
        return fallback;
    }
}
