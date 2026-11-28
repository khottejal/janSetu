package com.jansetu.workforce.exception;

import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.pojo.res.ApiEnvelopeRes;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(WorkforceException.class)
    public ResponseEntity<ApiEnvelopeRes<Object>> handleWorkforce(
            WorkforceException ex, HttpServletRequest request) {
        return ResponseEntity.status(ex.getErrorCode().getHttpStatus())
                .body(EnvelopeFactory.err(
                        ex.getErrorCode(),
                        ex.getMessage(),
                        ex.getMessage(),
                        ex.getExtraData(),
                        List.of(),
                        request
                ));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiEnvelopeRes<Object>> handleAccessDenied(
            AccessDeniedException ex, HttpServletRequest request) {
        return ResponseEntity.status(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN.getHttpStatus())
                .body(EnvelopeFactory.err(
                        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                        "Access denied for current role or department.",
                        ex.getMessage(),
                        null,
                        List.of(),
                        request
                ));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiEnvelopeRes<Object>> handleAuthError(
            AuthenticationException ex, HttpServletRequest request) {
        return ResponseEntity.status(ErrorCodeEnum.UNAUTHORIZED.getHttpStatus())
                .body(EnvelopeFactory.err(
                        ErrorCodeEnum.UNAUTHORIZED,
                        "Authentication required.",
                        ex.getMessage(),
                        null,
                        List.of(),
                        request
                ));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiEnvelopeRes<Object>> handleValidation(
            MethodArgumentNotValidException ex, HttpServletRequest request) {
        List<ApiEnvelopeRes.FieldErrorItem> fields = ex.getBindingResult().getFieldErrors().stream()
                .map(f -> new ApiEnvelopeRes.FieldErrorItem(f.getField(), f.getDefaultMessage()))
                .toList();
        return ResponseEntity.status(ErrorCodeEnum.VALIDATION_ERROR.getHttpStatus())
                .body(EnvelopeFactory.err(
                        ErrorCodeEnum.VALIDATION_ERROR,
                        "Request validation failed.",
                        "One or more fields failed validation.",
                        null,
                        fields,
                        request
                ));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiEnvelopeRes<Object>> handleGeneric(
            Exception ex, HttpServletRequest request) {
        return ResponseEntity.status(ErrorCodeEnum.INTERNAL_ERROR.getHttpStatus())
                .body(EnvelopeFactory.err(
                        ErrorCodeEnum.INTERNAL_ERROR,
                        "Internal workforce service error.",
                        ex.getMessage() != null ? ex.getMessage() : "Unexpected error",
                        null,
                        List.of(),
                        request
                ));
    }
}
