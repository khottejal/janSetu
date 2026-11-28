// KillSwitchReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record KillSwitchReq(
        @NotBlank String action,
        @NotBlank String reason
) {}
