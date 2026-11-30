import * as crypto from "node:crypto";
import {
  AdminCreateUserCommand,
  AdminGetUserCommand,
  AdminInitiateAuthCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
} from "@aws-sdk/client-cognito-identity-provider";
import { PublishCommand, SNSClient } from "@aws-sdk/client-sns";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { UserRole } from "../../contracts/types";
import { RoleEnum } from "../../constant/RoleEnum";
import { AuthTokenDto, OfficerAuthDto, OtpSessionDto, UserClaimsDto } from "../../dto/UserClaimsDto";
import { AuthException } from "../../exception/AuthException";
import { IUserProfileRepository } from "../../repository/interfaces/IUserProfileRepository";
import { IAuthService, OfficerSummaryDto, RegisterOfficerInput } from "../interfaces/IAuthService";

export class CognitoAuthServiceImpl implements IAuthService {
  private readonly cognito = new CognitoIdentityProviderClient({});
  private readonly sns = new SNSClient({});

  private readonly citizenPoolId = process.env.CITIZEN_USER_POOL_ID || "";
  private readonly citizenClientId = process.env.CITIZEN_CLIENT_ID || "";
  private readonly officerPoolId = process.env.OFFICER_USER_POOL_ID || "";
  private readonly officerClientId = process.env.OFFICER_CLIENT_ID || "";
  private readonly salt = process.env.PHONE_HASH_SALT || "jansetu-mh-2026-salt";
  private readonly demoMode = (process.env.ENABLE_DEMO_OTP || "true").toLowerCase() === "true";

  private citizenVerifier = this.citizenPoolId
    ? CognitoJwtVerifier.create({
        userPoolId: this.citizenPoolId,
        tokenUse: null,
        clientId: this.citizenClientId,
      })
    : null;

  private officerVerifier = this.officerPoolId
    ? CognitoJwtVerifier.create({
        userPoolId: this.officerPoolId,
        tokenUse: null,
        clientId: this.officerClientId,
      })
    : null;

  constructor(private readonly userRepo: IUserProfileRepository) {}

  private hashPhone(phone: string): string {
    return crypto.createHash("sha256").update(`${this.salt}:${phone}`).digest("hex");
  }

  private hashOtp(sessionToken: string, otp: string): string {
    return crypto.createHmac("sha256", this.salt).update(`${sessionToken}:${otp}`).digest("hex");
  }

  // Deterministic Cognito password for verified phone OTP citizens so Cognito issues real RS256 JWTs
  private deriveCitizenSecret(phone: string): string {
    const digest = crypto.createHmac("sha256", this.salt).update(`citizen:${phone}`).digest("hex");
    return `Js!${digest.slice(0, 18)}9A`;
  }

  async sendCitizenOtp(phoneNumber: string, locale = "en"): Promise<OtpSessionDto> {
    if (!/^\+91\d{10}$/.test(phoneNumber)) {
      throw new AuthException(
        ErrorCodeEnum.VALIDATION_ERROR,
        "Invalid Indian mobile number format. Use +91 followed by 10 digits.",
        400
      );
    }

    const sessionToken = `sess_otp_${crypto.randomBytes(8).toString("hex")}`;
    const otpCode = this.demoMode
      ? process.env.DEMO_OTP_CODE || "482910"
      : String(crypto.randomInt(100000, 999999));
    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    await this.userRepo.saveOtpSession({
      PK: DynamoKeys.otpPk(sessionToken),
      SK: "META",
      phoneNumber,
      otpHash: this.hashOtp(sessionToken, otpCode),
      locale,
      expiresAt,
    });

    if (!this.demoMode) {
      await this.sns.send(
        new PublishCommand({
          PhoneNumber: phoneNumber,
          Message: `Your JanSetu verification code is ${otpCode}. Valid for 5 minutes.`,
          MessageAttributes: {
            "AWS.SNS.SMS.SMSType": {
              DataType: "String",
              StringValue: "Transactional",
            },
          },
        })
      );
    }

    return {
      sessionToken,
      expiresInSeconds: 300,
      resendAvailableInSeconds: 30,
      demoMode: this.demoMode,
      ...(this.demoMode ? { demoOtpHint: otpCode } : {}),
    };
  }

