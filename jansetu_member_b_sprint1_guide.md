# JanSetu — Member B Detailed Sprint 1 Implementation Guide & Complete Codebase

> **Owner:** **Member B** — *AWS Lead + Identity (`iam-service`), Spatial GIS (`gis-service`), Issue Core (`issue-core-service`), and Shared SAM Deployment (`infra/template.yaml`)*  
> **Git Branch:** `member-b/sprint1-auth-gis-core`  
> **Owned Folders:** `services/iam-service/`, `services/gis-service/`, `services/issue-core-service/`, and **`infra/template.yaml`**  
> **Locked Stack Policy:** Strictly follow [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md) — 100% AWS Free Tier Serverless (`Node.js 20 TS + DynamoDB Single-Table + @turf/turf GeoJSON + Cognito + EventBridge + HTTP API Gateway`).  
> **CRITICAL TEAM RULE:** **ONLY Member B edits and runs `sam deploy` on `infra/template.yaml`.** Build order is **`1 (iam-service) -> 4 (gis-service) -> 5 (issue-core-service) -> wire all Sprint 1 Lambdas`**.

---

## 0. Before You Write Code (10-Minute Setup Checklist)

1. **Pull `main` and create your Sprint 1 branch:**
   ```powershell
   cd "d:\Aws Hackthon\jansetu"
   git checkout -b member-b/sprint1-auth-gis-core
   ```
2. **Sync frozen shared contracts & expanded GeoJSON/office directory (`infra/seed-data/*`):**
   ```powershell
   cd "d:\Aws Hackthon\jansetu\shared"
   .\sync_contracts.ps1
   ```
   Verify `services/gis-service/data/` contains `urban_wards.geojson`, `rural_blocks.geojson`, `highways_nhai_pwd.geojson`, and the expanded 6-department `office_directory.json`.
3. **Important Architectural Guardrails You Must Enforce:**
   * **`officeId` values MUST NOT include an `OFFICE#` prefix** (always store `"MUM_KW"`, `"ALL_OFFICES"`, etc.; only `GSI1_PK` prepends `OFFICE#`).
   * **Cognito Token Note:** Citizens and Officers authenticate cleanly against Cognito and send **`idToken`** (which carries `custom:role`, `custom:deptCode`, `custom:officeId`, `custom:districtCode`) — your Authorizer checks `tokenUse: "id"`.
   * **Dual-Index Pattern:** Every new issue writes BOTH `SK=METADATA` (`GSI1_PK=DEPT#<dept>#<district>`) AND `SK=OFFICE_INDEX` (`GSI1_PK=OFFICE#<officeId>`) inside one atomic `TransactWriteCommand`.
   * **Sparse `GSI-3`:** Attach `GSI3_PK="SLA#PENDING"` and `GSI3_SK=String(aiDeadlineEpoch)` on `REPORTED` (and `REOPENED` in Sprint 3) ONLY.

---

# PART 1: Service 1 — `services/iam-service` (Node.js 20 TS)

## 1.1 Exact Folder Structure

```text
services/iam-service/
├── package.json
├── tsconfig.json
└── src/
    ├── contracts/                         # Synced from shared/contracts/
    ├── constant/
    │   └── RoleEnum.ts
    ├── exception/
    │   └── AuthException.ts
    ├── entity/
    │   ├── UserProfileEntity.ts
    │   └── OtpSessionEntity.ts
    ├── dto/
    │   └── UserClaimsDto.ts
    ├── pojo/
    │   ├── req/
    │   │   ├── OtpSendReq.ts
    │   │   ├── OtpVerifyReq.ts
    │   │   └── OfficerLoginReq.ts
    │   └── res/
    │       ├── AuthTokenRes.ts
    │       └── AuthorizerPolicyRes.ts
    ├── repository/
    │   ├── interfaces/
    │   │   └── IUserProfileRepository.ts
    │   └── impl/
    │       └── DynamoUserRepositoryImpl.ts
    ├── service/
    │   ├── interfaces/
    │   │   └── IAuthService.ts
    │   └── impl/
    │       └── CognitoAuthServiceImpl.ts
    └── controller/
        └── authController.ts              # Exposes `handler` (/v1/auth/*) + `authorizerHandler`
```

---

## 1.2 Complete Code Files (`services/iam-service/`)

### `services/iam-service/package.json`
```json
{
  "name": "iam-service",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc"
  },
  "dependencies": {
    "@aws-sdk/client-cognito-identity-provider": "^3.600.0",
    "@aws-sdk/client-dynamodb": "^3.600.0",
    "@aws-sdk/client-sns": "^3.600.0",
    "@aws-sdk/lib-dynamodb": "^3.600.0",
    "aws-jwt-verify": "^4.0.1",
    "aws-xray-sdk-core": "^3.6.0"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.140",
    "@types/node": "^20.14.0",
    "typescript": "^5.4.5"
  }
}
```

### `services/iam-service/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `services/iam-service/src/constant/RoleEnum.ts`
```typescript
export enum RoleEnum {
  CITIZEN = "CITIZEN",
  DEPT_HEAD = "DEPT_HEAD",
  OFFICE_HEAD = "OFFICE_HEAD",
  FIELD_JE = "FIELD_JE",
  ADMIN = "ADMIN",
}
```

### `services/iam-service/src/exception/AuthException.ts`
```typescript
export class AuthException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 401
  ) {
    super(message);
    this.name = "AuthException";
  }
}
```

### `services/iam-service/src/entity/UserProfileEntity.ts`
```typescript
export interface UserProfileEntity {
  PK: string; // USER#<cognito_sub>
  SK: "PROFILE";
  GSI1_PK?: string;
  GSI1_SK?: string;
  role: string;
  phoneHash?: string;
  reputationScore?: number;
  email?: string;
  officerId?: string;
  name?: string;
  designation?: string;
  deptCode?: string;
  officeId?: string; // clean value without OFFICE# prefix
  districtCode?: string;
  locale?: string;
  updatedAt: string;
}

export interface OtpSessionEntity {
  PK: string; // OTP#<sessionToken>
  SK: "META";
  phoneNumber: string;
  otpHash: string;
  locale: string;
  expiresAt: number; // DynamoDB TTL epoch seconds
}
```

### `services/iam-service/src/dto/UserClaimsDto.ts`
```typescript
import { UserClaimsDto } from "../contracts/types";

export type { UserClaimsDto };

export interface OtpSessionDto {
  sessionToken: string;
  expiresInSeconds: number;
  resendAvailableInSeconds: number;
  demoMode?: boolean;
  demoOtpHint?: string;
}

export interface AuthTokenDto {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  user: {
    userId: string;
    role: "CITIZEN";
    reputationScore: number;
  };
}

export interface OfficerAuthDto {
  accessToken: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
  officer: {
    officerId: string;
    name: string;
    designation: string;
    role: string;
    departmentCode: string;
    officeId: string;
    jurisdictionType: "URBAN" | "RURAL" | "ALL";
    districtCode: string;
  };
}
```

### `services/iam-service/src/pojo/req/OtpSendReq.ts`
```typescript
export interface OtpSendReq {
  phoneNumber: string;
  locale?: string;
}
```

### `services/iam-service/src/pojo/req/OtpVerifyReq.ts`
```typescript
export interface OtpVerifyReq {
  sessionToken: string;
  otpCode: string;
}
```

### `services/iam-service/src/pojo/req/OfficerLoginReq.ts`
```typescript
export interface OfficerLoginReq {
  email: string;
  password: string;
  mfaCode?: string;
}
```

### `services/iam-service/src/pojo/res/AuthTokenRes.ts`
```typescript
import { AuthTokenDto, OfficerAuthDto, OtpSessionDto } from "../../dto/UserClaimsDto";

export type OtpSendRes = OtpSessionDto;
export type CitizenAuthRes = AuthTokenDto;
export type OfficerLoginRes = OfficerAuthDto;
```

### `services/iam-service/src/pojo/res/AuthorizerPolicyRes.ts`
```typescript
import { UserClaimsDto } from "../../dto/UserClaimsDto";

// HTTP API v2 Simple Response Authorizer payload
export interface AuthorizerSimpleRes {
  isAuthorized: boolean;
  context?: UserClaimsDto & Record<string, string>;
}
```

### `services/iam-service/src/repository/interfaces/IUserProfileRepository.ts`
```typescript
import { OtpSessionEntity, UserProfileEntity } from "../../entity/UserProfileEntity";

export interface IUserProfileRepository {
  saveOtpSession(session: OtpSessionEntity): Promise<void>;
  getOtpSession(sessionToken: string): Promise<OtpSessionEntity | null>;
  deleteOtpSession(sessionToken: string): Promise<void>;
  upsertCitizenProfile(userUuid: string, phoneHash: string, locale: string): Promise<UserProfileEntity>;
  findUserById(userUuid: string): Promise<UserProfileEntity | null>;
  adjustReputationScore(userUuid: string, delta: number): Promise<number>;
}
```

### `services/iam-service/src/repository/impl/DynamoUserRepositoryImpl.ts`
```typescript
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { OtpSessionEntity, UserProfileEntity } from "../../entity/UserProfileEntity";
import { IUserProfileRepository } from "../interfaces/IUserProfileRepository";

export class DynamoUserRepositoryImpl implements IUserProfileRepository {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor() {
    const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(raw);
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async saveOtpSession(session: OtpSessionEntity): Promise<void> {
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: session,
      })
    );
  }

  async getOtpSession(sessionToken: string): Promise<OtpSessionEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.otpPk(sessionToken), SK: "META" },
      })
    );
    return (resp.Item as OtpSessionEntity) || null;
  }

  async deleteOtpSession(sessionToken: string): Promise<void> {
    await this.docClient.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.otpPk(sessionToken), SK: "META" },
      })
    );
  }

  async upsertCitizenProfile(
    userUuid: string,
    phoneHash: string,
    locale: string
  ): Promise<UserProfileEntity> {
    const now = new Date().toISOString();
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
        UpdateExpression:
          "SET #role = :role, phoneHash = :ph, locale = :loc, updatedAt = :now, reputationScore = if_not_exists(reputationScore, :initScore)",
        ExpressionAttributeNames: { "#role": "role" },
        ExpressionAttributeValues: {
          ":role": "CITIZEN",
          ":ph": phoneHash,
          ":loc": locale,
          ":now": now,
          ":initScore": 100,
        },
        ReturnValues: "ALL_NEW",
      })
    );
    return resp.Attributes as UserProfileEntity;
  }

  async findUserById(userUuid: string): Promise<UserProfileEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
      })
    );
    return (resp.Item as UserProfileEntity) || null;
  }

  async adjustReputationScore(userUuid: string, delta: number): Promise<number> {
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.userPk(userUuid), SK: DynamoKeys.userProfileSk() },
        UpdateExpression: "ADD reputationScore :delta",
        ExpressionAttributeValues: { ":delta": delta },
        ReturnValues: "UPDATED_NEW",
      })
    );
    return Number(resp.Attributes?.reputationScore ?? 100);
  }
}
```

