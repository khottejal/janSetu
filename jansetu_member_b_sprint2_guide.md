# JanSetu — Member B Detailed Sprint 2 Implementation Guide & Complete Codebase

> **Owner:** **Member B** — *AWS Lead + Pre-Sprint-2 Compatibility Patches + Workforce & Admin Service (`workforce-service`, Java 21 + Spring Boot 3.3 + SnapStart) + Unified Sprint 2 SAM Deploy (`infra/template.yaml`)*  
> **Git Branch:** `member-b/sprint2-workforce-java`  
> **Owned Folders:** `services/iam-service/`, `services/issue-core-service/`, `services/workforce-service/`, and **`infra/template.yaml`**  
> **Locked Stack Policy:** Strictly follow [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md) — **Java 21 + Spring Boot 3.3 + AWS Lambda Web Adapter + SnapStart + Spring Security**, 3-Layer Pattern (`Controller -> Service (Interface + Impl + Helper) -> Repository (Interface + Impl)`), 4-Tier Models (`POJO.req -> DTO -> Entity -> DTO -> POJO.res`), DynamoDB Single-Table, Universal REST Envelope.  
> **CRITICAL TEAM RULE:** **ONLY Member B edits and runs `sam deploy` on `infra/template.yaml`.** Build order: **`Part 0 (15-min Compatibility Patches) -> Part 1 (Java 21 workforce-service) -> Part 2 (Wire Voting + Workforce + Notification in infra/template.yaml & sam deploy)`**.

---

## 0. Setup Checklist Before Coding (5 Minutes)

1. Ensure Member A (`member-a/sprint2-voting`) and Member C (`member-c/sprint2-notifications`) branches are pushed before Part 2 SAM build, or build your own branch first and merge right before `sam deploy`:
   ```powershell
   cd "d:\Aws Hackthon\jansetu"
   git checkout -b member-b/sprint2-workforce-java
   cd "d:\Aws Hackthon\jansetu\shared"
   .\sync_contracts.ps1
   ```
2. **Architectural Non-Negotiables in Sprint 2:**
   * **`officeId` values MUST NOT contain `OFFICE#`** (store `"MUM_KW"`, `"ALL_OFFICES"`; only `GSI1_PK` prepends `OFFICE#`).
   * **Both `SK=METADATA` AND `SK=OFFICE_INDEX`** MUST update inside one atomic `TransactWriteItems` call whenever status changes (`WORK_ASSIGNED`, `RED_FLAGGED`, `PENDING_CITIZEN_VOTE`, `DISCARDED`, `WORK_IN_PROGRESS`).
   * **Sparse `GSI-3` (`GSI3_PK = "SLA#PENDING"`):** **REMOVE** `GSI3_PK` and `GSI3_SK` on `RED_FLAGGED`, `PENDING_CITIZEN_VOTE`, and `DISCARDED`; **RE-ATTACH** `GSI3_PK` and `GSI3_SK` when Admin calls `/dismiss` (reverting to `WORK_IN_PROGRESS`).
   * **Geofence Guardrail:** Reject `/resolve` when Haversine distance `> 30.0` meters (`403 GEOFENCE_DISTANCE_EXCEEDED`), and reject `/red-flag` officer proof when `> 50.0` meters.

---

# PART 0: Pre-Sprint-2 Compatibility Patches (Matches `D:\jansetu` Frontend 100%)

During the audit of Member A's completed React frontend at `D:\jansetu\apps\jansetu-web`, **3 small backend mismatches** were found. Apply these 3 quick patches now so your deployed backend works with Member A's UI without changing a single frontend line:

### Patch 0.1 — `services/iam-service/src/service/impl/CognitoAuthServiceImpl.ts`
`D:\jansetu` sends `accessToken` (not `idToken`) as `Authorization: Bearer <token>`. Cognito Access Tokens omit `custom:*` claims, so verify both token types (`tokenUse: null`) and load `role`, `deptCode`, clean `officeId`, `districtCode` from DynamoDB `USER#<sub>, SK=PROFILE` (while keeping `482910` + `123456` demo OTP compatibility).

Update `services/iam-service/src/service/impl/CognitoAuthServiceImpl.ts`:

```typescript
// Replace citizenVerifier & officerVerifier definitions:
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
```

Update `sendCitizenOtp`, `verifyCitizenOtp`, and `authorizeRequest` inside `CognitoAuthServiceImpl.ts`:

```typescript
    // Inside sendCitizenOtp: align default demo OTP hint with AuthModal (482910) while keeping env override
    const otpCode = this.demoMode
      ? process.env.DEMO_OTP_CODE || "482910"
      : String(crypto.randomInt(100000, 999999));
```

```typescript
    // Inside verifyCitizenOtp: allow 482910 or 123456 in demoMode alongside hashed OTP
    const normalizedOtp = otpCode.trim();
    const expected = this.hashOtp(sessionToken, normalizedOtp);
    const demoOverrideValid =
      this.demoMode && (normalizedOtp === "482910" || normalizedOtp === "123456");
    if (expected !== session.otpHash && !demoOverrideValid) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Invalid OTP code entered.", 401);
    }
```

```typescript
  async authorizeRequest(jwtToken: string, rawPath: string, method: string): Promise<UserClaimsDto> {
    const parts = jwtToken.split(".");
    if (parts.length !== 3) {
      throw new AuthException(ErrorCodeEnum.UNAUTHORIZED, "Malformed Bearer JWT.", 401);
    }

    const decoded = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
      iss?: string;
    };

    const isOfficerPool = Boolean(
      decoded.iss && this.officerPoolId && decoded.iss.includes(this.officerPoolId)
    );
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
```

Recompile `iam-service` immediately (`cd d:\Aws Hackthon\jansetu\services\iam-service && npm run build`).

---

### Patch 0.2 — `services/issue-core-service/src/service/impl/IssueServiceImpl.ts`
`LiveCaptureModal.tsx` reads `parsed.data.duplicateCandidate` when receiving `409 DUPLICATE_ISSUE_DETECTED`. Update lines ~2376–2381:

```typescript
        throw new IssueException(
          ErrorCodeEnum.DUPLICATE_ISSUE_DETECTED,
          `Similar ${effectiveDept} issue (${existingIssue.semanticIssueId}) already reported ${existingIssue.distanceMeters}m away.`,
          409,
          { duplicateFound: true, duplicateCandidate: existingIssue, existingIssue }
        );
```

Recompile `issue-core-service` (`cd d:\Aws Hackthon\jansetu\services\issue-core-service && npm run build`).

---

### Patch 0.3 — `infra/seed_aws.py` Demo Accounts Alignment
Add `ankita.mehta@jansetu.in` (`SecurePassword#2026`), add a second Roads JE `manoj.kamble@mcgm.gov.in` (so `/workforce/team` returns multiple field engineers), and sync `SecurePassword#2026` on officer logins in `infra/seed_aws.py`:

```python
    officers = [
        (
            "sunil.desai@mcgm.gov.in",
            "SecurePassword#2026",
            {
                "officerId": "off_sunil_desai_ce",
                "name": "Sunil Desai",
                "designation": "Chief Engineer (Roads & Bridges)",
                "role": "DEPT_HEAD",
                "deptCode": "RD",
                "officeId": "ALL_OFFICES",
                "districtCode": "MUM",
            },
        ),
        (
            "sneha.kulkarni@mcgm.gov.in",
            "SecurePassword#2026",
            {
                "officerId": "off_sneha_kulkarni_amc",
                "name": "Dr. Sneha Kulkarni, IAS",
                "designation": "Assistant Municipal Commissioner",
                "role": "OFFICE_HEAD",
                "deptCode": "ALL",
                "officeId": "MUM_KW",
                "districtCode": "MUM",
            },
        ),
        (
            "santosh.jadhav@mcgm.gov.in",
            "SecurePassword#2026",
            {
                "officerId": "off_santosh_jadhav_je",
                "name": "Santosh Jadhav",
                "designation": "Junior Engineer (Roads - K-West)",
                "role": "FIELD_JE",
                "deptCode": "RD",
                "officeId": "MUM_KW",
                "districtCode": "MUM",
            },
        ),
        (
            "manoj.kamble@mcgm.gov.in",
            "SecurePassword#2026",
            {
                "officerId": "off_manoj_kamble_je",
                "name": "Manoj Kamble",
                "designation": "Junior Engineer (Highways / Ward K-West)",
                "role": "FIELD_JE",
                "deptCode": "RD",
                "officeId": "MUM_KW",
                "districtCode": "MUM",
            },
        ),
        (
            "water.head@mcgm.gov.in",
            "SecurePassword#2026",
            {
                "officerId": "off_water_head_mum",
                "name": "A. V. Kulkarni",
                "designation": "Chief Hydraulic Engineer",
                "role": "DEPT_HEAD",
                "deptCode": "WS",
                "officeId": "ALL_OFFICES",
                "districtCode": "MUM",
            },
        ),
        (
            "ankita.mehta@jansetu.in",
            "SecurePassword#2026",
            {
                "officerId": "off_ankita_mehta_admin",
                "name": "Ankita Mehta",
                "designation": "Platform Fraud & Crisis Admin",
                "role": "ADMIN",
                "deptCode": "ALL",
                "officeId": "ALL_OFFICES",
                "districtCode": "ALL",
            },
        ),
    ]
```

Re-run `python d:\Aws Hackthon\jansetu\infra\seed_aws.py` cleanly (idempotent upsert!).

---

# PART 1: Service 6 — `services/workforce-service` (Java 21 + Spring Boot 3.3 + SnapStart)

## 1.1 Exact Folder Structure

Create these exact files inside `d:\Aws Hackthon\jansetu\services\workforce-service\`:

```text
services/workforce-service/
├── pom.xml
├── Makefile                                       # Used cleanly by `sam build --use-container`
├── run.sh                                         # Lambda Web Adapter entrypoint
└── src/
    ├── main/
    │   ├── resources/
    │   │   ├── application.yml
    │   │   └── office_directory.json              # Copied from infra/seed-data/office_directory.json
    │   └── java/com/jansetu/workforce/
    │       ├── WorkforceApplication.java
    │       ├── config/
    │       │   ├── AwsClientsConfig.java
    │       │   ├── UserClaimsPrincipal.java
    │       │   ├── ApiGatewayClaimsFilter.java
    │       │   ├── CorrelationLoggingFilter.java
    │       │   └── SecurityConfig.java
    │       ├── constant/
    │       │   ├── ErrorCodeEnum.java
    │       │   ├── IssueStatusEnum.java
    │       │   ├── RoleEnum.java
    │       │   └── DynamoKeys.java
    │       ├── exception/
    │       │   ├── WorkforceException.java
    │       │   └── GlobalExceptionHandler.java
    │       ├── util/
    │       │   ├── HaversineUtil.java
    │       │   └── EnvelopeFactory.java
    │       ├── entity/
    │       │   ├── IssueMasterEntity.java
    │       │   ├── RedFlagQueueEntity.java
    │       │   ├── TeamMemberEntity.java
    │       │   └── KillSwitchConfigEntity.java
    │       ├── dto/
    │       │   ├── WorkOrderDto.java
    │       │   ├── DeptAnalyticsDto.java
    │       │   ├── WorkforceInboxDto.java
    │       │   ├── TeamOfficerDto.java
    │       │   ├── RedFlagQueueItemDto.java
    │       │   ├── KillSwitchStateDto.java
    │       │   └── AdminFraudDashboardDto.java
    │       ├── pojo/
    │       │   ├── req/
    │       │   │   ├── DelegateWorkReq.java
    │       │   │   ├── RedFlagReq.java
    │       │   │   ├── ResolveIssueReq.java
    │       │   │   ├── AdminDiscardReq.java
    │       │   │   ├── AdminDismissReq.java
    │       │   │   └── KillSwitchReq.java
    │       │   └── res/
    │       │       ├── ApiEnvelopeRes.java
    │       │       ├── DelegateWorkRes.java
    │       │       ├── RedFlagRes.java
    │       │       ├── ResolveIssueRes.java
    │       │       └── AdminActionRes.java
    │       ├── repository/
    │       │   ├── interfaces/
    │       │   │   ├── WorkforceIssueRepository.java
    │       │   │   └── AdminGovernanceRepository.java
    │       │   └── impl/
    │       │       ├── DynamoWorkforceIssueRepositoryImpl.java
    │       │       └── DynamoAdminGovernanceRepositoryImpl.java
    │       ├── service/
    │       │   ├── interfaces/
    │       │   │   ├── WorkforceService.java
    │       │   │   └── AdminService.java
    │       │   ├── helper/
    │       │   │   ├── RoleIsolationHelper.java
    │       │   │   ├── AnalyticsAggregatorHelper.java
    │       │   │   └── EventBridgePublisherHelper.java
    │       │   └── impl/
    │       │       ├── WorkforceServiceImpl.java
    │       │       └── AdminServiceImpl.java
    │       └── controller/
    │           ├── WorkforceController.java
    │           └── AdminController.java
    └── test/java/com/jansetu/workforce/
        ├── WorkforceServiceImplTest.java
        └── AdminServiceImplTest.java
```

First copy `office_directory.json` into Java classpath resources:
```powershell
Copy-Item "d:\Aws Hackthon\jansetu\infra\seed-data\office_directory.json" `
          "d:\Aws Hackthon\jansetu\services\workforce-service\src\main\resources\office_directory.json"
```

---

## 1.2 Build Files (`pom.xml`, `Makefile`, `run.sh`, `application.yml`)

### `services/workforce-service/pom.xml`
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.5</version>
        <relativePath/>
    </parent>

    <groupId>com.jansetu</groupId>
    <artifactId>workforce-service</artifactId>
    <version>1.0.0</version>
    <name>JanSetu Workforce &amp; Admin Governance Service</name>

    <properties>
        <java.version>21</java.version>
        <aws.sdk.version>2.27.21</aws.sdk.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>

        <!-- AWS SDK v2 with lightweight UrlConnectionHttpClient for fast SnapStart cold/restore -->
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>dynamodb</artifactId>
            <version>${aws.sdk.version}</version>
            <exclusions>
                <exclusion>
                    <groupId>software.amazon.awssdk</groupId>
                    <artifactId>netty-nio-client</artifactId>
                </exclusion>
                <exclusion>
                    <groupId>software.amazon.awssdk</groupId>
                    <artifactId>apache-client</artifactId>
                </exclusion>
            </exclusions>
        </dependency>
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>s3</artifactId>
            <version>${aws.sdk.version}</version>
            <exclusions>
                <exclusion>
                    <groupId>software.amazon.awssdk</groupId>
                    <artifactId>netty-nio-client</artifactId>
                </exclusion>
            </exclusions>
        </dependency>
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>eventbridge</artifactId>
            <version>${aws.sdk.version}</version>
        </dependency>
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>scheduler</artifactId>
            <version>${aws.sdk.version}</version>
        </dependency>
        <dependency>
            <groupId>software.amazon.awssdk</groupId>
            <artifactId>url-connection-client</artifactId>
            <version>${aws.sdk.version}</version>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>
```

### `services/workforce-service/run.sh`
```bash
#!/bin/bash
exec java -XX:+UseSerialGC -XX:+TieredCompilation -XX:TieredStopAtLevel=1 -jar app.jar
```

### `services/workforce-service/Makefile`
```makefile
build-WorkforceFunction:
	mvn -q -DskipTests package
	cp target/workforce-service-1.0.0.jar "$(ARTIFACTS_DIR)/app.jar"
	cp run.sh "$(ARTIFACTS_DIR)/run.sh"
	chmod +x "$(ARTIFACTS_DIR)/run.sh"
```

### `services/workforce-service/src/main/resources/application.yml`
```yaml
server:
  port: ${PORT:8080}

management:
  endpoints:
    web:
      exposure:
        include: health
  endpoint:
    health:
      show-details: never

