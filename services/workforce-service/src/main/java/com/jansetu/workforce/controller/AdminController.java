package com.jansetu.workforce.controller;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.AdminFraudDashboardDto;
import com.jansetu.workforce.dto.KillSwitchStateDto;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;
import com.jansetu.workforce.pojo.res.ApiEnvelopeRes;
import com.jansetu.workforce.service.interfaces.AdminService;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/fraud-queue")
    public ResponseEntity<ApiEnvelopeRes<AdminFraudDashboardDto>> getFraudQueue(HttpServletRequest request) {
        var data = adminService.getFraudDashboard();
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Admin fraud & escalation dashboard loaded.", request, 200));
    }

    @PostMapping("/fraud-queue/{semanticIssueId}/discard")
    public ResponseEntity<ApiEnvelopeRes<AdminActionRes>> discard(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            @Valid @RequestBody AdminDiscardReq req,
            HttpServletRequest request
    ) {
        var data = adminService.discardFlaggedIssue(principal, semanticIssueId, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Flagged issue discarded and purged.", request, 200));
    }

    @PostMapping("/fraud-queue/{semanticIssueId}/dismiss")
    public ResponseEntity<ApiEnvelopeRes<AdminActionRes>> dismiss(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            @RequestBody(required = false) AdminDismissReq req,
            HttpServletRequest request
    ) {
        var data = adminService.dismissRedFlag(principal, semanticIssueId, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Red flag dismissed; returned to department SLA.", request, 200));
    }

    @PostMapping("/social-escalation/kill-switch")
    public ResponseEntity<ApiEnvelopeRes<KillSwitchStateDto>> killSwitch(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody KillSwitchReq req,
            HttpServletRequest request
    ) {
        var data = adminService.updateKillSwitch(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Social escalation kill switch updated.", request, 200));
    }
}