### `services/iam-service/src/service/interfaces/IAuthService.ts`
```typescript
import { AuthTokenDto, OfficerAuthDto, OtpSessionDto, UserClaimsDto } from "../../dto/UserClaimsDto";

export interface IAuthService {
  sendCitizenOtp(phoneNumber: string, locale: string): Promise<OtpSessionDto>;
  verifyCitizenOtp(sessionToken: string, otpCode: string): Promise<AuthTokenDto>;
  loginOfficer(email: string, password: string, mfaCode?: string): Promise<OfficerAuthDto>;
  authorizeRequest(jwtToken: string, rawPath: string, method: string): Promise<UserClaimsDto>;
}
```

### `services/iam-service/src/service/impl/CognitoAuthServiceImpl.ts`
```typescript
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
import { IAuthService } from "../interfaces/IAuthService";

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
        tokenUse: "id",
        clientId: this.citizenClientId,
      })
    : null;

  private officerVerifier = this.officerPoolId
    ? CognitoJwtVerifier.create({
        userPoolId: this.officerPoolId,
        tokenUse: "id",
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
    const otpCode = this.demoMode ? "123456" : String(crypto.randomInt(100000, 999999));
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

    const expected = this.hashOtp(sessionToken, otpCode.trim());
    if (expected !== session.otpHash) {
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

  async loginOfficer(email: string, password: string, _mfaCode?: string): Promise<OfficerAuthDto> {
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
    const officeIdRaw = attrMap.get("custom:officeId") || profile?.officeId || "ALL_OFFICES";
    // Strip OFFICE# if ever mistakenly stored, preserving clean officeId rule
    const cleanOfficeId = officeIdRaw.replace(/^OFFICE#/, "");

    return {
      accessToken: result.AccessToken,
      idToken: result.IdToken,
      refreshToken: result.RefreshToken || "",
      expiresIn: result.ExpiresIn || 86400,
      officer: {
        officerId: profile?.officerId || sub,
        name: profile?.name || email.split("@")[0],
        designation: profile?.designation || "Municipal Officer",
        role: attrMap.get("custom:role") || profile?.role || "FIELD_JE",
        departmentCode: attrMap.get("custom:deptCode") || profile?.deptCode || "RD",
        officeId: cleanOfficeId,
        jurisdictionType: districtCode === "SAT" ? "RURAL" : districtCode === "ALL" ? "ALL" : "URBAN",
        districtCode,
      },
    };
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

    const role = (
      isOfficerPool
        ? String(payload["custom:role"] || RoleEnum.FIELD_JE)
        : RoleEnum.CITIZEN
    ) as UserRole;

    const claims: UserClaimsDto = {
      userId: String(payload.sub),
      role,
      deptCode: String(payload["custom:deptCode"] || "NONE"),
      officeId: String(payload["custom:officeId"] || "NONE").replace(/^OFFICE#/, ""),
      districtCode: String(payload["custom:districtCode"] || "ALL"),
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
```

### `services/iam-service/src/controller/authController.ts`
```typescript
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
      const req = body as OfficerLoginReq;
      const data = await authService.loginOfficer(req.email, req.password, req.mfaCode);
      logStructured({ correlationId, service: "iam-service", route: path, status: 200, latencyMs: Date.now() - startedAt });
      return lambdaJsonResponse(okEnvelope(data, "Officer authenticated.", path, correlationId, 200));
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
```

---

# PART 2: Service 4 — `services/gis-service` (Node.js 20 TS + `@turf/turf`)

## 2.1 Exact Folder Structure

```text
services/gis-service/
├── package.json
├── tsconfig.json
├── data/                                  # Already synced via sync_contracts.ps1 (all 6 depts!)
│   ├── urban_wards.geojson
│   ├── rural_blocks.geojson
│   ├── highways_nhai_pwd.geojson
│   └── office_directory.json
└── src/
    ├── contracts/
    ├── util/
    │   └── geohashUtil.ts
    ├── entity/
    │   └── SpatialEntities.ts
    ├── pojo/
    │   ├── req/GisResolveReq.ts
    │   └── res/GisResolveRes.ts
    ├── repository/
    │   ├── interfaces/ISpatialRepo.ts
    │   └── impl/GeoJsonSpatialRepoImpl.ts
    ├── service/
    │   ├── interfaces/IGisService.ts
    │   └── impl/TurfGisServiceImpl.ts
    └── controller/
        └── gisController.ts
```

---

## 2.2 Complete Code Files (`services/gis-service/`)

### `services/gis-service/package.json`
```json
{
  "name": "gis-service",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc"
  },
  "dependencies": {
    "@turf/turf": "^7.1.0",
    "aws-xray-sdk-core": "^3.6.0",
    "ngeohash": "^0.6.3"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.140",
    "@types/ngeohash": "^0.6.4",
    "@types/node": "^20.14.0",
    "typescript": "^5.4.5"
  }
}
```

### `services/gis-service/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `services/gis-service/src/util/geohashUtil.ts`
```typescript
import * as ngeohash from "ngeohash";

export function encodeGeohash5(lat: number, lng: number): string {
  return ngeohash.encode(lat, lng, 5);
}
```

### `services/gis-service/src/entity/SpatialEntities.ts`
```typescript
import { HierarchyType } from "../contracts/types";

export interface PolygonMatchEntity {
  hierarchyType: HierarchyType;
  stateCode: string;
  districtCode: string;
  districtName: string;
  officeCode: string;
  unitName: string;
  gramPanchayat?: string;
  mlaConstituency: string;
  mpConstituency: string;
}

export interface HighwayMatchEntity {
  ownerType: string;
  districtCode: string;
  officeCode: string;
  roadName: string;
  dlpActive: boolean;
}

export interface OfficeDirectoryEntity {
  officeId: string; // clean value without OFFICE#
  officeName: string;
  officeHeadUserId: string;
  officeHeadName: string;
  officeHeadDesignation: string;
  deptHeadUserId: string;
  deptHeadName: string;
  departmentName: string;
  socialHandles: string[];
}
```

### `services/gis-service/src/pojo/req/GisResolveReq.ts`
```typescript
import { DepartmentCode } from "../../contracts/types";

export interface GisResolveReq {
  latitude: number;
  longitude: number;
  departmentCode: DepartmentCode;
  aiAssetHint?: string;
}
```

### `services/gis-service/src/pojo/res/GisResolveRes.ts`
```typescript
import { JurisdictionResult } from "../../contracts/types";

export type GisResolveRes = JurisdictionResult;
```

### `services/gis-service/src/repository/interfaces/ISpatialRepo.ts`
```typescript
import {
  HighwayMatchEntity,
  OfficeDirectoryEntity,
  PolygonMatchEntity,
} from "../../entity/SpatialEntities";

export interface ISpatialRepo {
  findUrbanWard(lng: number, lat: number): PolygonMatchEntity | null;
  findRuralBlock(lng: number, lat: number): PolygonMatchEntity | null;
  findNearestHighwayCorridor(
    lng: number,
    lat: number,
    toleranceMeters: number
  ): HighwayMatchEntity | null;
  findOfficeByJurisdiction(
    districtCode: string,
    officeCode: string,
    deptCode: string
  ): OfficeDirectoryEntity | null;
}
```

### `services/gis-service/src/repository/impl/GeoJsonSpatialRepoImpl.ts`
```typescript
import * as fs from "node:fs";
import * as path from "node:path";
import * as turf from "@turf/turf";
import { FeatureCollection, LineString, Polygon } from "geojson";
import {
  HighwayMatchEntity,
  OfficeDirectoryEntity,
  PolygonMatchEntity,
} from "../../entity/SpatialEntities";
import { ISpatialRepo } from "../interfaces/ISpatialRepo";

export class GeoJsonSpatialRepoImpl implements ISpatialRepo {
  private readonly urbanWards: FeatureCollection<Polygon>;
  private readonly ruralBlocks: FeatureCollection<Polygon>;
  private readonly highways: FeatureCollection<LineString>;
  private readonly officeDirectory: Record<string, OfficeDirectoryEntity>;

  constructor() {
    // Resolves cleanly whether invoked from src/ (ts-node) or dist/ (Lambda)
    const dataDir = fs.existsSync(path.resolve(__dirname, "../../../data"))
      ? path.resolve(__dirname, "../../../data")
      : path.resolve(__dirname, "../../data");

    this.urbanWards = JSON.parse(fs.readFileSync(path.join(dataDir, "urban_wards.geojson"), "utf8"));
    this.ruralBlocks = JSON.parse(fs.readFileSync(path.join(dataDir, "rural_blocks.geojson"), "utf8"));
    this.highways = JSON.parse(fs.readFileSync(path.join(dataDir, "highways_nhai_pwd.geojson"), "utf8"));
    this.officeDirectory = JSON.parse(
      fs.readFileSync(path.join(dataDir, "office_directory.json"), "utf8")
    );
  }

  findUrbanWard(lng: number, lat: number): PolygonMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.urbanWards.features) {
      if (turf.booleanPointInPolygon(pt, feature)) {
        const p = feature.properties || {};
        return {
          hierarchyType: "URBAN",
          stateCode: p.stateCode,
          districtCode: p.districtCode,
          districtName: p.districtName,
          officeCode: p.officeCode,
          unitName: p.wardName,
          mlaConstituency: p.mlaConstituency,
          mpConstituency: p.mpConstituency,
        };
      }
    }
    return null;
  }

  findRuralBlock(lng: number, lat: number): PolygonMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.ruralBlocks.features) {
      if (turf.booleanPointInPolygon(pt, feature)) {
        const p = feature.properties || {};
        return {
          hierarchyType: "RURAL",
          stateCode: p.stateCode,
          districtCode: p.districtCode,
          districtName: p.districtName,
          officeCode: p.officeCode,
          unitName: p.blockName,
          gramPanchayat: p.gramPanchayat,
          mlaConstituency: p.mlaConstituency,
          mpConstituency: p.mpConstituency,
        };
      }
    }
    return null;
  }

  findNearestHighwayCorridor(
    lng: number,
    lat: number,
    toleranceMeters: number
  ): HighwayMatchEntity | null {
    const pt = turf.point([lng, lat]);
    for (const feature of this.highways.features) {
      const dist = turf.pointToLineDistance(pt, feature, { units: "meters" });
      if (dist <= toleranceMeters) {
        const p = feature.properties || {};
        return {
          ownerType: p.ownerType,
          districtCode: p.districtCode,
          officeCode: p.officeCode,
          roadName: p.roadName,
          dlpActive: Boolean(p.dlpActive),
        };
      }
    }
    return null;
  }

  findOfficeByJurisdiction(
    districtCode: string,
    officeCode: string,
    deptCode: string
  ): OfficeDirectoryEntity | null {
    const key = `${districtCode}|${officeCode}|${deptCode}`;
    return this.officeDirectory[key] || null;
  }
}
```

