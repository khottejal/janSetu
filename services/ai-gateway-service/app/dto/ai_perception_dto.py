from typing import List, Literal, Optional
from pydantic import BaseModel, Field

DeptCode = Literal["RD", "WS", "DS", "EL", "SW", "EN"]
SeverityType = Literal["CRITICAL", "HIGH", "MEDIUM", "LOW"]
ScaleType = Literal["SMALL", "MEDIUM", "LARGE_INFRA"]


class AiAnalyzeRequestDto(BaseModel):
    mediaTrackingId: str
    mediaType: Literal["IMAGE", "VIDEO"] = "IMAGE"
    s3Bucket: str
    keyframeKeys: List[str] = Field(min_length=1)
    citizenDescription: Optional[str] = None
    reverseGeocodedAddress: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    inlineImageBase64: Optional[str] = None


class LlmClassificationSchema(BaseModel):
    departmentCode: DeptCode
    departmentName: str
    subcategory: str
    infrastructureAssetHint: str = Field(
        description=(
            "One of: MUNICIPAL_STREET, NATIONAL_HIGHWAY, STATE_HIGHWAY, RURAL_VILLAGE_ROAD, "
            "DISCOM_HT_GRID, MUNICIPAL_STREETLIGHT, MUNICIPAL_WATER_MAIN, RURAL_WATER_SCHEME, "
            "SEWER_MANHOLE, SOLID_WASTE_DUMP, PUBLIC_ENCROACHMENT"
        )
    )
    predictedOfficeType: str
    aiRoutingReasoning: str
    severity: SeverityType
    visualScale: ScaleType
    confidence: float = Field(ge=0.0, le=1.0)


class AiPerceptionResultDto(LlmClassificationSchema):
    aiEstimatedHours: int
    providerUsed: Literal["BEDROCK_HAIKU", "GEMINI_FLASH", "CACHE"]
    cacheHit: bool
    detectedLabels: List[str] = []


class FallbackOfficeReqDto(BaseModel):
    latitude: float = Field(ge=-90.0, le=90.0)
    longitude: float = Field(ge=-180.0, le=180.0)
    reverseGeocodedAddress: Optional[str] = None
    departmentCode: DeptCode
    departmentName: Optional[str] = None
    infrastructureAssetHint: str = "MUNICIPAL_STREET"
    predictedOfficeType: str = "Municipal Ward Office"


class FallbackOfficeDto(BaseModel):
    territoryMatched: bool = False
    resolutionSource: Literal["AI_GEO_FALLBACK"] = "AI_GEO_FALLBACK"
    hierarchyType: Literal["URBAN", "RURAL"]
    stateCode: str
    districtCode: str
    districtName: str
    officeId: str
    officeCode: str
    officeName: str
    departmentCode: DeptCode
    departmentName: str
    manualReviewRequired: bool = False
    uncertaintyReason: Optional[str] = None