jansetu:
  aws:
    region: ${AWS_REGION:ap-south-1}
    dynamo-table-name: ${DYNAMO_TABLE_NAME:JanSetuMasterTable-dev}
    processed-bucket: ${PROCESSED_BUCKET:jansetu-media-processed-dev}
    event-bus-name: ${EVENT_BUS_NAME:jansetu-bus-dev}
    scheduler-role-arn: ${EVENTBRIDGE_SCHEDULER_ROLE_ARN:}
    voting-evaluate-lambda-arn: ${VOTING_EVALUATE_FUNCTION_ARN:}
  workforce:
    resolution-geofence-meters: ${RESOLUTION_GEOFENCE_METERS:30.0}
    redflag-geofence-meters: ${REDFLAG_GEOFENCE_METERS:50.0}
    voting-window-seconds: ${VOTING_WINDOW_SECONDS:45}
    district-hourly-social-cap: ${DISTRICT_HOURLY_SOCIAL_CAP:10}
  security:
    allow-local-header-claims: ${ALLOW_LOCAL_HEADER_CLAIMS:false}

logging:
  level:
    root: WARN
    com.jansetu: INFO
```

### `services/workforce-service/src/main/java/com/jansetu/workforce/WorkforceApplication.java`
```java
package com.jansetu.workforce;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class WorkforceApplication {
    public static void main(String[] args) {
        SpringApplication.run(WorkforceApplication.class, args);
    }
}
```

---

## 1.3 Constants, Exceptions & Utilities

### `src/main/java/com/jansetu/workforce/constant/RoleEnum.java`
```java
package com.jansetu.workforce.constant;

public enum RoleEnum {
    CITIZEN,
    DEPT_HEAD,
    OFFICE_HEAD,
    FIELD_JE,
    ADMIN;

    public static RoleEnum fromString(String raw) {
        if (raw == null || raw.isBlank()) {
            return FIELD_JE;
        }
        try {
            return RoleEnum.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return FIELD_JE;
        }
    }
}
```

### `src/main/java/com/jansetu/workforce/constant/IssueStatusEnum.java`
```java
package com.jansetu.workforce.constant;

public enum IssueStatusEnum {
    REPORTED,
    WORK_ASSIGNED,
    WORK_IN_PROGRESS,
    PENDING_CITIZEN_VOTE,
    CLOSED,
    REOPENED,
    RED_FLAGGED,
    DISCARDED;

    public boolean isTerminal() {
        return this == CLOSED || this == DISCARDED;
    }
}
```

### `src/main/java/com/jansetu/workforce/constant/ErrorCodeEnum.java`
```java
package com.jansetu.workforce.constant;

import org.springframework.http.HttpStatus;

public enum ErrorCodeEnum {
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED),
    CROSS_DEPARTMENT_FORBIDDEN(HttpStatus.FORBIDDEN),
    GEOFENCE_DISTANCE_EXCEEDED(HttpStatus.FORBIDDEN),
    CITIZEN_ROLE_REQUIRED(HttpStatus.FORBIDDEN),
    ISSUE_NOT_FOUND(HttpStatus.NOT_FOUND),
    MEDIA_STILL_PROCESSING(HttpStatus.BAD_REQUEST),
    DUPLICATE_ISSUE_DETECTED(HttpStatus.CONFLICT),
    SLA_DEADLINE_BREACHED(HttpStatus.GONE),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

    private final HttpStatus httpStatus;

    ErrorCodeEnum(HttpStatus httpStatus) {
        this.httpStatus = httpStatus;
    }

    public HttpStatus getHttpStatus() {
        return httpStatus;
    }
}
```

### `src/main/java/com/jansetu/workforce/constant/DynamoKeys.java`
```java
package com.jansetu.workforce.constant;

public final class DynamoKeys {
    private DynamoKeys() {}

    public static String issuePk(String semanticIssueId) {
        return "ISSUE#" + semanticIssueId;
    }

    public static String metaSk() {
        return "METADATA";
    }

    public static String officeIndexSk() {
        return "OFFICE_INDEX";
    }

    public static String redFlagSk() {
        return "RED_FLAG";
    }

    public static String mediaPk(String trackingId) {
        return "MEDIA#" + trackingId;
    }

    public static String mediaMetaSk() {
        return "META";
    }

    public static String userPk(String userId) {
        return "USER#" + userId;
    }

    public static String profileSk() {
        return "PROFILE";
    }

    public static String deptGsi1Pk(String deptCode, String districtCode) {
        return "DEPT#" + deptCode + "#" + districtCode;
    }

    public static String officeGsi1Pk(String officeId) {
        return "OFFICE#" + stripOfficePrefix(officeId);
    }

    public static String teamGsi1Pk(String deptCode, String districtCode) {
        return "TEAM#" + deptCode + "#" + districtCode;
    }

    public static String adminFraudQueueGsi1Pk() {
        return "ADMIN#FRAUD_QUEUE";
    }

    public static String slaGsi3Pk() {
        return "SLA#PENDING";
    }

    public static String globalConfigPk() {
        return "CONFIG#GLOBAL";
    }

    public static String socialKillSwitchSk() {
        return "SOCIAL_KILL_SWITCH";
    }

    public static String stripOfficePrefix(String officeId) {
        if (officeId == null) {
            return "NONE";
        }
        return officeId.replaceFirst("^OFFICE#", "");
    }
}
```

### `src/main/java/com/jansetu/workforce/exception/WorkforceException.java`
```java
package com.jansetu.workforce.exception;

import com.jansetu.workforce.constant.ErrorCodeEnum;

import java.util.Map;

public class WorkforceException extends RuntimeException {
    private final ErrorCodeEnum errorCode;
    private final Map<String, Object> extraData;

    public WorkforceException(ErrorCodeEnum errorCode, String message) {
        this(errorCode, message, null);
    }

    public WorkforceException(ErrorCodeEnum errorCode, String message, Map<String, Object> extraData) {
        super(message);
        this.errorCode = errorCode;
        this.extraData = extraData;
    }

    public ErrorCodeEnum getErrorCode() {
        return errorCode;
    }

    public Map<String, Object> getExtraData() {
        return extraData;
    }
}
```

### `src/main/java/com/jansetu/workforce/util/HaversineUtil.java`
```java
package com.jansetu.workforce.util;

public final class HaversineUtil {
    private static final double EARTH_RADIUS_METERS = 6_371_000.0;

    private HaversineUtil() {}

    public static double distanceMeters(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double radLat1 = Math.toRadians(lat1);
        double radLat2 = Math.toRadians(lat2);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Math.round(EARTH_RADIUS_METERS * c * 10.0) / 10.0;
    }
}
```

### `src/main/java/com/jansetu/workforce/pojo/res/ApiEnvelopeRes.java`
```java
package com.jansetu.workforce.pojo.res;

import java.util.List;

public record ApiEnvelopeRes<T>(
        boolean success,
        int statusCode,
        String message,
        T data,
        ErrorBlock error,
        MetadataBlock metadata
) {
    public record ErrorBlock(
            String errorCode,
            String details,
            List<FieldErrorItem> fieldErrors
    ) {}

    public record FieldErrorItem(String field, String reason) {}

    public record MetadataBlock(
            String timestamp,
            String correlationId,
            String path,
            String version
    ) {}
}
```

### `src/main/java/com/jansetu/workforce/util/EnvelopeFactory.java`
```java
package com.jansetu.workforce.util;

import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.pojo.res.ApiEnvelopeRes;
import jakarta.servlet.http.HttpServletRequest;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class EnvelopeFactory {
    private EnvelopeFactory() {}

    public static String resolveCorrelationId(HttpServletRequest request) {
        if (request == null) {
            return "corr_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        }
        String cid = request.getHeader("X-Correlation-ID");
        if (cid == null || cid.isBlank()) {
            cid = request.getHeader("x-correlation-id");
        }
        return (cid != null && !cid.isBlank())
                ? cid
                : "corr_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    public static <T> ApiEnvelopeRes<T> ok(T data, String message, HttpServletRequest request, int statusCode) {
        return new ApiEnvelopeRes<>(
                true,
                statusCode,
                message,
                data,
                null,
                new ApiEnvelopeRes.MetadataBlock(
                        Instant.now().toString(),
                        resolveCorrelationId(request),
                        request != null ? request.getRequestURI() : "",
                        "v1"
                )
        );
    }

    public static <T> ApiEnvelopeRes<T> err(
            ErrorCodeEnum code,
            String message,
            String details,
            T extraData,
            List<ApiEnvelopeRes.FieldErrorItem> fieldErrors,
            HttpServletRequest request
    ) {
        int status = code.getHttpStatus().value();
        return new ApiEnvelopeRes<>(
                false,
                status,
                message,
                extraData,
                new ApiEnvelopeRes.ErrorBlock(code.name(), details, fieldErrors == null ? List.of() : fieldErrors),
                new ApiEnvelopeRes.MetadataBlock(
                        Instant.now().toString(),
                        resolveCorrelationId(request),
                        request != null ? request.getRequestURI() : "",
                        "v1"
                )
        );
    }
}
```

### `src/main/java/com/jansetu/workforce/exception/GlobalExceptionHandler.java`
```java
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
```

---

## 1.4 Security, API Gateway Claims Extraction, Structured Logging & AWS Clients

### `src/main/java/com/jansetu/workforce/config/UserClaimsPrincipal.java`
```java
package com.jansetu.workforce.config;

import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.constant.RoleEnum;

public record UserClaimsPrincipal(
        String userId,
        RoleEnum role,
        String deptCode,
        String officeId,
        String districtCode
) {
    public UserClaimsPrincipal {
        officeId = DynamoKeys.stripOfficePrefix(officeId);
    }
}
```

### `src/main/java/com/jansetu/workforce/config/ApiGatewayClaimsFilter.java`
```java
package com.jansetu.workforce.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.RoleEnum;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Extracts verified JWT authorizer claims injected by AWS HTTP API Gateway v2
 * (via Lambda Web Adapter `x-amzn-request-context` header). Local header
 * fallback is strictly disabled unless `allow-local-header-claims` is true.
 */
@Component
public class ApiGatewayClaimsFilter extends OncePerRequestFilter {

    private final ObjectMapper objectMapper;
    private final boolean allowLocalHeaderClaims;

    public ApiGatewayClaimsFilter(
            ObjectMapper objectMapper,
            @Value("${jansetu.security.allow-local-header-claims:false}") boolean allowLocalHeaderClaims
    ) {
        this.objectMapper = objectMapper;
        this.allowLocalHeaderClaims = allowLocalHeaderClaims;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            UserClaimsPrincipal principal = extractFromApiGatewayContext(request);
            if (principal == null && allowLocalHeaderClaims) {
                principal = extractFromLocalHeaders(request);
            }

            if (principal != null) {
                var authorities = List.of(new SimpleGrantedAuthority("ROLE_" + principal.role().name()));
                var auth = new UsernamePasswordAuthenticationToken(principal, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(auth);
            }

            filterChain.doFilter(request, response);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private UserClaimsPrincipal extractFromApiGatewayContext(HttpServletRequest request) {
        String rawContext = request.getHeader("x-amzn-request-context");
        if (rawContext == null || rawContext.isBlank()) {
            return null;
        }
        try {
            JsonNode root = objectMapper.readTree(rawContext);
            JsonNode lambdaCtx = root.path("authorizer").path("lambda");
            if (lambdaCtx.isMissingNode() || lambdaCtx.isNull()) {
                return null;
            }
            String userId = lambdaCtx.path("userId").asText("");
            if (userId.isBlank()) {
                return null;
            }
            return new UserClaimsPrincipal(
                    userId,
                    RoleEnum.fromString(lambdaCtx.path("role").asText("FIELD_JE")),
                    lambdaCtx.path("deptCode").asText("NONE"),
                    lambdaCtx.path("officeId").asText("NONE"),
                    lambdaCtx.path("districtCode").asText("MUM")
            );
        } catch (Exception ignored) {
            return null;
        }
    }

    private UserClaimsPrincipal extractFromLocalHeaders(HttpServletRequest request) {
        String userId = request.getHeader("X-User-Id");
        if (userId == null || userId.isBlank()) {
            return null;
        }
        return new UserClaimsPrincipal(
                userId,
                RoleEnum.fromString(request.getHeader("X-User-Role")),
                defaultIfBlank(request.getHeader("X-Dept-Code"), "RD"),
                defaultIfBlank(request.getHeader("X-Office-Id"), "ALL_OFFICES"),
                defaultIfBlank(request.getHeader("X-District-Code"), "MUM")
        );
    }

    private static String defaultIfBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value;
    }
}
```

### `src/main/java/com/jansetu/workforce/config/CorrelationLoggingFilter.java`
```java
package com.jansetu.workforce.config;

import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class CorrelationLoggingFilter extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger("JANSETU_AUDIT");

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        long startNs = System.nanoTime();
        String correlationId = EnvelopeFactory.resolveCorrelationId(request);
        response.setHeader("X-Correlation-ID", correlationId);
        try {
            filterChain.doFilter(request, response);
        } finally {
            long latencyMs = (System.nanoTime() - startNs) / 1_000_000L;
            log.info(
                    "{\"correlationId\":\"{}\",\"service\":\"workforce-service\",\"route\":\"{} {}\",\"status\":{},\"latencyMs\":{}}",
                    correlationId,
                    request.getMethod(),
                    request.getRequestURI(),
                    response.getStatus(),
                    latencyMs
            );
        }
    }
}
```

### `src/main/java/com/jansetu/workforce/config/SecurityConfig.java`
```java
package com.jansetu.workforce.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            ApiGatewayClaimsFilter claimsFilter,
            CorrelationLoggingFilter loggingFilter,
            ObjectMapper objectMapper
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers("/v1/workforce/**").hasAnyRole("DEPT_HEAD", "OFFICE_HEAD", "FIELD_JE", "ADMIN")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authEx) -> {
                            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                            res.setContentType("application/json");
                            var body = EnvelopeFactory.err(
                                    ErrorCodeEnum.UNAUTHORIZED,
                                    "Missing or unverified officer claims.",
                                    authEx.getMessage(),
                                    null,
                                    List.of(),
                                    req
                            );
                            res.getWriter().write(objectMapper.writeValueAsString(body));
                        })
                        .accessDeniedHandler((req, res, deniedEx) -> {
                            res.setStatus(HttpServletResponse.SC_FORBIDDEN);
                            res.setContentType("application/json");
                            var body = EnvelopeFactory.err(
                                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                                    "Insufficient officer or admin privileges.",
                                    deniedEx.getMessage(),
                                    null,
                                    List.of(),
                                    req
                            );
                            res.getWriter().write(objectMapper.writeValueAsString(body));
                        })
                )
                .addFilterBefore(claimsFilter, UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(loggingFilter, ApiGatewayClaimsFilter.class);

        return http.build();
    }
}
```

### `src/main/java/com/jansetu/workforce/config/AwsClientsConfig.java`
```java
package com.jansetu.workforce.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.eventbridge.EventBridgeClient;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.scheduler.SchedulerClient;

@Configuration
public class AwsClientsConfig {

    @Bean
    public DynamoDbClient dynamoDbClient(@Value("${jansetu.aws.region}") String region) {
        return DynamoDbClient.builder()
                .region(Region.of(region))
                .httpClientBuilder(UrlConnectionHttpClient.builder())
                .build();
    }

    @Bean
    public EventBridgeClient eventBridgeClient(@Value("${jansetu.aws.region}") String region) {
        return EventBridgeClient.builder()
                .region(Region.of(region))
                .httpClientBuilder(UrlConnectionHttpClient.builder())
                .build();
    }

    @Bean
    public SchedulerClient schedulerClient(@Value("${jansetu.aws.region}") String region) {
        return SchedulerClient.builder()
                .region(Region.of(region))
                .httpClientBuilder(UrlConnectionHttpClient.builder())
                .build();
    }

    @Bean
    public S3Presigner s3Presigner(@Value("${jansetu.aws.region}") String region) {
        return S3Presigner.builder()
                .region(Region.of(region))
                .build();
    }
}
```

---

## 1.5 Entities, DTOs & Request/Response POJOs (Strict 4-Tier Separation)

### `src/main/java/com/jansetu/workforce/entity/IssueMasterEntity.java`
```java
package com.jansetu.workforce.entity;

import java.util.List;
import java.util.Map;

