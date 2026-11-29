import { APIGatewayProxyEventV2, APIGatewayProxyResultV2, APIGatewayRequestAuthorizerEventV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { AuthException } from "../exception/AuthException";
import { OfficerLoginReq } from "../pojo/req/OfficerLoginReq";
import { OtpSendReq } from "../pojo/req/OtpSendReq";
import { OtpVerifyReq } from "../pojo/req/OtpVerifyReq";
import { AuthorizerSimpleRes } from "../pojo/res/AuthorizerPolicyRes";
import { DynamoUserRepositoryImpl } from "../repository/impl/DynamoUserRepositoryImpl";
import { CognitoAuthServiceImpl } from "../service/impl/CognitoAuthServiceImpl";
import { IAuthService } from "../service/interfaces/IAuthService";

const authService: IAuthService = new CognitoAuthServiceImpl(new DynamoUserRepositoryImpl());

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  const startedAt = Date.now();
  const correlationId = getCorrelationId(event.headers);
  const path = event.rawPath || "";

  try {
    const body = event.body ? JSON.parse(event.body) : {};

    if (path.endsWith("/otp/send")) {
      const req = body as OtpSendReq;
      const data = await authService.sendCitizenOtp(req.phoneNumber, req.locale || "en");
      logStructured({ correlationId, service: "iam-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "OTP sent successfully.", path, correlationId, 200));
    }

    if (path.endsWith("/otp/verify")) {
      const req = body as OtpVerifyReq;
      const data = await authService.verifyCitizenOtp(req.sessionToken, req.otpCode);
      logStructured({ correlationId, service: "iam-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Authentication successful.", path, correlationId, 200));
    }

    if (path.endsWith("/officer/login")) {
      const req = body as OfficerLoginReq & {
        districtCode?: string;
        departmentCode?: string;
        role?: string;
      };
      const data = await authService.loginOfficer(
        req.email,
        req.password,
        req.mfaCode,
        req.districtCode,
        req.departmentCode,
        req.role
      );
      logStructured({ correlationId, service: "iam-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Officer authenticated.", path, correlationId, 200));
    }

    const method = event.requestContext?.http?.method || "GET";
    const authorizerCtx = (
      event.requestContext as unknown as {
        authorizer?: { lambda?: Record<string, string> };
      }
    )?.authorizer?.lambda;

    if (path.endsWith("/admin/department-heads")) {
      if (authorizerCtx?.role !== "ADMIN") {
        throw new AuthException(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, "Central Admin access required.", 403);
      }
      if (method === "GET") {
        const data = await authService.listOfficersByRole("DEPT_HEAD");
        return lambdaJsonResponse(okEnvelope(data, "Department heads loaded.", path, correlationId, 200));
      }
      if (method === "POST") {
        const data = await authService.registerOfficerAccount({
          name: String(body.name || ""),
          email: String(body.email || ""),
          password: String(body.password || ""),
          designation: String(body.designation || "Department Head"),
          role: "DEPT_HEAD",
          districtCode: String(body.districtCode || "SAN"),
          departmentCode: String(body.departmentCode || "RD"),
        });
        return lambdaJsonResponse(okEnvelope(data, "Department Head registered.", path, correlationId, 201));
      }
    }

    if (path.endsWith("/workforce/team")) {
      const callerRole = authorizerCtx?.role || "";
      const callerDept = callerRole === "ADMIN" ? event.queryStringParameters?.departmentCode : authorizerCtx?.deptCode;
      const callerDist = callerRole === "ADMIN" ? event.queryStringParameters?.districtCode : authorizerCtx?.districtCode;
      if (method === "GET") {
        const data = await authService.listOfficersByRole("FIELD_JE", callerDist, callerDept);
        return lambdaJsonResponse(okEnvelope(data, "Team roster loaded.", path, correlationId, 200));
      }
      if (method === "POST") {
        if (callerRole !== "DEPT_HEAD" && callerRole !== "OFFICE_HEAD" && callerRole !== "ADMIN") {
          throw new AuthException(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, "Only Department Heads can create Lead Officers.", 403);
        }
        const data = await authService.registerOfficerAccount({
          name: String(body.name || ""),
          email: String(body.email || ""),
          password: String(body.password || ""),
          designation: String(body.designation || "Lead Officer"),
          role: "FIELD_JE",
          districtCode: callerRole === "ADMIN" ? String(body.districtCode || "SAN") : callerDist || "SAN",
          departmentCode: callerRole === "ADMIN" ? String(body.departmentCode || "RD") : callerDept || "RD",
        });
        return lambdaJsonResponse(okEnvelope(data, "Lead Officer registered.", path, correlationId, 201));
      }
    }

    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.VALIDATION_ERROR, "Unsupported auth route.", path, path, correlationId, 404)
    );
  } catch (err) {
    if (err instanceof AuthException) {
      logStructured({ correlationId, service: "iam-service", route: path, status: err.statusCode, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(
        errEnvelope(err.errorCode, err.message, err.message, path, correlationId, err.statusCode)
      );
    }
    const details = err instanceof Error ? err.message : "Unknown auth error";
    logStructured({ correlationId, service: "iam-service", route: path, status: 500, latencyMs: Date.now() - startedAt, extra: { error: details } });
    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Authentication service error.", details, path, correlationId, 500)
    );
  }
};

export const authorizerHandler = async (
  event: APIGatewayRequestAuthorizerEventV2
): Promise<AuthorizerSimpleRes> => {
  const authHeader = event.headers?.authorization || event.headers?.Authorization || "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!token) return { isAuthorized: false };

  const rawPath = event.rawPath || event.requestContext?.http?.path || "";
  const method = event.requestContext?.http?.method || "GET";

  try {
    const claims = await authService.authorizeRequest(token, rawPath, method);
    return {
      isAuthorized: true,
      context: {
        userId: claims.userId,
        role: claims.role,
        deptCode: claims.deptCode,
        officeId: claims.officeId,
        districtCode: claims.districtCode,
      },
    };
  } catch {
    return { isAuthorized: false };
  }
};
