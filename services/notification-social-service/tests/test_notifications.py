from src.entity.models import EscalationIssueState, NotificationTarget
from src.handlers.event_consumer import handler as sqs_handler
from src.handlers.sla_breach_scanner import handler as scanner_handler
from src.client.twitter_client import TwitterSocialClient
from src.repository.interfaces.escalation_repo import IEscalationRepository
from src.service.helper.scheduler_helper import EventBridgeSchedulerHelper
from src.service.impl.sns_notification_impl import SnsNotificationServiceImpl
from src.service.impl.social_escalator_impl import SocialEscalationServiceImpl


class MockScheduler(EventBridgeSchedulerHelper):
    def __init__(self):
        self.scheduled = []

    def schedule_one_shot(self, schedule_prefix, semantic_issue_id, trigger_epoch, payload):
        self.scheduled.append((schedule_prefix, semantic_issue_id, trigger_epoch, payload))


class MockSns:
    def __init__(self):
        self.sent = []

    def publish(self, **kwargs):
        self.sent.append(kwargs)


class MockEscalationRepo(IEscalationRepository):
    def __init__(self):
        self.saved_notifications = []
        self.paused = False
        self.locks = set()
        self.post_audits = []
        self.district_count = 0
        self.issue = EscalationIssueState(
            semantic_issue_id="MUM-KW-RD-2026-0042",
            status="REPORTED",
            dept_code="RD",
            department_name="Roads & Bridges",
            district_code="MUM",
            office_id="MUM_KW",
            office_name="Ward K-West Municipal Office",
            reported_address="MG Road, Andheri West",
            support_count=14,
            ai_estimated_hours=48,
            ai_deadline_at=1000,
            viewed_at="",
            processed_key="p/b.webp",
            thumbnail_key="p/bt.webp",
            dept_head_user_id="off_sunil_desai_ce",
            office_head_user_id="off_sneha_kulkarni_amc",
            reported_by_user_id="cit_1",
            social_handles=["@mybmc", "@mybmcWardKW"],
        )

    def get_user_target(self, user_id):
        return NotificationTarget(user_id=user_id, role="OFFICER", name=user_id)

    def get_admin_targets(self):
        return [NotificationTarget(user_id="off_ankita_mehta_admin", role="ADMIN", name="Ankita Mehta")]

    def save_in_app_notification(self, user_id, title, body, event_type, semantic_issue_id, action_url=""):
        self.saved_notifications.append((user_id, event_type, semantic_issue_id, action_url))

    def list_supporter_user_ids(self, semantic_issue_id):
        return ["cit_1", "cit_2"]

    def get_issue_state(self, semantic_issue_id):
        return self.issue if self.issue.semantic_issue_id == semantic_issue_id else None

    def query_breached_sla_issues(self, now_epoch):
        return [self.issue.semantic_issue_id]

    def query_unviewed_candidates(self, cutoff_epoch):
        return [self.issue.semantic_issue_id]

    def is_social_kill_switch_paused(self):
        return self.paused

    def acquire_social_trigger_lock(self, semantic_issue_id, trigger_reason):
        key = f"{semantic_issue_id}:{trigger_reason}"
        if key in self.locks:
            return False
        self.locks.add(key)
        return True

    def increment_district_hourly_social_cap(self, district_code, cap):
        self.district_count += 1
        return self.district_count <= cap

    def record_social_post_audit(self, semantic_issue_id, trigger_reason, post_url, caption, platform, dry_run):
        self.post_audits.append((semantic_issue_id, trigger_reason, post_url, dry_run))

    def download_media_bytes(self, key):
        return b"fake-jpeg-bytes", "pothole.jpg"

    def get_official_handles(self, dept_code, office_id):
        return ["@mybmc", "@mybmcWardKW"]


def test_dual_head_intake_and_scheduler_timers():
    repo = MockEscalationRepo()
    scheduler = MockScheduler()
    svc = SnsNotificationServiceImpl(repo, scheduler, MockSns())

    res = sqs_handler(
        {
            "detail-type": "issue.reported",
            "detail": {
                "semanticIssueId": "MUM-KW-RD-2026-0042",
                "officeName": "Ward K-West Municipal Office",
                "deptHeadUserId": "off_sunil_desai_ce",
                "officeHeadUserId": "off_sneha_kulkarni_amc",
                "aiDeadlineAt": 1999999999,
            },
        },
        service=svc,
    )
    assert res["processed"] == 1
    assert res["batchItemFailures"] == []
    # Strictly 2 head notifications, zero JE spam
    assert [n[0] for n in repo.saved_notifications] == ["off_sunil_desai_ce", "off_sneha_kulkarni_amc"]
    # Exactly 2 EventBridge one-shot schedules (UNVIEWED + SLA)
    assert len(scheduler.scheduled) == 2


def test_kill_switch_blocks_and_idempotent_lock_prevents_duplicate_tweets():
    repo = MockEscalationRepo()
    repo.paused = True
    twitter = TwitterSocialClient()
    svc = SocialEscalationServiceImpl(repo, twitter)

    paused_res = scanner_handler(
        {"triggerType": "CHECK_UNVIEWED", "semanticIssueId": "MUM-KW-RD-2026-0042"},
        service=svc,
    )
    assert paused_res["posted"] is False
    assert paused_res["skippedReason"] == "SOCIAL_PAUSED_BY_KILL_SWITCH"

    repo.paused = False
    first = scanner_handler({"triggerType": "CHECK_UNVIEWED", "semanticIssueId": "MUM-KW-RD-2026-0042"}, service=svc)
    assert first["posted"] is True
    assert "x.com/JanSetuWatch/status/dry_" in first["postUrl"]

    # Second identical trigger MUST be blocked by idempotent conditional lock
    second = scanner_handler({"triggerType": "CHECK_UNVIEWED", "semanticIssueId": "MUM-KW-RD-2026-0042"}, service=svc)
    assert second["posted"] is False
    assert second["skippedReason"] == "ALREADY_ESCALATED_OR_LOCKED"
