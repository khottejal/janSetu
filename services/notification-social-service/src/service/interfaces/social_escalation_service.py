from abc import ABC, abstractmethod
from src.entity.models import SocialPostResult


class ISocialEscalationService(ABC):
    @abstractmethod
    def evaluate_and_escalate(self, semantic_issue_id: str, trigger_reason: str) -> SocialPostResult:
        pass

    @abstractmethod
    def run_periodic_sla_sweep(self) -> dict[str, int]:
        pass
