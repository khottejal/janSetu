import { APIGatewayProxyEventV2WithLambdaAuthorizer, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, okEnvelope } from "../contracts/envelope";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { UserClaimsDto } from "../dto/UserClaimsDto";
import { MediaException } from "../exception/MediaException";
import { MediaPresignReq } from "../pojo/req/MediaPresignReq";
import { DynamoMediaRepoImpl } from "../repository/impl/DynamoMediaRepoImpl";
import { S3MediaPresignServiceImpl } from "../service/impl/S3MediaPresignServiceImpl";
import { IMediaPresignService } from "../service/interfaces/IMediaPresignService";
import { lambdaJsonResponse, MEDIA_ERROR_CODES } from "../util/httpResponseUtil";

const defaultMediaService: IMediaPresignService = new S3MediaPresignServiceImpl(new DynamoMediaRepoImpl());

export type AuthEvent = APIGatewayProxyEventV2WithLambdaAuthorizer<UserClaimsDto>;

function parseRequestBody(event: AuthEvent): MediaPresignReq {
  if (!event.body) {
    throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Request body is required.", 400);
  }
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString("utf8")
    : event.body;
  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Request body must be a JSON object.", 400);
    }
    return parsed as MediaPresignReq;
  } catch (err) {
    if (err instanceof MediaException) {
      throw err;
    }
    throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Invalid JSON request body.", 400);
  }
}

/**
 * Factory for the Media Presigner Lambda handler to support dependency injection in tests.
 */
export function createHandler(mediaService: IMediaPresignService) {
  return async (event: AuthEvent): Promise<APIGatewayProxyResultV2> => {
    const startedAt = Date.now();
    const correlationId = getCorrelationId(event.headers);
    const path = event.rawPath || "";
    const method = (event.requestContext?.http?.method || "GET").toUpperCase();
    const claims = event.requestContext?.authorizer?.lambda;
    const userId = claims?.userId || claims?.sub;

    try {
      if (!userId || !userId.trim()) {
        throw new MediaException(MEDIA_ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401);
      }

      if (method === "POST" && path === "/v1/media/presign-upload") {
        const req = parseRequestBody(event);
        const data = await mediaService.generateUploadUrl(req, userId);
        logStructured({
          correlationId,
          service: "media-presigner",
          route: path,
          status: 201,
          latencyMs: Date.now() - startedAt,
        });
        return lambdaJsonResponse(
          okEnvelope(data, "Presigned upload URL generated.", path, correlationId, 201)
        );
      }

      const statusMatch = path.match(/^\/v1\/media\/([^/]+)$/);
      if (method === "GET" && statusMatch) {
        let trackingId: string;
        try {
          trackingId = decodeURIComponent(statusMatch[1]);
        } catch {
          throw new MediaException(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Invalid trackingId encoding.", 400);
        }

        const data = await mediaService.getMediaStatus(trackingId, {
          userId,
          role: claims?.role,
        });
        const httpCode = data.status === "READY" || data.status === "FAILED" ? 200 : 202;
        const msg =
          data.status === "READY"
            ? "Media ready for AI analysis."
            : data.status === "FAILED"
            ? "Media processing failed."
            : "Processing media keyframes, retrying automatically...";

        logStructured({
          correlationId,
          service: "media-presigner",
          route: path,
          status: httpCode,
          latencyMs: Date.now() - startedAt,
        });
        return lambdaJsonResponse(okEnvelope(data, msg, path, correlationId, httpCode));
      }

      logStructured({
        correlationId,
        service: "media-presigner",
        route: path,
        status: 404,
        latencyMs: Date.now() - startedAt,
      });
      return lambdaJsonResponse(
        errEnvelope(MEDIA_ERROR_CODES.VALIDATION_ERROR, "Route not found.", path, path, correlationId, 404)
      );
    } catch (err) {
      if (err instanceof MediaException) {
        logStructured({
          correlationId,
          service: "media-presigner",
          route: path,
          status: err.statusCode,
          latencyMs: Date.now() - startedAt,
        });
        return lambdaJsonResponse(
          errEnvelope(err.errorCode, err.message, err.message, path, correlationId, err.statusCode)
        );
      }
      const details = err instanceof Error ? err.message : "Unknown media presigner error";
      logStructured({
        correlationId,
        service: "media-presigner",
        route: path,
        status: 500,
        latencyMs: Date.now() - startedAt,
      });
      return lambdaJsonResponse(
        errEnvelope(MEDIA_ERROR_CODES.INTERNAL_ERROR, "Media service error.", details, path, correlationId, 500)
      );
    }
  };
}

export const handler = createHandler(defaultMediaService);