### `services/gis-service/src/service/interfaces/IGisService.ts`
```typescript
import { DepartmentCode, JurisdictionResult } from "../../contracts/types";

export interface IGisService {
  resolveCoordinates(
    lat: number,
    lng: number,
    deptCode: DepartmentCode,
    aiAssetHint?: string
  ): Promise<JurisdictionResult>;
}
```

### `services/gis-service/src/service/impl/TurfGisServiceImpl.ts`
```typescript
import { DepartmentCode, JurisdictionResult } from "../../contracts/types";
import { ISpatialRepo } from "../../repository/interfaces/ISpatialRepo";
import { encodeGeohash5 } from "../../util/geohashUtil";
import { IGisService } from "../interfaces/IGisService";

export class TurfGisServiceImpl implements IGisService {
  constructor(private readonly spatialRepo: ISpatialRepo) {}

  async resolveCoordinates(
    lat: number,
    lng: number,
    deptCode: DepartmentCode,
    aiAssetHint?: string
  ): Promise<JurisdictionResult> {
    const geohash5 = encodeGeohash5(lat, lng);

    // 1. Check Urban Ward boundary, else Rural Block boundary
    const polygonMatch =
      this.spatialRepo.findUrbanWard(lng, lat) ||
      this.spatialRepo.findRuralBlock(lng, lat);

    if (!polygonMatch) {
      // Outside pilot boundaries -> issue-core-service invokes AI Geo Fallback
      return {
        territoryMatched: false,
        resolutionSource: "GIS_EXACT",
        hierarchyType: null,
        stateCode: null,
        geohash5,
        district: null,
        responsibleOffice: null,
        department: null,
        roadAsset: null,
        political: null,
        socialHandles: [],
      };
    }

    let effectiveOfficeCode = polygonMatch.officeCode;
    let roadAsset = {
      ownerType: polygonMatch.hierarchyType === "URBAN" ? "MUNICIPAL" : "RURAL_ZP",
      roadName: polygonMatch.gramPanchayat
        ? `${polygonMatch.gramPanchayat} Local Road`
        : `${polygonMatch.unitName} Local Street`,
      dlpActive: false,
    };

    // 2. Non-Uniform Department -> Office Overrides
    if (deptCode === "RD") {
      const hwMatch = this.spatialRepo.findNearestHighwayCorridor(lng, lat, 25);
      if (hwMatch) {
        effectiveOfficeCode = hwMatch.officeCode;
        roadAsset = {
          ownerType: hwMatch.ownerType,
          roadName: hwMatch.roadName,
          dlpActive: hwMatch.dlpActive,
        };
      } else if (aiAssetHint === "NATIONAL_HIGHWAY" && polygonMatch.districtCode === "MUM") {
        effectiveOfficeCode = "NH48";
        roadAsset = {
          ownerType: "NHAI",
          roadName: "Western Express Highway (NH-48)",
          dlpActive: false,
        };
      }
    } else if (
      deptCode === "EL" &&
      aiAssetHint === "DISCOM_HT_GRID" &&
      polygonMatch.districtCode === "MUM"
    ) {
      effectiveOfficeCode = "EL_SUBDIV";
    }

    // 3. Directory Lookup (falls back cleanly to base office if override key missing)
    let office = this.spatialRepo.findOfficeByJurisdiction(
      polygonMatch.districtCode,
      effectiveOfficeCode,
      deptCode
    );
    if (!office) {
      effectiveOfficeCode = polygonMatch.officeCode;
      office = this.spatialRepo.findOfficeByJurisdiction(
        polygonMatch.districtCode,
        effectiveOfficeCode,
        deptCode
      );
    }

    if (!office) {
      return {
        territoryMatched: false,
        resolutionSource: "GIS_EXACT",
        hierarchyType: polygonMatch.hierarchyType,
        stateCode: polygonMatch.stateCode,
        geohash5,
        district: { code: polygonMatch.districtCode, name: polygonMatch.districtName },
        responsibleOffice: null,
        department: null,
        roadAsset,
        political: {
          assemblyConstituency: polygonMatch.mlaConstituency,
          parliamentaryConstituency: polygonMatch.mpConstituency,
        },
        socialHandles: [],
      };
    }

    return {
      territoryMatched: true,
      resolutionSource: "GIS_EXACT",
      hierarchyType: polygonMatch.hierarchyType,
      stateCode: polygonMatch.stateCode,
      geohash5,
      district: {
        code: polygonMatch.districtCode,
        name: polygonMatch.districtName,
      },
      responsibleOffice: {
        officeId: office.officeId.replace(/^OFFICE#/, ""), // NEVER OFFICE# prefix
        officeCode: effectiveOfficeCode,
        name: office.officeName,
        headDesignation: office.officeHeadDesignation,
        headOfficerId: office.officeHeadUserId,
        headName: office.officeHeadName,
      },
      department: {
        code: deptCode,
        name: office.departmentName,
        headOfficerId: office.deptHeadUserId,
        headName: office.deptHeadName,
      },
      roadAsset,
      political: {
        assemblyConstituency: polygonMatch.mlaConstituency,
        parliamentaryConstituency: polygonMatch.mpConstituency,
      },
      socialHandles: office.socialHandles,
    };
  }
}
```

### `services/gis-service/src/controller/gisController.ts`
```typescript
import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { errEnvelope, lambdaJsonResponse, okEnvelope } from "../contracts/envelope";
import { ErrorCodeEnum } from "../contracts/errorCodes";
import { getCorrelationId, logStructured } from "../contracts/logger";
import { GisResolveReq } from "../pojo/req/GisResolveReq";
import { GeoJsonSpatialRepoImpl } from "../repository/impl/GeoJsonSpatialRepoImpl";
import { TurfGisServiceImpl } from "../service/impl/TurfGisServiceImpl";
import { IGisService } from "../service/interfaces/IGisService";

const gisService: IGisService = new TurfGisServiceImpl(new GeoJsonSpatialRepoImpl());

export const handler = async (
  event: APIGatewayProxyEventV2 | GisResolveReq
): Promise<APIGatewayProxyResultV2> => {
  const startedAt = Date.now();
  const isHttpEvent = "headers" in event || "rawPath" in event;
  const httpEvent = isHttpEvent ? (event as APIGatewayProxyEventV2) : null;
  const correlationId = getCorrelationId(httpEvent?.headers);
  const path = httpEvent?.rawPath || "/v1/gis/resolve-jurisdiction";

  try {
    const req: GisResolveReq = httpEvent
      ? JSON.parse(httpEvent.body || "{}")
      : (event as GisResolveReq);

    if (typeof req.latitude !== "number" || typeof req.longitude !== "number") {
      return lambdaJsonResponse(
        errEnvelope(
          ErrorCodeEnum.VALIDATION_ERROR,
          "Valid numeric latitude and longitude are required.",
          "Missing coordinates.",
          path,
          correlationId,
          400
        )
      );
    }

    const result = await gisService.resolveCoordinates(
      req.latitude,
      req.longitude,
      req.departmentCode || "RD",
      req.aiAssetHint
    );

    logStructured({
      correlationId,
      service: "gis-service",
      route: path,
      status: 200,
      latencyMs: Date.now() - startedAt,
      extra: { territoryMatched: result.territoryMatched, geohash5: result.geohash5 },
    });

    return lambdaJsonResponse(okEnvelope(result, "Jurisdiction resolved.", path, correlationId, 200));
  } catch (err) {
    const details = err instanceof Error ? err.message : "Unknown GIS error";
    return lambdaJsonResponse(
      errEnvelope(ErrorCodeEnum.INTERNAL_ERROR, "Spatial resolution failed.", details, path, correlationId, 500)
    );
  }
};
```

---

# PART 3: Service 5 — `services/issue-core-service` (Node.js 20 TS)

## 3.1 Exact Folder Structure

```text
services/issue-core-service/
├── package.json
├── tsconfig.json
└── src/
    ├── contracts/
    ├── constant/
    │   └── IssueStatusEnum.ts
    ├── exception/
    │   └── IssueException.ts
    ├── entity/
    │   └── IssueMasterEntity.ts
    ├── dto/
    │   └── IssueDto.ts
    ├── pojo/
    │   ├── req/
    │   │   ├── PreviewRoutingReq.ts
    │   │   └── IssueCreateReq.ts
    │   └── res/
    │       ├── RoutingPreviewRes.ts
    │       └── IssueRes.ts
    ├── http/
    │   ├── AiGatewayClient.ts
    │   └── GisServiceClient.ts
    ├── repository/
    │   ├── interfaces/
    │   │   └── IIssueRepository.ts
    │   └── impl/
    │       └── DynamoIssueRepositoryImpl.ts
    ├── service/
    │   ├── interfaces/
    │   │   └── IIssueService.ts
    │   ├── helper/
    │   │   ├── SemanticIdHelper.ts
    │   │   └── DuplicateClusterHelper.ts
    │   └── impl/
    │       └── IssueServiceImpl.ts
    └── controller/
        └── issueController.ts
```

