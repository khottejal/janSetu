package com.jansetu.workforce.service.impl;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkOrderDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.DelegateWorkRes;
import com.jansetu.workforce.pojo.res.RedFlagRes;
import com.jansetu.workforce.pojo.res.ResolveIssueRes;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.AnalyticsAggregatorHelper;
import com.jansetu.workforce.service.helper.EventBridgePublisher;
import com.jansetu.workforce.service.helper.RoleIsolationHelper;
import com.jansetu.workforce.service.interfaces.WorkforceService;
import com.jansetu.workforce.util.HaversineUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class WorkforceServiceImpl implements WorkforceService {

    private final WorkforceIssueRepository issueRepo;
    private final RoleIsolationHelper isolationHelper;
    private final AnalyticsAggregatorHelper analyticsHelper;
    private final EventBridgePublisher eventHelper;
    private final double resolutionGeofenceMeters;
    private final double redFlagGeofenceMeters;
    private final long votingWindowSeconds;

    public WorkforceServiceImpl(
            WorkforceIssueRepository issueRepo,
            RoleIsolationHelper isolationHelper,
            AnalyticsAggregatorHelper analyticsHelper,
            EventBridgePublisher eventHelper,
            @Value("${jansetu.workforce.resolution-geofence-meters:30.0}") double resolutionGeofenceMeters,
            @Value("${jansetu.workforce.redflag-geofence-meters:50.0}") double redFlagGeofenceMeters,
            @Value("${jansetu.workforce.voting-window-seconds:172800}") long votingWindowSeconds
    ) {
        this.issueRepo = issueRepo;
        this.isolationHelper = isolationHelper;
        this.analyticsHelper = analyticsHelper;
        this.eventHelper = eventHelper;
        this.resolutionGeofenceMeters = resolutionGeofenceMeters;
        this.redFlagGeofenceMeters = redFlagGeofenceMeters;
        this.votingWindowSeconds = votingWindowSeconds;
    }

    @Override
    public WorkforceInboxDto getInbox(
            UserClaimsPrincipal principal,
            String statusFilter,
            String severityFilter,
            String requestedDepartmentCode
    ) {
        isolationHelper.verifyInboxDepartmentRequest(principal, requestedDepartmentCode);

        List<IssueMasterEntity> rawIssues;
        if (principal.role() == RoleEnum.OFFICE_HEAD && !"ALL_OFFICES".equalsIgnoreCase(principal.officeId())) {
            rawIssues = issueRepo.findInboxByOffice(principal.officeId());
        } else if (principal.role() == RoleEnum.FIELD_JE) {
            var myTeamEntry = issueRepo.findTeamByDepartment(principal.deptCode(), principal.districtCode()).stream()
                    .filter(m -> principal.userId().equals(m.userId()) || principal.userId().equals(m.officerId()))
                    .findFirst();
            String myOfficerId = myTeamEntry.map(m -> m.officerId()).orElse("");
            String myName = myTeamEntry.map(m -> m.name()).orElse("");
            rawIssues = issueRepo.findInboxByDepartment(principal.deptCode(), principal.districtCode()).stream()
                    .filter(i -> "ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                            || principal.officeId().equalsIgnoreCase(i.officeId())
                            || principal.userId().equals(i.delegatedToOfficerId())
                            || (!myOfficerId.isBlank() && myOfficerId.equals(i.delegatedToOfficerId()))
                            || (!myName.isBlank() && myName.equalsIgnoreCase(i.delegatedToName())))
                    .toList();
        } else {
            String targetDept = "ALL".equalsIgnoreCase(principal.deptCode()) ? "RD" : principal.deptCode();
            rawIssues = issueRepo.findInboxByDepartment(targetDept, principal.districtCode());
        }

        List<TeamOfficerDto> team = getTeamRoster(principal);
        var teamEntities = issueRepo.findTeamByDepartment(
                "ALL".equalsIgnoreCase(principal.deptCode()) ? "ALL" : principal.deptCode(),
                principal.districtCode()
        );
        var analytics = analyticsHelper.compute(rawIssues, teamEntities);

        String nowIso = Instant.now().toString();
        boolean headViewing = principal.role() == RoleEnum.DEPT_HEAD || principal.role() == RoleEnum.OFFICE_HEAD;

        List<WorkOrderDto> filtered = rawIssues.stream()
                .filter(i -> statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)
                        || statusFilter.equalsIgnoreCase(i.status()))
                .filter(i -> severityFilter == null || severityFilter.isBlank() || "ALL".equalsIgnoreCase(severityFilter)
                        || severityFilter.equalsIgnoreCase(i.severity()))
                .map(i -> {
                    String effectiveViewedAt = i.viewedAt();
                    if (headViewing && (effectiveViewedAt == null || effectiveViewedAt.isBlank())) {
                        issueRepo.markViewedIfUnset(i.semanticIssueId(), principal.userId(), nowIso);
                        effectiveViewedAt = nowIso;
                    }
                    String signedUrl = issueRepo.presignProcessedKey(i.processedKey());
                    String signedThumb = issueRepo.presignProcessedKey(i.thumbnailKey());
                    return new WorkOrderDto(
                            i.semanticIssueId(),
                            i.status(),
                            i.deptCode(),
                            i.departmentName(),
                            i.subcategory(),
                            i.severity(),
                            i.reportedAddress(),
                            i.latitude(),
                            i.longitude(),
                            i.officeId(),
                            i.officeName(),
                            i.hierarchyType(),
                            i.supportCount(),
                            i.evidenceCount(),
                            i.aiEstimatedHours(),
                            i.aiResolutionDeadline(),
                            i.createdAt(),
                            effectiveViewedAt,
                            i.delegatedToOfficerId(),
                            i.delegatedToName(),
                            i.internalDirective(),
                            new WorkOrderDto.MediaPreview(i.mediaType(), signedUrl, signedThumb.isBlank() ? signedUrl : signedThumb),
                            i.socialMediaPostUrl(),
                            i.dlpActive(),
                            i.timeline()
                    );
                })
                .toList();

        return new WorkforceInboxDto(filtered, analytics);
    }

    @Override
    public List<TeamOfficerDto> getTeamRoster(UserClaimsPrincipal principal) {
        return issueRepo.findTeamByDepartment(principal.deptCode(), principal.districtCode()).stream()
                .map(t -> new TeamOfficerDto(
                        t.officerId(),
                        t.name(),
                        t.designation(),
                        t.deptCode(),
                        t.officeId(),
                        t.officeId(),
                        t.activeAssignedCount()
                ))
                .toList();
    }

    @Override
    public void markIssueViewed(UserClaimsPrincipal principal, String semanticIssueId) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, semanticIssueId);
        if (issue.viewedAt() == null || issue.viewedAt().isBlank()) {
            issueRepo.markViewedIfUnset(semanticIssueId, principal.userId(), Instant.now().toString());
        }
    }

    @Override
    public void postProgressUpdate(UserClaimsPrincipal principal, String semanticIssueId, String status, String note, String actorName) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, semanticIssueId);
        Instant now = Instant.now();
        String actor = (actorName != null && !actorName.isBlank()) ? actorName : principal.role().name();
        issueRepo.updateProgress(issue, status, note, actor, now.toString(), now.getEpochSecond());
    }

    @Override
    public DelegateWorkRes delegateIssue(UserClaimsPrincipal principal, DelegateWorkReq req) {
        if (principal.role() == RoleEnum.FIELD_JE || principal.role() == RoleEnum.CITIZEN) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Only Department Heads or Office Heads may delegate work orders."
            );
        }

        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        var assignee = issueRepo.findTeamMemberByOfficerId(
                req.assigneeOfficerId(), issue.deptCode(), issue.districtCode()
        ).orElseThrow(() -> new WorkforceException(
                ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                "Assignee " + req.assigneeOfficerId() + " does not belong to department " + issue.deptCode() + "."
        ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();

        issueRepo.updateDelegation(issue, assignee, req.internalDirective(), principal.role().name(), nowIso, nowEpoch);

        eventHelper.publishDomainEvent("work.delegated", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "officeName", issue.officeName(),
                "assigneeOfficerId", assignee.officerId(),
                "assigneeUserId", assignee.userId(),
                "assigneeName", assignee.name(),
                "officeHeadUserId", issue.officeHeadUserId(),
                "internalDirective", req.internalDirective() == null ? "" : req.internalDirective(),
                "aiDeadlineAt", issue.aiDeadlineAt()
        ));

        return new DelegateWorkRes(
                issue.semanticIssueId(),
                "WORK_ASSIGNED",
                assignee.officerId(),
                assignee.name(),
                nowIso
        );
    }

    @Override
    public RedFlagRes submitRedFlag(UserClaimsPrincipal principal, RedFlagReq req) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        double distance = HaversineUtil.distanceMeters(
                issue.latitude(), issue.longitude(),
                req.officerLatitude(), req.officerLongitude()
        );
        if (distance > redFlagGeofenceMeters) {
            throw new WorkforceException(
                    ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED,
                    "On-site proof coordinates are " + distance + "m away (max " + redFlagGeofenceMeters + "m required for Red Flag).",
                    Map.of("distanceMeters", distance, "maxAllowedMeters", redFlagGeofenceMeters)
            );
        }

        var proofMedia = issueRepo.findReadyMedia(req.onSiteProofMediaTrackingId())
                .filter(m -> "READY".equals(m.status()))
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
                        "On-site proof media is missing or still processing."
                ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();

        issueRepo.updateRedFlaggedAndEnqueue(
                issue,
                principal.userId(),
                principal.role().name() + " (" + principal.userId() + ")",
                principal.role().name(),
                req.reasonCode(),
                req.explanation(),
                proofMedia.processedKey(),
                req.officerLatitude(),
                req.officerLongitude(),
                distance,
                nowIso,
                nowEpoch
        );

        eventHelper.publishDomainEvent("work.redflagged", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "reasonCode", req.reasonCode(),
                "reportedByUserId", issue.reportedByUserId(),
                "officerDistanceMeters", distance
        ));

        return new RedFlagRes(
                issue.semanticIssueId(),
                "RED_FLAGGED",
                "RF-" + issue.semanticIssueId(),
                distance
        );
    }

    @Override
    public ResolveIssueRes submitResolution(UserClaimsPrincipal principal, ResolveIssueReq req) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        if ("CLOSED".equals(issue.status()) || "DISCARDED".equals(issue.status())) {
            throw new WorkforceException(
                    ErrorCodeEnum.VALIDATION_ERROR,
                    "Issue " + issue.semanticIssueId() + " is already " + issue.status() + "."
            );
        }

        double distance = HaversineUtil.distanceMeters(
                issue.latitude(), issue.longitude(),
                req.officerLatitude(), req.officerLongitude()
        );
        if (distance > resolutionGeofenceMeters) {
            throw new WorkforceException(
                    ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED,
                    "Officer is " + distance + "m away from site! Resolution requires <= " + resolutionGeofenceMeters + "m.",
                    Map.of("distanceMeters", distance, "maxAllowedMeters", resolutionGeofenceMeters)
            );
        }

        var afterMedia = issueRepo.findReadyMedia(req.mediaTrackingId())
                .filter(m -> "READY".equals(m.status()))
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
                        "After-repair verification media is missing or still processing."
                ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();
        Instant votingEnds = now.plusSeconds(votingWindowSeconds);
        String votingEndsIso = votingEnds.toString();

        String actorDisplay = issue.delegatedToName() != null && !issue.delegatedToName().isBlank()
                ? issue.delegatedToName()
                : principal.role().name();

        // Schedule voting evaluation before mutating DynamoDB so a missing scheduler config never leaves
        // an issue stuck in PENDING_CITIZEN_VOTE without a closing timer.
        eventHelper.scheduleVotingEvaluation(issue.semanticIssueId(), votingEnds);
        issueRepo.updatePendingCitizenVote(
                issue, afterMedia, actorDisplay, distance, req.resolutionNotes(), votingEndsIso, nowIso, nowEpoch
        );
        eventHelper.publishDomainEvent("resolution.submitted", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "officeName", issue.officeName(),
                "officerDistanceMeters", distance,
                "votingEndsAt", votingEndsIso,
                "reportedByUserId", issue.reportedByUserId()
        ));

        return new ResolveIssueRes(
                issue.semanticIssueId(),
                "PENDING_CITIZEN_VOTE",
                distance,
                votingEndsIso
        );
    }

    private IssueMasterEntity loadAndAuthorizeIssue(UserClaimsPrincipal principal, String semanticIssueId) {
        IssueMasterEntity issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.ISSUE_NOT_FOUND,
                        "Issue " + semanticIssueId + " not found."
                ));
        isolationHelper.verifyIssueAccess(principal, issue);
        return issue;
    }
}
