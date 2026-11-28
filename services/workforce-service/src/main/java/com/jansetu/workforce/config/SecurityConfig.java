package com.jansetu.workforce.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            ApiGatewayClaimsFilter claimsFilter,
            CorrelationLoggingFilter loggingFilter,
            ObjectMapper objectMapper
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/v1/workforce/**").hasAnyRole("DEPT_HEAD", "OFFICE_HEAD", "FIELD_JE", "ADMIN")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authEx) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType("application/json");
                            var body = EnvelopeFactory.err(
                                    ErrorCodeEnum.UNAUTHORIZED,
                                    "Missing or unverified officer claims.",
                                    authEx.getMessage(),
                                    null,
                                    List.of(),
                                    req
                            );
                            res.getWriter().write(objectMapper.writeValueAsString(body));
                        })
                        .accessDeniedHandler((req, res, deniedEx) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType("application/json");
                            var body = EnvelopeFactory.err(
                                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                                    "Insufficient officer or admin privileges.",
                                    deniedEx.getMessage(),
                                    null,
                                    List.of(),
                                    req
                            );
                            res.getWriter().write(objectMapper.writeValueAsString(body));
                        })
                )
                .addFilterBefore(claimsFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(loggingFilter, ApiGatewayClaimsFilter.class);

        return http.build();
    }
}
