# JanSetu — Member C Detailed Sprint 2 Implementation Guide & Complete Codebase

> **Owner:** **Member C** — *Service 8: Targeted Dual-Head Notifications, Supporter Voting Fan-Out & Tier-4 Social Escalation (`notification-social-service`)*  
> **Git Branch:** `member-c/sprint2-notifications`  
> **Owned Folders:** `services/notification-social-service/`  
> **Locked Stack Policy:** Strictly follow [GEMINI.md](file:///d:/Aws%20Hackthon/GEMINI.md) — **Python 3.11 + `boto3` + `tweepy` (X API v2) + `requests` + `aws-xray-sdk`**, 3-Layer Pattern (`Handlers -> Service (ABC Interface + Impl + Helper) -> Repository (ABC Interface + Impl) -> HTTP Clients`), DynamoDB Single-Table, CloudWatch Structured JSON Logs.  
> **SAM Rule:** Push your Python code + `requirements.txt` + copied `data/office_directory.json` cleanly to Git; **Member B** wires & deploys `NotificationConsumerFunction` and `SlaBreachScannerFunction` inside `infra/template.yaml`.

---

## 0. Setup Checklist Before Coding (5 Minutes)

1. Pull latest `main` and create your Sprint 2 branch:
   ```powershell
   git checkout -b member-c/sprint2-notifications
   ```
2. Copy the frozen `office_directory.json` (used for official municipal/NHAI/MP/MLA handle lookup in Tier-4 tweets) into your service `data/` folder:
   ```powershell
   New-Item -ItemType Directory -Force -Path "services\notification-social-service\data" | Out-Null
   Copy-Item "infra\seed-data\office_directory.json" "services\notification-social-service\data\office_directory.json"
   ```
3. Verify `services\notification-social-service\src\shared_contracts\` exists (`dynamo_keys.py`, `envelope.py`, `error_codes.py`, `logger.py`, `__init__.py`).
4. **Core Sprint 2 Functional Rules You Enforce:**
   * **Dual-Head Intake Isolation:** On `issue.reported`, notify **ONLY** `deptHeadUserId` and `officeHeadUserId` (NEVER spam JEs at intake).
   * **Scheduled Timers:** Create one-shot EventBridge Schedules (`UNVIEWED` at `now + SLA_UNVIEWED_SECONDS` and `AI_DEADLINE` at `aiDeadlineAt`).
   * **Tier-4 Auto-Tweet Safety Gates:** Before posting any public tweet, enforce ALL 6 gates in order:
     1. Issue still pending (`REPORTED` / `WORK_ASSIGNED` / `WORK_IN_PROGRESS` / `REOPENED`), and if trigger is `CHECK_UNVIEWED`, `viewedAt` must STILL be absent.
     2. Check `PK=CONFIG#GLOBAL, SK=SOCIAL_KILL_SWITCH`; if `paused == True`, abort safely.
     3. Conditional DynamoDB lock `attribute_not_exists(socialTrigger_<reason>)` (zero duplicate tweets!).
     4. Atomic district hourly cap (`<= 10 posts / hour / district`).
     5. Fetch processed `.webp`/`.jpg` thumbnail from `PROCESSED_BUCKET` + lookup official handles from `office_directory.json`.
     6. Post via `tweepy` (or `DRY_RUN=true` mock URL when X API tokens are omitted) and persist `SK=SOCIAL#<ts>` audit item + `socialMediaPostUrl` on `SK=METADATA`.

---

## 1. Exact Folder Structure

```text
services/notification-social-service/
├── requirements.txt
├── data/
│   └── office_directory.json                      # Copied from infra/seed-data/
├── src/
│   ├── __init__.py
│   ├── shared_contracts/                          # Synced from shared/contracts_py/
│   ├── entity/
│   │   ├── __init__.py
│   │   └── models.py
│   ├── repository/
│   │   ├── __init__.py
│   │   ├── interfaces/
│   │   │   ├── __init__.py
│   │   │   └── escalation_repo.py
│   │   └── impl/
│   │       ├── __init__.py
│   │       └── dynamo_escalation_repo.py
│   ├── http/
│   │   ├── __init__.py
│   │   ├── twitter_client.py
│   │   └── facebook_client.py
│   ├── service/
│   │   ├── __init__.py
│   │   ├── helper/
│   │   │   ├── __init__.py
│   │   │   ├── template_builder.py
│   │   └── scheduler_helper.py
│   │   ├── interfaces/
│   │   │   ├── __init__.py
│   │   │   ├── notification_service.py
│   │   │   └── social_escalation_service.py
│   │   └── impl/
│   │       ├── __init__.py
│   │       ├── sns_notification_impl.py
│   │       └── social_escalator_impl.py
│   └── handlers/
│       ├── __init__.py
│       ├── event_consumer.py
│       └── sla_breach_scanner.py
└── tests/
    └── test_notifications.py
```
