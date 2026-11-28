package com.jansetu.workforce.pojo.res;

import java.util.List;

public record ApiEnvelopeRes<T>(
        boolean success,
        int statusCode,
        String message,
        T data,
        ErrorBlock error,
        MetadataBlock metadata
) {
    public record ErrorBlock(
            String errorCode,
            String details,
            List<FieldErrorItem> fieldErrors
    ) {}

    public record FieldErrorItem(String field, String reason) {}

    public record MetadataBlock(
            String timestamp,
            String correlationId,
            String path,
            String version
    ) {}
}
