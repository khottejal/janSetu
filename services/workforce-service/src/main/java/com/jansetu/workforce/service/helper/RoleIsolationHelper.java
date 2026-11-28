package com.jansetu.workforce.service.helper;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import org.springframework.stereotype.Component;

@Component
public class RoleIsolationHelper {

    public void verifyInboxDepartmentRequest(UserClaimsPrincipal principal, String requestedDepartmentCode) {
        if (requestedDepartmentCode == null || requestedDepartmentCode.isBlank()) {
            return;
        }
        if (principal.role() == RoleEnum.ADMIN || "ALL".equalsIgnoreCase(principal.deptCode())) {
            return;
        }
        if (!principal.deptCode().equalsIgnoreCase(requestedDepartmentCode.trim())) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Role " + principal.role() + " (" + principal.deptCode()
                            + ") cannot read department " + requestedDepartmentCode + " inbox."
            );
        }
    }

    public void verifyIssueAccess(UserClaimsPrincipal principal, IssueMasterEntity issue) {
        if (principal.role() == RoleEnum.ADMIN) {
            return;
        }
        if (principal.role() == RoleEnum.DEPT_HEAD) {
            if (!"ALL".equalsIgnoreCase(principal.deptCode())
                    && !principal.deptCode().equalsIgnoreCase(issue.deptCode())) {
                throw new WorkforceException(
                        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                        "Department Head (" + principal.deptCode()
                                + ") is forbidden from modifying " + issue.deptCode() + " issue " + issue.semanticIssueId() + "."
                );
            }
            return;
        }
        if (principal.role() == RoleEnum.OFFICE_HEAD) {
            if (!"ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                    && !principal.officeId().equalsIgnoreCase(issue.officeId())) {
                throw new WorkforceException(
                        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                        "Office Head (" + principal.officeId()
                                + ") cannot access office " + issue.officeId() + " issue " + issue.semanticIssueId() + "."
                );
            }
            return;
        }
        // FIELD_JE must match both department AND assigned office (or delegated officer ID)
        boolean deptMatches = principal.deptCode().equalsIgnoreCase(issue.deptCode());
        boolean officeMatches = "ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                || principal.officeId().equalsIgnoreCase(issue.officeId());
        if (!deptMatches || !officeMatches) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Field Officer (" + principal.deptCode() + "/" + principal.officeId()
                            + ") is blocked from cross-jurisdiction issue " + issue.semanticIssueId() + "."
            );
        }
    }
}
