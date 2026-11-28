// RedFlagRes.java
package com.jansetu.workforce.pojo.res;
public record RedFlagRes(
        String semanticIssueId,
        String newStatus,
        String adminQueueTicketId,
        double officerDistanceMeters
) {}
