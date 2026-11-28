import time
from typing import Any

from src.client.twitter_client import TwitterSocialClient
from src.repository.impl.dynamo_escalation_repo import DynamoEscalationRepoImpl
from src.service.impl.social_escalator_impl import SocialEscalationServiceImpl
from src.shared_contracts.logger import get_correlation_id, log_structured

_SERVICE = SocialEscalationServiceImpl(DynamoEscalationRepoImpl(), TwitterSocialClient())


def handler(event: dict[str, Any], _context: Any = None, service: SocialEscalationServiceImpl = _SERVICE) -> dict[str, Any]:
    started_ms = int(time.time() * 1000)
    cid = get_correlation_id()
    trigger_type = event.get("triggerType")
    semantic_id = event.get("semanticIssueId")

    # 1. One-shot EventBridge Scheduler timer invocation
    if trigger_type in ("CHECK_UNVIEWED", "CHECK_AI_DEADLINE") and semantic_id:
        reason = "UNVIEWED_24H" if trigger_type == "CHECK_UNVIEWED" else "SLA_BREACHED"
        result = service.evaluate_and_escalate(str(semantic_id), reason)
        log_structured(
            correlation_id=cid,
            service="sla-breach-scanner",
            route=f"scheduler/{trigger_type}",
            status=200,
            latency_ms=int(time.time() * 1000) - started_ms,
            semantic_issue_id=str(semantic_id),
            extra={"posted": result.posted, "skippedReason": result.skipped_reason, "postUrl": result.post_url},
        )
        return {"mode": trigger_type, "posted": result.posted, "skippedReason": result.skipped_reason, "postUrl": result.post_url}

    # 2. Periodic EventBridge GSI-3 sparse sweep
    summary = service.run_periodic_sla_sweep()
    log_structured(
        correlation_id=cid,
        service="sla-breach-scanner",
        route="cron/sla-sweep",
        status=200,
        latency_ms=int(time.time() * 1000) - started_ms,
        extra=summary,
    )
    return {"mode": "PERIODIC_SWEEP", **summary}
