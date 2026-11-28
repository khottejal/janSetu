from abc import ABC, abstractmethod
from typing import Any, Dict, List


class IVideoProcessor(ABC):
    @abstractmethod
    def process_raw_object(self, raw_bucket: str, raw_s3_key: str) -> Dict[str, Any]: ...

    @abstractmethod
    def extract_keyframes(
        self, local_mp4_path: str, output_dir: str, max_frames: int = 5
    ) -> List[str]: ...
