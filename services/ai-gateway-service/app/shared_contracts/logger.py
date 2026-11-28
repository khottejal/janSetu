from datetime import datetime, timezone
import json
from typing import Any, Dict, Mapping, Optional
import uuid


def get_correlation_id(headers: Optional[Mapping[str, Optional[str]]] = None) -> str:
    """Extracts X-Correlation-ID from headers or generates a unique correlation ID."""
    if headers:
        for key in ("x-correlation-id", "X-Correlation-ID"):
            value = headers.get(key)
            if value:
                return value
    return f"corr-{uuid.uuid4()}"


def log_structured(
    correlation_id: str,
    service: str,
    route: str,
    status: int,
    latency_ms: int,
    semantic_issue_id: Optional[str] = None,
    extra: Optional[Dict[str, Any]] = None,
) -> None:
    """Emits a single-line JSON structured log entry compatible with CloudWatch Logs."""
    payload: Dict[str, Any] = {
        "correlationId": correlation_id,
        "service": service,
        "route": route,
        "status": status,
        "latencyMs": latency_ms,
        "ts": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }
    if semantic_issue_id:
        payload["semanticIssueId"] = semantic_issue_id
    if extra:
        payload["extra"] = extra
    print(json.dumps(payload))