---

## 3.2 Complete Code Files (`services/issue-core-service/`)

### `services/issue-core-service/package.json`
```json
{
  "name": "issue-core-service",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "build": "tsc"
  },
  "dependencies": {
    "@aws-sdk/client-dynamodb": "^3.600.0",
    "@aws-sdk/client-eventbridge": "^3.600.0",
    "@aws-sdk/client-lambda": "^3.600.0",
    "@aws-sdk/client-s3": "^3.600.0",
    "@aws-sdk/lib-dynamodb": "^3.600.0",
    "@aws-sdk/s3-request-presigner": "^3.600.0",
    "aws-xray-sdk-core": "^3.6.0",
    "ngeohash": "^0.6.3"
  },
  "devDependencies": {
    "@types/aws-lambda": "^8.10.140",
    "@types/ngeohash": "^0.6.4",
    "@types/node": "^20.14.0",
    "typescript": "^5.4.5"
  }
}
```

### `services/issue-core-service/tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### `services/issue-core-service/src/constant/IssueStatusEnum.ts`
```typescript
export enum IssueStatusEnum {
  REPORTED = "REPORTED",
  ACKNOWLEDGED = "ACKNOWLEDGED",
  WORK_ASSIGNED = "WORK_ASSIGNED",
  WORK_IN_PROGRESS = "WORK_IN_PROGRESS",
  PENDING_CITIZEN_VOTE = "PENDING_CITIZEN_VOTE",
  CLOSED = "CLOSED",
  REOPENED = "REOPENED",
  RED_FLAGGED = "RED_FLAGGED",
  DISCARDED = "DISCARDED",
}
```

### `services/issue-core-service/src/exception/IssueException.ts`
```typescript
export class IssueException extends Error {
  constructor(
    public readonly errorCode: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly data: unknown = null
  ) {
    super(message);
    this.name = "IssueException";
  }
}
```

### `services/issue-core-service/src/entity/IssueMasterEntity.ts`
```typescript
import {
  AiPerceptionResult,
  DepartmentCode,
  HierarchyType,
  IssueStatus,
  ResolutionSource,
  SeverityLevel,
} from "../contracts/types";

export interface MediaRecordEntity {
  PK: string;
  SK: "META";
  trackingId: string;
  status: "PENDING_UPLOAD" | "PROCESSING" | "READY" | "FAILED";
  mediaType: "IMAGE" | "VIDEO";
  processedKey?: string;
  thumbnailKey?: string;
  keyframeKeys?: string[];
  aiCachedPerception?: AiPerceptionResult;
}

export interface IssueMasterEntity {
  PK: string; // ISSUE#<semanticId>
  SK: "METADATA";
  GSI1_PK: string; // DEPT#<deptCode>#<districtCode>
  GSI1_SK: string; // REPORTED#<epoch>
  GSI2_PK: string; // GEO#<geohash5>
  GSI2_SK: string; // <deptCode>#<status>
  GSI3_PK?: string; // Sparse SLA#PENDING (only REPORTED / REOPENED)
  GSI3_SK?: string; // zero-padded epoch deadline or ISO/epoch string
  semanticIssueId: string;
  status: IssueStatus;
  deptCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  severity: SeverityLevel;
  aiConfidenceScore: number;
  aiEstimatedHours: number;
  aiDeadlineAt: number;
  aiResolutionDeadline: string;
  aiRoutingReasoning: string;
  hierarchyType: HierarchyType;
  districtCode: string;
  districtName: string;
  officeCode: string;
  officeId: string; // clean value without OFFICE#
  officeName: string;
  deptHeadUserId: string;
  deptHeadName: string;
  officeHeadUserId: string;
  officeHeadName: string;
  resolutionSource: ResolutionSource;
  latitude: number;
  longitude: number;
  geohash5: string;
  reportedAddress: string;
  description: string;
  createdByUserId: string;
  supportCount: number;
  evidenceCount: number;
  viewedAt: string | null;
  mediaType: "IMAGE" | "VIDEO";
  processedKey: string;
  thumbnailKey: string;
  afterMediaType?: "IMAGE" | "VIDEO";
  afterProcessedKey?: string;
  afterThumbnailKey?: string;
  afterSubmittedBy?: string;
  afterSubmittedAt?: string;
  afterGeofenceMeters?: number;
  citizenVotingDeadline?: string;
  citizenVotesYes?: number;
  citizenVotesNo?: number;
  socialHandles?: string[];
  socialMediaPostUrl?: string;
  timeline: Array<{ status: string; actor: string; timestamp: string }>;
  createdAt: string;
}

export interface OfficeIndexEntity {
  PK: string;
  SK: "OFFICE_INDEX";
  GSI1_PK: string; // OFFICE#<officeId>
  GSI1_SK: string; // <deptCode>#REPORTED#<epoch>
  semanticIssueId: string;
  deptCode: DepartmentCode;
  status: IssueStatus;
  officeId: string;
  severity: SeverityLevel;
  createdAt: string;
}
```

### `services/issue-core-service/src/dto/IssueDto.ts`
```typescript
import {
  DepartmentCode,
  DuplicateCandidateSummary,
  HierarchyType,
  IssueStatus,
  ResolutionSource,
  SeverityLevel,
} from "../contracts/types";

export interface PreviewRoutingDto {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  reportedAddress?: string;
  description?: string;
}

export interface RoutingPreviewResDto {
  departmentCode: DepartmentCode;
  departmentName: string;
  subcategory: string;
  infrastructureAssetHint: string;
  predictedOfficeType: string;
  officeId: string;
  officeName: string;
  districtName: string;
  hierarchyType: HierarchyType;
  resolutionSource: ResolutionSource;
  aiRoutingReasoning: string;
  aiEstimatedHours: number;
  confidence: number;
  duplicateCandidate: DuplicateCandidateSummary | null;
}

export interface IssueCreateDto {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters?: number;
  reportedAddress?: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}

export interface IssueDto {
  semanticIssueId: string;
  status: IssueStatus;
  categoryCode: DepartmentCode;
  category: string;
  subcategory: string;
  severity: SeverityLevel;
  description: string;
  reportedAddress: string;
  latitude: number;
  longitude: number;
  aiConfidenceScore: number;
  aiEstimatedHours: number;
  aiResolutionDeadline: string;
  aiRoutingReasoning: string;
  hierarchyType: HierarchyType;
  responsibleOffice: string;
  officeId: string;
  resolutionSource: ResolutionSource;
  supportCount: number;
  evidenceCount: number;
  media: { mediaType: "IMAGE" | "VIDEO"; mediaUrl: string; thumbnailUrl: string };
  beforeMedia: { type: "IMAGE" | "VIDEO"; url: string; thumbnail: string };
  afterMedia?: {
    type: "IMAGE" | "VIDEO";
    url: string;
    thumbnail: string;
    submittedBy?: string;
    submittedAt?: string;
    geofenceDistanceMeters?: number;
  };
  voting?: {
    votingDeadline: string;
    totalVotesCast: number;
    votesYes: number;
    votesNo: number;
    currentApprovalRate: number;
  };
  socialMediaPostUrl?: string;
  notificationsDispatchedTo: string[];
  timeline: Array<{ status: string; actor: string; timestamp: string }>;
  createdAt: string;
}
```

### `services/issue-core-service/src/pojo/req/PreviewRoutingReq.ts`
```typescript
export interface PreviewRoutingReq {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  reportedAddress?: string;
  description?: string;
}
```

### `services/issue-core-service/src/pojo/req/IssueCreateReq.ts`
```typescript
import { DepartmentCode } from "../../contracts/types";

export interface IssueCreateReq {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters?: number;
  reportedAddress?: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}

export interface AddEvidenceReq {
  mediaTrackingId: string;
  caption?: string;
}
```

### `services/issue-core-service/src/pojo/res/RoutingPreviewRes.ts`
```typescript
import { RoutingPreviewResDto } from "../../dto/IssueDto";
export type RoutingPreviewRes = RoutingPreviewResDto;
```

### `services/issue-core-service/src/pojo/res/IssueRes.ts`
```typescript
import { IssueDto } from "../../dto/IssueDto";
export type IssueRes = IssueDto;
```

### `services/issue-core-service/src/http/AiGatewayClient.ts`
```typescript
import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { AiPerceptionResult, DepartmentCode } from "../contracts/types";
import { IssueException } from "../exception/IssueException";

export interface FallbackOfficeRes {
  territoryMatched: false;
  resolutionSource: "AI_GEO_FALLBACK";
  hierarchyType: "URBAN" | "RURAL";
  stateCode: string;
  districtCode: string;
  districtName: string;
  officeId: string;
  officeCode: string;
  officeName: string;
  departmentCode: DepartmentCode;
  departmentName: string;
}

export class AiGatewayClient {
  private readonly lambda = new LambdaClient({});
  private readonly functionName = process.env.AI_GATEWAY_FUNCTION_NAME || "jansetu-ai-gateway-dev";
  private readonly localUrl = process.env.AI_GATEWAY_LOCAL_URL;

  private async invokeEndpoint<T>(path: string, payload: unknown, correlationId: string): Promise<T> {
    if (this.localUrl) {
      const resp = await fetch(`${this.localUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Correlation-ID": correlationId },
        body: JSON.stringify(payload),
      });
      const json = (await resp.json()) as {
        success: boolean;
        statusCode: number;
        message: string;
        data: T;
        error?: { errorCode: string };
      };
      if (!json.success) {
        throw new IssueException(json.error?.errorCode || "AI_ERROR", json.message, json.statusCode || 500);
      }
      return json.data;
    }

    const apiGwEvent = {
      version: "2.0",
      routeKey: `POST ${path}`,
      rawPath: path,
      headers: { "content-type": "application/json", "x-correlation-id": correlationId },
      requestContext: { http: { method: "POST", path } },
      body: JSON.stringify(payload),
      isBase64Encoded: false,
    };

    const invokeResp = await this.lambda.send(
      new InvokeCommand({
        FunctionName: this.functionName,
        Payload: Buffer.from(JSON.stringify(apiGwEvent)),
      })
    );

    const parsedLambda = JSON.parse(Buffer.from(invokeResp.Payload || []).toString("utf8"));
    const body = typeof parsedLambda.body === "string" ? JSON.parse(parsedLambda.body) : parsedLambda;
    if (!body.success) {
      throw new IssueException(
        body.error?.errorCode || "AI_PROVIDER_UNAVAILABLE",
        body.message || "AI analysis failed.",
        body.statusCode || 500
      );
    }
    return body.data as T;
  }

  async analyze(
    params: {
      mediaTrackingId: string;
      mediaType: "IMAGE" | "VIDEO";
      s3Bucket: string;
      keyframeKeys: string[];
      citizenDescription?: string;
      reverseGeocodedAddress?: string;
      latitude: number;
      longitude: number;
    },
    correlationId: string
  ): Promise<AiPerceptionResult> {
    return this.invokeEndpoint<AiPerceptionResult>("/internal/v1/ai/analyze", params, correlationId);
  }

  async predictFallbackOffice(
    params: {
      latitude: number;
      longitude: number;
      reverseGeocodedAddress?: string;
      departmentCode: DepartmentCode;
      departmentName?: string;
      infrastructureAssetHint: string;
      predictedOfficeType: string;
    },
    correlationId: string
  ): Promise<FallbackOfficeRes> {
    return this.invokeEndpoint<FallbackOfficeRes>("/internal/v1/ai/fallback-office", params, correlationId);
  }
}
```

### `services/issue-core-service/src/http/GisServiceClient.ts`
```typescript
import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { DepartmentCode, JurisdictionResult } from "../contracts/types";
import { IssueException } from "../exception/IssueException";

