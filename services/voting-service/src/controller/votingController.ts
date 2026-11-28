import { APIGatewayProxyEventV2WithLambdaAuthorizer, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { UserClaimsDto } from "../contracts/types";
import { VotingException } from "../exception/VotingException";
import { CastVoteReq } from "../pojo/req/CastVoteReq";
import { DynamoVotingRepoImpl } from "../repository/impl/DynamoVotingRepoImpl";
import { VotingServiceImpl } from "../service/impl/VotingServiceImpl";
import { IVotingService } from "../service/interfaces/IVotingService";

export interface EvaluateVoteSchedulerEvent {
  action?: "EVALUATE_VOTING";
  semanticIssueId: string;
}

type AuthHttpEvent = APIGatewayProxyEventV2WithLambdaAuthorizer<UserClaimsDto>;

function resolveOptionalViewerUserId(event: AuthHttpEvent): string | undefined {
  const authorizerSub = event.requestContext?.authorizer?.lambda?.userId;
  if (authorizerSub && authorizerSub !== "anon") {
    return authorizerSub;
  }
  // Public GET /ballot has no APIGW authorizer, so read unverified sub only to display userVoteChoice pill
  const rawAuth = event.headers?.authorization || event.headers?.Authorization || "";
  const token = rawAuth.replace(/^Bearer\s+/i, "").trim();
  const parts = token.split(".");
  if (parts.length !== 3) return undefined;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as { sub?: string };
    return payload.sub;
  } catch {
    return undefined;
  }
}

export function createVotingHandlers(votingService: IVotingService) {
  const httpHandler = async (event: AuthHttpEvent): Promise<APIGatewayProxyResultV2> => {
    const startedAt = Date.now();
    const correlationId = getCorrelationId(event.headers);
    const path = event.rawPath || "";
    const method = event.requestContext?.http?.method || "GET";
    const claims: UserClaimsDto = event.requestContext?.authorizer?.lambda || {
      userId: "anon",
      role: "CITIZEN",
      deptCode: "NONE",
      officeId: "NONE",
      districtCode: "ALL",
    };

    try {
      const ballotMatch = path.match(/^\/v1\/voting\/([^/]+)\/ballot$/);
      if (method === "GET" && ballotMatch) {
        const semanticId = decodeURIComponent(ballotMatch[1]);
        const viewerUserId = resolveOptionalViewerUserId(event);
        const data = await votingService.getBallot(semanticId, viewerUserId);
        logStructured({
          correlationId,
          service: "voting-service",
          route: path,
          status: 200,
          latencyMs: Date.now() - startedAt,
          semanticIssueId: semanticId,
        });
        return lambdaJsonResponse(okEnvelope(data, "Voting ballot fetched.", path, correlationId, 200));
      }

      const voteMatch = path.match(/^\/v1\/voting\/([^/]+)\/vote$/);
      if (method === "POST" && voteMatch) {
        const semanticId = decodeURIComponent(voteMatch[1]);
        const body = JSON.parse(event.body || "{}") as CastVoteReq;
        const data = await votingService.castVote(semanticId, body, claims);
        logStructured({
          correlationId,
          service: "voting-service",
          route: path,
          status: 200,
          latencyMs: Date.now() - startedAt,
          semanticIssueId: semanticId,
        });
        return lambdaJsonResponse(okEnvelope(data, "Vote recorded.", path, correlationId, 200));
      }

      return lambdaJsonResponse(
        errEnvelope(ErrorCodeEnum.VALIDATION_ERROR, "Route not found.", path, path, correlationId, 404)
      );
    } catch (err) {
      if (err instanceof VotingException) {
        logStructured({
          correlationId,
          service: "voting-service",
          route: path,
          status: err.statusCode,
          latencyMs: Date.now() - startedAt,
        });
        return lambdaJsonResponse(
          errEnvelope(err.errorCode, err.message, err.message, path, correlationId, err.statusCode)
        );
      }
      const details = err instanceof Error ? err.message : "Unknown voting error";
      logStructured({
        correlationId,
        service: "voting-service",
        route: path,
        status: 500,
        latencyMs: Date.now() - startedAt,
        extra: { error: details },
      });
      return lambdaJsonResponse(
        errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Voting service error.", details, path, correlationId, 500)
      );
    }
  };

  const evaluateHandler = async (event: EvaluateVoteSchedulerEvent) => {
    const startedAt = Date.now();
    const correlationId = getCorrelationId();
    const outcome = await votingService.evaluateVotingOutcome(event.semanticIssueId);
    logStructured({
      correlationId,
      service: "voting-service-evaluator",
      route: "scheduler/evaluate-voting",
      status: 200,
      latencyMs: Date.now() - startedAt,
      semanticIssueId: event.semanticIssueId,
      extra: { outcome: outcome.outcome, autoVerified: outcome.autoVerified },
    });
    return outcome;
  };

  return { httpHandler, evaluateHandler };
}

const defaultHandlers = createVotingHandlers(new VotingServiceImpl(new DynamoVotingRepoImpl()));
export const handler = defaultHandlers.httpHandler;
export const evaluateHandler = defaultHandlers.evaluateHandler;
