package com.jansetu.workforce.service.impl;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.dto.*;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.EventBridgePublisher;
import com.jansetu.workforce.service.interfaces.AdminService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class AdminServiceImpl implements AdminService {

    private final AdminGovernanceRepository adminRepo;
    private final WorkforceIssueRepository issueRepo;
    private final EventBridgePublisher eventHelper;
    private final int hourlySocialCap;

    public AdminServiceImpl(
            AdminGovernanceRepository adminRepo,
            WorkforceIssueRepository issueRepo,
            EventBridgePublisher eventHelper,
            @Value("${jansetu.workforce.district-hourly-social-cap:10}") int hourlySocialCap
    ) {
        this.adminRepo = adminRepo;
        this.issueRepo = issueRepo;
        this.eventHelper = eventHelper;
        this.hourlySocialCap = hourlySocialCap;
    }

    @Override
    public AdminFraudDashboardDto getFraudDashboard() {
        var flags = adminRepo.listPendingRedFlags();
        List<RedFlagQueueItemDto> queue = flags.stream()
                .map(rf -> {
                    var issue = issueRepo.findIssueBySemanticId(rf.semanticIssueId())
                            .orElseThrow(() -> new IllegalStateException(
                                    "Red-flag queue item references missing issue " + rf.semanticIssueId() + "."
                            ));
                    String beforeUrl = issueRepo.presignProcessedKey(issue.processedKey());
                    String beforeThumb = issueRepo.presignProcessedKey(issue.thumbnailKey());
                    String proofUrl = issueRepo.presignProcessedKey(rf.onSiteProofMediaKey());
                    int score = adminRepo.getReporterReputationScore(issue.reportedByUserId());
                    String reporterId = issue.reportedByUserId();
                    String maskedId = reporterId == null || reporterId.isBlank()
                            ? "CIT-DEMO"
                            : reporterId.length() > 6
                                    ? "CIT-***" + reporterId.substring(reporterId.length() - 4)
                                    : "CIT-DEMO";

                    return new RedFlagQueueItemDto(
                            issue.semanticIssueId(),
                            issue.deptCode(),
                            issue.departmentName(),
                            issue.reportedAddress(),
                            issue.latitude(),
                            issue.longitude(),
                            score,
                            maskedId,
                            issue.evidenceCount(),
                            new WorkOrderDto.MediaPreview(issue.mediaType(), beforeUrl, beforeThumb.isBlank() ? beforeUrl : beforeThumb),
                            rf.officerName(),
                            rf.officerDesignation(),
                            rf.reasonCode(),
                            rf.explanation(),
                            proofUrl,
                            rf.officerLatitude(),
                            rf.officerLongitude(),
                            rf.geofenceDistanceMeters(),
                            rf.flaggedAt()
                    );
                })
                .toList();

        var ks = adminRepo.getKillSwitchConfig();
        int used = adminRepo.getDistrictHourlySocialPostsUsed("MUM");
        var ksDto = new KillSwitchStateDto(ks.paused(), ks.reason(), ks.updatedAt(), ks.updatedBy(), used, hourlySocialCap);

        List<Map<String, Object>> slaBenchmarks = List.of(
                Map.of("deptCode", "RD", "category", "Roads & Bridges", "defaultSlaHours", 48),
                Map.of("deptCode", "WS", "category", "Water Supply", "defaultSlaHours", 24),
                Map.of("deptCode", "TR", "category", "Traffic Engineering", "defaultSlaHours", 12),
                Map.of("deptCode", "SW", "category", "Solid Waste", "defaultSlaHours", 24),
                Map.of("deptCode", "ED", "category", "Streetlights / DISCOM", "defaultSlaHours", 18),
                Map.of("deptCode", "PW", "category", "Public Works / Drainage", "defaultSlaHours", 36)
        );

        return new AdminFraudDashboardDto(queue, ksDto, adminRepo.loadJurisdictionDirectoryRows(), slaBenchmarks);
    }

    @Override
    public AdminActionRes discardFlaggedIssue(UserClaimsPrincipal principal, String semanticIssueId, AdminDiscardReq req) {
        var issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found: " + semanticIssueId));

        Instant now = Instant.now();
        String nowIso = now.toString();
        adminRepo.discardRedFlaggedIssue(
                issue, req.discardReason(), req.auditNotes(), req.penalizeReporter(),
                "Ankita Mehta (" + principal.userId() + ")", nowIso, now.getEpochSecond()
        );

        eventHelper.publishDomainEvent("issue.purged", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "deptHeadUserId", issue.deptHeadUserId(),
                "officeHeadUserId", issue.officeHeadUserId(),
                "reportedByUserId", issue.reportedByUserId(),
                "discardReason", req.discardReason()
        ));

        return new AdminActionRes(semanticIssueId, "DISCARDED", "FRAUD_CONFIRMED_DISCARDED", nowIso);
    }

    @Override
    public AdminActionRes dismissRedFlag(UserClaimsPrincipal principal, String semanticIssueId, AdminDismissReq req) {
        var issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found: " + semanticIssueId));

        Instant now = Instant.now();
        String nowIso = now.toString();
        adminRepo.dismissRedFlagToWorkInProgress(
                issue, req != null ? req.auditNotes() : "",
                "Ankita Mehta (" + principal.userId() + ")", nowIso, now.getEpochSecond()
        );

        return new AdminActionRes(semanticIssueId, "WORK_IN_PROGRESS", "RED_FLAG_DISMISSED", nowIso);
    }

    @Override
    public KillSwitchStateDto updateKillSwitch(UserClaimsPrincipal principal, KillSwitchReq req) {
        boolean pause = "PAUSE".equalsIgnoreCase(req.action().trim());
        String nowIso = Instant.now().toString();
        var updated = adminRepo.updateKillSwitchConfig(pause, req.reason(), principal.userId(), nowIso);
        int used = adminRepo.getDistrictHourlySocialPostsUsed("MUM");
        return new KillSwitchStateDto(updated.paused(), updated.reason(), updated.updatedAt(), updated.updatedBy(), used, hourlySocialCap);
    }
}
