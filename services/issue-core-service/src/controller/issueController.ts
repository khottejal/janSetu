import { APIGatewayProxyEventV2WithLambdaAuthorizer, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { UserClaimsDto } from "../contracts/types";
import { IssueException } from "../exception/IssueException";
import { AiGatewayClient } from "../http/AiGatewayClient";
import { GisServiceClient } from "../http/GisServiceClient";
import { AddEvidenceReq, IssueCreateReq } from "../pojo/req/IssueCreateReq";
import { PreviewRoutingReq } from "../pojo/req/PreviewRoutingReq";
import { DynamoIssueRepositoryImpl } from "../repository/impl/DynamoIssueRepositoryImpl";
import { IssueServiceImpl } from "../service/impl/IssueServiceImpl";
import { IIssueService } from "../service/interfaces/IIssueService";

const issueService: IIssueService = new IssueServiceImpl(
  new DynamoIssueRepositoryImpl(),
  new AiGatewayClient(),
  new GisServiceClient()
);

type AuthEvent = APIGatewayProxyEventV2WithLambdaAuthorizer<UserClaimsDto>;

export const handler = async (event: AuthEvent): Promise<APIGatewayProxyResultV2> => {
  const startedAt = Date.now();
  const correlationId = getCorrelationId(event.headers);
  const path = event.rawPath || "";
  const method = event.requestContext?.http?.method || "GET";
  const userId = event.requestContext?.authorizer?.lambda?.userId || "anon_demo";

  try {
    if (method === "POST" && path === "/v1/issues/preview-routing") {
      const req = JSON.parse(event.body || "{}") as PreviewRoutingReq;
      const data = await issueService.previewRouting(req, correlationId);
      logStructured({ correlationId, service: "issue-core-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Routing preview generated.", path, correlationId, 200));
    }

    if (method === "POST" && path === "/v1/issues/verify-photo") {
      const req = JSON.parse(event.body || "{}") as { mediaTrackingId?: string };
      if (!req.mediaTrackingId) {
        return lambdaJsonResponse(
          errEnvelope(ErrorCodeEnum.VALIDATION_ERROR, "mediaTrackingId is required.", "mediaTrackingId is required.", path, correlationId, 400)
        );
      }
      const data = await issueService.verifyCivicPhoto(req.mediaTrackingId, correlationId);
      logStructured({ correlationId, service: "issue-core-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Photo verified as civic issue.", path, correlationId, 200));
    }

    if (method === "POST" && path === "/v1/issues") {
      const req = JSON.parse(event.body || "{}") as IssueCreateReq;
      const data = await issueService.reportIssue(req, userId, correlationId);
      logStructured({ correlationId, service: "issue-core-service", route: path, status: 201, latencyMs: Date.now() - startedAt, semanticIssueId: data.semanticIssueId });
      return lambdaJsonResponse(okEnvelope(data, "Civic issue registered successfully.", path, correlationId, 201));
    }

    const supportMatch = path.match(/^\/v1\/issues\/([^/]+)\/support$/);
    if (method === "POST" && supportMatch) {
      const semanticId = decodeURIComponent(supportMatch[1]);
      const data = await issueService.addSupport(semanticId, userId);
      return lambdaJsonResponse(okEnvelope(data, "Issue supported successfully.", path, correlationId, 200));
    }

    const evidenceMatch = path.match(/^\/v1\/issues\/([^/]+)\/evidence$/);
    if (method === "POST" && evidenceMatch) {
      const semanticId = decodeURIComponent(evidenceMatch[1]);
      const req = JSON.parse(event.body || "{}") as AddEvidenceReq;
      const data = await issueService.addEvidence(semanticId, req.mediaTrackingId, req.caption || "", userId);
      return lambdaJsonResponse(okEnvelope(data, "Corroborating evidence added.", path, correlationId, 201));
    }

    if (method === "GET" && path === "/v1/issues/my") {
      if (!userId || userId === "anon" || userId === "anon_demo") {
        return lambdaJsonResponse(
          errEnvelope(ErrorCodeEnum.UNAUTHORIZED, "Authentication required.", "Sign in to view your reported issues.", path, correlationId, 401)
        );
      }
      const data = await issueService.getMyIssues(userId);
      logStructured({ correlationId, service: "issue-core-service", route: path, status: 200, latencyMs: Date.now() - startedAt, extra: { count: data.length } });
      return lambdaJsonResponse(okEnvelope(data, "User reported issues fetched.", path, correlationId, 200));
    }

    const getMatch = path.match(/^\/v1\/issues\/([^/]+)$/);
    if (method === "GET" && getMatch) {
      const semanticId = decodeURIComponent(getMatch[1]);
      const data = await issueService.getIssueBySemanticId(semanticId);
      return lambdaJsonResponse(okEnvelope(data, "Issue fetched successfully.", path, correlationId, 200));
    }

    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.VALIDATION_ERROR, "Route not found.", path, path, correlationId, 404)
    );
  } catch (err) {
    if (err instanceof IssueException) {
      logStructured({ correlationId, service: "issue-core-service", route: path, status: err.statusCode, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(
        errEnvelope(err.errorCode, err.message, err.message, path, correlationId, err.statusCode, [], err.data)
      );
    }
    const details = err instanceof Error ? err.message : "Unknown issue core error";
    logStructured({ correlationId, service: "issue-core-service", route: path, status: 500, latencyMs: Date.now() - startedAt, extra: { error: details } });
    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Issue service error.", details, path, correlationId, 500)
    );
  }
};
