package com.jansetu.workforce.controller;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.*;
import com.jansetu.workforce.service.interfaces.WorkforceService;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/workforce")
public class WorkforceController {

    private final WorkforceService workforceService;

    public WorkforceController(WorkforceService workforceService) {
        this.workforceService = workforceService;
    }

    @GetMapping("/inbox")
    public ResponseEntity<ApiEnvelopeRes<WorkforceInboxDto>> getInbox(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String requestedDepartmentCode,
            HttpServletRequest request
    ) {
        var data = workforceService.getInbox(principal, status, severity, requestedDepartmentCode);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Workforce inbox loaded.", request, 200));
    }

    @GetMapping("/team")
    public ResponseEntity<ApiEnvelopeRes<List<TeamOfficerDto>>> getTeam(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            HttpServletRequest request
    ) {
        var data = workforceService.getTeamRoster(principal);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Department team roster loaded.", request, 200));
    }

    @PostMapping("/issues/{semanticIssueId}/view")
    public ResponseEntity<ApiEnvelopeRes<Map<String, Object>>> markViewed(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            HttpServletRequest request
    ) {
        workforceService.markIssueViewed(principal, semanticIssueId);
        return ResponseEntity.ok(EnvelopeFactory.ok(
                Map.of("semanticIssueId", semanticIssueId, "viewed", true),
                "Issue marked as viewed.",
                request,
                200
        ));
    }

    @PostMapping("/issues/{semanticIssueId}/progress")
    public ResponseEntity<ApiEnvelopeRes<Map<String, Object>>> postProgress(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            @RequestBody Map<String, String> body,
            HttpServletRequest request
    ) {
        String status = body.getOrDefault("status", "WORK_IN_PROGRESS");
        String note = body.getOrDefault("note", "");
        String actorName = body.getOrDefault("actorName", "");
        workforceService.postProgressUpdate(principal, semanticIssueId, status, note, actorName);
        return ResponseEntity.ok(EnvelopeFactory.ok(
                Map.of("semanticIssueId", semanticIssueId, "status", status),
                "Progress update saved.",
                request,
                200
        ));
    }

    @PostMapping("/delegate")
    public ResponseEntity<ApiEnvelopeRes<DelegateWorkRes>> delegate(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody DelegateWorkReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.delegateIssue(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Work order delegated.", request, 200));
    }

    @PostMapping("/red-flag")
    public ResponseEntity<ApiEnvelopeRes<RedFlagRes>> redFlag(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody RedFlagReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.submitRedFlag(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Issue red-flagged for admin review.", request, 200));
    }

    @PostMapping("/resolve")
    public ResponseEntity<ApiEnvelopeRes<ResolveIssueRes>> resolve(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody ResolveIssueReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.submitResolution(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Geofenced resolution submitted for citizen vote.", request, 200));
    }
}
