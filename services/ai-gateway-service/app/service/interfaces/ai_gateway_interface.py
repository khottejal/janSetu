from abc import ABC, abstractmethod
from app.dto.ai_perception_dto import (
    AiAnalyzeRequestDto,
    AiPerceptionResultDto,
    FallbackOfficeDto,
    FallbackOfficeReqDto,
)


class IAiGatewayService(ABC):
    @abstractmethod
    def analyze_civic_media(self, dto: AiAnalyzeRequestDto) -> AiPerceptionResultDto: ...

    @abstractmethod
    def predict_fallback_office(self, dto: FallbackOfficeReqDto) -> FallbackOfficeDto: ...