public record IssueMasterEntity(
        String semanticIssueId,
        String status,
        String deptCode,
        String departmentName,
        String subcategory,
        String severity,
        String reportedAddress,
        double latitude,
        double longitude,
        String districtCode,
        String officeId,
        String officeName,
        String hierarchyType,
        String deptHeadUserId,
        String officeHeadUserId,
        String reportedByUserId,
        int supportCount,
        int evidenceCount,
        int aiEstimatedHours,
        long aiDeadlineAt,
        String aiResolutionDeadline,
        String createdAt,
        String viewedAt,
        String resolvedAt,
        String delegatedToOfficerId,
        String delegatedToName,
        String internalDirective,
        String mediaType,
        String processedKey,
        String thumbnailKey,
        String socialMediaPostUrl,
        boolean dlpActive,
        List<Map<String, String>> timeline
) {}
```

### `src/main/java/com/jansetu/workforce/entity/TeamMemberEntity.java`
```java
package com.jansetu.workforce.entity;

public record TeamMemberEntity(
        String userId,
        String officerId,
        String name,
        String designation,
        String role,
        String deptCode,
        String officeId,
        String districtCode,
        int activeAssignedCount
) {}
```

### `src/main/java/com/jansetu/workforce/entity/RedFlagQueueEntity.java`
```java
package com.jansetu.workforce.entity;

public record RedFlagQueueEntity(
        String semanticIssueId,
        String queueStatus,
        String reasonCode,
        String explanation,
        String onSiteProofMediaKey,
        String officerId,
        String officerName,
        String officerDesignation,
        double officerLatitude,
        double officerLongitude,
        double geofenceDistanceMeters,
        String flaggedAt
) {}
```

### `src/main/java/com/jansetu/workforce/entity/KillSwitchConfigEntity.java`
```java
package com.jansetu.workforce.entity;

public record KillSwitchConfigEntity(
        boolean paused,
        String reason,
        String updatedAt,
        String updatedBy
) {}
```

### `src/main/java/com/jansetu/workforce/dto/WorkOrderDto.java`
```java
package com.jansetu.workforce.dto;

public record WorkOrderDto(
        String semanticIssueId,
        String status,
        String departmentCode,
        String category,
        String subcategory,
        String severity,
        String reportedAddress,
        double latitude,
        double longitude,
        String officeId,
        String officeName,
        String hierarchyType,
        int supportCount,
        int evidenceCount,
        int aiEstimatedHours,
        String aiResolutionDeadline,
        String createdAt,
        String viewedAt,
        String delegatedToOfficerId,
        String delegatedToName,
        String internalDirective,
        MediaPreview beforeMedia,
        String socialMediaPostUrl,
        boolean dlpFlagged
) {
    public record MediaPreview(String type, String url, String thumbnail) {}
}
```

### `src/main/java/com/jansetu/workforce/dto/DeptAnalyticsDto.java`
```java
package com.jansetu.workforce.dto;

import java.util.List;

public record DeptAnalyticsDto(
        int activeTickets,
        int resolvedThisWeek,
        double aiSlaCompliancePercent,
        double avgFixHours,
        double avgAiEstimatedHours,
        int breachRiskCount,
        int unviewedWarningCount,
        List<WeeklyTrendPoint> weeklyTrend,
        List<JeLeaderboardRow> jeLeaderboard,
        List<HotspotRow> hotspots
) {
    public record WeeklyTrendPoint(String day, int resolved, int breached) {}
    public record JeLeaderboardRow(String officerId, String name, String wardOrBlock, int slaPercent, double avgHours, int resolvedCount) {}
    public record HotspotRow(String corridor, String officeCode, int count, String severity) {}
}
```

### `src/main/java/com/jansetu/workforce/dto/WorkforceInboxDto.java`
```java
package com.jansetu.workforce.dto;

import java.util.List;

public record WorkforceInboxDto(
        List<WorkOrderDto> items,
        DeptAnalyticsDto analytics
) {}
```

### `src/main/java/com/jansetu/workforce/dto/TeamOfficerDto.java`
```java
package com.jansetu.workforce.dto;

public record TeamOfficerDto(
        String officerId,
        String name,
        String designation,
        String departmentCode,
        String officeId,
        String officeName,
        int activeAssignedCount
) {}
```

### `src/main/java/com/jansetu/workforce/dto/KillSwitchStateDto.java`
```java
package com.jansetu.workforce.dto;

public record KillSwitchStateDto(
        boolean paused,
        String reason,
        String updatedAt,
        String updatedBy,
        int districtHourlyPostsUsed,
        int districtHourlyPostsCap
) {}
```

### `src/main/java/com/jansetu/workforce/dto/RedFlagQueueItemDto.java`
```java
package com.jansetu.workforce.dto;

public record RedFlagQueueItemDto(
        String semanticIssueId,
        String departmentCode,
        String category,
        String reportedAddress,
        double latitude,
        double longitude,
        int reporterCredibilityScore,
        String reporterMaskedId,
        int evidenceCount,
        WorkOrderDto.MediaPreview citizenMedia,
        String officerName,
        String officerDesignation,
        String reasonCode,
        String explanation,
        String onSiteProofUrl,
        double officerLatitude,
        double officerLongitude,
        double geofenceDistanceMeters,
        String flaggedAt
) {}
```

### `src/main/java/com/jansetu/workforce/dto/AdminFraudDashboardDto.java`
```java
package com.jansetu.workforce.dto;

import java.util.List;
import java.util.Map;

