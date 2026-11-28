// AdminActionRes.java
package com.jansetu.workforce.pojo.res;
public record AdminActionRes(
        String semanticIssueId,
        String newStatus,
        String actionTaken,
        String updatedAt
) {}
