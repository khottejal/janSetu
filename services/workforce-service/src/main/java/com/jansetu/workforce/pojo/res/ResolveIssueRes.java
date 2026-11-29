// ResolveIssueRes.java
package com.jansetu.workforce.pojo.res;
public record ResolveIssueRes(
        String semanticIssueId,
        String newStatus,
        double officerDistanceMeters,
        String votingEndsAt
) {}
