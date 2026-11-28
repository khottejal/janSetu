# JanSetu — Sprint 2 (Pipeline 2 + Early Voting) Detailed Team Execution Playbook

> **Context & Why Sprint 2 Starts Now:** Member A has completed Sprint 1 (`services/analytics-map-service` compiled & passing 4/4 tests; full UI already built at `D:\jansetu\apps\jansetu-web` including Sprint 2/3 screens `OfficerPortalPage`, `AdminFraudQueuePage`, `VotePage`, `DeptAnalytics`). Because all frontend screens already exist at `D:\jansetu`, **Member A will pull Service 7 (`voting-service`) forward into Sprint 2** so Member B's `POST /v1/workforce/resolve` EventBridge timer has a real target Lambda immediately!
> **Locked Stack Policy:** Strictly [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md) ($0.00/mo AWS Free Tier Serverless).  
> **AWS Ownership Policy (Sprint 2 & Future Sprints):** **ONLY Member B (AWS Lead)** handles AWS infrastructure, `infra/template.yaml`, `infra/seed_aws.py`, `sam deploy`, AWS Amplify hosting, and CloudWatch/X-Ray checks. **Members A & C NEVER run AWS deployments or touch AWS infra.**  
> **Prerequisites:** All teammates must finish **Sprint 1's 5 End-to-End Checkpoints** before merging Sprint 2 to `main` and testing Pipeline 2 live on AWS.

---

## 1. Sprint 2 Ownership & Strategic Work Split (Zero Idle Time!)

| Member | Sprint 2 Git Branch | What You Build in Sprint 2 | Key Cross-Team Alignment Spot-Checks |
| :--- | :--- | :--- | :--- |
| **Member A** | `member-a/sprint2-voting` | **1. Service 7 (`services/voting-service`)** — Node.js 20 TS + DynamoDB conditional 1-citizen-1-vote + EventBridge evaluation (`>50%` `CLOSED` vs `<=50%` `REOPENED` + sparse `GSI-3` reset).<br>**2. Verify & wire `D:\jansetu\apps\jansetu-web`** `.env.local` once Member B's API deploys. | Returns exact `BallotDetails` & `VoteCastResponse` shapes already expected by `VotePage.tsx` and `DualApprovalPlayer.tsx` in `D:\jansetu`! |
| **Member B** | `member-b/sprint2-workforce-java` | **1. Pre-Sprint-2 Fixes (15 mins)** on `iam-service` / `issue-core-service` / `seed_aws.py` to match `D:\jansetu`.<br>**2. Service 6 (`services/workforce-service`)** — **Java 21 + Spring Boot 3.3 + AWS Lambda Web Adapter + SnapStart + Spring Security** (`/inbox`, `/team`, `/delegate`, `/red-flag`, `/resolve` $\le 30\text{m}$ geofence, `/admin/*`).<br>**3. Wire Sprint 2 (`workforce`, `voting`, `notification`) in `infra/template.yaml` & `sam deploy`.** | **`inbox`** returns `{ items, analytics }` (incl. Recharts series & JE leaderboard); **`admin/fraud-queue`** returns `{ queue, killSwitch, directory, slaBenchmarks }`; **`/resolve`** schedules EventBridge timer targeting `voting-service`! |
| **Member C** | `member-c/sprint2-notifications` | **Service 8 (`services/notification-social-service`)** — Python 3.11 Lambda: SQS `NotificationQueue` consumer (Dual-Head intake alerts + 1-tap voter deep links + schedule 24h & AI SLA timers) + `sla_breach_scanner.py` (Kill-Switch, 10/hr district cap, idempotent tweet lock, `tweepy` X API v2 + `DRY_RUN` mode). | Consumes `issue.reported`, `work.delegated`, `work.redflagged`, `resolution.submitted`, `vote.concluded`, `issue.purged` emitted by Member B & Member A! |

---

## 2. Three Frontend Compatibility Alignment Fixes (Must Apply Before Integration)

When auditing Member A's completed UI at `D:\jansetu\apps\jansetu-web`, **3 small backend alignment items** were discovered so we never need to rewrite the frontend UI:

1. **`iam-service` Bearer Token (`accessToken` + DynamoDB Profile Lookup):** `D:\jansetu` sends `Authorization: Bearer <accessToken>`. Member B's `authorizerHandler` MUST accept Cognito `access` tokens (or `id` fallback) and load `role`, `deptCode`, clean `officeId`, `districtCode` from DynamoDB `PK=USER#<sub>, SK=PROFILE`.
2. **`issue-core-service` `409` Duplicate Payload Field:** `LiveCaptureModal.tsx` reads `parsed.data.duplicateCandidate` (not `existingIssue`) on `409`. Member B includes BOTH `duplicateCandidate` and `existingIssue` in `409` error `data`.
3. **Demo Seed Credentials Alignment (`infra/seed_aws.py`):** Include `ankita.mehta@jansetu.in` (alongside `.gov.in`), set demo officer password `SecurePassword#2026` (or document exact demo logins), and match `AuthModal.tsx` default demo OTP `482910` (or keep `demoOtpHint` dynamic).

