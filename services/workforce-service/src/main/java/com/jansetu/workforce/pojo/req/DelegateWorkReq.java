// DelegateWorkReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record DelegateWorkReq(
        @NotBlank String semanticIssueId,
        @NotBlank String assigneeOfficerId,
        String internalDirective
) {}
