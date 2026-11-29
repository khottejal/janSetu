// AdminDiscardReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record AdminDiscardReq(
        @NotBlank String discardReason,
        String auditNotes,
        boolean penalizeReporter
) {}