---

## 3. Parallel Build Timeline (Sprint 2 Execution Sequence)

```text
HOUR 0–6 (PARALLEL)                        HOUR 6–10 (UNIFIED SAM DEPLOY)         HOUR 10–14 (E2E CHECKPOINTS)
──────────────────────                     ──────────────────────────────         ──────────────────────────────
Member A: services/voting-service/         Member B wires:                        All 3 test:
Member B: iam/core patches + workforce     - WorkforceFunction (Java SnapStart)   1. Dual-Head intake SQS/SNS
          Java 21 + Spring Boot 3.3        - VotingFunction (Node 20 TS)          2. 403 Cross-Dept Isolation
Member C: notification-social-service      - NotificationConsumer + SlaScanner    3. <=30m Geofence + EventBridge Vote
          (SQS consumer + Tweepy scanner)  into infra/template.yaml & deploys!    4. Red Flag -> Admin Discard/Dismiss
                                                                                  5. Unviewed/SLA Auto-Tweet + Kill Switch
```

---

## 4. Mandatory Sprint 2 End-to-End Integration Checkpoints

Do **NOT** declare Sprint 2 complete until all **6 live AWS integration checks** pass cleanly:

| Check # | Scenario Tested on Live AWS + `D:\jansetu` Frontend | Expected Pass Condition |
| :---: | :--- | :--- |
| **1** | **Dual-Target Intake Alerts:** Create a new issue via Member A's UI. | `NotificationConsumerFunction` logs **2 targeted notifications ONLY** (`deptHeadUserId` + `officeHeadUserId`), zero to field JEs, and creates 2 EventBridge one-shot schedules (`UNVIEWED` + `AI_DEADLINE`). |
| **2** | **Strict Dept/Office Isolation (`403`):** Sign in as CE Sunil (`DEPT_HEAD`, `RD`) in `/officer` and click **"Verify 403 Isolation"**. | Returns **`403 CROSS_DEPARTMENT_FORBIDDEN`** from Java `workforce-service`; Roads Head never sees `WS` tickets; Ward K-West AMC sees `OFFICE#MUM_KW` across depts via `OFFICE_INDEX`. |
| **3** | **24h `viewedAt` Cancellation & JE Delegation:** Open ticket in `/officer`, select `JE Santosh Jadhav` from `/team`, tap Assign. | `METADATA` updates `viewedAt` + `status=WORK_ASSIGNED`, `OFFICE_INDEX` syncs `GSI1_SK=RD#WORK_ASSIGNED#...`, and JE receives `work.delegated` alert. |
| **4** | **30m Geofence Blocker & Pass + Voting Transition:** Click **Simulate Office (430m)** -> Resolve (expect `403`); click **Simulate On-Site (12m)** -> capture live proof -> Resolve. | 430m rejected with **`403 GEOFENCE_DISTANCE_EXCEEDED`**; 12m succeeds (`PENDING_CITIZEN_VOTE`), **removes `GSI3_PK` (`SLA#PENDING`)**, triggers supporter alerts, and schedules EventBridge `VotingEvaluateFunction`. |
| **5** | **Democratic Citizen Voting (`>50%` vs `<=50%`):** Open `/vote/{id}`, cast `YES_FIXED` as Citizen (verify Officer gets `403 CITIZEN_ROLE_REQUIRED`, repeat vote gets `409 DUPLICATE_VOTE_BLOCKED`). Wait 45s demo timer! | At `t + 45s`, `evaluateVotingOutcome` marks **`CLOSED`** and pin vanishes from map! Test a second ballot with `STILL_BROKEN` -> marks **`REOPENED`**, re-attaches sparse **`GSI3_PK=SLA#PENDING`**, pin flashes red! |
| **6** | **Red Flag Fraud Queue + Auto-Tweet Kill-Switch:** Officer raises Red Flag -> Admin tests `Discard` (pin purged as `DISCARDED`) & `Dismiss` (`WORK_IN_PROGRESS`); toggle Kill-Switch (`PAUSE`) -> test `sla_breach_scanner` skips tweet; set `RESUME` -> verifies tweet + X-Ray trace! | All state transitions match `DynamoDB` (`METADATA` + `OFFICE_INDEX` + sparse `GSI-3`), **NotificationDLQ = 0 messages**. |

---

## 5. Individual Member-Wise Guides

Hand each teammate their complete Sprint 2 playbook containing **every source file, `pom.xml` / `package.json` / `requirements.txt`, SAM wiring, and local tests**:

* **Member A:** [jansetu_member_a_sprint2_guide.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_member_a_sprint2_guide.md)
* **Member B:** [jansetu_member_b_sprint2_guide.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_member_b_sprint2_guide.md)
* **Member C:** [jansetu_member_c_sprint2_guide.md](file:///C:/Users/sourabh/.gemini/antigravity/brain/b3cb070e-4995-46ea-a1a0-aecc9ad77d60/jansetu_member_c_sprint2_guide.md)
