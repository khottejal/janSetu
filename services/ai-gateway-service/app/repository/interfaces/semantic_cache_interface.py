from abc import ABC, abstractmethod
from typing import Any, Dict, Optional


class ISemanticCacheRepo(ABC):
    @abstractmethod
    def lookup_by_phash(self, phash: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def put_cache_entry(
        self, phash: str, entry: Dict[str, Any], ttl_seconds: int = 86400
    ) -> None: ...