export class GisServiceClient {
  private readonly lambda = new LambdaClient({});
  private readonly functionName = process.env.GIS_FUNCTION_NAME || "jansetu-gis-dev";

  async resolveCoordinates(
    params: {
      latitude: number;
      longitude: number;
      departmentCode: DepartmentCode;
      aiAssetHint?: string;
    },
    correlationId: string
  ): Promise<JurisdictionResult> {
    const apiGwEvent = {
      version: "2.0",
      routeKey: "POST /v1/gis/resolve-jurisdiction",
      rawPath: "/v1/gis/resolve-jurisdiction",
      headers: { "content-type": "application/json", "x-correlation-id": correlationId },
      requestContext: { http: { method: "POST", path: "/v1/gis/resolve-jurisdiction" } },
      body: JSON.stringify(params),
      isBase64Encoded: false,
    };

    const invokeResp = await this.lambda.send(
      new InvokeCommand({
        FunctionName: this.functionName,
        Payload: Buffer.from(JSON.stringify(apiGwEvent)),
      })
    );

    const parsedLambda = JSON.parse(Buffer.from(invokeResp.Payload || []).toString("utf8"));
    const body = typeof parsedLambda.body === "string" ? JSON.parse(parsedLambda.body) : parsedLambda;
    if (!body.success) {
      throw new IssueException("GIS_RESOLUTION_ERROR", body.message || "GIS failed.", 500);
    }
    return body.data as JurisdictionResult;
  }
}
```

### `services/issue-core-service/src/repository/interfaces/IIssueRepository.ts`
```typescript
import { IssueMasterEntity, MediaRecordEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";

export interface IIssueRepository {
  getMediaRecord(trackingId: string): Promise<MediaRecordEntity | null>;
  cacheAiOnMedia(trackingId: string, aiResult: unknown): Promise<void>;
  incrementSemanticSequence(counterPk: string): Promise<number>;
  findNearbyIssuesByGeohash(geohash5: string, deptCode: string): Promise<IssueMasterEntity[]>;
  saveIssueWithCreatorSupport(
    issue: IssueMasterEntity,
    officeIndex: OfficeIndexEntity,
    userId: string
  ): Promise<void>;
  findBySemanticId(semanticIssueId: string): Promise<IssueMasterEntity | null>;
  atomicIncrementSupport(semanticIssueId: string, userId: string): Promise<{ supportCount: number; severity: string }>;
  bumpPriorityToCritical(semanticIssueId: string): Promise<void>;
  addCorroboratingEvidence(semanticIssueId: string, evidenceItem: Record<string, unknown>): Promise<number>;
}
```

### `services/issue-core-service/src/repository/impl/DynamoIssueRepositoryImpl.ts`
```typescript
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import * as AWSXRay from "aws-xray-sdk-core";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { IssueMasterEntity, MediaRecordEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";
import { IssueException } from "../../exception/IssueException";
import { IIssueRepository } from "../interfaces/IIssueRepository";

export class DynamoIssueRepositoryImpl implements IIssueRepository {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor() {
    const raw = process.env.AWS_XRAY_DAEMON_ADDRESS
      ? AWSXRay.captureAWSv3Client(new DynamoDBClient({}))
      : new DynamoDBClient({});
    this.docClient = DynamoDBDocumentClient.from(raw);
    this.tableName = process.env.DYNAMO_TABLE_NAME || "JanSetuMasterTable-dev";
  }

  async getMediaRecord(trackingId: string): Promise<MediaRecordEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: DynamoKeys.mediaMetaSk() },
      })
    );
    return (resp.Item as MediaRecordEntity) || null;
  }

  async cacheAiOnMedia(trackingId: string, aiResult: unknown): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.mediaPk(trackingId), SK: DynamoKeys.mediaMetaSk() },
        UpdateExpression: "SET aiCachedPerception = :ai",
        ExpressionAttributeValues: { ":ai": aiResult },
      })
    );
  }

  async incrementSemanticSequence(counterPk: string): Promise<number> {
    const resp = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: counterPk, SK: DynamoKeys.counterSk() },
        UpdateExpression: "ADD seq :inc",
        ExpressionAttributeValues: { ":inc": 1 },
        ReturnValues: "UPDATED_NEW",
      })
    );
    return Number(resp.Attributes?.seq || 1);
  }

  async findNearbyIssuesByGeohash(geohash5: string, deptCode: string): Promise<IssueMasterEntity[]> {
    const resp = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: "GSI-2",
        KeyConditionExpression: "GSI2_PK = :geoPk AND begins_with(GSI2_SK, :deptPrefix)",
        ExpressionAttributeValues: {
          ":geoPk": DynamoKeys.geoGsi2Pk(geohash5),
          ":deptPrefix": `${deptCode}#`,
        },
      })
    );
    return (resp.Items || []) as IssueMasterEntity[];
  }

  async saveIssueWithCreatorSupport(
    issue: IssueMasterEntity,
    officeIndex: OfficeIndexEntity,
    userId: string
  ): Promise<void> {
    await this.docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: issue,
              ConditionExpression: "attribute_not_exists(PK)",
            },
          },
          {
            Put: {
              TableName: this.tableName,
              Item: officeIndex,
            },
          },
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: issue.PK,
                SK: DynamoKeys.supportSk(userId),
                userId,
                createdAt: issue.createdAt,
              },
              ConditionExpression: "attribute_not_exists(SK)",
            },
          },
        ],
      })
    );
  }

  async findBySemanticId(semanticIssueId: string): Promise<IssueMasterEntity | null> {
    const resp = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
      })
    );
    return (resp.Item as IssueMasterEntity) || null;
  }

  async atomicIncrementSupport(
    semanticIssueId: string,
    userId: string
  ): Promise<{ supportCount: number; severity: string }> {
    try {
      await this.docClient.send(
        new TransactWriteCommand({
          TransactItems: [
            {
              Put: {
                TableName: this.tableName,
                Item: {
                  PK: DynamoKeys.issuePk(semanticIssueId),
                  SK: DynamoKeys.supportSk(userId),
                  userId,
                  createdAt: new Date().toISOString(),
                },
                ConditionExpression: "attribute_not_exists(SK)",
              },
            },
            {
              Update: {
                TableName: this.tableName,
                Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
                UpdateExpression: "ADD supportCount :inc",
                ConditionExpression: "attribute_exists(PK)",
                ExpressionAttributeValues: { ":inc": 1 },
              },
            },
          ],
        })
      );
    } catch (err: unknown) {
      if ((err as { name?: string }).name === "TransactionCanceledException") {
        throw new IssueException(
          ErrorCodeEnum.DUPLICATE_SUPPORT_BLOCKED,
          "You are already supporting this issue.",
          409
        );
      }
      throw err;
    }

    const updated = await this.findBySemanticId(semanticIssueId);
    if (!updated) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found.", 404);
    }
    return { supportCount: updated.supportCount, severity: updated.severity };
  }

  async bumpPriorityToCritical(semanticIssueId: string): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
        UpdateExpression: "SET severity = :crit",
        ExpressionAttributeValues: { ":crit": "CRITICAL" },
      })
    );
  }

  async addCorroboratingEvidence(
    semanticIssueId: string,
    evidenceItem: Record<string, unknown>
  ): Promise<number> {
    const epoch = Math.floor(Date.now() / 1000);
    await this.docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: DynamoKeys.issuePk(semanticIssueId),
                SK: DynamoKeys.evidenceSk(epoch, String(evidenceItem.mediaTrackingId)),
                ...evidenceItem,
              },
            },
          },
          {
            Update: {
              TableName: this.tableName,
              Key: { PK: DynamoKeys.issuePk(semanticIssueId), SK: DynamoKeys.metaSk() },
              UpdateExpression: "ADD evidenceCount :inc",
              ExpressionAttributeValues: { ":inc": 1 },
            },
          },
        ],
      })
    );

    const updated = await this.findBySemanticId(semanticIssueId);
    return updated?.evidenceCount ?? 1;
  }
}
```

### `services/issue-core-service/src/service/helper/SemanticIdHelper.ts`
```typescript
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { IIssueRepository } from "../../repository/interfaces/IIssueRepository";

export class SemanticIdHelper {
  constructor(private readonly issueRepo: IIssueRepository) {}

