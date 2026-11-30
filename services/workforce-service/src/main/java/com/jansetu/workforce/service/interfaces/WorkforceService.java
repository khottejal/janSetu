package com.jansetu.workforce.service.interfaces;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.DelegateWorkRes;
import com.jansetu.workforce.pojo.res.RedFlagRes;
import com.jansetu.workforce.pojo.res.ResolveIssueRes;

import java.util.List;

public interface WorkforceService {
    WorkforceInboxDto getInbox(UserClaimsPrincipal principal, String statusFilter, String severityFilter, String requestedDepartmentCode);
    List<TeamOfficerDto> getTeamRoster(UserClaimsPrincipal principal);
    void markIssueViewed(UserClaimsPrincipal principal, String semanticIssueId);
    void postProgressUpdate(UserClaimsPrincipal principal, String semanticIssueId, String status, String note, String actorName);
    DelegateWorkRes delegateIssue(UserClaimsPrincipal principal, DelegateWorkReq req);
    RedFlagRes submitRedFlag(UserClaimsPrincipal principal, RedFlagReq req);
    ResolveIssueRes submitResolution(UserClaimsPrincipal principal, ResolveIssueReq req);
}
