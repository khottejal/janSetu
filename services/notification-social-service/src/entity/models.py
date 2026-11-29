from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class NotificationTarget:
    user_id: str
    role: str
    name: str
    email: str = ""
    phone: str = ""


@dataclass(frozen=True)
class EscalationIssueState:
    semantic_issue_id: str
    status: str
    dept_code: str
    department_name: str
    district_code: str
    office_id: str
    office_name: str
    reported_address: str
    support_count: int
    ai_estimated_hours: int
    ai_deadline_at: int
    viewed_at: str
    processed_key: str
    thumbnail_key: str
    dept_head_user_id: str
    office_head_user_id: str
    reported_by_user_id: str
    social_handles: list[str] = field(default_factory=list)


@dataclass(frozen=True)
class SocialPostResult:
    posted: bool
    skipped_reason: str
    post_url: str = ""
    platform: str = "TWITTER_X"
    dry_run: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)