  async generate(districtCode: string, officeCode: string, deptCode: string): Promise<string> {
    const year = new Date().getFullYear();
    const cleanDist = districtCode.toUpperCase().slice(0, 4);
    const cleanOffice = officeCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    const cleanDept = deptCode.toUpperCase().slice(0, 2);

    const counterPk = DynamoKeys.counterPk(cleanDist, cleanOffice, cleanDept, year);
    const seq = await this.issueRepo.incrementSemanticSequence(counterPk);
    return `${cleanDist}-${cleanOffice}-${cleanDept}-${year}-${String(seq).padStart(4, "0")}`;
  }
}
```

### `services/issue-core-service/src/service/helper/DuplicateClusterHelper.ts`
```typescript
import { DuplicateCandidateSummary } from "../../contracts/types";
import { IssueMasterEntity } from "../../entity/IssueMasterEntity";

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestActiveDuplicate(
  candidates: IssueMasterEntity[],
  lat: number,
  lng: number,
  radiusMeters = 30
): DuplicateCandidateSummary | null {
  let closest: DuplicateCandidateSummary | null = null;

  for (const item of candidates) {
    if (item.status === "CLOSED" || item.status === "DISCARDED") continue;
    const dist = haversineMeters(lat, lng, item.latitude, item.longitude);
    if (dist <= radiusMeters && (!closest || dist < closest.distanceMeters)) {
      closest = {
        semanticIssueId: item.semanticIssueId,
        subcategory: item.subcategory,
        status: item.status,
        supportCount: item.supportCount,
        distanceMeters: Math.round(dist * 10) / 10,
        reportedAddress: item.reportedAddress,
      };
    }
  }

  return closest;
}
```

### `services/issue-core-service/src/service/interfaces/IIssueService.ts`
```typescript
import { IssueCreateDto, IssueDto, PreviewRoutingDto, RoutingPreviewResDto } from "../../dto/IssueDto";

export interface IIssueService {
  previewRouting(dto: PreviewRoutingDto, correlationId: string): Promise<RoutingPreviewResDto>;
  reportIssue(dto: IssueCreateDto, userId: string, correlationId: string): Promise<IssueDto>;
  getIssueBySemanticId(semanticIssueId: string): Promise<IssueDto>;
  addSupport(
    semanticIssueId: string,
    userId: string
  ): Promise<{ semanticIssueId: string; updatedSupportCount: number; isPriorityBumped: boolean }>;
  addEvidence(
    semanticIssueId: string,
    mediaTrackingId: string,
    caption: string,
    userId: string
  ): Promise<{ semanticIssueId: string; evidenceCount: number }>;
}
```

### `services/issue-core-service/src/service/impl/IssueServiceImpl.ts`
```typescript
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as ngeohash from "ngeohash";
import { DynamoKeys } from "../../contracts/dynamoKeys";
import { ErrorCodeEnum } from "../../contracts/errorCodes";
import { AiPerceptionResult, DepartmentCode } from "../../contracts/types";
import { IssueCreateDto, IssueDto, PreviewRoutingDto, RoutingPreviewResDto } from "../../dto/IssueDto";
import { IssueMasterEntity, OfficeIndexEntity } from "../../entity/IssueMasterEntity";
import { IssueException } from "../../exception/IssueException";
import { AiGatewayClient } from "../../http/AiGatewayClient";
import { GisServiceClient } from "../../http/GisServiceClient";
import { IIssueRepository } from "../../repository/interfaces/IIssueRepository";
import { findNearestActiveDuplicate } from "../helper/DuplicateClusterHelper";
import { SemanticIdHelper } from "../helper/SemanticIdHelper";
import { IIssueService } from "../interfaces/IIssueService";

const BASELINE_HOURS: Record<DepartmentCode, number> = {
  RD: 48,
  WS: 24,
  DS: 6,
  EL: 12,
  SW: 12,
  EN: 72,
};

const DEPT_LABELS: Record<DepartmentCode, string> = {
  RD: "Roads & Bridges Department",
  WS: "Water Supply Department",
  DS: "Drainage & Sewerage Department",
  EL: "Electricity & Streetlights",
  SW: "Solid Waste Management",
  EN: "Encroachment & Safety",
};

export class IssueServiceImpl implements IIssueService {
  private readonly s3 = new S3Client({});
  private readonly eb = new EventBridgeClient({});
  private readonly processedBucket = process.env.PROCESSED_BUCKET || "";
  private readonly eventBusName = process.env.EVENT_BUS_NAME || "jansetu-bus-dev";
  private readonly semanticHelper: SemanticIdHelper;

  constructor(
    private readonly issueRepo: IIssueRepository,
    private readonly aiClient: AiGatewayClient,
    private readonly gisClient: GisServiceClient
  ) {
    this.semanticHelper = new SemanticIdHelper(issueRepo);
  }

  private async signProcessedKey(key?: string): Promise<string> {
    if (!key || !this.processedBucket) return "";
    if (key.startsWith("http")) return key;
    return getSignedUrl(
      this.s3,
      new GetObjectCommand({ Bucket: this.processedBucket, Key: key }),
      { expiresIn: 3600 }
    );
  }

  private async resolveRouting(params: {
    ai: AiPerceptionResult;
    deptCode: DepartmentCode;
    assetHint: string;
    latitude: number;
    longitude: number;
    reportedAddress?: string;
    correlationId: string;
  }) {
    const gis = await this.gisClient.resolveCoordinates(
      {
        latitude: params.latitude,
        longitude: params.longitude,
        departmentCode: params.deptCode,
        aiAssetHint: params.assetHint,
      },
      params.correlationId
    );

    if (gis.territoryMatched && gis.responsibleOffice && gis.district && gis.department && gis.hierarchyType) {
      return {
        resolutionSource: "GIS_EXACT" as const,
        hierarchyType: gis.hierarchyType,
        districtCode: gis.district.code,
        districtName: gis.district.name,
        officeCode: gis.responsibleOffice.officeCode,
        officeId: gis.responsibleOffice.officeId.replace(/^OFFICE#/, ""),
        officeName: gis.responsibleOffice.name,
        departmentName: gis.department.name,
        deptHeadUserId: gis.department.headOfficerId,
        deptHeadName: gis.department.headName || "Department Head",
        officeHeadUserId: gis.responsibleOffice.headOfficerId,
        officeHeadName: gis.responsibleOffice.headName || "Responsible Office Head",
        geohash5: gis.geohash5,
        socialHandles: gis.socialHandles,
      };
    }

    // Outside pilot polygons -> invoke AI Geographic Fallback
    const fb = await this.aiClient.predictFallbackOffice(
      {
        latitude: params.latitude,
        longitude: params.longitude,
        reverseGeocodedAddress: params.reportedAddress,
        departmentCode: params.deptCode,
        departmentName: DEPT_LABELS[params.deptCode],
        infrastructureAssetHint: params.assetHint,
        predictedOfficeType: params.ai.predictedOfficeType,
      },
      params.correlationId
    );

    return {
      resolutionSource: "AI_GEO_FALLBACK" as const,
      hierarchyType: fb.hierarchyType,
      districtCode: fb.districtCode,
      districtName: fb.districtName,
      officeCode: fb.officeCode,
      officeId: fb.officeId.replace(/^OFFICE#/, ""),
      officeName: fb.officeName,
      departmentName: fb.departmentName,
      deptHeadUserId: "off_sunil_desai_ce",
      deptHeadName: "District Department Head",
      officeHeadUserId: "off_sneha_kulkarni_amc",
      officeHeadName: "Local Office Head",
      geohash5: ngeohash.encode(params.latitude, params.longitude, 5),
      socialHandles: ["@JanSetuOfficial"],
    };
  }

  async previewRouting(dto: PreviewRoutingDto, correlationId: string): Promise<RoutingPreviewResDto> {
    const media = await this.issueRepo.getMediaRecord(dto.mediaTrackingId);
    if (!media) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media tracking record not found.", 404);
    }
    if (media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Media is still processing keyframes. Retrying automatically...",
        202
      );
    }

    let ai = media.aiCachedPerception;
    if (!ai) {
      ai = await this.aiClient.analyze(
        {
          mediaTrackingId: media.trackingId,
          mediaType: media.mediaType,
          s3Bucket: this.processedBucket,
          keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
          citizenDescription: dto.description,
          reverseGeocodedAddress: dto.reportedAddress,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
        correlationId
      );
      await this.issueRepo.cacheAiOnMedia(media.trackingId, ai);
    }

    const routed = await this.resolveRouting({
      ai,
      deptCode: ai.departmentCode,
      assetHint: ai.infrastructureAssetHint,
      latitude: dto.latitude,
      longitude: dto.longitude,
      reportedAddress: dto.reportedAddress,
      correlationId,
    });

    const nearby = await this.issueRepo.findNearbyIssuesByGeohash(routed.geohash5, ai.departmentCode);
    const duplicateCandidate = findNearestActiveDuplicate(nearby, dto.latitude, dto.longitude, 30);

    return {
      departmentCode: ai.departmentCode,
      departmentName: routed.departmentName,
      subcategory: ai.subcategory,
      infrastructureAssetHint: ai.infrastructureAssetHint,
      predictedOfficeType: ai.predictedOfficeType,
      officeId: routed.officeId,
      officeName: routed.officeName,
      districtName: routed.districtName,
      hierarchyType: routed.hierarchyType,
      resolutionSource: routed.resolutionSource,
      aiRoutingReasoning: ai.aiRoutingReasoning,
      aiEstimatedHours: ai.aiEstimatedHours,
      confidence: ai.confidence,
      duplicateCandidate,
    };
  }

  async reportIssue(dto: IssueCreateDto, userId: string, correlationId: string): Promise<IssueDto> {
    const media = await this.issueRepo.getMediaRecord(dto.mediaTrackingId);
    if (!media) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Media record not found.", 404);
    }
    if (media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Media processing has not completed yet.",
        202
      );
    }

    let ai = media.aiCachedPerception;
    if (!ai) {
      ai = await this.aiClient.analyze(
        {
          mediaTrackingId: media.trackingId,
          mediaType: media.mediaType,
          s3Bucket: this.processedBucket,
          keyframeKeys: media.keyframeKeys || (media.processedKey ? [media.processedKey] : []),
          citizenDescription: dto.description,
          reverseGeocodedAddress: dto.reportedAddress,
          latitude: dto.latitude,
          longitude: dto.longitude,
        },
        correlationId
      );
      await this.issueRepo.cacheAiOnMedia(media.trackingId, ai);
    }

