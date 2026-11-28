package com.jansetu.workforce.config;

import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.constant.RoleEnum;

public record UserClaimsPrincipal(
        String userId,
        RoleEnum role,
        String deptCode,
        String officeId,
        String districtCode
) {
    public UserClaimsPrincipal {
        officeId = DynamoKeys.stripOfficePrefix(officeId);
    }
}