  async verifyCitizenOtp(sessionToken: string, otpCode: string): Promise<AuthTokenDto> {
    const session = await this.userRepo.getOtpSession(sessionToken);
    if (!session || session.expiresAt < Math.floor(Date.now() / 1000)) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "OTP session expired or invalid.", 401);
    }

    const normalizedOtp = otpCode.trim();
    const expected = this.hashOtp(sessionToken, normalizedOtp);
    const demoOverrideValid =
      this.demoMode && (normalizedOtp === "482910" || normalizedOtp === "123456");
    if (expected !== session.otpHash && !demoOverrideValid) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Invalid OTP code entered.", 401);
    }

    await this.userRepo.deleteOtpSession(sessionToken);

    const internalPwd = this.deriveCitizenSecret(session.phoneNumber);
    let subUuid: string;

    try {
      const existing = await this.cognito.send(
        new AdminGetUserCommand({ UserPoolId: this.citizenPoolId, Username: session.phoneNumber })
      );
      subUuid = existing.UserAttributes?.find((a) => a.Name === "sub")?.Value || "";
    } catch {
      const created = await this.cognito.send(
        new AdminCreateUserCommand({
          UserPoolId: this.citizenPoolId,
          Username: session.phoneNumber,
          UserAttributes: [
            { Name: "phone_number", Value: session.phoneNumber },
            { Name: "phone_number_verified", Value: "true" },
          ],
          MessageAction: "SUPPRESS",
        })
      );
      subUuid = created.User?.Attributes?.find((a) => a.Name === "sub")?.Value || "";
    }

    await this.cognito.send(
      new AdminSetUserPasswordCommand({
        UserPoolId: this.citizenPoolId,
        Username: session.phoneNumber,
        Password: internalPwd,
        Permanent: true,
      })
    );

    const authResp = await this.cognito.send(
      new AdminInitiateAuthCommand({
        UserPoolId: this.citizenPoolId,
        ClientId: this.citizenClientId,
        AuthFlow: "ADMIN_USER_PASSWORD_AUTH",
        AuthParameters: {
          USERNAME: session.phoneNumber,
          PASSWORD: internalPwd,
        },
      })
    );

    const result = authResp.AuthenticationResult;
    if (!result?.AccessToken || !result?.IdToken) {
      throw new AuthException(ErrorCodeEnum.INTERNAL_ERROR, "Cognito token issuance failed.", 500);
    }

    const profile = await this.userRepo.upsertCitizenProfile(
      subUuid,
      this.hashPhone(session.phoneNumber),
      session.locale
    );

    return {
      accessToken: result.AccessToken,
      idToken: result.IdToken,
      refreshToken: result.RefreshToken || "",
      expiresIn: result.ExpiresIn || 86400,
      user: {
        userId: subUuid,
        role: "CITIZEN",
        reputationScore: profile.reputationScore ?? 100,
      },
    };
  }

  async loginOfficer(
    email: string,
    password: string,
    _mfaCode?: string,
    expectedDistrict?: string,
    expectedDept?: string,
    expectedRole?: string
  ): Promise<OfficerAuthDto> {
    let authResp;
    try {
      authResp = await this.cognito.send(
        new AdminInitiateAuthCommand({
          UserPoolId: this.officerPoolId,
          ClientId: this.officerClientId,
          AuthFlow: "ADMIN_USER_PASSWORD_AUTH",
          AuthParameters: {
            USERNAME: email,
            PASSWORD: password,
          },
        })
      );
    } catch {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Invalid officer email or password.", 401);
    }

    const result = authResp.AuthenticationResult;
    if (!result?.AccessToken || !result?.IdToken) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Officer authentication challenge failed.", 401);
    }

    const cognitoUser = await this.cognito.send(
      new AdminGetUserCommand({ UserPoolId: this.officerPoolId, Username: email })
    );
    const attrMap = new Map(cognitoUser.UserAttributes?.map((a) => [a.Name, a.Value]) || []);
    const sub = attrMap.get("sub") || "";
    const profile = await this.userRepo.findUserById(sub);

    const districtCode = attrMap.get("custom:districtCode") || profile?.districtCode || "MUM";
    const departmentCode = attrMap.get("custom:deptCode") || profile?.deptCode || "RD";
    const role = attrMap.get("custom:role") || profile?.role || "FIELD_JE";
    const officeIdRaw = attrMap.get("custom:officeId") || profile?.officeId || "ALL_OFFICES";
    // Strip OFFICE# if ever mistakenly stored, preserving clean officeId rule
    const cleanOfficeId = officeIdRaw.replace(/^OFFICE#/, "");

    if (role !== "ADMIN") {
      const reqRole = expectedRole?.toUpperCase();
      const reqDist = expectedDistrict?.toUpperCase();
      const reqDept = expectedDept?.toUpperCase();
      if (
        (reqRole && reqRole !== role) ||
        (reqDist && reqDist !== "ALL" && reqDist !== districtCode) ||
        (reqDept && reqDept !== departmentCode)
      ) {
        throw new AuthException(
          ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
          `Access denied: account is registered for ${districtCode} • ${departmentCode} (${role}).`,
          403
        );
      }
    }

    return {
      accessToken: result.AccessToken,
      idToken: result.IdToken,
      refreshToken: result.RefreshToken || "",
      expiresIn: result.ExpiresIn || 86400,
      officer: {
        officerId: profile?.officerId || sub,
        name: profile?.name || email.split("@")[0],
        designation: profile?.designation || "Municipal Officer",
        role,
        departmentCode,
        officeId: cleanOfficeId,
        jurisdictionType: districtCode === "SAT" ? "RURAL" : districtCode === "ALL" ? "ALL" : "URBAN",
        districtCode,
      },
    };
  }

  async registerOfficerAccount(input: RegisterOfficerInput): Promise<OfficerSummaryDto> {
    const email = input.email.trim().toLowerCase();
    const districtCode = input.districtCode.trim().toUpperCase();
    const departmentCode = input.departmentCode.trim().toUpperCase();
    const officeId = `${districtCode}_HQ`;
    const prefix = input.role === "DEPT_HEAD" ? "off_head_" : "off_lead_";
    const officerId = `${prefix}${crypto.randomBytes(4).toString("hex")}`;

    let sub = "";
    try {
      const created = await this.cognito.send(
        new AdminCreateUserCommand({
          UserPoolId: this.officerPoolId,
          Username: email,
          MessageAction: "SUPPRESS",
          UserAttributes: [
            { Name: "email", Value: email },
            { Name: "email_verified", Value: "true" },
            { Name: "name", Value: input.name.trim() },
            { Name: "custom:role", Value: input.role },
            { Name: "custom:deptCode", Value: departmentCode },
            { Name: "custom:districtCode", Value: districtCode },
            { Name: "custom:officeId", Value: officeId },
          ],
        })
      );
      sub = created.User?.Attributes?.find((a) => a.Name === "sub")?.Value || "";
    } catch (err) {
      if ((err as { name?: string })?.name === "UsernameExistsException") {
        const existing = await this.cognito.send(
          new AdminGetUserCommand({ UserPoolId: this.officerPoolId, Username: email })
        );
        sub = existing.UserAttributes?.find((a) => a.Name === "sub")?.Value || "";
      } else {
        const msg = err instanceof Error ? err.message : "Cognito user creation failed";
        throw new AuthException(ErrorCodeEnum.VALIDATION_ERROR, msg, 400);
      }
    }

    try {
      await this.cognito.send(
        new AdminSetUserPasswordCommand({
          UserPoolId: this.officerPoolId,
          Username: email,
          Password: input.password,
          Permanent: true,
        })
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Password does not meet Cognito policy (min 8 chars, upper, lower, number, symbol).";
      throw new AuthException(ErrorCodeEnum.VALIDATION_ERROR, msg, 400);
    }

    if (!sub) {
      const fetched = await this.cognito.send(
        new AdminGetUserCommand({ UserPoolId: this.officerPoolId, Username: email })
      );
      sub = fetched.UserAttributes?.find((a) => a.Name === "sub")?.Value || email;
    }

    const now = new Date().toISOString();
    await this.userRepo.saveOfficerProfile({
      PK: DynamoKeys.userPk(sub),
      SK: DynamoKeys.userProfileSk(),
      GSI1_PK: `ROLE#${input.role}`,
      GSI1_SK: `${districtCode}#${departmentCode}#${email}`,
      role: input.role,
      email,
      officerId,
      name: input.name.trim(),
      designation: input.designation.trim(),
      deptCode: departmentCode,
      districtCode,
      officeId,
      updatedAt: now,
    });

    return {
      officerId,
      name: input.name.trim(),
      email,
      designation: input.designation.trim(),
      role: input.role,
      departmentCode,
      districtCode,
      officeId,
      officeName: `${districtCode} Civic HQ`,
      activeAssignedCount: 0,
      createdAt: now,
    };
  }

  async listOfficersByRole(
    role: string,
    districtCode?: string,
    deptCode?: string
  ): Promise<OfficerSummaryDto[]> {
    const profiles = await this.userRepo.listOfficersByRole(role, districtCode, deptCode);
    return profiles.map((p) => ({
      officerId: p.officerId || p.PK.replace(/^USER#/, ""),
      name: p.name || p.email || "Officer",
      email: p.email || "",
      designation: p.designation || (role === "DEPT_HEAD" ? "Department Head" : "Lead Officer"),
      role: p.role,
      departmentCode: p.deptCode || "RD",
      districtCode: p.districtCode || "SAN",
      officeId: (p.officeId || "SAN_HQ").replace(/^OFFICE#/, ""),
      officeName: `${p.districtCode || "SAN"} Civic HQ`,
      activeAssignedCount: 0,
      createdAt: p.updatedAt,
    }));
  }

  async authorizeRequest(jwtToken: string, rawPath: string, method: string): Promise<UserClaimsDto> {
    const parts = jwtToken.split(".");
    if (parts.length !== 3) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Malformed Bearer JWT.", 401);
    }

    const decoded = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
      iss?: string;
    };

    const isOfficerPool = Boolean(decoded.iss && this.officerPoolId && decoded.iss.includes(this.officerPoolId));
    const verifier = isOfficerPool ? this.officerVerifier : this.citizenVerifier;
    if (!verifier) {
      throw new AuthException(ErrorCodeEnum.INTERNAL_ERROR, "JWT verifier not configured.", 500);
    }

    const payload = await verifier.verify(jwtToken);
    const sub = String(payload.sub);

    // Access tokens omit custom:* attributes — always fall back cleanly to DynamoDB USER#<sub> PROFILE
    const profile = await this.userRepo.findUserById(sub);

    const role = (
      isOfficerPool
        ? String(payload["custom:role"] || profile?.role || RoleEnum.FIELD_JE)
        : RoleEnum.CITIZEN
    ) as UserRole;

    const claims: UserClaimsDto = {
      userId: sub,
      role,
      deptCode: String(payload["custom:deptCode"] || profile?.deptCode || (isOfficerPool ? "RD" : "NONE")),
      officeId: String(payload["custom:officeId"] || profile?.officeId || "NONE").replace(/^OFFICE#/, ""),
      districtCode: String(payload["custom:districtCode"] || profile?.districtCode || "ALL"),
    };

    // Route-level RBAC Enforcement (Blueprint & NFR-3.4)
    if (rawPath.startsWith("/v1/admin/") && claims.role !== RoleEnum.ADMIN) {
      throw new AuthException(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, "Admin role required.", 403);
    }
    if (rawPath.startsWith("/v1/workforce/") && claims.role === RoleEnum.CITIZEN) {
      throw new AuthException(
        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
        "Workforce portal restricted to verified officers.",
        403
      );
    }
    if (
      method.toUpperCase() === "POST" &&
      /^\/v1\/voting\/[^/]+\/vote$/.test(rawPath) &&
      claims.role !== RoleEnum.CITIZEN
    ) {
      throw new AuthException(
        ErrorCodeEnum.CITIZEN_ROLE_REQUIRED,
        "Only verified citizens may vote on repairs.",
        403
      );
    }

    return claims;
  }
}
