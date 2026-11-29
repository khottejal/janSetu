from abc import ABC, abstractmethod
from typing import Optional
from src.entity.models import EscalationIssueState, NotificationTarget


class IEscalationRepository(ABC):
    @abstractmethod
    def get_user_target(self, user_id: str) -> Optional[NotificationTarget]:
        pass

    @abstractmethod
    def get_admin_targets(self) -> list[NotificationTarget]:
        pass

    @abstractmethod
    def save_in_app_notification(
        self, user_id: str, title: str, body: str, event_type: str, semantic_issue_id: str, action_url: str = ""
    ) -> None:
        pass

    @abstractmethod
    def list_supporter_user_ids(self, semantic_issue_id: str) -> list[str]:
        pass

    @abstractmethod
    def get_issue_state(self, semantic_issue_id: str) -> Optional[EscalationIssueState]:
        pass

    @abstractmethod
    def query_breached_sla_issues(self, now_epoch: int) -> list[str]:
        pass

    @abstractmethod
    def query_unviewed_candidates(self, cutoff_epoch: int) -> list[str]:
        pass

    @abstractmethod
    def is_social_kill_switch_paused(self) -> bool:
        pass

    @abstractmethod
    def acquire_social_trigger_lock(self, semantic_issue_id: str, trigger_reason: str) -> bool:
        pass

    @abstractmethod
    def increment_district_hourly_social_cap(self, district_code: str, cap: int) -> bool:
        pass

    @abstractmethod
    def record_social_post_audit(
        self, semantic_issue_id: str, trigger_reason: str, post_url: str, caption: str, platform: str, dry_run: bool
    ) -> None:
        pass

    @abstractmethod
    def download_media_bytes(self, key: str) -> Optional[tuple[bytes, str]]:
        pass

    @abstractmethod
    def get_official_handles(self, dept_code: str, office_id: str) -> list[str]:
        pass