    // Handle citizen override cleanly (clear incompatible road hints & adjust SLA baseline)
    const effectiveDept: DepartmentCode = dto.citizenCategoryOverride || ai.departmentCode;
    const isOverridden = Boolean(dto.citizenCategoryOverride && dto.citizenCategoryOverride !== ai.departmentCode);
    const effectiveAssetHint =
      isOverridden && effectiveDept !== "RD" ? "MUNICIPAL_GENERAL" : ai.infrastructureAssetHint;
    const estimatedHours = isOverridden ? BASELINE_HOURS[effectiveDept] : ai.aiEstimatedHours;

    const routed = await this.resolveRouting({
      ai,
      deptCode: effectiveDept,
      assetHint: effectiveAssetHint,
      latitude: dto.latitude,
      longitude: dto.longitude,
      reportedAddress: dto.reportedAddress,
      correlationId,
    });

    // 30m Duplicate Check on GSI-2
    if (!dto.forceNewIssue) {
      const nearby = await this.issueRepo.findNearbyIssuesByGeohash(routed.geohash5, effectiveDept);
      const existingIssue = findNearestActiveDuplicate(nearby, dto.latitude, dto.longitude, 30);
      if (existingIssue) {
        throw new IssueException(
          ErrorCodeEnum.DUPLICATE_ISSUE_DETECTED,
          `Similar ${effectiveDept} issue (${existingIssue.semanticIssueId}) already reported ${existingIssue.distanceMeters}m away.`,
          409,
          { duplicateFound: true, existingIssue }
        );
      }
    }

    const semanticIssueId = await this.semanticHelper.generate(
      routed.districtCode,
      routed.officeCode,
      effectiveDept
    );

    const nowEpoch = Math.floor(Date.now() / 1000);
    const nowIso = new Date(nowEpoch * 1000).toISOString();
    const aiDeadlineAt = nowEpoch + estimatedHours * 3600;
    const aiResolutionDeadline = new Date(aiDeadlineAt * 1000).toISOString();

    const issueEntity: IssueMasterEntity = {
      PK: DynamoKeys.issuePk(semanticIssueId),
      SK: DynamoKeys.metaSk(),
      GSI1_PK: DynamoKeys.deptGsi1Pk(effectiveDept, routed.districtCode),
      GSI1_SK: `REPORTED#${nowEpoch}`,
      GSI2_PK: DynamoKeys.geoGsi2Pk(routed.geohash5),
      GSI2_SK: `${effectiveDept}#REPORTED`,
      // Sparse GSI-3: attached on REPORTED/REOPENED ONLY
      GSI3_PK: DynamoKeys.slaGsi3Pk(),
      GSI3_SK: String(aiDeadlineAt),
      semanticIssueId,
      status: "REPORTED",
      deptCode: effectiveDept,
      departmentName: routed.departmentName,
      subcategory: isOverridden ? `${effectiveDept} Citizen Categorized` : ai.subcategory,
      severity: ai.severity,
      aiConfidenceScore: ai.confidence,
      aiEstimatedHours: estimatedHours,
      aiDeadlineAt,
      aiResolutionDeadline,
      aiRoutingReasoning: ai.aiRoutingReasoning,
      hierarchyType: routed.hierarchyType,
      districtCode: routed.districtCode,
      districtName: routed.districtName,
      officeCode: routed.officeCode,
      officeId: routed.officeId,
      officeName: routed.officeName,
      deptHeadUserId: routed.deptHeadUserId,
      deptHeadName: routed.deptHeadName,
      officeHeadUserId: routed.officeHeadUserId,
      officeHeadName: routed.officeHeadName,
      resolutionSource: routed.resolutionSource,
      latitude: dto.latitude,
      longitude: dto.longitude,
      geohash5: routed.geohash5,
      reportedAddress: dto.reportedAddress || `${routed.officeName}, ${routed.districtName}`,
      description: dto.description || "",
      createdByUserId: userId,
      supportCount: 1,
      evidenceCount: 1,
      viewedAt: null,
      mediaType: media.mediaType,
      processedKey: media.processedKey || "",
      thumbnailKey: media.thumbnailKey || media.processedKey || "",
      socialHandles: routed.socialHandles,
      timeline: [{ status: "REPORTED", actor: "Verified Citizen", timestamp: nowIso }],
      createdAt: nowIso,
    };

    const officeIndex: OfficeIndexEntity = {
      PK: DynamoKeys.issuePk(semanticIssueId),
      SK: DynamoKeys.officeIndexSk(),
      GSI1_PK: DynamoKeys.officeGsi1Pk(routed.officeId),
      GSI1_SK: `${effectiveDept}#REPORTED#${nowEpoch}`,
      semanticIssueId,
      deptCode: effectiveDept,
      status: "REPORTED",
      officeId: routed.officeId,
      severity: ai.severity,
      createdAt: nowIso,
    };

    await this.issueRepo.saveIssueWithCreatorSupport(issueEntity, officeIndex, userId);

    // Emit issue.reported to EventBridge (routed cleanly to SQS NotificationQueue)
    await this.eb.send(
      new PutEventsCommand({
        Entries: [
          {
            EventBusName: this.eventBusName,
            Source: "jansetu.issue-core",
            DetailType: "issue.reported",
            Detail: JSON.stringify({
              semanticIssueId,
              deptCode: effectiveDept,
              departmentName: routed.departmentName,
              officeId: routed.officeId,
              officeName: routed.officeName,
              deptHeadUserId: routed.deptHeadUserId,
              officeHeadUserId: routed.officeHeadUserId,
              aiEstimatedHours: estimatedHours,
              aiDeadlineAt,
              latitude: dto.latitude,
              longitude: dto.longitude,
              reportedAddress: issueEntity.reportedAddress,
            }),
          },
        ],
      })
    );

