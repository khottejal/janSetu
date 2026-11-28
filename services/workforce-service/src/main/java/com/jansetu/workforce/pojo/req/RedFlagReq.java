// RedFlagReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
public record RedFlagReq(
        @NotBlank String semanticIssueId,
        @NotBlank String reasonCode,
        @NotBlank String explanation,
        @NotBlank String onSiteProofMediaTrackingId,
        @NotNull Double officerLatitude,
        @NotNull Double officerLongitude
) {}
