import { ErrorCodeEnum } from "./errorCodes";

export interface FieldError {
  field: string;
  message: string;
}

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T | null;
  error: {
    errorCode: ErrorCodeEnum | string;
    details: string;
    fieldErrors: FieldError[];
  } | null;
  metadata: {
    timestamp: string;
    correlationId: string;
    path: string;
    version: "v1";
  };
}

export function okEnvelope<T>(
  data: T,
  message: string,
  path: string,
  correlationId: string,
  statusCode = 200
): ApiEnvelope<T> {
  return {
    success: true,
    statusCode,
    message,
    data,
    error: null,
    metadata: {
      timestamp: new Date().toISOString(),
      correlationId,
      path,
      version: "v1",
    },
  };
}

export function errEnvelope<T = null>(
  errorCode: ErrorCodeEnum | string,
  message: string,
  details: string,
  path: string,
  correlationId: string,
  statusCode = 400,
  fieldErrors: FieldError[] = [],
  data: T | null = null
): ApiEnvelope<T | null> {
  return {
    success: false,
    statusCode,
    message,
    data,
    error: { errorCode, details, fieldErrors },
    metadata: {
      timestamp: new Date().toISOString(),
      correlationId,
      path,
      version: "v1",
    },
  };
}

export function lambdaJsonResponse<T>(
  envelope: ApiEnvelope<T>,
  extraHeaders: Record<string, string> = {}
) {
  return {
    statusCode: envelope.statusCode,
    headers: {
      "Content-Type": "application/json",
      "X-Correlation-ID": envelope.metadata.correlationId,
      "Access-Control-Allow-Origin": "*",
      ...extraHeaders,
    },
    body: JSON.stringify(envelope),
  };
}