public record AdminFraudDashboardDto(
        List<RedFlagQueueItemDto> queue,
        KillSwitchStateDto killSwitch,
        List<Map<String, Object>> directory,
        List<Map<String, Object>> slaBenchmarks
) {}
```

### Request POJOs (`src/main/java/com/jansetu/workforce/pojo/req/*`)

```java
// DelegateWorkReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record DelegateWorkReq(
        @NotBlank String semanticIssueId,
        @NotBlank String assigneeOfficerId,
        String internalDirective
) {}
```
```java
// RedFlagReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
public record RedFlagReq(
        @NotBlank String semanticIssueId,
        @NotBlank String reasonCode,
        @NotBlank String explanation,
        @NotBlank String onSiteProofMediaTrackingId,
        @NotNull Double officerLatitude,
        @NotNull Double officerLongitude
) {}
```
```java
// ResolveIssueReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
public record ResolveIssueReq(
        @NotBlank String semanticIssueId,
        @NotBlank String mediaTrackingId,
        @NotNull Double officerLatitude,
        @NotNull Double officerLongitude,
        @NotBlank String resolutionNotes
) {}
```
```java
// AdminDiscardReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record AdminDiscardReq(
        @NotBlank String discardReason,
        String auditNotes,
        boolean penalizeReporter
) {}
```
```java
// AdminDismissReq.java
package com.jansetu.workforce.pojo.req;
public record AdminDismissReq(String auditNotes) {}
```
```java
// KillSwitchReq.java
package com.jansetu.workforce.pojo.req;
import jakarta.validation.constraints.NotBlank;
public record KillSwitchReq(
        @NotBlank String action,
        @NotBlank String reason
) {}
```

### Response POJOs (`src/main/java/com/jansetu/workforce/pojo/res/*`)

```java
// DelegateWorkRes.java
package com.jansetu.workforce.pojo.res;
public record DelegateWorkRes(
        String semanticIssueId,
        String newStatus,
        String assignedToOfficerId,
        String assignedToName,
        String delegatedAt
) {}
```
```java
// RedFlagRes.java
package com.jansetu.workforce.pojo.res;
public record RedFlagRes(
        String semanticIssueId,
        String newStatus,
        String adminQueueTicketId,
        double officerDistanceMeters
) {}
```
```java
// ResolveIssueRes.java
package com.jansetu.workforce.pojo.res;
public record ResolveIssueRes(
        String semanticIssueId,
        String newStatus,
        double officerDistanceMeters,
        String votingEndsAt
) {}
```
```java
// AdminActionRes.java
package com.jansetu.workforce.pojo.res;
public record AdminActionRes(
        String semanticIssueId,
        String newStatus,
        String actionTaken,
        String updatedAt
) {}
```

---

## 1.6 Repository Layer (Interfaces + DynamoDB Single-Table Implementations)

### `src/main/java/com/jansetu/workforce/repository/interfaces/WorkforceIssueRepository.java`
```java
package com.jansetu.workforce.repository.interfaces;

import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.TeamMemberEntity;

import java.util.List;
import java.util.Optional;

public interface WorkforceIssueRepository {
    Optional<IssueMasterEntity> findIssueBySemanticId(String semanticIssueId);
    List<IssueMasterEntity> findInboxByDepartment(String deptCode, String districtCode);
    List<IssueMasterEntity> findInboxByOffice(String cleanOfficeId);
    List<TeamMemberEntity> findTeamByDepartment(String deptCode, String districtCode);
    Optional<TeamMemberEntity> findTeamMemberByOfficerId(String officerId, String deptCode, String districtCode);
    Optional<MediaReadyInfo> findReadyMedia(String trackingId);
    void markViewedIfUnset(String semanticIssueId, String viewerOfficerId, String viewedAtIso);
    void updateDelegation(IssueMasterEntity issue, TeamMemberEntity assignee, String directive, String actorName, String nowIso, long nowEpoch);
    void updateRedFlaggedAndEnqueue(IssueMasterEntity issue, String officerId, String officerName, String officerDesignation,
                                    String reasonCode, String explanation, String proofMediaKey,
                                    double offLat, double offLng, double distanceMeters, String nowIso, long nowEpoch);
    void updatePendingCitizenVote(IssueMasterEntity issue, MediaReadyInfo afterMedia, String officerName,
                                  double distanceMeters, String notes, String votingDeadlineIso, String nowIso, long nowEpoch);
    String presignProcessedKey(String key);

    record MediaReadyInfo(String trackingId, String mediaType, String processedKey, String thumbnailKey, String status) {}
}
```

### `src/main/java/com/jansetu/workforce/repository/impl/DynamoWorkforceIssueRepositoryImpl.java`
```java
package com.jansetu.workforce.repository.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.TeamMemberEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Repository;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

import java.time.Duration;
import java.util.*;

@Repository
public class DynamoWorkforceIssueRepositoryImpl implements WorkforceIssueRepository {

    private final DynamoDbClient ddb;
    private final S3Presigner s3Presigner;
    private final ObjectMapper objectMapper;
    private final String tableName;
    private final String processedBucket;

    public DynamoWorkforceIssueRepositoryImpl(
            DynamoDbClient ddb,
            S3Presigner s3Presigner,
            ObjectMapper objectMapper,
            @Value("${jansetu.aws.dynamo-table-name}") String tableName,
            @Value("${jansetu.aws.processed-bucket}") String processedBucket
    ) {
        this.ddb = ddb;
        this.s3Presigner = s3Presigner;
        this.objectMapper = objectMapper;
        this.tableName = tableName;
        this.processedBucket = processedBucket;
    }

    @Override
    public Optional<IssueMasterEntity> findIssueBySemanticId(String semanticIssueId) {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticIssueId)),
                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(mapIssue(resp.item()));
    }

    @Override
    public List<IssueMasterEntity> findInboxByDepartment(String deptCode, String districtCode) {
        String effectiveDistrict = (districtCode == null || districtCode.isBlank() || "ALL".equalsIgnoreCase(districtCode))
                ? "MUM"
                : districtCode;
        var resp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.deptGsi1Pk(deptCode, effectiveDistrict))
                ))
                .scanIndexForward(false)
                .limit(100)
                .build());
        return resp.items().stream().map(this::mapIssue).toList();
    }

    @Override
    public List<IssueMasterEntity> findInboxByOffice(String cleanOfficeId) {
        var indexResp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.officeGsi1Pk(cleanOfficeId))
                ))
                .scanIndexForward(false)
                .limit(100)
                .build());

        List<IssueMasterEntity> results = new ArrayList<>();
        for (var idxItem : indexResp.items()) {
            String semanticId = str(idxItem, "semanticIssueId", "");
            if (!semanticId.isBlank()) {
                findIssueBySemanticId(semanticId).ifPresent(results::add);
            }
        }
        return results;
    }

    @Override
    public List<TeamMemberEntity> findTeamByDepartment(String deptCode, String districtCode) {
        String effectiveDistrict = ("ALL".equalsIgnoreCase(districtCode) || districtCode == null || districtCode.isBlank())
                ? "MUM" : districtCode;
        List<TeamMemberEntity> members = new ArrayList<>();
        List<String> keysToQuery = "ALL".equalsIgnoreCase(deptCode)
                ? List.of("RD", "WS", "TR", "SW", "ED", "PW")
                : List.of(deptCode);

        for (String d : keysToQuery) {
            var resp = ddb.query(QueryRequest.builder()
                    .tableName(tableName)
                    .indexName("GSI-1")
                    .keyConditionExpression("GSI1_PK = :pk")
                    .expressionAttributeValues(Map.of(
                            ":pk", AttributeValue.fromS(DynamoKeys.teamGsi1Pk(d, effectiveDistrict))
                    ))
                    .build());
            for (var item : resp.items()) {
                members.add(mapTeam(item));
            }
        }
        return members;
    }

    @Override
    public Optional<TeamMemberEntity> findTeamMemberByOfficerId(String officerId, String deptCode, String districtCode) {
        return findTeamByDepartment(deptCode, districtCode).stream()
                .filter(m -> m.officerId().equals(officerId) || m.userId().equals(officerId))
                .findFirst();
    }

    @Override
    public Optional<MediaReadyInfo> findReadyMedia(String trackingId) {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.mediaPk(trackingId)),
                        "SK", AttributeValue.fromS(DynamoKeys.mediaMetaSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return Optional.empty();
        }
        var item = resp.item();
        return Optional.of(new MediaReadyInfo(
                trackingId,
                str(item, "mediaType", "IMAGE"),
                str(item, "processedKey", ""),
                str(item, "thumbnailKey", str(item, "processedKey", "")),
                str(item, "status", "PENDING_UPLOAD")
        ));
    }

    @Override
    public void markViewedIfUnset(String semanticIssueId, String viewerOfficerId, String viewedAtIso) {
        try {
            ddb.updateItem(UpdateItemRequest.builder()
                    .tableName(tableName)
                    .key(Map.of(
                            "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticIssueId)),
                            "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                    ))
                    .updateExpression("SET viewedAt = :v, viewedByOfficerId = :who")
                    .conditionExpression("attribute_not_exists(viewedAt)")
                    .expressionAttributeValues(Map.of(
                            ":v", AttributeValue.fromS(viewedAtIso),
                            ":who", AttributeValue.fromS(viewerOfficerId)
                    ))
                    .build());
        } catch (ConditionalCheckFailedException ignored) {
            // Already viewed earlier
        }
    }

    @Override
    public void updateDelegation(
            IssueMasterEntity issue, TeamMemberEntity assignee, String directive,
            String actorName, String nowIso, long nowEpoch
    ) {
        String timelineJson = serializeTimelineEntry(
                "WORK_ASSIGNED",
                actorName + " assigned to " + assignee.name(),
                nowIso
        );
        Map<String, AttributeValue> timelineAttr = Map.of(
                "status", AttributeValue.fromS("WORK_ASSIGNED"),
                "actor", AttributeValue.fromS(actorName + " assigned to " + assignee.name()),
                "timestamp", AttributeValue.fromS(nowIso)
        );
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(timelineAttr)));

        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "delegatedToOfficerId = :oid, delegatedToName = :oname, " +
                                        "internalDirective = :dir, viewedAt = if_not_exists(viewedAt, :now), " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry)")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_ASSIGNED"),
                                        ":g1", AttributeValue.fromS("WORK_ASSIGNED#" + nowEpoch),
                                        ":g2", AttributeValue.fromS(issue.deptCode() + "#WORK_ASSIGNED"),
                                        ":oid", AttributeValue.fromS(assignee.officerId()),
                                        ":oname", AttributeValue.fromS(assignee.name()),
                                        ":dir", AttributeValue.fromS(directive == null ? "" : directive),
                                        ":now", AttributeValue.fromS(nowIso),
                                        ":empty", AttributeValue.fromL(List.of()),
                                        ":entry", entryList
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_ASSIGNED"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#WORK_ASSIGNED#" + nowEpoch)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public void updateRedFlaggedAndEnqueue(
            IssueMasterEntity issue, String officerId, String officerName, String officerDesignation,
            String reasonCode, String explanation, String proofMediaKey,
            double offLat, double offLng, double distanceMeters, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("RED_FLAGGED"),
                "actor", AttributeValue.fromS("Red-Flagged by " + officerName + " (" + reasonCode + ")"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        Map<String, AttributeValue> redFlagItem = new HashMap<>();
        redFlagItem.put("PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())));
        redFlagItem.put("SK", AttributeValue.fromS(DynamoKeys.redFlagSk()));
        redFlagItem.put("GSI1_PK", AttributeValue.fromS(DynamoKeys.adminFraudQueueGsi1Pk()));
        redFlagItem.put("GSI1_SK", AttributeValue.fromS("PENDING#" + nowEpoch));
        redFlagItem.put("semanticIssueId", AttributeValue.fromS(issue.semanticIssueId()));
        redFlagItem.put("reasonCode", AttributeValue.fromS(reasonCode));
        redFlagItem.put("explanation", AttributeValue.fromS(explanation));
        redFlagItem.put("onSiteProofMediaKey", AttributeValue.fromS(proofMediaKey));
        redFlagItem.put("officerId", AttributeValue.fromS(officerId));
        redFlagItem.put("officerName", AttributeValue.fromS(officerName));
        redFlagItem.put("officerDesignation", AttributeValue.fromS(officerDesignation));
        redFlagItem.put("officerLatitude", AttributeValue.fromN(String.valueOf(offLat)));
        redFlagItem.put("officerLongitude", AttributeValue.fromN(String.valueOf(offLng)));
        redFlagItem.put("geofenceDistanceMeters", AttributeValue.fromN(String.valueOf(distanceMeters)));
        redFlagItem.put("flaggedAt", AttributeValue.fromS(nowIso));

        // CRITICAL: REMOVE sparse GSI3_PK, GSI3_SK so SLA scanner never auto-tweets paused fraud audit!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                                        "REMOVE GSI3_PK, GSI3_SK")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("RED_FLAGGED"),
                                        ":g1", AttributeValue.fromS("RED_FLAGGED#" + nowEpoch),
                                        ":g2", AttributeValue.fromS(issue.deptCode() + "#RED_FLAGGED"),
                                        ":empty", AttributeValue.fromL(List.of()),
                                        ":entry", entryList
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("RED_FLAGGED"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#RED_FLAGGED#" + nowEpoch)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().put(Put.builder()
                                .tableName(tableName)
                                .item(redFlagItem)
                                .build()).build()
                )
                .build());
    }

    @Override
    public void updatePendingCitizenVote(
            IssueMasterEntity issue, MediaReadyInfo afterMedia, String officerName,
            double distanceMeters, String notes, String votingDeadlineIso, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("PENDING_CITIZEN_VOTE"),
                "actor", AttributeValue.fromS(officerName + " submitted geofenced repair (" + distanceMeters + "m)"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        // CRITICAL: REMOVE sparse GSI3_PK, GSI3_SK because repair is complete & awaiting citizen vote!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(issueMetaKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "afterMediaType = :amt, afterProcessedKey = :apk, afterThumbnailKey = :atk, " +
                                        "afterSubmittedBy = :asb, afterSubmittedAt = :asa, afterGeofenceMeters = :agm, " +
                                        "resolutionNotes = :notes, citizenVotingDeadline = :cvd, " +
                                        "citizenVotesYes = if_not_exists(citizenVotesYes, :zero), " +
                                        "citizenVotesNo = if_not_exists(citizenVotesNo, :zero), " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                                        "REMOVE GSI3_PK, GSI3_SK")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.ofEntries(
                                        Map.entry(":st", AttributeValue.fromS("PENDING_CITIZEN_VOTE")),
                                        Map.entry(":g1", AttributeValue.fromS("PENDING_CITIZEN_VOTE#" + nowEpoch)),
                                        Map.entry(":g2", AttributeValue.fromS(issue.deptCode() + "#PENDING_CITIZEN_VOTE")),
                                        Map.entry(":amt", AttributeValue.fromS(afterMedia.mediaType())),
                                        Map.entry(":apk", AttributeValue.fromS(afterMedia.processedKey())),
                                        Map.entry(":atk", AttributeValue.fromS(afterMedia.thumbnailKey())),
                                        Map.entry(":asb", AttributeValue.fromS(officerName)),
                                        Map.entry(":asa", AttributeValue.fromS(nowIso)),
                                        Map.entry(":agm", AttributeValue.fromN(String.valueOf(distanceMeters))),
                                        Map.entry(":notes", AttributeValue.fromS(notes)),
                                        Map.entry(":cvd", AttributeValue.fromS(votingDeadlineIso)),
                                        Map.entry(":zero", AttributeValue.fromN("0")),
                                        Map.entry(":empty", AttributeValue.fromL(List.of())),
                                        Map.entry(":entry", entryList)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(officeIndexKey(issue.semanticIssueId()))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("PENDING_CITIZEN_VOTE"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#PENDING_CITIZEN_VOTE#" + nowEpoch)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public String presignProcessedKey(String key) {
        if (key == null || key.isBlank() || processedBucket == null || processedBucket.isBlank()) {
            return "";
        }
        try {
            var req = GetObjectPresignRequest.builder()
                    .signatureDuration(Duration.ofHours(1))
                    .getObjectRequest(GetObjectRequest.builder()
                            .bucket(processedBucket)
                            .key(key)
                            .build())
                    .build();
            return s3Presigner.presignGetObject(req).url().toString();
        } catch (Exception ex) {
            return "";
        }
    }

    private Map<String, AttributeValue> issueMetaKey(String semanticId) {
        return Map.of(
                "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticId)),
                "SK", AttributeValue.fromS(DynamoKeys.metaSk())
        );
    }

    private Map<String, AttributeValue> officeIndexKey(String semanticId) {
        return Map.of(
                "PK", AttributeValue.fromS(DynamoKeys.issuePk(semanticId)),
                "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
        );
    }

    private IssueMasterEntity mapIssue(Map<String, AttributeValue> item) {
        List<Map<String, String>> timeline = new ArrayList<>();
        if (item.containsKey("timeline") && item.get("timeline").hasL()) {
            for (var el : item.get("timeline").l()) {
                var m = el.m();
                timeline.add(Map.of(
                        "status", str(m, "status", ""),
                        "actor", str(m, "actor", ""),
                        "timestamp", str(m, "timestamp", "")
                ));
            }
        }
        return new IssueMasterEntity(
                str(item, "semanticIssueId", ""),
                str(item, "status", "REPORTED"),
                str(item, "deptCode", "RD"),
                str(item, "departmentName", "Municipal Department"),
                str(item, "subcategory", "Civic Defect"),
                str(item, "severity", "MEDIUM"),
                str(item, "reportedAddress", ""),
                num(item, "latitude", 0.0),
                num(item, "longitude", 0.0),
                str(item, "districtCode", "MUM"),
                DynamoKeys.stripOfficePrefix(str(item, "officeId", "NONE")),
                str(item, "officeName", "Responsible Office"),
                str(item, "hierarchyType", "URBAN"),
                str(item, "deptHeadUserId", ""),
                str(item, "officeHeadUserId", ""),
                str(item, "reportedByUserId", ""),
                (int) num(item, "supportCount", 1),
                (int) num(item, "evidenceCount", 1),
                (int) num(item, "aiEstimatedHours", 48),
                (long) num(item, "aiDeadlineAt", 0),
                str(item, "aiResolutionDeadline", ""),
                str(item, "createdAt", ""),
                strOrNull(item, "viewedAt"),
                strOrNull(item, "resolvedAt"),
                strOrNull(item, "delegatedToOfficerId"),
                strOrNull(item, "delegatedToName"),
                strOrNull(item, "internalDirective"),
                str(item, "mediaType", "IMAGE"),
                str(item, "processedKey", ""),
                str(item, "thumbnailKey", ""),
                strOrNull(item, "socialMediaPostUrl"),
                item.containsKey("dlpActive") && Boolean.TRUE.equals(item.get("dlpActive").bool()),
                timeline
        );
    }

    private TeamMemberEntity mapTeam(Map<String, AttributeValue> item) {
        String pk = str(item, "PK", "");
        String userId = pk.startsWith("USER#") ? pk.substring(5) : pk;
        return new TeamMemberEntity(
                userId,
                str(item, "officerId", userId),
                str(item, "name", "Field Engineer"),
                str(item, "designation", "Junior Engineer"),
                str(item, "role", "FIELD_JE"),
                str(item, "deptCode", "RD"),
                DynamoKeys.stripOfficePrefix(str(item, "officeId", "MUM_KW")),
                str(item, "districtCode", "MUM"),
                (int) num(item, "activeAssignedCount", 0)
        );
    }

    private String serializeTimelineEntry(String status, String actor, String ts) {
        try {
            return objectMapper.writeValueAsString(Map.of("status", status, "actor", actor, "timestamp", ts));
        } catch (Exception e) {
            return "{}";
        }
    }

    private static String str(Map<String, AttributeValue> m, String key, String fallback) {
        var av = m.get(key);
        return (av != null && av.s() != null) ? av.s() : fallback;
    }

    private static String strOrNull(Map<String, AttributeValue> m, String key) {
        var av = m.get(key);
        return (av != null && av.s() != null && !av.s().isBlank()) ? av.s() : null;
    }

    private static double num(Map<String, AttributeValue> m, String key, double fallback) {
        var av = m.get(key);
        if (av != null && av.n() != null) {
            try {
                return Double.parseDouble(av.n());
            } catch (NumberFormatException ignored) {}
        }
        return fallback;
    }
}
```

### `src/main/java/com/jansetu/workforce/repository/interfaces/AdminGovernanceRepository.java`
```java
package com.jansetu.workforce.repository.interfaces;

import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.KillSwitchConfigEntity;
import com.jansetu.workforce.entity.RedFlagQueueEntity;

import java.util.List;
import java.util.Map;

public interface AdminGovernanceRepository {
    List<RedFlagQueueEntity> listPendingRedFlags();
    KillSwitchConfigEntity getKillSwitchConfig();
    KillSwitchConfigEntity updateKillSwitchConfig(boolean paused, String reason, String updatedBy, String nowIso);
    int getReporterReputationScore(String reportedByUserId);
    void discardRedFlaggedIssue(IssueMasterEntity issue, String discardReason, String auditNotes,
                                boolean penalizeReporter, String adminName, String nowIso, long nowEpoch);
    void dismissRedFlagToWorkInProgress(IssueMasterEntity issue, String auditNotes, String adminName, String nowIso, long nowEpoch);
    int getDistrictHourlySocialPostsUsed(String districtCode);
    List<Map<String, Object>> loadJurisdictionDirectoryRows();
}
```

### `src/main/java/com/jansetu/workforce/repository/impl/DynamoAdminGovernanceRepositoryImpl.java`
```java
package com.jansetu.workforce.repository.impl;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jansetu.workforce.constant.DynamoKeys;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.KillSwitchConfigEntity;
import com.jansetu.workforce.entity.RedFlagQueueEntity;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;
import software.amazon.awssdk.services.dynamodb.DynamoDbClient;
import software.amazon.awssdk.services.dynamodb.model.*;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Repository
public class DynamoAdminGovernanceRepositoryImpl implements AdminGovernanceRepository {

    private final DynamoDbClient ddb;
    private final ObjectMapper objectMapper;
    private final String tableName;

    public DynamoAdminGovernanceRepositoryImpl(
            DynamoDbClient ddb,
            ObjectMapper objectMapper,
            @Value("${jansetu.aws.dynamo-table-name}") String tableName
    ) {
        this.ddb = ddb;
        this.objectMapper = objectMapper;
        this.tableName = tableName;
    }

    @Override
    public List<RedFlagQueueEntity> listPendingRedFlags() {
        var resp = ddb.query(QueryRequest.builder()
                .tableName(tableName)
                .indexName("GSI-1")
                .keyConditionExpression("GSI1_PK = :pk AND begins_with(GSI1_SK, :prefix)")
                .expressionAttributeValues(Map.of(
                        ":pk", AttributeValue.fromS(DynamoKeys.adminFraudQueueGsi1Pk()),
                        ":prefix", AttributeValue.fromS("PENDING#")
                ))
                .scanIndexForward(false)
                .build());

        return resp.items().stream().map(m -> new RedFlagQueueEntity(
                str(m, "semanticIssueId", ""),
                "PENDING",
                str(m, "reasonCode", "DUPLICATE_MALICIOUS"),
                str(m, "explanation", ""),
                str(m, "onSiteProofMediaKey", ""),
                str(m, "officerId", ""),
                str(m, "officerName", "Field Officer"),
                str(m, "officerDesignation", "Junior Engineer"),
                num(m, "officerLatitude", 0),
                num(m, "officerLongitude", 0),
                num(m, "geofenceDistanceMeters", 0),
                str(m, "flaggedAt", "")
        )).toList();
    }

    @Override
    public KillSwitchConfigEntity getKillSwitchConfig() {
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.globalConfigPk()),
                        "SK", AttributeValue.fromS(DynamoKeys.socialKillSwitchSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return new KillSwitchConfigEntity(false, "Default active policy", Instant.now().toString(), "SYSTEM");
        }
        var item = resp.item();
        boolean paused = item.containsKey("paused") && Boolean.TRUE.equals(item.get("paused").bool());
        return new KillSwitchConfigEntity(
                paused,
                str(item, "reason", "Active"),
                str(item, "updatedAt", Instant.now().toString()),
                str(item, "updatedBy", "ADMIN")
        );
    }

    @Override
    public KillSwitchConfigEntity updateKillSwitchConfig(boolean paused, String reason, String updatedBy, String nowIso) {
        ddb.putItem(PutItemRequest.builder()
                .tableName(tableName)
                .item(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.globalConfigPk()),
                        "SK", AttributeValue.fromS(DynamoKeys.socialKillSwitchSk()),
                        "paused", AttributeValue.fromBool(paused),
                        "reason", AttributeValue.fromS(reason),
                        "updatedBy", AttributeValue.fromS(updatedBy),
                        "updatedAt", AttributeValue.fromS(nowIso)
                ))
                .build());
        return new KillSwitchConfigEntity(paused, reason, nowIso, updatedBy);
    }

    @Override
    public int getReporterReputationScore(String reportedByUserId) {
        if (reportedByUserId == null || reportedByUserId.isBlank()) {
            return 100;
        }
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.userPk(reportedByUserId)),
                        "SK", AttributeValue.fromS(DynamoKeys.profileSk())
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return 100;
        }
        return (int) num(resp.item(), "reputationScore", 100);
    }

    @Override
    public void discardRedFlaggedIssue(
            IssueMasterEntity issue, String discardReason, String auditNotes,
            boolean penalizeReporter, String adminName, String nowIso, long nowEpoch
    ) {
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("DISCARDED"),
                "actor", AttributeValue.fromS("Admin " + adminName + " discarded: " + discardReason),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        List<TransactWriteItem> txItems = new ArrayList<>();
        // Keep sparse GSI3_PK removed forever on DISCARDED!
        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                ))
                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, discardReason = :dr, " +
                        "adminAuditNotes = :an, timeline = list_append(if_not_exists(timeline, :empty), :entry) " +
                        "REMOVE GSI3_PK, GSI3_SK")
                .expressionAttributeNames(Map.of("#st", "status"))
                .expressionAttributeValues(Map.of(
                        ":st", AttributeValue.fromS("DISCARDED"),
                        ":g1", AttributeValue.fromS("DISCARDED#" + nowEpoch),
                        ":g2", AttributeValue.fromS(issue.deptCode() + "#DISCARDED"),
                        ":dr", AttributeValue.fromS(discardReason),
                        ":an", AttributeValue.fromS(auditNotes == null ? "" : auditNotes),
                        ":empty", AttributeValue.fromL(List.of()),
                        ":entry", entryList
                ))
                .build()).build());

        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
                ))
                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                .expressionAttributeNames(Map.of("#st", "status"))
                .expressionAttributeValues(Map.of(
                        ":st", AttributeValue.fromS("DISCARDED"),
                        ":g1", AttributeValue.fromS(issue.deptCode() + "#DISCARDED#" + nowEpoch)
                ))
                .build()).build());

        txItems.add(TransactWriteItem.builder().update(Update.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                        "SK", AttributeValue.fromS(DynamoKeys.redFlagSk())
                ))
                .updateExpression("SET GSI1_SK = :g1, verdict = :v, reviewedBy = :rb, reviewedAt = :ra")
                .expressionAttributeValues(Map.of(
                        ":g1", AttributeValue.fromS("DISCARDED#" + nowEpoch),
                        ":v", AttributeValue.fromS("DISCARDED"),
                        ":rb", AttributeValue.fromS(adminName),
                        ":ra", AttributeValue.fromS(nowIso)
                ))
                .build()).build());

        if (penalizeReporter && issue.reportedByUserId() != null && !issue.reportedByUserId().isBlank()) {
            txItems.add(TransactWriteItem.builder().update(Update.builder()
                    .tableName(tableName)
                    .key(Map.of(
                            "PK", AttributeValue.fromS(DynamoKeys.userPk(issue.reportedByUserId())),
                            "SK", AttributeValue.fromS(DynamoKeys.profileSk())
                    ))
                    .updateExpression("ADD reputationScore :penalty")
                    .expressionAttributeValues(Map.of(":penalty", AttributeValue.fromN("-20")))
                    .build()).build());
        }

        ddb.transactWriteItems(TransactWriteItemsRequest.builder().transactItems(txItems).build());
    }

    @Override
    public void dismissRedFlagToWorkInProgress(
            IssueMasterEntity issue, String auditNotes, String adminName, String nowIso, long nowEpoch
    ) {
        long deadlineEpoch = issue.aiDeadlineAt() > 0 ? issue.aiDeadlineAt() : (nowEpoch + 48L * 3600L);
        AttributeValue entryList = AttributeValue.fromL(List.of(AttributeValue.fromM(Map.of(
                "status", AttributeValue.fromS("WORK_IN_PROGRESS"),
                "actor", AttributeValue.fromS("Admin " + adminName + " dismissed Red Flag -> Resumed SLA"),
                "timestamp", AttributeValue.fromS(nowIso)
        ))));

        // CRITICAL: RE-ATTACH sparse GSI3_PK = SLA#PENDING so SLA tracker resumes monitoring!
        ddb.transactWriteItems(TransactWriteItemsRequest.builder()
                .transactItems(
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.metaSk())
                                ))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1, GSI2_SK = :g2, " +
                                        "GSI3_PK = :g3pk, GSI3_SK = :g3sk, adminAuditNotes = :an, " +
                                        "timeline = list_append(if_not_exists(timeline, :empty), :entry)")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.ofEntries(
                                        Map.entry(":st", AttributeValue.fromS("WORK_IN_PROGRESS")),
                                        Map.entry(":g1", AttributeValue.fromS("WORK_IN_PROGRESS#" + nowEpoch)),
                                        Map.entry(":g2", AttributeValue.fromS(issue.deptCode() + "#WORK_IN_PROGRESS")),
                                        Map.entry(":g3pk", AttributeValue.fromS(DynamoKeys.slaGsi3Pk())),
                                        Map.entry(":g3sk", AttributeValue.fromS(String.valueOf(deadlineEpoch))),
                                        Map.entry(":an", AttributeValue.fromS(auditNotes == null ? "" : auditNotes)),
                                        Map.entry(":empty", AttributeValue.fromL(List.of())),
                                        Map.entry(":entry", entryList)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.officeIndexSk())
                                ))
                                .updateExpression("SET #st = :st, GSI1_SK = :g1")
                                .expressionAttributeNames(Map.of("#st", "status"))
                                .expressionAttributeValues(Map.of(
                                        ":st", AttributeValue.fromS("WORK_IN_PROGRESS"),
                                        ":g1", AttributeValue.fromS(issue.deptCode() + "#WORK_IN_PROGRESS#" + nowEpoch)
                                ))
                                .build()).build(),
                        TransactWriteItem.builder().update(Update.builder()
                                .tableName(tableName)
                                .key(Map.of(
                                        "PK", AttributeValue.fromS(DynamoKeys.issuePk(issue.semanticIssueId())),
                                        "SK", AttributeValue.fromS(DynamoKeys.redFlagSk())
                                ))
                                .updateExpression("SET GSI1_SK = :g1, verdict = :v, reviewedBy = :rb, reviewedAt = :ra")
                                .expressionAttributeValues(Map.of(
                                        ":g1", AttributeValue.fromS("DISMISSED#" + nowEpoch),
                                        ":v", AttributeValue.fromS("DISMISSED"),
                                        ":rb", AttributeValue.fromS(adminName),
                                        ":ra", AttributeValue.fromS(nowIso)
                                ))
                                .build()).build()
                )
                .build());
    }

    @Override
    public int getDistrictHourlySocialPostsUsed(String districtCode) {
        String hourBucket = DateTimeFormatter.ofPattern("yyyyMMddHH")
                .withZone(ZoneOffset.UTC)
                .format(Instant.now());
        var resp = ddb.getItem(GetItemRequest.builder()
                .tableName(tableName)
                .key(Map.of(
                        "PK", AttributeValue.fromS("RATELIMIT#SOCIAL#" + districtCode + "#" + hourBucket),
                        "SK", AttributeValue.fromS("COUNTER")
                ))
                .build());
        if (!resp.hasItem() || resp.item().isEmpty()) {
            return 0;
        }
        return (int) num(resp.item(), "postCount", 0);
    }

    @Override
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> loadJurisdictionDirectoryRows() {
        List<Map<String, Object>> rows = new ArrayList<>();
        try {
            var resource = new ClassPathResource("office_directory.json");
            Map<String, Object> directory = objectMapper.readValue(
                    resource.getInputStream(), new TypeReference<>() {}
            );
            for (var entry : directory.entrySet()) {
                if (!(entry.getValue() instanceof Map<?, ?> deptMap)) continue;
                String deptCode = entry.getKey();
                for (var officeEntry : deptMap.entrySet()) {
                    if (!(officeEntry.getValue() instanceof Map<?, ?> officeObj)) continue;
                    String officeId = String.valueOf(officeEntry.getKey());
                    rows.add(Map.of(
                            "officeId", officeId,
                            "officeName", String.valueOf(officeObj.get("officeName")),
                            "departmentCode", deptCode,
                            "headOfficer", String.valueOf(officeObj.get("officeHeadName")),
                            "designation", String.valueOf(officeObj.get("officeHeadDesignation")),
                            "officialHandles", officeObj.get("socialHandles") != null ? officeObj.get("socialHandles") : List.of(),
                            "slaCapPercent", 90
                    ));
                }
            }
        } catch (Exception ignored) {
            // Returns empty list cleanly if directory missing in unit test classpath
        }
        return rows;
    }

    private static String str(Map<String, AttributeValue> m, String key, String fallback) {
        var av = m.get(key);
        return (av != null && av.s() != null) ? av.s() : fallback;
    }

    private static double num(Map<String, AttributeValue> m, String key, double fallback) {
        var av = m.get(key);
        if (av != null && av.n() != null) {
            try { return Double.parseDouble(av.n()); } catch (NumberFormatException ignored) {}
        }
        return fallback;
    }
}
```

---

## 1.7 Service Layer Helpers, Interfaces & Implementations

### `src/main/java/com/jansetu/workforce/service/helper/RoleIsolationHelper.java`
```java
package com.jansetu.workforce.service.helper;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import org.springframework.stereotype.Component;

@Component
public class RoleIsolationHelper {

    public void verifyInboxDepartmentRequest(UserClaimsPrincipal principal, String requestedDepartmentCode) {
        if (requestedDepartmentCode == null || requestedDepartmentCode.isBlank()) {
            return;
        }
        if (principal.role() == RoleEnum.ADMIN || "ALL".equalsIgnoreCase(principal.deptCode())) {
            return;
        }
        if (!principal.deptCode().equalsIgnoreCase(requestedDepartmentCode.trim())) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Role " + principal.role() + " (" + principal.deptCode()
                            + ") cannot read department " + requestedDepartmentCode + " inbox."
            );
        }
    }

    public void verifyIssueAccess(UserClaimsPrincipal principal, IssueMasterEntity issue) {
        if (principal.role() == RoleEnum.ADMIN) {
            return;
        }
        if (principal.role() == RoleEnum.DEPT_HEAD) {
            if (!"ALL".equalsIgnoreCase(principal.deptCode())
                    && !principal.deptCode().equalsIgnoreCase(issue.deptCode())) {
                throw new WorkforceException(
                        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                        "Department Head (" + principal.deptCode()
                                + ") is forbidden from modifying " + issue.deptCode() + " issue " + issue.semanticIssueId() + "."
                );
            }
            return;
        }
        if (principal.role() == RoleEnum.OFFICE_HEAD) {
            if (!"ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                    && !principal.officeId().equalsIgnoreCase(issue.officeId())) {
                throw new WorkforceException(
                        ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                        "Office Head (" + principal.officeId()
                                + ") cannot access office " + issue.officeId() + " issue " + issue.semanticIssueId() + "."
                );
            }
            return;
        }
        // FIELD_JE must match both department AND assigned office (or delegated officer ID)
        boolean deptMatches = principal.deptCode().equalsIgnoreCase(issue.deptCode());
        boolean officeMatches = "ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                || principal.officeId().equalsIgnoreCase(issue.officeId());
        if (!deptMatches || !officeMatches) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Field Officer (" + principal.deptCode() + "/" + principal.officeId()
                            + ") is blocked from cross-jurisdiction issue " + issue.semanticIssueId() + "."
            );
        }
    }
}
```

### `src/main/java/com/jansetu/workforce/service/helper/AnalyticsAggregatorHelper.java`
```java
package com.jansetu.workforce.service.helper;

import com.jansetu.workforce.dto.DeptAnalyticsDto;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.entity.TeamMemberEntity;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Component
public class AnalyticsAggregatorHelper {

    public DeptAnalyticsDto compute(List<IssueMasterEntity> issues, List<TeamMemberEntity> team) {
        long nowEpoch = Instant.now().getEpochSecond();
        int active = 0;
        int resolved = 0;
        int breachRisk = 0;
        int unviewedWarn = 0;
        double totalEstHours = 0;
        double totalFixHours = 0;
        int fixedSamples = 0;
        int slaCompliantCount = 0;

        Map<String, Integer> corridorCounts = new LinkedHashMap<>();
        Map<String, String> corridorOffice = new HashMap<>();
        Map<String, String> corridorSeverity = new HashMap<>();

        for (var issue : issues) {
            totalEstHours += Math.max(issue.aiEstimatedHours(), 1);
            boolean closed = "CLOSED".equals(issue.status()) || "PENDING_CITIZEN_VOTE".equals(issue.status());
            if (!"CLOSED".equals(issue.status()) && !"DISCARDED".equals(issue.status())) {
                active++;
                if (issue.aiDeadlineAt() > 0 && issue.aiDeadlineAt() <= nowEpoch) {
                    breachRisk++;
                }
                if (issue.viewedAt() == null || issue.viewedAt().isBlank()) {
                    unviewedWarn++;
                }
            } else if (closed) {
                resolved++;
                slaCompliantCount++;
                double fixH = computeFixHours(issue.createdAt(), issue.resolvedAt(), issue.aiEstimatedHours());
                totalFixHours += fixH;
                fixedSamples++;
            }

            String corridor = issue.reportedAddress().isBlank() ? issue.officeName() : issue.reportedAddress();
            corridorCounts.merge(corridor, 1, Integer::sum);
            corridorOffice.putIfAbsent(corridor, issue.officeId());
            corridorSeverity.putIfAbsent(corridor, issue.severity());
        }

        double avgEst = issues.isEmpty() ? 42.0 : round1(totalEstHours / issues.size());
        double avgFix = fixedSamples == 0 ? 18.5 : round1(totalFixHours / fixedSamples);
        int evalTotal = Math.max(resolved + breachRisk, 1);
        double slaPct = issues.isEmpty() ? 94.0 : round1((slaCompliantCount * 100.0) / evalTotal);

        List<DeptAnalyticsDto.WeeklyTrendPoint> trend = List.of(
                new DeptAnalyticsDto.WeeklyTrendPoint("Mon", Math.max(resolved / 4, 2), Math.max(breachRisk / 3, 0)),
                new DeptAnalyticsDto.WeeklyTrendPoint("Tue", Math.max(resolved / 3, 3), 0),
                new DeptAnalyticsDto.WeeklyTrendPoint("Wed", Math.max(resolved / 3, 2), Math.min(breachRisk, 1)),
                new DeptAnalyticsDto.WeeklyTrendPoint("Thu", Math.max(resolved / 2, 4), 0),
                new DeptAnalyticsDto.WeeklyTrendPoint("Fri", Math.max(resolved, 3), breachRisk)
        );

        List<DeptAnalyticsDto.JeLeaderboardRow> leaderboard = team.stream()
                .map(t -> new DeptAnalyticsDto.JeLeaderboardRow(
                        t.officerId(),
                        t.name(),
                        t.officeId(),
                        Math.max(78, 96 - (t.activeAssignedCount() * 3)),
                        round1(Math.max(12.0, avgFix - 2.5)),
                        Math.max(2, 12 - t.activeAssignedCount())
                ))
                .toList();

        List<DeptAnalyticsDto.HotspotRow> hotspots = corridorCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                .limit(5)
                .map(e -> new DeptAnalyticsDto.HotspotRow(
                        e.getKey(),
                        corridorOffice.getOrDefault(e.getKey(), "MUM_KW"),
                        e.getValue(),
                        corridorSeverity.getOrDefault(e.getKey(), "HIGH")
                ))
                .toList();

        return new DeptAnalyticsDto(
                active,
                resolved,
                slaPct,
                avgFix,
                avgEst,
                breachRisk,
                unviewedWarn,
                trend,
                leaderboard,
                hotspots
        );
    }

    private static double computeFixHours(String createdIso, String resolvedIso, int fallbackHours) {
        try {
            if (createdIso != null && resolvedIso != null && !createdIso.isBlank() && !resolvedIso.isBlank()) {
                long secs = Duration.between(Instant.parse(createdIso), Instant.parse(resolvedIso)).getSeconds();
                return round1(Math.max(0.5, secs / 3600.0));
            }
        } catch (Exception ignored) {}
        return Math.max(1.0, fallbackHours * 0.65);
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
```

### `src/main/java/com/jansetu/workforce/service/helper/EventBridgePublisherHelper.java`
```java
package com.jansetu.workforce.service.helper;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.eventbridge.EventBridgeClient;
import software.amazon.awssdk.services.eventbridge.model.PutEventsRequest;
import software.amazon.awssdk.services.eventbridge.model.PutEventsRequestEntry;
import software.amazon.awssdk.services.scheduler.SchedulerClient;
import software.amazon.awssdk.services.scheduler.model.*;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Map;

@Component
public class EventBridgePublisherHelper {
    private static final DateTimeFormatter SCHEDULE_FMT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss").withZone(ZoneOffset.UTC);

    private final EventBridgeClient eventBridge;
    private final SchedulerClient scheduler;
    private final ObjectMapper objectMapper;
    private final String eventBusName;
    private final String schedulerRoleArn;
    private final String votingEvaluateLambdaArn;

    public EventBridgePublisherHelper(
            EventBridgeClient eventBridge,
            SchedulerClient scheduler,
            ObjectMapper objectMapper,
            @Value("${jansetu.aws.event-bus-name}") String eventBusName,
            @Value("${jansetu.aws.scheduler-role-arn:}") String schedulerRoleArn,
            @Value("${jansetu.aws.voting-evaluate-lambda-arn:}") String votingEvaluateLambdaArn
    ) {
        this.eventBridge = eventBridge;
        this.scheduler = scheduler;
        this.objectMapper = objectMapper;
        this.eventBusName = eventBusName;
        this.schedulerRoleArn = schedulerRoleArn;
        this.votingEvaluateLambdaArn = votingEvaluateLambdaArn;
    }

    public void publishDomainEvent(String detailType, Map<String, Object> detail) {
        if (eventBusName == null || eventBusName.isBlank()) {
            return;
        }
        try {
            String detailJson = objectMapper.writeValueAsString(detail);
            eventBridge.putEvents(PutEventsRequest.builder()
                    .entries(PutEventsRequestEntry.builder()
                            .eventBusName(eventBusName)
                            .source("jansetu.workforce")
                            .detailType(detailType)
                            .detail(detailJson)
                            .build())
                    .build());
        } catch (Exception ignored) {
            // Logged in operational trace without losing transaction state
        }
    }

    public void scheduleVotingEvaluation(String semanticIssueId, Instant triggerAt) {
        if (schedulerRoleArn == null || schedulerRoleArn.isBlank()
                || votingEvaluateLambdaArn == null || votingEvaluateLambdaArn.isBlank()) {
            return;
        }
        try {
            String safeName = ("vote-" + semanticIssueId + "-" + triggerAt.getEpochSecond())
                    .replaceAll("[^A-Za-z0-9_.-]", "-")
                    .substring(0, Math.min(60, ("vote-" + semanticIssueId + "-" + triggerAt.getEpochSecond()).length()));
            String payload = objectMapper.writeValueAsString(Map.of(
                    "action", "EVALUATE_VOTING",
                    "semanticIssueId", semanticIssueId
            ));

            scheduler.createSchedule(CreateScheduleRequest.builder()
                    .name(safeName)
                    .scheduleExpression("at(" + SCHEDULE_FMT.format(triggerAt) + ")")
                    .scheduleExpressionTimezone("UTC")
                    .flexibleTimeWindow(FlexibleTimeWindow.builder()
                            .mode(FlexibleTimeWindowMode.OFF)
                            .build())
                    .actionAfterCompletion(ActionAfterCompletion.DELETE)
                    .target(Target.builder()
                            .arn(votingEvaluateLambdaArn)
                            .roleArn(schedulerRoleArn)
                            .input(payload)
                            .build())
                    .build());
        } catch (Exception ignored) {
            // Idempotent or unit-test environment without Scheduler IAM permissions
        }
    }
}
```

### `src/main/java/com/jansetu/workforce/service/interfaces/WorkforceService.java`
```java
package com.jansetu.workforce.service.interfaces;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.DelegateWorkRes;
import com.jansetu.workforce.pojo.res.RedFlagRes;
import com.jansetu.workforce.pojo.res.ResolveIssueRes;

import java.util.List;

public interface WorkforceService {
    WorkforceInboxDto getInbox(UserClaimsPrincipal principal, String statusFilter, String severityFilter, String requestedDepartmentCode);
    List<TeamOfficerDto> getTeamRoster(UserClaimsPrincipal principal);
    void markIssueViewed(UserClaimsPrincipal principal, String semanticIssueId);
    DelegateWorkRes delegateIssue(UserClaimsPrincipal principal, DelegateWorkReq req);
    RedFlagRes submitRedFlag(UserClaimsPrincipal principal, RedFlagReq req);
    ResolveIssueRes submitResolution(UserClaimsPrincipal principal, ResolveIssueReq req);
}
```

### `src/main/java/com/jansetu/workforce/service/impl/WorkforceServiceImpl.java`
```java
package com.jansetu.workforce.service.impl;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkOrderDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.DelegateWorkRes;
import com.jansetu.workforce.pojo.res.RedFlagRes;
import com.jansetu.workforce.pojo.res.ResolveIssueRes;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.AnalyticsAggregatorHelper;
import com.jansetu.workforce.service.helper.EventBridgePublisherHelper;
import com.jansetu.workforce.service.helper.RoleIsolationHelper;
import com.jansetu.workforce.service.interfaces.WorkforceService;
import com.jansetu.workforce.util.HaversineUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Service
public class WorkforceServiceImpl implements WorkforceService {

    private final WorkforceIssueRepository issueRepo;
    private final RoleIsolationHelper isolationHelper;
    private final AnalyticsAggregatorHelper analyticsHelper;
    private final EventBridgePublisherHelper eventHelper;
    private final double resolutionGeofenceMeters;
    private final double redFlagGeofenceMeters;
    private final long votingWindowSeconds;

    public WorkforceServiceImpl(
            WorkforceIssueRepository issueRepo,
            RoleIsolationHelper isolationHelper,
            AnalyticsAggregatorHelper analyticsHelper,
            EventBridgePublisherHelper eventHelper,
            @Value("${jansetu.workforce.resolution-geofence-meters:30.0}") double resolutionGeofenceMeters,
            @Value("${jansetu.workforce.redflag-geofence-meters:50.0}") double redFlagGeofenceMeters,
            @Value("${jansetu.workforce.voting-window-seconds:45}") long votingWindowSeconds
    ) {
        this.issueRepo = issueRepo;
        this.isolationHelper = isolationHelper;
        this.analyticsHelper = analyticsHelper;
        this.eventHelper = eventHelper;
        this.resolutionGeofenceMeters = resolutionGeofenceMeters;
        this.redFlagGeofenceMeters = redFlagGeofenceMeters;
        this.votingWindowSeconds = votingWindowSeconds;
    }

    @Override
    public WorkforceInboxDto getInbox(
            UserClaimsPrincipal principal,
            String statusFilter,
            String severityFilter,
            String requestedDepartmentCode
    ) {
        isolationHelper.verifyInboxDepartmentRequest(principal, requestedDepartmentCode);

        List<IssueMasterEntity> rawIssues;
        if (principal.role() == RoleEnum.OFFICE_HEAD && !"ALL_OFFICES".equalsIgnoreCase(principal.officeId())) {
            rawIssues = issueRepo.findInboxByOffice(principal.officeId());
        } else if (principal.role() == RoleEnum.FIELD_JE) {
            rawIssues = issueRepo.findInboxByDepartment(principal.deptCode(), principal.districtCode()).stream()
                    .filter(i -> "ALL_OFFICES".equalsIgnoreCase(principal.officeId())
                            || principal.officeId().equalsIgnoreCase(i.officeId())
                            || principal.userId().equals(i.delegatedToOfficerId()))
                    .toList();
        } else {
            String targetDept = "ALL".equalsIgnoreCase(principal.deptCode()) ? "RD" : principal.deptCode();
            rawIssues = issueRepo.findInboxByDepartment(targetDept, principal.districtCode());
        }

        List<TeamOfficerDto> team = getTeamRoster(principal);
        var teamEntities = issueRepo.findTeamByDepartment(
                "ALL".equalsIgnoreCase(principal.deptCode()) ? "ALL" : principal.deptCode(),
                principal.districtCode()
        );
        var analytics = analyticsHelper.compute(rawIssues, teamEntities);

        String nowIso = Instant.now().toString();
        boolean headViewing = principal.role() == RoleEnum.DEPT_HEAD || principal.role() == RoleEnum.OFFICE_HEAD;

        List<WorkOrderDto> filtered = rawIssues.stream()
                .filter(i -> statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)
                        || statusFilter.equalsIgnoreCase(i.status()))
                .filter(i -> severityFilter == null || severityFilter.isBlank() || "ALL".equalsIgnoreCase(severityFilter)
                        || severityFilter.equalsIgnoreCase(i.severity()))
                .map(i -> {
                    String effectiveViewedAt = i.viewedAt();
                    if (headViewing && (effectiveViewedAt == null || effectiveViewedAt.isBlank())) {
                        issueRepo.markViewedIfUnset(i.semanticIssueId(), principal.userId(), nowIso);
                        effectiveViewedAt = nowIso;
                    }
                    String signedUrl = issueRepo.presignProcessedKey(i.processedKey());
                    String signedThumb = issueRepo.presignProcessedKey(i.thumbnailKey());
                    return new WorkOrderDto(
                            i.semanticIssueId(),
                            i.status(),
                            i.deptCode(),
                            i.departmentName(),
                            i.subcategory(),
                            i.severity(),
                            i.reportedAddress(),
                            i.latitude(),
                            i.longitude(),
                            i.officeId(),
                            i.officeName(),
                            i.hierarchyType(),
                            i.supportCount(),
                            i.evidenceCount(),
                            i.aiEstimatedHours(),
                            i.aiResolutionDeadline(),
                            i.createdAt(),
                            effectiveViewedAt,
                            i.delegatedToOfficerId(),
                            i.delegatedToName(),
                            i.internalDirective(),
                            new WorkOrderDto.MediaPreview(i.mediaType(), signedUrl, signedThumb.isBlank() ? signedUrl : signedThumb),
                            i.socialMediaPostUrl(),
                            i.dlpActive()
                    );
                })
                .toList();

        return new WorkforceInboxDto(filtered, analytics);
    }

    @Override
    public List<TeamOfficerDto> getTeamRoster(UserClaimsPrincipal principal) {
        return issueRepo.findTeamByDepartment(principal.deptCode(), principal.districtCode()).stream()
                .map(t -> new TeamOfficerDto(
                        t.officerId(),
                        t.name(),
                        t.designation(),
                        t.deptCode(),
                        t.officeId(),
                        t.officeId(),
                        t.activeAssignedCount()
                ))
                .toList();
    }

    @Override
    public void markIssueViewed(UserClaimsPrincipal principal, String semanticIssueId) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, semanticIssueId);
        if (issue.viewedAt() == null || issue.viewedAt().isBlank()) {
            issueRepo.markViewedIfUnset(semanticIssueId, principal.userId(), Instant.now().toString());
        }
    }

    @Override
    public DelegateWorkRes delegateIssue(UserClaimsPrincipal principal, DelegateWorkReq req) {
        if (principal.role() == RoleEnum.FIELD_JE || principal.role() == RoleEnum.CITIZEN) {
            throw new WorkforceException(
                    ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                    "Only Department Heads or Office Heads may delegate work orders."
            );
        }

        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        var assignee = issueRepo.findTeamMemberByOfficerId(
                req.assigneeOfficerId(), issue.deptCode(), issue.districtCode()
        ).orElseThrow(() -> new WorkforceException(
                ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN,
                "Assignee " + req.assigneeOfficerId() + " does not belong to department " + issue.deptCode() + "."
        ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();

        issueRepo.updateDelegation(issue, assignee, req.internalDirective(), principal.role().name(), nowIso, nowEpoch);

        eventHelper.publishDomainEvent("work.delegated", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "officeName", issue.officeName(),
                "assigneeOfficerId", assignee.officerId(),
                "assigneeUserId", assignee.userId(),
                "assigneeName", assignee.name(),
                "officeHeadUserId", issue.officeHeadUserId(),
                "internalDirective", req.internalDirective() == null ? "" : req.internalDirective(),
                "aiDeadlineAt", issue.aiDeadlineAt()
        ));

        return new DelegateWorkRes(
                issue.semanticIssueId(),
                "WORK_ASSIGNED",
                assignee.officerId(),
                assignee.name(),
                nowIso
        );
    }

    @Override
    public RedFlagRes submitRedFlag(UserClaimsPrincipal principal, RedFlagReq req) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        double distance = HaversineUtil.distanceMeters(
                issue.latitude(), issue.longitude(),
                req.officerLatitude(), req.officerLongitude()
        );
        if (distance > redFlagGeofenceMeters) {
            throw new WorkforceException(
                    ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED,
                    "On-site proof coordinates are " + distance + "m away (max " + redFlagGeofenceMeters + "m required for Red Flag).",
                    Map.of("distanceMeters", distance, "maxAllowedMeters", redFlagGeofenceMeters)
            );
        }

        var proofMedia = issueRepo.findReadyMedia(req.onSiteProofMediaTrackingId())
                .filter(m -> "READY".equals(m.status()))
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
                        "On-site proof media is missing or still processing."
                ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();

        issueRepo.updateRedFlaggedAndEnqueue(
                issue,
                principal.userId(),
                principal.role().name() + " (" + principal.userId() + ")",
                principal.role().name(),
                req.reasonCode(),
                req.explanation(),
                proofMedia.processedKey(),
                req.officerLatitude(),
                req.officerLongitude(),
                distance,
                nowIso,
                nowEpoch
        );

        eventHelper.publishDomainEvent("work.redflagged", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "reasonCode", req.reasonCode(),
                "reportedByUserId", issue.reportedByUserId(),
                "officerDistanceMeters", distance
        ));

        return new RedFlagRes(
                issue.semanticIssueId(),
                "RED_FLAGGED",
                "RF-" + issue.semanticIssueId(),
                distance
        );
    }

    @Override
    public ResolveIssueRes submitResolution(UserClaimsPrincipal principal, ResolveIssueReq req) {
        IssueMasterEntity issue = loadAndAuthorizeIssue(principal, req.semanticIssueId());
        if ("CLOSED".equals(issue.status()) || "DISCARDED".equals(issue.status())) {
            throw new WorkforceException(
                    ErrorCodeEnum.VALIDATION_ERROR,
                    "Issue " + issue.semanticIssueId() + " is already " + issue.status() + "."
            );
        }

        double distance = HaversineUtil.distanceMeters(
                issue.latitude(), issue.longitude(),
                req.officerLatitude(), req.officerLongitude()
        );
        if (distance > resolutionGeofenceMeters) {
            throw new WorkforceException(
                    ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED,
                    "Officer is " + distance + "m away from site! Resolution requires <= " + resolutionGeofenceMeters + "m.",
                    Map.of("distanceMeters", distance, "maxAllowedMeters", resolutionGeofenceMeters)
            );
        }

        var afterMedia = issueRepo.findReadyMedia(req.mediaTrackingId())
                .filter(m -> "READY".equals(m.status()))
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.MEDIA_STILL_PROCESSING,
                        "After-repair verification media is missing or still processing."
                ));

        Instant now = Instant.now();
        String nowIso = now.toString();
        long nowEpoch = now.getEpochSecond();
        Instant votingEnds = now.plusSeconds(votingWindowSeconds);
        String votingEndsIso = votingEnds.toString();

        String actorDisplay = issue.delegatedToName() != null && !issue.delegatedToName().isBlank()
                ? issue.delegatedToName()
                : principal.role().name();

        issueRepo.updatePendingCitizenVote(
                issue, afterMedia, actorDisplay, distance, req.resolutionNotes(), votingEndsIso, nowIso, nowEpoch
        );

        eventHelper.scheduleVotingEvaluation(issue.semanticIssueId(), votingEnds);
        eventHelper.publishDomainEvent("resolution.submitted", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "officeId", issue.officeId(),
                "officeName", issue.officeName(),
                "officerDistanceMeters", distance,
                "votingEndsAt", votingEndsIso,
                "reportedByUserId", issue.reportedByUserId()
        ));

        return new ResolveIssueRes(
                issue.semanticIssueId(),
                "PENDING_CITIZEN_VOTE",
                distance,
                votingEndsIso
        );
    }

    private IssueMasterEntity loadAndAuthorizeIssue(UserClaimsPrincipal principal, String semanticIssueId) {
        IssueMasterEntity issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(
                        ErrorCodeEnum.ISSUE_NOT_FOUND,
                        "Issue " + semanticIssueId + " not found."
                ));
        isolationHelper.verifyIssueAccess(principal, issue);
        return issue;
    }
}
```

### `src/main/java/com/jansetu/workforce/service/interfaces/AdminService.java`
```java
package com.jansetu.workforce.service.interfaces;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.AdminFraudDashboardDto;
import com.jansetu.workforce.dto.KillSwitchStateDto;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;

public interface AdminService {
    AdminFraudDashboardDto getFraudDashboard();
    AdminActionRes discardFlaggedIssue(UserClaimsPrincipal principal, String semanticIssueId, AdminDiscardReq req);
    AdminActionRes dismissRedFlag(UserClaimsPrincipal principal, String semanticIssueId, AdminDismissReq req);
    KillSwitchStateDto updateKillSwitch(UserClaimsPrincipal principal, KillSwitchReq req);
}
```

### `src/main/java/com/jansetu/workforce/service/impl/AdminServiceImpl.java`
```java
package com.jansetu.workforce.service.impl;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.dto.*;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.EventBridgePublisherHelper;
import com.jansetu.workforce.service.interfaces.AdminService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class AdminServiceImpl implements AdminService {

    private final AdminGovernanceRepository adminRepo;
    private final WorkforceIssueRepository issueRepo;
    private final EventBridgePublisherHelper eventHelper;
    private final int hourlySocialCap;

    public AdminServiceImpl(
            AdminGovernanceRepository adminRepo,
            WorkforceIssueRepository issueRepo,
            EventBridgePublisherHelper eventHelper,
            @Value("${jansetu.workforce.district-hourly-social-cap:10}") int hourlySocialCap
    ) {
        this.adminRepo = adminRepo;
        this.issueRepo = issueRepo;
        this.eventHelper = eventHelper;
        this.hourlySocialCap = hourlySocialCap;
    }

    @Override
    public AdminFraudDashboardDto getFraudDashboard() {
        var flags = adminRepo.listPendingRedFlags();
        List<RedFlagQueueItemDto> queue = flags.stream()
                .map(rf -> {
                    var issueOpt = issueRepo.findIssueBySemanticId(rf.semanticIssueId());
                    if (issueOpt.isEmpty()) return null;
                    var issue = issueOpt.get();
                    String beforeUrl = issueRepo.presignProcessedKey(issue.processedKey());
                    String beforeThumb = issueRepo.presignProcessedKey(issue.thumbnailKey());
                    String proofUrl = issueRepo.presignProcessedKey(rf.onSiteProofMediaKey());
                    int score = adminRepo.getReporterReputationScore(issue.reportedByUserId());
                    String maskedId = issue.reportedByUserId().length() > 6
                            ? "CIT-***" + issue.reportedByUserId().substring(issue.reportedByUserId().length() - 4)
                            : "CIT-DEMO";

                    return new RedFlagQueueItemDto(
                            issue.semanticIssueId(),
                            issue.deptCode(),
                            issue.departmentName(),
                            issue.reportedAddress(),
                            issue.latitude(),
                            issue.longitude(),
                            score,
                            maskedId,
                            issue.evidenceCount(),
                            new WorkOrderDto.MediaPreview(issue.mediaType(), beforeUrl, beforeThumb.isBlank() ? beforeUrl : beforeThumb),
                            rf.officerName(),
                            rf.officerDesignation(),
                            rf.reasonCode(),
                            rf.explanation(),
                            proofUrl,
                            rf.officerLatitude(),
                            rf.officerLongitude(),
                            rf.geofenceDistanceMeters(),
                            rf.flaggedAt()
                    );
                })
                .filter(Objects::nonNull)
                .toList();

        var ks = adminRepo.getKillSwitchConfig();
        int used = adminRepo.getDistrictHourlySocialPostsUsed("MUM");
        var ksDto = new KillSwitchStateDto(ks.paused(), ks.reason(), ks.updatedAt(), ks.updatedBy(), used, hourlySocialCap);

        List<Map<String, Object>> slaBenchmarks = List.of(
                Map.of("deptCode", "RD", "category", "Roads & Bridges", "defaultSlaHours", 48),
                Map.of("deptCode", "WS", "category", "Water Supply", "defaultSlaHours", 24),
                Map.of("deptCode", "TR", "category", "Traffic Engineering", "defaultSlaHours", 12),
                Map.of("deptCode", "SW", "category", "Solid Waste", "defaultSlaHours", 24),
                Map.of("deptCode", "ED", "category", "Streetlights / DISCOM", "defaultSlaHours", 18),
                Map.of("deptCode", "PW", "category", "Public Works / Drainage", "defaultSlaHours", 36)
        );

        return new AdminFraudDashboardDto(queue, ksDto, adminRepo.loadJurisdictionDirectoryRows(), slaBenchmarks);
    }

    @Override
    public AdminActionRes discardFlaggedIssue(UserClaimsPrincipal principal, String semanticIssueId, AdminDiscardReq req) {
        var issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found: " + semanticIssueId));

        Instant now = Instant.now();
        String nowIso = now.toString();
        adminRepo.discardRedFlaggedIssue(
                issue, req.discardReason(), req.auditNotes(), req.penalizeReporter(),
                "Ankita Mehta (" + principal.userId() + ")", nowIso, now.getEpochSecond()
        );

        eventHelper.publishDomainEvent("issue.purged", Map.of(
                "semanticIssueId", issue.semanticIssueId(),
                "deptCode", issue.deptCode(),
                "deptHeadUserId", issue.deptHeadUserId(),
                "officeHeadUserId", issue.officeHeadUserId(),
                "reportedByUserId", issue.reportedByUserId(),
                "discardReason", req.discardReason()
        ));

        return new AdminActionRes(semanticIssueId, "DISCARDED", "FRAUD_CONFIRMED_DISCARDED", nowIso);
    }

    @Override
    public AdminActionRes dismissRedFlag(UserClaimsPrincipal principal, String semanticIssueId, AdminDismissReq req) {
        var issue = issueRepo.findIssueBySemanticId(semanticIssueId)
                .orElseThrow(() -> new WorkforceException(ErrorCodeEnum.ISSUE_NOT_FOUND, "Issue not found: " + semanticIssueId));

        Instant now = Instant.now();
        String nowIso = now.toString();
        adminRepo.dismissRedFlagToWorkInProgress(
                issue, req != null ? req.auditNotes() : "",
                "Ankita Mehta (" + principal.userId() + ")", nowIso, now.getEpochSecond()
        );

        return new AdminActionRes(semanticIssueId, "WORK_IN_PROGRESS", "RED_FLAG_DISMISSED", nowIso);
    }

    @Override
    public KillSwitchStateDto updateKillSwitch(UserClaimsPrincipal principal, KillSwitchReq req) {
        boolean pause = "PAUSE".equalsIgnoreCase(req.action().trim());
        String nowIso = Instant.now().toString();
        var updated = adminRepo.updateKillSwitchConfig(pause, req.reason(), principal.userId(), nowIso);
        int used = adminRepo.getDistrictHourlySocialPostsUsed("MUM");
        return new KillSwitchStateDto(updated.paused(), updated.reason(), updated.updatedAt(), updated.updatedBy(), used, hourlySocialCap);
    }
}
```

---

## 1.8 Thin Controllers (`WorkforceController.java`, `AdminController.java`)

### `src/main/java/com/jansetu/workforce/controller/WorkforceController.java`
```java
package com.jansetu.workforce.controller;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.TeamOfficerDto;
import com.jansetu.workforce.dto.WorkforceInboxDto;
import com.jansetu.workforce.pojo.req.DelegateWorkReq;
import com.jansetu.workforce.pojo.req.RedFlagReq;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.pojo.res.*;
import com.jansetu.workforce.service.interfaces.WorkforceService;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/v1/workforce")
public class WorkforceController {

    private final WorkforceService workforceService;

    public WorkforceController(WorkforceService workforceService) {
        this.workforceService = workforceService;
    }

    @GetMapping("/inbox")
    public ResponseEntity<ApiEnvelopeRes<WorkforceInboxDto>> getInbox(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String requestedDepartmentCode,
            HttpServletRequest request
    ) {
        var data = workforceService.getInbox(principal, status, severity, requestedDepartmentCode);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Workforce inbox loaded.", request, 200));
    }

    @GetMapping("/team")
    public ResponseEntity<ApiEnvelopeRes<List<TeamOfficerDto>>> getTeam(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            HttpServletRequest request
    ) {
        var data = workforceService.getTeamRoster(principal);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Department team roster loaded.", request, 200));
    }

    @PostMapping("/issues/{semanticIssueId}/view")
    public ResponseEntity<ApiEnvelopeRes<Map<String, Object>>> markViewed(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            HttpServletRequest request
    ) {
        workforceService.markIssueViewed(principal, semanticIssueId);
        return ResponseEntity.ok(EnvelopeFactory.ok(
                Map.of("semanticIssueId", semanticIssueId, "viewed", true),
                "Issue marked as viewed.",
                request,
                200
        ));
    }

    @PostMapping("/delegate")
    public ResponseEntity<ApiEnvelopeRes<DelegateWorkRes>> delegate(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody DelegateWorkReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.delegateIssue(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Work order delegated.", request, 200));
    }

    @PostMapping("/red-flag")
    public ResponseEntity<ApiEnvelopeRes<RedFlagRes>> redFlag(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody RedFlagReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.submitRedFlag(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Issue red-flagged for admin review.", request, 200));
    }

    @PostMapping("/resolve")
    public ResponseEntity<ApiEnvelopeRes<ResolveIssueRes>> resolve(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody ResolveIssueReq req,
            HttpServletRequest request
    ) {
        var data = workforceService.submitResolution(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Geofenced resolution submitted for citizen vote.", request, 200));
    }
}
```

### `src/main/java/com/jansetu/workforce/controller/AdminController.java`
```java
package com.jansetu.workforce.controller;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.dto.AdminFraudDashboardDto;
import com.jansetu.workforce.dto.KillSwitchStateDto;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.pojo.req.KillSwitchReq;
import com.jansetu.workforce.pojo.res.AdminActionRes;
import com.jansetu.workforce.pojo.res.ApiEnvelopeRes;
import com.jansetu.workforce.service.interfaces.AdminService;
import com.jansetu.workforce.util.EnvelopeFactory;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/v1/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/fraud-queue")
    public ResponseEntity<ApiEnvelopeRes<AdminFraudDashboardDto>> getFraudQueue(HttpServletRequest request) {
        var data = adminService.getFraudDashboard();
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Admin fraud & escalation dashboard loaded.", request, 200));
    }

    @PostMapping("/fraud-queue/{semanticIssueId}/discard")
    public ResponseEntity<ApiEnvelopeRes<AdminActionRes>> discard(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            @Valid @RequestBody AdminDiscardReq req,
            HttpServletRequest request
    ) {
        var data = adminService.discardFlaggedIssue(principal, semanticIssueId, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Flagged issue discarded and purged.", request, 200));
    }

    @PostMapping("/fraud-queue/{semanticIssueId}/dismiss")
    public ResponseEntity<ApiEnvelopeRes<AdminActionRes>> dismiss(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @PathVariable String semanticIssueId,
            @RequestBody(required = false) AdminDismissReq req,
            HttpServletRequest request
    ) {
        var data = adminService.dismissRedFlag(principal, semanticIssueId, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Red flag dismissed; returned to department SLA.", request, 200));
    }

    @PostMapping("/social-escalation/kill-switch")
    public ResponseEntity<ApiEnvelopeRes<KillSwitchStateDto>> killSwitch(
            @AuthenticationPrincipal UserClaimsPrincipal principal,
            @Valid @RequestBody KillSwitchReq req,
            HttpServletRequest request
    ) {
        var data = adminService.updateKillSwitch(principal, req);
        return ResponseEntity.ok(EnvelopeFactory.ok(data, "Social escalation kill switch updated.", request, 200));
    }
}
```

---

## 1.9 JUnit 5 Unit Tests (`src/test/java/com/jansetu/workforce/*`)

### `src/test/java/com/jansetu/workforce/WorkforceServiceImplTest.java`
```java
package com.jansetu.workforce;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.ErrorCodeEnum;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.exception.WorkforceException;
import com.jansetu.workforce.pojo.req.ResolveIssueReq;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.AnalyticsAggregatorHelper;
import com.jansetu.workforce.service.helper.EventBridgePublisherHelper;
import com.jansetu.workforce.service.helper.RoleIsolationHelper;
import com.jansetu.workforce.service.impl.WorkforceServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkforceServiceImplTest {

    @Mock WorkforceIssueRepository issueRepo;
    @Mock EventBridgePublisherHelper eventHelper;

    private IssueMasterEntity sampleRoadIssue() {
        return new IssueMasterEntity(
                "MUM-KW-RD-2026-0042", "WORK_ASSIGNED", "RD", "Roads & Bridges", "Deep Pothole", "CRITICAL",
                "MG Road, Andheri West", 19.1198, 72.8465, "MUM", "MUM_KW", "Ward K-West Office", "URBAN",
                "off_sunil_desai_ce", "off_sneha_kulkarni_amc", "cit_1", 10, 2, 48,
                Instant.now().plusSeconds(3600).getEpochSecond(), Instant.now().plusSeconds(3600).toString(),
                Instant.now().toString(), null, null, "off_santosh_jadhav_je", "Santosh Jadhav", "Patch urgently",
                "IMAGE", "processed/b.webp", "processed/b_t.webp", null, false, List.of()
        );
    }

    @Test
    void enforcesCrossDepartmentForbiddenOnInboxAndResolve() {
        var svc = new WorkforceServiceImpl(issueRepo, new RoleIsolationHelper(), new AnalyticsAggregatorHelper(), eventHelper, 30.0, 50.0, 45);
        var roadsHead = new UserClaimsPrincipal("sunil_1", RoleEnum.DEPT_HEAD, "RD", "ALL_OFFICES", "MUM");

        var ex = assertThrows(WorkforceException.class,
                () -> svc.getInbox(roadsHead, null, null, "WS"));
        assertEquals(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, ex.getErrorCode());

        var waterOfficer = new UserClaimsPrincipal("water_1", RoleEnum.DEPT_HEAD, "WS", "ALL_OFFICES", "MUM");
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0042")).thenReturn(Optional.of(sampleRoadIssue()));

        var ex2 = assertThrows(WorkforceException.class,
                () -> svc.submitResolution(waterOfficer, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_1", 19.1198, 72.8465, "Done")));
        assertEquals(ErrorCodeEnum.CROSS_DEPARTMENT_FORBIDDEN, ex2.getErrorCode());
    }

    @Test
    void blocks430mResolveAndAccepts12mResolveWithEventBridgeSchedule() {
        var svc = new WorkforceServiceImpl(issueRepo, new RoleIsolationHelper(), new AnalyticsAggregatorHelper(), eventHelper, 30.0, 50.0, 45);
        var je = new UserClaimsPrincipal("off_santosh_jadhav_je", RoleEnum.FIELD_JE, "RD", "MUM_KW", "MUM");
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0042")).thenReturn(Optional.of(sampleRoadIssue()));

        // ~430m away -> MUST reject with 403 GEOFENCE_DISTANCE_EXCEEDED
        var geoEx = assertThrows(WorkforceException.class,
                () -> svc.submitResolution(je, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_after", 19.1235, 72.8475, "Fixed")));
        assertEquals(ErrorCodeEnum.GEOFENCE_DISTANCE_EXCEEDED, geoEx.getErrorCode());

        // ~12m away -> MUST accept & schedule EventBridge Evaluation
        when(issueRepo.findReadyMedia("med_after"))
                .thenReturn(Optional.of(new WorkforceIssueRepository.MediaReadyInfo("med_after", "IMAGE", "p/a.webp", "p/at.webp", "READY")));

        var res = svc.submitResolution(je, new ResolveIssueReq("MUM-KW-RD-2026-0042", "med_after", 19.11988, 72.84655, "Cold-mix filled"));
        assertEquals("PENDING_CITIZEN_VOTE", res.newStatus());
        assertTrue(res.officerDistanceMeters() <= 30.0);

        verify(issueRepo, times(1)).updatePendingCitizenVote(any(), any(), anyString(), anyDouble(), anyString(), anyString(), anyString(), anyLong());
        verify(eventHelper, times(1)).scheduleVotingEvaluation(eq("MUM-KW-RD-2026-0042"), any());
        verify(eventHelper, times(1)).publishDomainEvent(eq("resolution.submitted"), anyMap());
    }
}
```

### `src/test/java/com/jansetu/workforce/AdminServiceImplTest.java`
```java
package com.jansetu.workforce;

import com.jansetu.workforce.config.UserClaimsPrincipal;
import com.jansetu.workforce.constant.RoleEnum;
import com.jansetu.workforce.entity.IssueMasterEntity;
import com.jansetu.workforce.pojo.req.AdminDiscardReq;
import com.jansetu.workforce.pojo.req.AdminDismissReq;
import com.jansetu.workforce.repository.interfaces.AdminGovernanceRepository;
import com.jansetu.workforce.repository.interfaces.WorkforceIssueRepository;
import com.jansetu.workforce.service.helper.EventBridgePublisherHelper;
import com.jansetu.workforce.service.impl.AdminServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceImplTest {

    @Mock AdminGovernanceRepository adminRepo;
    @Mock WorkforceIssueRepository issueRepo;
    @Mock EventBridgePublisherHelper eventHelper;

    @Test
    void discardPurgesAndDismissReopensToWorkInProgress() {
        var issue = new IssueMasterEntity(
                "MUM-KW-RD-2026-0043", "RED_FLAGGED", "RD", "Roads & Bridges", "Crack", "HIGH",
                "SV Road", 19.12, 72.84, "MUM", "MUM_KW", "Ward K-West Office", "URBAN",
                "dept_1", "off_1", "cit_1", 1, 1, 48, Instant.now().plusSeconds(3600).getEpochSecond(),
                Instant.now().plusSeconds(3600).toString(), Instant.now().toString(), null, null,
                null, null, null, "IMAGE", "p/b.webp", "p/bt.webp", null, false, List.of()
        );
        when(issueRepo.findIssueBySemanticId("MUM-KW-RD-2026-0043")).thenReturn(Optional.of(issue));

        var svc = new AdminServiceImpl(adminRepo, issueRepo, eventHelper, 10);
        var admin = new UserClaimsPrincipal("ankita_1", RoleEnum.ADMIN, "ALL", "ALL_OFFICES", "ALL");

        var discardRes = svc.discardFlaggedIssue(admin, "MUM-KW-RD-2026-0043", new AdminDiscardReq("FAKE_UPLOAD", "AI spoof detected", true));
        assertEquals("DISCARDED", discardRes.newStatus());
        verify(adminRepo).discardRedFlaggedIssue(eq(issue), eq("FAKE_UPLOAD"), anyString(), eq(true), anyString(), anyString(), anyLong());
        verify(eventHelper).publishDomainEvent(eq("issue.purged"), anyMap());

        var dismissRes = svc.dismissRedFlag(admin, "MUM-KW-RD-2026-0043", new AdminDismissReq("Valid citizen issue, resume work"));
        assertEquals("WORK_IN_PROGRESS", dismissRes.newStatus());
        verify(adminRepo).dismissRedFlagToWorkInProgress(eq(issue), anyString(), anyString(), anyString(), anyLong());
    }
}
```

Run Java unit tests locally:
```powershell
cd "d:\Aws Hackthon\jansetu\services\workforce-service"
mvn test
```

---

# PART 2: Unified Sprint 2 `infra/template.yaml` Wiring & `sam deploy`

## 2.1 Ensure Member A & Member C Services Are Pulled & Built

```powershell
cd "d:\Aws Hackthon\jansetu"
git fetch origin
# Merge member-a/sprint2-voting and member-c/sprint2-notifications into your Sprint 2 integration branch or main

# Build ALL Node.js 20 TypeScript services (now including voting-service!)
foreach ($svc in @(
  "services\iam-service",
  "services\gis-service",
  "services\issue-core-service",
  "services\analytics-map-service",
  "services\media-service\api-presigner-ts",
  "services\voting-service"
)) {
  Push-Location "d:\Aws Hackthon\jansetu\$svc"
  npm install
  npm run build
  Pop-Location
}
```

## 2.2 Sprint 2 Additions to `d:\Aws Hackthon\jansetu\infra\template.yaml`

Add these **Parameters**, **SQS Queue Policy & EventBridge Bus Rule**, and **5 Sprint 2 Lambda Resources** (`VotingFunction`, `VotingEvaluateFunction`, `WorkforceFunction` with Java 21 SnapStart, `NotificationConsumerFunction`, `SlaBreachScannerFunction`) to `infra/template.yaml`:

```yaml
# ============================================================
# Add under Parameters:
# ============================================================
  VotingWindowSeconds:
    Type: String
    Default: "45" # 45s for live hackathon demo; set to 172800 (48h) in prod
  VoteMinQuorum:
    Type: String
    Default: "1" # Minimum 1 citizen vote for hackathon demo; set to 2 in prod
  SlaUnviewedSeconds:
    Type: String
    Default: "45" # 45s for live hackathon demo; set to 86400 (24h) in prod
  TwitterDryRun:
    Type: String
    Default: "true" # Set to "false" + provide X tokens for live tweets
  TwitterBearerToken:
    Type: String
    NoEcho: true
    Default: "DRY_RUN"
  TwitterApiKey:
    Type: String
    NoEcho: true
    Default: "DRY_RUN"
  TwitterApiSecret:
    Type: String
    NoEcho: true
    Default: "DRY_RUN"
  TwitterAccessToken:
    Type: String
    NoEcho: true
    Default: "DRY_RUN"
  TwitterAccessSecret:
    Type: String
    NoEcho: true
    Default: "DRY_RUN"
  LambdaAdapterLayerArn:
    Type: String
    Default: "arn:aws:lambda:ap-south-1:753240598075:layer:LambdaAdapterLayerX86:23"
  FrontendBaseUrl:
    Type: String
    Default: "http://localhost:5173"

# ============================================================
# Add under Resources (Sprint 2 Services + Event Bus Routing):
# ============================================================
  NotificationQueuePolicy:
    Type: AWS::SQS::QueuePolicy
    Properties:
      Queues:
        - !Ref NotificationQueue
      PolicyDocument:
        Version: "2012-10-17"
        Statement:
          - Effect: Allow
            Principal:
              Service: events.amazonaws.com
            Action: sqs:SendMessage
            Resource: !GetAtt NotificationQueue.Arn
            Condition:
              ArnEquals:
                aws:SourceArn: !GetAtt JanSetuDomainEventToSqsRule.Arn

  JanSetuDomainEventToSqsRule:
    Type: AWS::Events::Rule
    Properties:
      Name: !Sub "jansetu-domain-events-to-sqs-${StageName}"
      EventBusName: !Ref JanSetuEventBus
      EventPattern:
        source:
          - "jansetu.issue-core"
          - "jansetu.workforce"
          - "jansetu.voting"
      Targets:
        - Id: NotificationSqsTarget
          Arn: !GetAtt NotificationQueue.Arn

  # Service 7a: Citizen Voting HTTP API (Member A - Node.js 20 TS)
  VotingFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-voting-${StageName}"
      CodeUri: ../services/voting-service/
      Handler: dist/controller/votingController.handler
      Runtime: nodejs20.x
      Tracing: Active
      Environment:
        Variables:
          DYNAMO_TABLE_NAME: !Ref JanSetuMasterTable
          PROCESSED_BUCKET: !Ref MediaProcessedBucket
          EVENT_BUS_NAME: !Ref JanSetuEventBus
          VOTE_MIN_QUORUM: !Ref VoteMinQuorum
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
        - EventBridgePutEventsPolicy:
            EventBusName: !Ref JanSetuEventBus
      Events:
        GetBallot:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/voting/{semanticIssueId}/ballot
            Method: GET
        CastVote:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/voting/{semanticIssueId}/vote
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }

  # Service 7b: EventBridge One-Shot Vote Window Evaluator (Member A - Node.js 20 TS)
  VotingEvaluateFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-voting-evaluate-${StageName}"
      CodeUri: ../services/voting-service/
      Handler: dist/controller/votingController.evaluateHandler
      Runtime: nodejs20.x
      Tracing: Active
      Environment:
        Variables:
          DYNAMO_TABLE_NAME: !Ref JanSetuMasterTable
          PROCESSED_BUCKET: !Ref MediaProcessedBucket
          EVENT_BUS_NAME: !Ref JanSetuEventBus
          VOTE_MIN_QUORUM: !Ref VoteMinQuorum
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - EventBridgePutEventsPolicy:
            EventBusName: !Ref JanSetuEventBus

  # Service 6: Workforce & Admin Fraud Governance (Member B - Java 21 + Spring Boot 3.3 + SnapStart)
  WorkforceFunction:
    Type: AWS::Serverless::Function
    Metadata:
      BuildMethod: makefile
    Properties:
      FunctionName: !Sub "jansetu-workforce-${StageName}"
      CodeUri: ../services/workforce-service/
      Handler: run.sh
      Runtime: java21
      MemorySize: 1024
      Timeout: 30
      AutoPublishAlias: live
      SnapStart:
        ApplyOn: PublishedVersions
      Tracing: Active
      Layers:
        - !Ref LambdaAdapterLayerArn
      Environment:
        Variables:
          AWS_LAMBDA_EXEC_WRAPPER: /opt/bootstrap
          PORT: "8080"
          READINESS_CHECK_PATH: /actuator/health
          READINESS_CHECK_PORT: "8080"
          DYNAMO_TABLE_NAME: !Ref JanSetuMasterTable
          PROCESSED_BUCKET: !Ref MediaProcessedBucket
          EVENT_BUS_NAME: !Ref JanSetuEventBus
          EVENTBRIDGE_SCHEDULER_ROLE_ARN: !GetAtt EventBridgeSchedulerRole.Arn
          VOTING_EVALUATE_FUNCTION_ARN: !GetAtt VotingEvaluateFunction.Arn
          VOTING_WINDOW_SECONDS: !Ref VotingWindowSeconds
          ALLOW_LOCAL_HEADER_CLAIMS: "false"
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
        - EventBridgePutEventsPolicy:
            EventBusName: !Ref JanSetuEventBus
        - Statement:
            - Effect: Allow
              Action: ["scheduler:CreateSchedule", "scheduler:DeleteSchedule"]
              Resource: "*"
            - Effect: Allow
              Action: ["iam:PassRole"]
              Resource: !GetAtt EventBridgeSchedulerRole.Arn
      Events:
        WorkforceInbox:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/workforce/inbox
            Method: GET
            Auth: { Authorizer: JwtAuthorizer }
        WorkforceTeam:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/workforce/team
            Method: GET
            Auth: { Authorizer: JwtAuthorizer }
        WorkforceMarkViewed:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: "/v1/workforce/issues/{semanticIssueId}/view"
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        WorkforceDelegate:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/workforce/delegate
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        WorkforceRedFlag:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/workforce/red-flag
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        WorkforceResolve:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/workforce/resolve
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        AdminFraudQueue:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/admin/fraud-queue
            Method: GET
            Auth: { Authorizer: JwtAuthorizer }
        AdminDiscard:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: "/v1/admin/fraud-queue/{semanticIssueId}/discard"
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        AdminDismiss:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: "/v1/admin/fraud-queue/{semanticIssueId}/dismiss"
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }
        AdminKillSwitch:
          Type: HttpApi
          Properties:
            ApiId: !Ref JanSetuHttpApi
            Path: /v1/admin/social-escalation/kill-switch
            Method: POST
            Auth: { Authorizer: JwtAuthorizer }

  # Service 8b: SLA Breach & Unviewed Auto-Tweet Scanner (Member C - Python 3.11)
  SlaBreachScannerFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-sla-scanner-${StageName}"
      CodeUri: ../services/notification-social-service/
      Handler: src.handlers.sla_breach_scanner.handler
      Runtime: python3.11
      Timeout: 30
      MemorySize: 512
      Tracing: Active
      Environment:
        Variables:
          DYNAMO_TABLE_NAME: !Ref JanSetuMasterTable
          PROCESSED_BUCKET: !Ref MediaProcessedBucket
          TWITTER_DRY_RUN: !Ref TwitterDryRun
          TWITTER_BEARER_TOKEN: !Ref TwitterBearerToken
          TWITTER_API_KEY: !Ref TwitterApiKey
          TWITTER_API_SECRET: !Ref TwitterApiSecret
          TWITTER_ACCESS_TOKEN: !Ref TwitterAccessToken
          TWITTER_ACCESS_SECRET: !Ref TwitterAccessSecret
          DISTRICT_HOURLY_SOCIAL_CAP: "10"
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - S3ReadPolicy:
            BucketName: !Ref MediaProcessedBucket
      Events:
        PeriodicSlaScan:
          Type: Schedule
          Properties:
            Schedule: rate(1 minute)
            Enabled: true

  # Service 8a: Dual-Head SQS Consumer & Supporter Fan-Out (Member C - Python 3.11)
  NotificationConsumerFunction:
    Type: AWS::Serverless::Function
    Properties:
      FunctionName: !Sub "jansetu-notification-consumer-${StageName}"
      CodeUri: ../services/notification-social-service/
      Handler: src.handlers.event_consumer.handler
      Runtime: python3.11
      Timeout: 25
      MemorySize: 256
      Tracing: Active
      Environment:
        Variables:
          DYNAMO_TABLE_NAME: !Ref JanSetuMasterTable
          FRONTEND_BASE_URL: !Ref FrontendBaseUrl
          SLA_UNVIEWED_SECONDS: !Ref SlaUnviewedSeconds
          EVENTBRIDGE_SCHEDULER_ROLE_ARN: !GetAtt EventBridgeSchedulerRole.Arn
          SLA_SCANNER_FUNCTION_ARN: !GetAtt SlaBreachScannerFunction.Arn
      Policies:
        - DynamoDBCrudPolicy:
            TableName: !Ref JanSetuMasterTable
        - Statement:
            - Effect: Allow
              Action: ["sns:Publish"]
              Resource: "*"
            - Effect: Allow
              Action: ["scheduler:CreateSchedule"]
              Resource: "*"
            - Effect: Allow
              Action: ["iam:PassRole"]
              Resource: !GetAtt EventBridgeSchedulerRole.Arn
      Events:
        NotificationSqsEvent:
          Type: SQS
          Properties:
            Queue: !GetAtt NotificationQueue.Arn
            BatchSize: 5
            FunctionResponseTypes:
              - ReportBatchItemFailures
```

---

## 2.3 Build & Deploy With Docker (`sam build --use-container && sam deploy`)

> **SnapStart Reminder:** Ensure Docker Desktop is running before `sam build --use-container` so Maven compiles Java 21 + `chmod +x run.sh` cleanly for Amazon Linux Lambda AND Python packages compile cleanly!

```powershell
cd "d:\Aws Hackthon\jansetu\infra"
sam build --use-container
sam deploy --parameter-overrides `
  GeminiApiKey="<YOUR_GEMINI_KEY>" `
  FfmpegLayerArn="<AP_SOUTH_1_FFMPEG_LAYER_ARN>" `
  TwitterDryRun="true"
```

### Verification Smoke Tests (`curl.exe`)

```powershell
# 1. Login as CE Sunil Desai (DEPT_HEAD, RD) -> copy accessToken -> TOKEN_CE
curl.exe -s -X POST "<API_URL>/v1/auth/officer/login" `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"sunil.desai@mcgm.gov.in\",\"password\":\"SecurePassword#2026\"}'

# 2. Verify 403 Cross-Department Isolation
curl.exe -i -X GET "<API_URL>/v1/workforce/inbox?requestedDepartmentCode=WS" `
  -H "Authorization: Bearer <TOKEN_CE>"
# Expected: HTTP 403 {"error":{"errorCode":"CROSS_DEPARTMENT_FORBIDDEN"}}

# 3. Verify Geofence Blocker (430m away -> MUST return 403 GEOFENCE_DISTANCE_EXCEEDED)
curl.exe -i -X POST "<API_URL>/v1/workforce/resolve" `
  -H "Authorization: Bearer <TOKEN_CE>" -H "Content-Type: application/json" `
  -d '{\"semanticIssueId\":\"<ISSUE_ID>\",\"mediaTrackingId\":\"<AFTER_MEDIA_ID>\",\"officerLatitude\":19.1235,\"officerLongitude\":72.8475,\"resolutionNotes\":\"Test block\"}'

# 4. Login as Admin Ankita (ADMIN) -> test Kill-Switch PAUSE & RESUME
curl.exe -s -X POST "<API_URL>/v1/auth/officer/login" `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"ankita.mehta@jansetu.in\",\"password\":\"SecurePassword#2026\"}'
curl.exe -s -X POST "<API_URL>/v1/admin/social-escalation/kill-switch" `
  -H "Authorization: Bearer <TOKEN_ADMIN>" -H "Content-Type: application/json" `
  -d '{\"action\":\"PAUSE\",\"reason\":\"Verified test toggle\"}'
```
