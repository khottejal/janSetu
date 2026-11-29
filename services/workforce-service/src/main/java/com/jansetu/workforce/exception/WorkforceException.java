package com.jansetu.workforce.exception;

import com.jansetu.workforce.constant.ErrorCodeEnum;

import java.util.Map;

public class WorkforceException extends RuntimeException {
    private final ErrorCodeEnum errorCode;
    private final Map<String, Object> extraData;

    public WorkforceException(ErrorCodeEnum errorCode, String message) {
        this(errorCode, message, null);
    }

    public WorkforceException(ErrorCodeEnum errorCode, String message, Map<String, Object> extraData) {
        super(message);
        this.errorCode = errorCode;
        this.extraData = extraData;
    }

    public ErrorCodeEnum getErrorCode() {
        return errorCode;
    }

    public Map<String, Object> getExtraData() {
        return extraData;
    }
}
