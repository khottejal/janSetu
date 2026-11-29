package com.jansetu.workforce.service.interfaces;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.AdminFraudDashboardDto;
import com.jansetu.workforce.dto.KillSwitchStateDto;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;

public interface AdminService {
    AdminFraudDashboardDto getFraudDashboard();
    AdminActionRes discardFlaggedIssue(UserClaimsPrincipal principal, String semanticIssueId, AdminDiscardReq req);
    AdminActionRes dismissRedFlag(UserClaimsPrincipal principal, String semanticIssueId, AdminDismissReq req);
    KillSwitchStateDto updateKillSwitch(UserClaimsPrincipal principal, KillSwitchReq req);
}
