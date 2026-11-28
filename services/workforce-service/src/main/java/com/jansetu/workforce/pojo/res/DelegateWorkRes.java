// DelegateWorkRes.java
package com.jansetu.workforce.pojo.res;
public record DelegateWorkRes(
        String semanticIssueId,
        String newStatus,
        String assignedToOfficerId,
        String assignedToName,
        String delegatedAt
) {}
