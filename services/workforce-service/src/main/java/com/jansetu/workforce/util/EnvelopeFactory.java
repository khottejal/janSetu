package com.jansetu.workforce.util;

import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.pojo.res.ApiEnvelopeRes;
import jakarta.servlet.http.HttpServletRequest;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class EnvelopeFactory {
    private EnvelopeFactory() {}

    public static String resolveCorrelationId(HttpServletRequest request) {
        if (request == null) {
            return "corr_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
        String cid = request.getHeader("X-Correlation-ID");
        if (cid == null || cid.isBlank()) {
            cid = request.getHeader("x-correlation-id");
        }
        return (cid != null && !cid.isBlank())
                ? cid
                : "corr_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    public static <T> ApiEnvelopeRes<T> ok(T data, String message, HttpServletRequest request, int statusCode) {
        return new ApiEnvelopeRes<>(
                true,
                statusCode,
                message,
                data,
                null,
                new ApiEnvelopeRes.MetadataBlock(
                        Instant.now().toString(),
                        resolveCorrelationId(request),
                        request != null ? request.getRequestURI() : "",
                        "v1"
                )
        );
    }

    public static <T> ApiEnvelopeRes<T> err(
            ErrorCodeEnum code,
            String message,
            String details,
            T extraData,
            List<ApiEnvelopeRes.FieldErrorItem> fieldErrors,
            HttpServletRequest request
    ) {
        int status = code.getHttpStatus().value();
        return new ApiEnvelopeRes<>(
                false,
                status,
                message,
                extraData,
                new ApiEnvelopeRes.ErrorBlock(code.name(), details, fieldErrors == null ? List.of() : fieldErrors),
                new ApiEnvelopeRes.MetadataBlock(
                        Instant.now().toString(),
                        resolveCorrelationId(request),
                        request != null ? request.getRequestURI() : "",
                        "v1"
                )
        );
    }
}
