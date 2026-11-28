from abc import ABC, abstractmethod
from typing import Any


class INotificationService(ABC):
    @abstractmethod
    def handle_domain_event(self, detail_type: str, detail: dict[str, Any]) -> dict[str, Any]:
        pass
