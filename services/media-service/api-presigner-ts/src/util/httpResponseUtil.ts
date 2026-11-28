import { APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { ApiEnvelope } from "../contracts/envelope";

/**
 * Local error codes required by Media Presigner that are not yet present in shared/contracts/errorCodes.ts.
 */
export const MEDIA_ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
} as const;

/**
 * Wraps a shared ApiEnvelope into an API Gateway HTTP API v2 JSON response.
 * Defined locally because shared/contracts/envelope.ts does not yet export lambdaJsonResponse.
 */
export function lambdaJsonResponse<T>(envelope: ApiEnvelope<T>): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode: envelope.statusCode,
    headers: {
      "Content-Type": "application/json",
      "X-Correlation-ID": envelope.metadata.correlationId,
    },
    body: JSON.stringify(envelope),
  };
}