    return this.toIssueDto(issueEntity);
  }

  async getIssueBySemanticId(semanticIssueId: string): Promise<IssueDto> {
    const entity = await this.issueRepo.findBySemanticId(semanticIssueId);
    if (!entity) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, `Issue ${semanticIssueId} not found.`, 404);
    }
    return this.toIssueDto(entity);
  }

  async addSupport(semanticIssueId: string, userId: string) {
    const { supportCount, severity } = await this.issueRepo.atomicIncrementSupport(semanticIssueId, userId);
    let bumped = false;
    if (supportCount >= 50 && severity !== "CRITICAL") {
      await this.issueRepo.bumpPriorityToCritical(semanticIssueId);
      bumped = true;
    }
    return {
      semanticIssueId,
      updatedSupportCount: supportCount,
      isPriorityBumped: bumped || severity === "CRITICAL",
    };
  }

  async addEvidence(
    semanticIssueId: string,
    mediaTrackingId: string,
    caption: string,
    userId: string
  ) {
    const issue = await this.issueRepo.findBySemanticId(semanticIssueId);
    if (!issue) {
      throw new IssueException(ErrorCodeEnum.ISSUE_NOT_FOUND, `Issue ${semanticIssueId} not found.`, 404);
    }
    const media = await this.issueRepo.getMediaRecord(mediaTrackingId);
    if (!media || media.status !== "READY") {
      throw new IssueException(
        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
        "Evidence media is missing or still processing.",
        400
      );
    }
    const evidenceCount = await this.issueRepo.addCorroboratingEvidence(semanticIssueId, {
      mediaTrackingId,
      mediaType: media.mediaType,
      processedKey: media.processedKey,
      thumbnailKey: media.thumbnailKey,
      caption,
      uploadedBy: userId,
      createdAt: new Date().toISOString(),
    });
    return { semanticIssueId, evidenceCount };
  }

  private async toIssueDto(entity: IssueMasterEntity): Promise<IssueDto> {
    const [mediaUrl, thumbUrl, afterUrl, afterThumb] = await Promise.all([
      this.signProcessedKey(entity.processedKey),
      this.signProcessedKey(entity.thumbnailKey),
      this.signProcessedKey(entity.afterProcessedKey),
      this.signProcessedKey(entity.afterThumbnailKey),
    ]);

    return {
      semanticIssueId: entity.semanticIssueId,
      status: entity.status,
      categoryCode: entity.deptCode,
      category: entity.departmentName,
      subcategory: entity.subcategory,
      severity: entity.severity,
      description: entity.description,
      reportedAddress: entity.reportedAddress,
      latitude: entity.latitude,
      longitude: entity.longitude,
      aiConfidenceScore: entity.aiConfidenceScore,
      aiEstimatedHours: entity.aiEstimatedHours,
      aiResolutionDeadline: entity.aiResolutionDeadline,
      aiRoutingReasoning: entity.aiRoutingReasoning,
      hierarchyType: entity.hierarchyType,
      responsibleOffice: entity.officeName,
      officeId: entity.officeId,
      resolutionSource: entity.resolutionSource,
      supportCount: entity.supportCount,
      evidenceCount: entity.evidenceCount,
      media: { mediaType: entity.mediaType, mediaUrl, thumbnailUrl: thumbUrl },
      beforeMedia: { type: entity.mediaType, url: mediaUrl, thumbnail: thumbUrl },
      ...(afterUrl
        ? {
            afterMedia: {
              type: entity.afterMediaType || "IMAGE",
              url: afterUrl,
              thumbnail: afterThumb,
              submittedBy: entity.afterSubmittedBy,
              submittedAt: entity.afterSubmittedAt,
              geofenceDistanceMeters: entity.afterGeofenceMeters,
            },
          }
        : {}),
      socialMediaPostUrl: entity.socialMediaPostUrl,
      notificationsDispatchedTo: [entity.deptHeadName, entity.officeHeadName],
      timeline: entity.timeline || [],
      createdAt: entity.createdAt,
    };
  }
}
```

### `services/issue-core-service/src/controller/issueController.ts`
```typescript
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
```

---

# PART 4: Wiring Sprint 1 Into `infra/template.yaml` (ONLY Member B Edits & Deploys!)

## 4.1 Critical AWS SAM Rules Before Building
1. **Compile all Node.js TypeScript services (`npm install && npm run build`) first** so `dist/` exists inside each Node.js service (`iam-service`, `gis-service`, `issue-core-service`, `analytics-map-service`, `media-service/api-presigner-ts`). That way SAM packages `dist/`, `node_modules/`, and `gis-service/data/*.geojson` cleanly with zero missing assets!
2. **S3 Circular Dependency Fix:** On `MediaVideoWorkerFunction`, explicitly override `RAW_BUCKET` with a static `!Sub "jansetu-media-raw-${AWS::AccountId}-${StageName}"` string so it does NOT create a circular `!Ref MediaRawBucket` dependency when attaching its `S3` `ObjectCreated` event!
3. **FFmpeg Static Layer (`ap-south-1`):** Deploy the serverlessrepo FFmpeg layer (`serverlessrepo-ffmpeg-lambda-layer`) once from AWS Console Serverless Application Repository in `ap-south-1`, OR zip a static `ffmpeg` Linux x86_64 binary (`bin/ffmpeg`) into `infra/layers/ffmpeg-layer/`, and pass its ARN as `FfmpegLayerArn`.

## 4.2 Exact Additions to `d:\Aws Hackthon\jansetu\infra\template.yaml`

Add these Parameters (`GeminiApiKey`, `FfmpegLayerArn`), Authorizer on `JanSetuHttpApi`, and Sprint 1 Functions inside `infra/template.yaml`:

```yaml
# Add under Parameters:
  GeminiApiKey:
    Type: String
    NoEcho: true
    Default: "REPLACE_WITH_GEMINI_KEY"
  FfmpegLayerArn:
    Type: String
    Description: ARN of ap-south-1 static FFmpeg Lambda layer (/opt/bin/ffmpeg)
  EnableDemoOtp:
    Type: String
    Default: "true"

# Replace JanSetuHttpApi block with Authorizer attached:
  JanSetuHttpApi:
    Type: AWS::Serverless::HttpApi
    Properties:
      StageName: $default
      CorsConfiguration:
        AllowOrigins: ['*']
        AllowMethods: [GET, POST, PUT, DELETE, OPTIONS]
        AllowHeaders: [Content-Type, Authorization, X-Correlation-ID]
        MaxAge: 600
      Auth:
        Authorizers:
          JwtAuthorizer:
            FunctionArn: !GetAtt JwtAuthorizerFunction.Arn
            AuthorizerPayloadFormatVersion: "2.0"
            EnableSimpleResponses: true
            IdentitySource:
              - "$request.header.Authorization"

# Add Sprint 1 Functions under Resources:
  JwtAuthorizerFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-jwt-authorizer-${StageName}"
      CodeUri: ../services/iam-service/
      Handler: dist/controller/authController.authorizerHandler
      Environment:
        Variables:
          CITIZEN_USER_POOL_ID: !Ref CitizenUserPool
          CITIZEN_CLIENT_ID: !Ref CitizenUserPoolClient
          OFFICER_USER_POOL_ID: !Ref OfficerUserPool
          OFFICER_CLIENT_ID: !Ref OfficerUserPoolClient

  IamAuthFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-iam-auth-${StageName}"
      CodeUri: ../services/iam-service/
      Handler: dist/controller/authController.handler
      Environment:
        Variables:
          CITIZEN_USER_POOL_ID: !Ref CitizenUserPool
          CITIZEN_CLIENT_ID: !Ref CitizenUserPoolClient
          OFFICER_USER_POOL_ID: !Ref OfficerUserPool
          OFFICER_CLIENT_ID: !Ref OfficerUserPoolClient
          ENABLE_DEMO_OTP: !Ref EnableDemoOtp
          PHONE_HASH_SALT: "jansetu-mh-2026-salt"
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - Statement:
            - Effect: Allow
              Action:
                - cognito-idp:AdminGetUser
                - cognito-idp:AdminCreateUser
                - cognito-idp:AdminSetUserPassword
                - cognito-idp:AdminInitiateAuth
                - sns:Publish
              Resource: "*"
      Events:
        SendOtp:
          Type: HttpApi
          Properties: { ApiId: !Ref JanSetuHttpApi, Path: /v1/auth/otp/send, Method: POST }
        VerifyOtp:
          Type: HttpApi
          Properties: { ApiId: !Ref JanSetuHttpApi, Path: /v1/auth/otp/verify, Method: POST }
        OfficerLogin:
          Type: HttpApi
          Properties: { ApiId: !Ref JanSetuHttpApi, Path: /v1/auth/officer/login, Method: POST }

  MediaPresignerFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-media-presigner-${StageName}"
      CodeUri: ../services/media-service/api-presigner-ts/
      Handler: dist/controller/mediaController.handler
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3CrudPolicy:
            BucketName: !Ref MediaRawBucket
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
      Events:
        PresignUpload:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/media/presign-upload
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        GetMediaStatus:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/media/{trackingId}
            Method: GET
            Auth: { Authorizer: JwtAuthorizer }

  MediaVideoWorkerFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-media-worker-${StageName}"
      Runtime: python3.11
      Timeout: 30
      MemorySize: 1024
      CodeUri: ../services/media-service/video-worker-py/
      Handler: handler.handler
      Layers:
        - !Ref FfmpegLayerArn
      Environment:
        Variables:
          # Override Globals to avoid S3 circular dependency
          RAW_BUCKET: !Sub "jansetu-media-raw-${AWS::AccountId}-${StageName}"
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - EventBridgePutEventsPolicy:
            EventBusName: !Ref JanSetuEventBus
        - Statement:
            - Effect: Allow
              Action: ["s3:GetObject"]
              Resource: !Sub "arn:aws:s3:::jansetu-media-raw-${AWS::AccountId}-${StageName}/*"
            - Effect: Allow
              Action: ["s3:PutObject"]
              Resource: !Sub "${MediaProcessedBucket.Arn}/*"
      Events:
        RawMediaUploaded:
          Type: S3
          Properties:
            Bucket: !Ref MediaRawBucket
            Events: s3:ObjectCreated:*
            Filter:
              S3Key:
                Rules:
                  - Name: prefix
                    Value: raw/

  AiGatewayFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-ai-gateway-${StageName}"
      Runtime: python3.11
      Timeout: 20
      MemorySize: 512
      CodeUri: ../services/ai-gateway-service/
      Handler: app.main.lambda_handler
      Environment:
        Variables:
          BEDROCK_MODEL_ID: "anthropic.claude-3-haiku-20240307-v1:0"
          GEMINI_API_KEY: !Ref GeminiApiKey
          FALLBACK_TIMEOUT_SEC: "4.0"
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
        - Statement:
            - Effect: Allow
              Action:
                - rekognition:DetectLabels
                - rekognition:DetectModerationLabels
                - bedrock:InvokeModel
              Resource: "*"

  GisServiceFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-gis-${StageName}"
      CodeUri: ../services/gis-service/
      Handler: dist/controller/gisController.handler
      MemorySize: 512
      Events:
        ResolveJurisdiction:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/gis/resolve-jurisdiction
            Method: POST

  IssueCoreFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-issue-core-${StageName}"
      CodeUri: ../services/issue-core-service/
      Handler: dist/controller/issueController.handler
      Timeout: 25
      Environment:
        Variables:
          AI_GATEWAY_FUNCTION_NAME: !Ref AiGatewayFunction
          GIS_FUNCTION_NAME: !Ref GisServiceFunction
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
        - EventBridgePutEventsPolicy:
            EventBusName: !Ref JanSetuEventBus
        - LambdaInvokePolicy:
            FunctionName: !Ref AiGatewayFunction
        - LambdaInvokePolicy:
            FunctionName: !Ref GisServiceFunction
      Events:
        PreviewRouting:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/issues/preview-routing
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        CreateIssue:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/issues
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        GetIssue:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/issues/{semanticIssueId}
            Method: GET
        SupportIssue:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/issues/{semanticIssueId}/support
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        AddEvidence:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/issues/{semanticIssueId}/evidence
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }

  AnalyticsMapFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-analytics-map-${StageName}"
      CodeUri: ../services/analytics-map-service/
      Handler: dist/controller/publicMapController.handler
      MemorySize: 512
      Policies:
        - DynamoDBReadPolicy:
            TableName: !Ref JanSetuMasterTable
      Events:
        GetPins:
          Type: HttpApi
          Properties: { ApiId: !Ref JanSetuHttpApi, Path: /v1/public/map/pins, Method: GET }
        GetScoreboard:
          Type: HttpApi
          Properties: { ApiId: !Ref JanSetuHttpApi, Path: /v1/public/scoreboard, Method: GET }
```

---

## 4.3 Member B Build, Deploy & Live `curl` Verification

```powershell
# 1. Build all 5 Node.js TypeScript services (after pulling Member A & C branches)
foreach ($svc in @(
  "services\iam-service",
  "services\gis-service",
  "services\issue-core-service",
  "services\analytics-map-service",
  "services\media-service\api-presigner-ts"
)) {
  Push-Location "d:\Aws Hackthon\jansetu\$svc"
  npm install
  npm run build
  Pop-Location
}

# 2. Build & Deploy with Docker container (cleanly compiles Python Pillow/Pydantic for Linux Lambda)
cd "d:\Aws Hackthon\jansetu\infra"
sam build --use-container
sam deploy --parameter-overrides GeminiApiKey="<YOUR_GEMINI_KEY>" FfmpegLayerArn="<AP_SOUTH_1_FFMPEG_LAYER_ARN>"
```

### Quick `curl.exe` Smoke Tests (Replace `<API_URL>`)
```powershell
# 1. Test GIS Ward K-West (GIS_EXACT -> MUM_KW)
curl.exe -s -X POST "<API_URL>/v1/gis/resolve-jurisdiction" -H "Content-Type: application/json" -d '{\"latitude\":19.1198,\"longitude\":72.8465,\"departmentCode\":\"RD\"}'

# 2. Test GIS NH-48 Highway Override (MUM_NH48)
curl.exe -s -X POST "<API_URL>/v1/gis/resolve-jurisdiction" -H "Content-Type: application/json" -d '{\"latitude\":19.1200,\"longitude\":72.8548,\"departmentCode\":\"RD\"}'

# 3. Test Outside Pilot Polygon (territoryMatched: false -> AI Geo Fallback ready!)
curl.exe -s -X POST "<API_URL>/v1/gis/resolve-jurisdiction" -H "Content-Type: application/json" -d '{\"latitude\":21.1458,\"longitude\":79.0882,\"departmentCode\":\"RD\"}'

# 4. Test Citizen OTP Send + Verify (Demo Mode)
curl.exe -s -X POST "<API_URL>/v1/auth/otp/send" -H "Content-Type: application/json" -d '{\"phoneNumber\":\"+919820012345\",\"locale\":\"en\"}'
# Copy sessionToken, verify with otpCode "123456" -> extract idToken!
```
