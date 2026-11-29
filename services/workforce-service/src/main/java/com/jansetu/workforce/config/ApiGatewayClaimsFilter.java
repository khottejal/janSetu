package com.jansetu.workforce.config;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.RoleEnum;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Extracts verified JWT authorizer claims injected by AWS HTTP API Gateway v2
 * (via Lambda Web Adapter `x-amzn-request-context` header). Local header
 * fallback is strictly disabled unless `allow-local-header-claims` is true.
 */
@Component
public class ApiGatewayClaimsFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(ApiGatewayClaimsFilter.class);

    private final ObjectMapper objectMapper;
    private final boolean allowLocalHeaderClaims;

    public ApiGatewayClaimsFilter(
            ObjectMapper objectMapper,
            @Value("${jansetu.security.allow-local-header-claims:false}") boolean allowLocalHeaderClaims
    ) {
        this.objectMapper = objectMapper;
        this.allowLocalHeaderClaims = allowLocalHeaderClaims;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            UserClaimsPrincipal principal = extractFromApiGatewayContext(request);
            if (principal == null && allowLocalHeaderClaims) {
                principal = extractFromLocalHeaders(request);
            }

            if (principal != null) {
                var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + principal.role().name()));
                var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }

            filterChain.doFilter(request, response);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private UserClaimsPrincipal extractFromApiGatewayContext(HttpServletRequest request) {
        String rawContext = request.getHeader("x-amzn-request-context");
        if (rawContext == null || rawContext.isBlank()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(rawContext);
            JsonNode lambdaCtx = root.path("authorizer").path("lambda");
            if (lambdaCtx.isMissingNode() || lambdaCtx.isNull()) {
                return null;
            }
            String userId = lambdaCtx.path("userId").asText("");
            if (userId.isBlank()) {
                return null;
            }
            return new UserClaimsPrincipal(
                    userId,
                    RoleEnum.fromString(lambdaCtx.path("role").asText("FIELD_JE")),
                    lambdaCtx.path("deptCode").asText("NONE"),
                    lambdaCtx.path("officeId").asText("NONE"),
                    lambdaCtx.path("districtCode").asText("MUM")
            );
        } catch (JsonProcessingException ex) {
            log.warn("Rejected malformed API Gateway authorizer context.");
            return null;
        }
    }

    private UserClaimsPrincipal extractFromLocalHeaders(HttpServletRequest request) {
        String userId = request.getHeader("X-User-Id");
        if (userId == null || userId.isBlank()) {
            return null;
        }
        return new UserClaimsPrincipal(
                userId,
                RoleEnum.fromString(request.getHeader("X-User-Role")),
                defaultIfBlank(request.getHeader("X-Dept-Code"), "RD"),
                defaultIfBlank(request.getHeader("X-Office-Id"), "ALL_OFFICES"),
                defaultIfBlank(request.getHeader("X-District-Code"), "MUM")
        );
    }

    private static String defaultIfBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value;
    }
}
