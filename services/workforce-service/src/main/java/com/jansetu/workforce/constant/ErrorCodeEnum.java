package com.jansetu.workforce.constant;

import org.springframework.http.HttpStatus;

public enum ErrorCodeEnum {
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED),
    CROSS_DEPARTMENT_FORBIDDEN(HttpStatus.FORBIDDEN),
    GEOFENCE_DISTANCE_EXCEEDED(HttpStatus.FORBIDDEN),
    CITIZEN_ROLE_REQUIRED(HttpStatus.FORBIDDEN),
    ISSUE_NOT_FOUND(HttpStatus.NOT_FOUND),
    MEDIA_STILL_PROCESSING(HttpStatus.BAD_REQUEST),
    DUPLICATE_ISSUE_DETECTED(HttpStatus.CONFLICT),
    SLA_DEADLINE_BREACHED(HttpStatus.GONE),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

    private final HttpStatus httpStatus;

    ErrorCodeEnum(HttpStatus httpStatus) {
        this.httpStatus = httpStatus;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }
}
