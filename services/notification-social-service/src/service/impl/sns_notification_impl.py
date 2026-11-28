import os
import time
from typing import Any, Callable

import boto3

from src.repository.interfaces.escalation_repo import IEscalationRepository
from src.service.helper.scheduler_helper import EventBridgeSchedulerHelper
from src.service.interfaces.notification_service import INotificationService


class SnsNotificationServiceImpl(INotificationService):
    def __init__(
        self,
        repo: IEscalationRepository,
        scheduler: EventBridgeSchedulerHelper,
        sns_client: Any = None,
    ) -> None:
        self.repo = repo
        self.scheduler = scheduler
        self.sns = sns_client or boto3.client("sns", region_name=os.getenv("AWS_REGION", "ap-south-1"))
        self.frontend_base_url = os.getenv("FRONTEND_BASE_URL", "http://localhost:5173").rstrip("/")
        self.unviewed_seconds = int(os.getenv("SLA_UNVIEWED_SECONDS", "45"))
        self._dispatch: dict[str, Callable[[dict[str, Any]], dict[str, Any]]] = {
            "issue.reported": self._on_issue_reported,
            "work.delegated": self._on_work_delegated,
            "work.redflagged": self._on_work_redflagged,
            "resolution.submitted": self._on_resolution_submitted,
            "vote.concluded": self._on_vote_concluded,
            "issue.purged": self._on_issue_purged,
        }

    def handle_domain_event(self, detail_type: str, detail: dict[str, Any]) -> dict[str, Any]:
        handler_fn = self._dispatch.get(detail_type)
        if not handler_fn:
            return {"handled": False, "detailType": detail_type}
        return handler_fn(detail)

    def _on_issue_reported(self, detail: dict[str, Any]) -> dict[str, Any]:
        """Strictly notify ONLY Department Head + Responsible Office Head (zero JE spam)."""
        semantic_id = str(detail.get("semanticIssueId", ""))
        dept_head = str(detail.get("deptHeadUserId", ""))
        office_head = str(detail.get("officeHeadUserId", ""))
        office_name = str(detail.get("officeName", "Assigned Office"))
        address = str(detail.get("reportedAddress", ""))
        ai_deadline_at = int(detail.get("aiDeadlineAt", int(time.time()) + 48 * 3600))

        unique_heads = list(dict.fromkeys(uid for uid in (dept_head, office_head) if uid))
        notified: list[str] = []
        for head_uid in unique_heads[:2]:
            self.repo.save_in_app_notification(
                user_id=head_uid,
                title=f"New Civic Issue Assigned: {semantic_id}",
                body=f"Routed to {office_name} ({address}). View & delegate within SLA window.",
                event_type="ISSUE_REPORTED_HEAD_ALERT",
                semantic_issue_id=semantic_id,
                action_url=f"/officer?issue={semantic_id}",
            )
            self._send_optional_sms(head_uid, f"JanSetu Alert: {semantic_id} routed to {office_name}. Login to assign.")
            notified.append(head_uid)

        # Schedule 24h (45s demo) unviewed watchdog + AI SLA deadline check
        self.scheduler.schedule_one_shot(
            "unviewed",
            semantic_id,
            int(time.time()) + self.unviewed_seconds,
            {"triggerType": "CHECK_UNVIEWED", "semanticIssueId": semantic_id},
        )
        self.scheduler.schedule_one_shot(
            "sla",
            semantic_id,
            ai_deadline_at,
            {"triggerType": "CHECK_AI_DEADLINE", "semanticIssueId": semantic_id},
        )
        return {"handled": True, "targetsNotified": notified, "schedulesCreated": 2}

    def _on_work_delegated(self, detail: dict[str, Any]) -> dict[str, Any]:
        semantic_id = str(detail.get("semanticIssueId", ""))
        je_uid = str(detail.get("assigneeUserId", "") or detail.get("assigneeOfficerId", ""))
        directive = str(detail.get("internalDirective", "") or "Complete site repair within SLA.")
        if je_uid:
            self.repo.save_in_app_notification(
                user_id=je_uid,
                title=f"Work Order Assigned: {semantic_id}",
                body=f"Directive: {directive}",
                event_type="WORK_DELEGATED",
                semantic_issue_id=semantic_id,
                action_url=f"/officer?issue={semantic_id}",
            )
        return {"handled": True, "targetsNotified": [je_uid] if je_uid else []}

    def _on_work_redflagged(self, detail: dict[str, Any]) -> dict[str, Any]:
        semantic_id = str(detail.get("semanticIssueId", ""))
        reason_code = str(detail.get("reasonCode", "RED_FLAGGED"))
        reporter_uid = str(detail.get("reportedByUserId", ""))
        notified: list[str] = []

        for admin in self.repo.get_admin_targets():
            self.repo.save_in_app_notification(
                user_id=admin.user_id,
                title=f"Fraud Queue Audit Required: {semantic_id}",
                body=f"Flagged by field officer ({reason_code}). Review on-site proof.",
                event_type="ADMIN_RED_FLAG",
                semantic_issue_id=semantic_id,
                action_url="/admin",
            )
            notified.append(admin.user_id)

        if reporter_uid:
            self.repo.save_in_app_notification(
                user_id=reporter_uid,
                title=f"Issue Under Verification Audit: {semantic_id}",
                body=f"An officer flagged your submission ({reason_code}). Platform Admin is reviewing evidence.",
                event_type="CITIZEN_AUDIT_NOTICE",
                semantic_issue_id=semantic_id,
                action_url=f"/issues/{semantic_id}",
            )
            notified.append(reporter_uid)

        return {"handled": True, "targetsNotified": notified}

    def _on_resolution_submitted(self, detail: dict[str, Any]) -> dict[str, Any]:
        semantic_id = str(detail.get("semanticIssueId", ""))
        vote_url = f"{self.frontend_base_url}/vote/{semantic_id}"
        supporters = self.repo.list_supporter_user_ids(semantic_id)
        reporter_uid = str(detail.get("reportedByUserId", ""))
        all_voters = list(dict.fromkeys(supporters + ([reporter_uid] if reporter_uid else [])))

        for uid in all_voters:
            self.repo.save_in_app_notification(
                user_id=uid,
                title=f"Repair Completed — Verify {semantic_id}!",
                body="Compare Before/After proof & cast your 1-tap YES/STILL BROKEN vote now.",
                event_type="VOTING_OPEN",
                semantic_issue_id=semantic_id,
                action_url=f"/vote/{semantic_id}",
            )
            self._send_optional_sms(uid, f"JanSetu Repair Update ({semantic_id}): Tap to verify Before/After proof -> {vote_url}")

        return {"handled": True, "supportersNotified": len(all_voters)}

    def _on_vote_concluded(self, detail: dict[str, Any]) -> dict[str, Any]:
        semantic_id = str(detail.get("semanticIssueId", ""))
        outcome = str(detail.get("outcome", "CLOSED"))
        supporters = self.repo.list_supporter_user_ids(semantic_id)
        heads = [str(detail.get("deptHeadUserId", "")), str(detail.get("officeHeadUserId", ""))]

        if outcome == "CLOSED":
            for uid in list(dict.fromkeys(supporters + [h for h in heads if h])):
                self.repo.save_in_app_notification(
                    user_id=uid,
                    title=f"Issue Verified & Closed: {semantic_id}",
                    body="Community verification passed (>50% approval). Pin removed from public map.",
                    event_type="ISSUE_CLOSED",
                    semantic_issue_id=semantic_id,
                    action_url=f"/issues/{semantic_id}",
                )
            return {"handled": True, "outcome": "CLOSED", "targetsNotified": len(supporters)}

        # REOPENED: alert heads immediately and schedule new AI SLA timer!
        next_deadline = int(detail.get("nextDeadlineEpoch", int(time.time()) + 48 * 3600))
        for uid in list(dict.fromkeys([h for h in heads if h])):
            self.repo.save_in_app_notification(
                user_id=uid,
                title=f"URGENT REOPENED: Citizens Rejected Repair ({semantic_id})",
                body="Majority voted STILL_BROKEN. Issue reopened & escalated to high priority.",
                event_type="ISSUE_REOPENED",
                semantic_issue_id=semantic_id,
                action_url=f"/officer?issue={semantic_id}",
            )
        self.scheduler.schedule_one_shot(
            "sla-reopen",
            semantic_id,
            next_deadline,
            {"triggerType": "CHECK_AI_DEADLINE", "semanticIssueId": semantic_id},
        )
        return {"handled": True, "outcome": "REOPENED", "targetsNotified": len(heads)}

    def _on_issue_purged(self, detail: dict[str, Any]) -> dict[str, Any]:
        semantic_id = str(detail.get("semanticIssueId", ""))
        reason = str(detail.get("discardReason", "DISCARDED"))
        targets = [
            str(detail.get("deptHeadUserId", "")),
            str(detail.get("officeHeadUserId", "")),
            str(detail.get("reportedByUserId", "")),
        ]
        for uid in list(dict.fromkeys(t for t in targets if t)):
            self.repo.save_in_app_notification(
                user_id=uid,
                title=f"Issue Purged by Admin Audit: {semantic_id}",
                body=f"Verdict: {reason}. Issue permanently removed from active map.",
                event_type="ISSUE_DISCARDED",
                semantic_issue_id=semantic_id,
                action_url=f"/issues/{semantic_id}",
            )
        return {"handled": True, "outcome": "DISCARDED"}

    def _send_optional_sms(self, user_id: str, message: str) -> None:
        target = self.repo.get_user_target(user_id)
        if not target or not target.phone or not target.phone.startswith("+"):
            return
        try:
            self.sns.publish(PhoneNumber=target.phone, Message=message[:160])
        except Exception:
            # Sandbox SNS failures never fail SQS processing into DLQ
            pass
