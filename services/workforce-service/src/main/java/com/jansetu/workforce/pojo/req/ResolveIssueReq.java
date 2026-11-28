// ResolveIssueReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
public record ResolveIssueReq(
        @NotBlank String semanticIssueId,
        @NotBlank String mediaTrackingId,
        @NotNull Double officerLatitude,
        @NotNull Double officerLongitude,
        @NotBlank String resolutionNotes
) {}
