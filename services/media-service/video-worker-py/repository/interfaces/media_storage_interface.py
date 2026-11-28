from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional


class IMediaStorageRepo(ABC):
    @abstractmethod
    def get_media_meta(self, tracking_id: str) -> Optional[Dict[str, Any]]: ...

    @abstractmethod
    def download_raw(self, raw_bucket: str, raw_key: str, dest_path: str) -> None: ...

    @abstractmethod
    def upload_processed(self, local_path: str, dest_key: str, content_type: str) -> str: ...

    @abstractmethod
    def mark_processing(self, tracking_id: str) -> bool: ...

    @abstractmethod
    def mark_ready(
        self,
        tracking_id: str,
        processed_key: str,
        thumbnail_key: str,
        keyframe_keys: List[str],
    ) -> None: ...

    @abstractmethod
    def mark_failed(self, tracking_id: str, error_message: str) -> None: ...

    @abstractmethod
    def publish_media_ready(
        self, tracking_id: str, media_type: str, keyframe_keys: List[str]
    ) -> None: ...
