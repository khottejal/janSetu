import { ErrorCodeEnum } from "./errorCodes";

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T | null;
  error: {
    errorCode: ErrorCodeEnum | string;
    details: string;
    fieldErrors: Array<{ field: string; message: string }>;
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
    metadata: { timestamp: new Date().toISOString(), correlationId, path, version: "v1" },
  };
}

export function errEnvelope(
  errorCode: ErrorCodeEnum | string,
  message: string,
  details: string,
  path: string,
  correlationId: string,
  statusCode = 400
): ApiEnvelope<null> {
  return {
    success: false,
    statusCode,
    message,
    data: null,
    error: { errorCode, details, fieldErrors: [] },
    metadata: { timestamp: new Date().toISOString(), correlationId, path, version: "v1" },
  };
}
