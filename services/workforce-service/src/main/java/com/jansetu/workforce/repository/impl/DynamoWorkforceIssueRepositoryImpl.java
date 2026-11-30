package com.jansetu.workforce.repository.impl;

import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.TeamMemberEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;
import java.util.*;

@Repository
public class DynamoWorkforceIssueRepositoryImpl implements WorkforceIssueRepository {

    private final DynamoDbClient ddb;
    private final S3Presigner s3Presigner;
    private final String tableName;
    private final String processedBucket;

    public DynamoWorkforceIssueRepositoryImpl(
            DynamoDbClient ddb,
            S3Presigner s3Presigner,
            @Value("${jansetu.aws.dynamo-table-name}") String tableName,
            @Value("${jansetu.aws.processed-bucket}") String processedBucket
    ) {
        this.ddb = ddb;
        this.s3Presigner = s3Presigner;
        this.tableName = tableName;
        this.processedBucket = processedBucket;
    }

    @Override
    public Optional<IssueMasterEntity> findIssueBySemanticId(String semanticIssueId) {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticIssueId)),
                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(mapIssue(resp.item()));
    }

    @Override
    public List<IssueMasterEntity> findInboxByDepartment(String deptCode, String districtCode) {
        String effectiveDistrict = (districtCode == null || districtCode.isBlank() || "ALL".equalsIgnoreCase(districtCode))
                ? "MUM"
                : districtCode;
        var resp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.deptGsi1Pk(deptCode, effectiveDistrict))
                ))
                .scanIndexForward(false)
                .limit(100)
                .build());
        return resp.items().stream().map(this::mapIssue).toList();
    }

    @Override
    public List<IssueMasterEntity> findInboxByOffice(String cleanOfficeId) {
        var indexResp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.officeGsi1Pk(cleanOfficeId))
                ))
                .scanIndexForward(false)
                .limit(100)
                .build());

        List<IssueMasterEntity> results = new ArrayList<>();
        for (var idxItem : indexResp.items()) {
            String semanticId = str(idxItem, "semanticIssueId", "");
            if (!semanticId.isBlank()) {
                findIssueBySemanticId(semanticId).ifPresent(results::add);
            }
        }
        return results;
    }

    @Override
    public List<TeamMemberEntity> findTeamByDepartment(String deptCode, String districtCode) {
        String effectiveDistrict = ("ALL".equalsIgnoreCase(districtCode) || districtCode == null || districtCode.isBlank())
                ? "MUM" : districtCode;
        List<TeamMemberEntity> members = new ArrayList<>();
        List<String> keysToQuery = "ALL".equalsIgnoreCase(deptCode)
                ? List.of("RD", "WS", "TR", "SW", "ED", "PW")
                : List.of(deptCode);

        for (String d : keysToQuery) {
            var resp = ddb.query(QueryRequest.builder()
                    .tableName(tableName)
                    .indexName("GSI-1")
                    .keyConditionExpression("GSI1_PK = :pk")
                    .expressionAttributeValues(Map.of(
                            ":pk", AttributeValue.fromS(DynamoKeys.teamGsi1Pk(d, effectiveDistrict))
                    ))
                    .build());
            for (var item : resp.items()) {
                members.add(mapTeam(item));
            }
        }
        var roleResp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS("ROLE#FIELD_JE")
                ))
                .build());
        for (var item : roleResp.items()) {
            TeamMemberEntity tm = mapTeam(item);
            boolean deptOk = "ALL".equalsIgnoreCase(deptCode) || deptCode.equalsIgnoreCase(tm.deptCode());
            boolean distOk = "ALL".equalsIgnoreCase(districtCode) || districtCode == null || districtCode.isBlank()
                    || districtCode.equalsIgnoreCase(tm.districtCode());
            if (deptOk && distOk && members.stream().noneMatch(m -> m.officerId().equals(tm.officerId()))) {
                members.add(tm);
            }
        }
        return members;
    }

    @Override
    public Optional<TeamMemberEntity> findTeamMemberByOfficerId(String officerId, String deptCode, String districtCode) {
        return findTeamByDepartment(deptCode, districtCode).stream()
                .filter(m -> m.officerId().equals(officerId)
                        || m.userId().equals(officerId)
                        || m.name().equalsIgnoreCase(officerId))
                .findFirst();
    }

    @Override
    public Optional<MediaReadyInfo> findReadyMedia(String trackingId) {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.mediaPk(trackingId)),
                        "SK", AttributeValue.fromS(DynamoKeys.mediaMetaSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return Optional.empty();
        }
        var item = resp.item();
        return Optional.of(new MediaReadyInfo(
                trackingId,
                str(item, "mediaType", "IMAGE"),
                str(item, "processedKey", ""),
                str(item, "thumbnailKey", str(item, "processedKey", "")),
                str(item, "status", "PENDING_UPLOAD")
        ));
    }

    @Override
    public void markViewedIfUnset(String semanticIssueId, String viewerOfficerId, String viewedAtIso) {
        try {
            ddb.updateItem(UpdateItemRequest.builder()
                    .tableName(tableName)
                    .key(Map.of(
                            "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticIssueId)),
                            "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                    ))
                    .updateExpression("SET viewedAt = :v, viewedByOfficerId = :who")
                    .conditionExpression("attribute_not_exists(viewedAt)")
                    .expressionAttributeValues(Map.of(
                            ":v", AttributeValue.fromS(viewedAtIso),
                            ":who", AttributeValue.fromS(viewerOfficerId)
                    ))
                    .build());
        } catch (ConditionalCheckFailedException ignored) {
            // Already viewed earlier
        }
    }

    @Override
    public void updateProgress(
            IssueMasterEntity issue, String status, String note,
            String actorName, String nowIso, long nowEpoch
    ) {
        String safeStatus = (status == null || status.isBlank()) ? "WORK_IN_PROGRESS" : status.trim().toUpperCase();
        Map<String, AttributeValue> timelineAttr = Map.of(
                "status", AttributeValue.fromS(safeStatus),
                "actor", AttributeValue.fromS(actorName == null || actorName.isBlank() ? "Department Officer" : actorName),
                "note", AttributeValue.fromS(note == null ? "" : note),
                "timestamp", AttributeValue.fromS(nowIso)
        );
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(timelineAttr)));

        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "viewedAt = if_not_exists(viewedAt, :now), " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry)")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS(safeStatus),
                                        ":g1", AttributeValue.fromS(safeStatus + "#" + nowEpoch),
                                        ":g2", AttributeValue.fromS(issue.deptCode() + "#" + safeStatus),
                                        ":now", AttributeValue.fromS(nowIso),
                                        ":empty", AttributeValue.fromL(List.of()),
                                        ":entry", entryList
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS(safeStatus),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#" + safeStatus + "#" + nowEpoch)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public void updateDelegation(
            IssueMasterEntity issue, TeamMemberEntity assignee, String directive,
            String actorName, String nowIso, long nowEpoch
    ) {
        Map<String, AttributeValue> timelineAttr = Map.of(
                "status", AttributeValue.fromS("WORK_ASSIGNED"),
                "actor", AttributeValue.fromS(actorName + " assigned to " + assignee.name()),
                "timestamp", AttributeValue.fromS(nowIso)
        );
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(timelineAttr)));

        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "delegatedToOfficerId = :oid, delegatedToName = :oname, " +
                                        "internalDirective = :dir, viewedAt = if_not_exists(viewedAt, :now), " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry)")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_ASSIGNED"),
                                        ":g1", AttributeValue.fromS("WORK_ASSIGNED#" + nowEpoch),
                                        ":g2", AttributeValue.fromS(issue.deptCode() + "#WORK_ASSIGNED"),
                                        ":oid", AttributeValue.fromS(assignee.officerId()),
                                        ":oname", AttributeValue.fromS(assignee.name()),
                                        ":dir", AttributeValue.fromS(directive == null ? "" : directive),
                                        ":now", AttributeValue.fromS(nowIso),
                                        ":empty", AttributeValue.fromL(List.of()),
                                        ":entry", entryList
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_ASSIGNED"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#WORK_ASSIGNED#" + nowEpoch)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public void updateRedFlaggedAndEnqueue(
            IssueMasterEntity issue, String officerId, String officerName, String officerDesignation,
            String reasonCode, String explanation, String proofMediaKey,
            double offLat, double offLng, double distanceMeters, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("RED_FLAGGED"),
                "actor", AttributeValue.fromS("Red-Flagged by " + officerName + " (" + reasonCode + ")"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        Map<String, AttributeValue> redFlagItem = new HashMap<>();
        redFlagItem.put("PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())));
        redFlagItem.put("SK", AttributeValue.fromS(DynamoKeys.redFlagSk()));
        redFlagItem.put("GSI1_PK", AttributeValue.fromS(DynamoKeys.adminFraudQueueGsi1Pk()));
        redFlagItem.put("GSI1_SK", AttributeValue.fromS("PENDING#" + nowEpoch));
        redFlagItem.put("semanticIssueId", AttributeValue.fromS(issue.semanticIssueId()));
        redFlagItem.put("reasonCode", AttributeValue.fromS(reasonCode));
        redFlagItem.put("explanation", AttributeValue.fromS(explanation));
        redFlagItem.put("onSiteProofMediaKey", AttributeValue.fromS(proofMediaKey));
        redFlagItem.put("officerId", AttributeValue.fromS(officerId));
        redFlagItem.put("officerName", AttributeValue.fromS(officerName));
        redFlagItem.put("officerDesignation", AttributeValue.fromS(officerDesignation));
        redFlagItem.put("officerLatitude", AttributeValue.fromN(String.valueOf(offLat)));
        redFlagItem.put("officerLongitude", AttributeValue.fromN(String.valueOf(offLng)));
        redFlagItem.put("geofenceDistanceMeters", AttributeValue.fromN(String.valueOf(distanceMeters)));
        redFlagItem.put("flaggedAt", AttributeValue.fromS(nowIso));

        // CRITICAL: REMOVE sparse GSI3_PK, GSI3_SK so SLA scanner never auto-tweets paused fraud audit!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                                        "REMOVE GSI3_PK, GSI3_SK")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("RED_FLAGGED"),
                                        ":g1", AttributeValue.fromS("RED_FLAGGED#" + nowEpoch),
                                        ":g2", AttributeValue.fromS(issue.deptCode() + "#RED_FLAGGED"),
                                        ":empty", AttributeValue.fromL(List.of()),
                                        ":entry", entryList
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("RED_FLAGGED"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#RED_FLAGGED#" + nowEpoch)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().put(Put.builder()
                                .tableName(tableName)
                                .item(redFlagItem)
                                .build()).build()
                )
                .build());
    }

    @Override
    public void updatePendingCitizenVote(
            IssueMasterEntity issue, MediaReadyInfo afterMedia, String officerName,
            double distanceMeters, String notes, String votingDeadlineIso, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("PENDING_CITIZEN_VOTE"),
                "actor", AttributeValue.fromS(officerName + " submitted geofenced repair (" + distanceMeters + "m)"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        // CRITICAL: REMOVE sparse GSI3_PK, GSI3_SK because repair is complete & awaiting citizen vote!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "afterMediaType = :amt, afterProcessedKey = :apk, afterThumbnailKey = :atk, " +
                                        "afterSubmittedBy = :asb, afterSubmittedAt = :asa, afterGeofenceMeters = :agm, " +
                                        "resolutionNotes = :notes, citizenVotingDeadline = :cvd, " +
                                        "citizenVotesYes = :zero, " +
                                        "citizenVotesNo = :zero, " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                                        "REMOVE GSI3_PK, GSI3_SK")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.ofEntries(
                                        Map.entry(":st", AttributeValue.fromS("PENDING_CITIZEN_VOTE")),
                                        Map.entry(":g1", AttributeValue.fromS("PENDING_CITIZEN_VOTE#" + nowEpoch)),
                                        Map.entry(":g2", AttributeValue.fromS(issue.deptCode() + "#PENDING_CITIZEN_VOTE")),
                                        Map.entry(":amt", AttributeValue.fromS(afterMedia.mediaType())),
                                        Map.entry(":apk", AttributeValue.fromS(afterMedia.processedKey())),
                                        Map.entry(":atk", AttributeValue.fromS(afterMedia.thumbnailKey())),
                                        Map.entry(":asb", AttributeValue.fromS(officerName)),
                                        Map.entry(":asa", AttributeValue.fromS(nowIso)),
                                        Map.entry(":agm", AttributeValue.fromN(String.valueOf(distanceMeters))),
                                        Map.entry(":notes", AttributeValue.fromS(notes)),
                                        Map.entry(":cvd", AttributeValue.fromS(votingDeadlineIso)),
                                        Map.entry(":zero", AttributeValue.fromN("0")),
                                        Map.entry(":empty", AttributeValue.fromL(List.of())),
                                        Map.entry(":entry", entryList)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("PENDING_CITIZEN_VOTE"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#PENDING_CITIZEN_VOTE#" + nowEpoch)
                                ))
                                .build()).build()
                )
                .build());

        // Clear any previous-round citizen votes so citizens can re-verify this new repair submission
        var prevVotes = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .keyConditionExpression("PK = :pk AND begins_with(SK, :votePrefix)")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        ":votePrefix", AttributeValue.fromS("VOTE#")
                ))
                .projectionExpression("PK, SK")
                .build());
        for (Map<String, AttributeValue> voteItem : prevVotes.items()) {
            ddb.deleteItem(DeleteItemRequest.builder()
                    .tableName(tableName)
                    .key(Map.of("PK", voteItem.get("PK"), "SK", voteItem.get("SK")))
                    .build());
        }
    }

    @Override
    public String presignProcessedKey(String key) {
        if (key == null || key.isBlank()) {
            return "";
        }
        if (processedBucket == null || processedBucket.isBlank()) {
            throw new IllegalStateException("PROCESSED_BUCKET is required to sign media URLs.");
        }
        var req = GetObjectPresignRequest.builder()
                .signatureDuration(Duration.ofHours(1))
                .getObjectRequest(GetObjectRequest.builder()
                        .bucket(processedBucket)
                        .key(key)
                        .build())
                .build();
        return s3Presigner.presignGetObject(req).url().toString();
    }

    private Map<String, AttributeValue> issueMetaKey(String semanticId) {
        return Map.of(
                "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticId)),
                "SK", AttributeValue.fromS(DynamoKeys.metaSk())
        );
    }

    private Map<String, AttributeValue> officeIndexKey(String semanticId) {
        return Map.of(
                "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticId)),
                "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
        );
    }

    private IssueMasterEntity mapIssue(Map<String, AttributeValue> item) {
        List<Map<String, String>> timeline = new ArrayList<>();
        if (item.containsKey("timeline") && item.get("timeline").hasL()) {
            for (var el : item.get("timeline").l()) {
                var m = el.m();
                timeline.add(Map.of(
                        "status", str(m, "status", ""),
                        "actor", str(m, "actor", ""),
                        "timestamp", str(m, "timestamp", "")
                ));
            }
        }
        return new IssueMasterEntity(
                str(item, "semanticIssueId", ""),
                str(item, "status", "REPORTED"),
                str(item, "deptCode", "RD"),
                str(item, "departmentName", "Municipal Department"),
                str(item, "subcategory", "Civic Defect"),
                str(item, "severity", "MEDIUM"),
                str(item, "reportedAddress", ""),
                num(item, "latitude", 0.0),
                num(item, "longitude", 0.0),
                str(item, "districtCode", "MUM"),
                DynamoKeys.stripOfficePrefix(str(item, "officeId", "NONE")),
                str(item, "officeName", "Responsible Office"),
                str(item, "hierarchyType", "URBAN"),
                str(item, "deptHeadUserId", ""),
                str(item, "officeHeadUserId", ""),
                str(item, "reportedByUserId", ""),
                (int) num(item, "supportCount", 1),
                (int) num(item, "evidenceCount", 1),
                (int) num(item, "aiEstimatedHours", 48),
                (long) num(item, "aiDeadlineAt", 0),
                str(item, "aiResolutionDeadline", ""),
                str(item, "createdAt", ""),
                strOrNull(item, "viewedAt"),
                strOrNull(item, "resolvedAt"),
                strOrNull(item, "delegatedToOfficerId"),
                strOrNull(item, "delegatedToName"),
                strOrNull(item, "internalDirective"),
                str(item, "mediaType", "IMAGE"),
                str(item, "processedKey", ""),
                str(item, "thumbnailKey", ""),
                strOrNull(item, "socialMediaPostUrl"),
                item.containsKey("dlpActive") && Boolean.TRUE.equals(item.get("dlpActive").bool()),
                timeline
        );
    }

    private TeamMemberEntity mapTeam(Map<String, AttributeValue> item) {
        String pk = str(item, "PK", "");
        String userId = pk.startsWith("USER#") ? pk.substring(5) : pk;
        return new TeamMemberEntity(
                userId,
                str(item, "officerId", userId),
                str(item, "name", "Field Engineer"),
                str(item, "designation", "Junior Engineer"),
                str(item, "role", "FIELD_JE"),
                str(item, "deptCode", "RD"),
                DynamoKeys.stripOfficePrefix(str(item, "officeId", "MUM_KW")),
                str(item, "districtCode", "MUM"),
                (int) num(item, "activeAssignedCount", 0)
        );
    }

    private static String str(Map<String, AttributeValue> m, String key, String fallback) {
        var av = m.get(key);
        return (av != null && av.s() != null) ? av.s() : fallback;
    }

    private static String strOrNull(Map<String, AttributeValue> m, String key) {
        var av = m.get(key);
        return (av != null && av.s() != null && !av.s().isBlank()) ? av.s() : null;
    }

    private static double num(Map<String, AttributeValue> m, String key, double fallback) {
        var av = m.get(key);
        if (av != null && av.n() != null) {
            return Double.parseDouble(av.n());
        }
        return fallback;
    }
}
