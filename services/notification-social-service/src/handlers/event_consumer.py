import json
import time
from typing import Any

from src.repository.impl.dynamo_escalation_repo import DynamoEscalationRepoImpl
from src.service.helper.scheduler_helper import EventBridgeSchedulerHelper
from src.service.impl.sns_notification_impl import SnsNotificationServiceImpl
from src.shared_contracts.logger import get_correlation_id, log_structured

_SERVICE = SnsNotificationServiceImpl(DynamoEscalationRepoImpl(), EventBridgeSchedulerHelper())


def handler(event: dict[str, Any], _context: Any = None, service: SnsNotificationServiceImpl = _SERVICE) -> dict[str, Any]:
    started_ms = int(time.time() * 1000)
    failures: list[dict[str, str]] = []
    processed = 0

    records = event.get("Records", [])
    if not records and "detail-type" in event:
        # Direct local EventBridge test invocation support
        records = [{"messageId": "direct-test", "body": json.dumps(event)}]

    for rec in records:
        msg_id = rec.get("messageId", "unknown")
        cid = get_correlation_id(rec.get("messageAttributes"))
        try:
            body = json.loads(rec.get("body", "{}"))
            detail_type = body.get("detail-type") or body.get("detailType") or ""
            detail = body.get("detail") if isinstance(body.get("detail"), dict) else body
            result = service.handle_domain_event(detail_type, detail)
            log_structured(
                correlation_id=cid,
                service="notification-social-service",
                route=f"sqs/{detail_type}",
                status=200,
                latency_ms=int(time.time() * 1000) - started_ms,
                semantic_issue_id=str(detail.get("semanticIssueId", "")),
                extra=result,
            )
            processed += 1
        except Exception as exc:
            log_structured(
                correlation_id=cid,
                service="notification-social-service",
                route="sqs/error",
                status=500,
                latency_ms=int(time.time() * 1000) - started_ms,
                extra={"error": str(exc), "messageId": msg_id},
            )
            failures.append({"itemIdentifier": msg_id})

    return {"batchItemFailures": failures, "processed": processed}
