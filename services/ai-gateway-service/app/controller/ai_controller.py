import time
from fastapi import APIRouter, Request
from app.pojo.req.ai_analyze_req import AiAnalyzeReq, AiFallbackOfficeReq
from app.service.helper.guardrails_helper import GuardrailRejectionError
from app.service.impl.ai_gateway_impl import AiGatewayServiceImpl
from app.service.interfaces.ai_gateway_interface import IAiGatewayService
from app.shared_contracts.envelope import fastapi_error_response, ok_envelope
from app.shared_contracts.error_codes import ErrorCodeEnum
from app.shared_contracts.logger import get_correlation_id, log_structured

router = APIRouter(prefix="/internal/v1/ai", tags=["ai-gateway"])
_ai_service: IAiGatewayService | None = None


def get_ai_service() -> IAiGatewayService:
    global _ai_service
    if _ai_service is None:
        _ai_service = AiGatewayServiceImpl()
    return _ai_service


@router.post("/analyze")
def analyze_media(req: AiAnalyzeReq, request: Request):
    started = int(time.time() * 1000)
    correlation_id = get_correlation_id(dict(request.headers))
    path = str(request.url.path)

    try:
        result = get_ai_service().analyze_civic_media(req)
        log_structured(
            correlation_id=correlation_id,
            service="ai-gateway-service",
            route=path,
            status=200,
            latency_ms=int(time.time() * 1000) - started,
            extra={"provider": result.providerUsed, "dept": result.departmentCode},
        )
        return ok_envelope(
            result.model_dump(),
            "AI civic analysis completed.",
            path,
            correlation_id,
            200,
        )
    except GuardrailRejectionError as g_err:
        log_structured(
            correlation_id=correlation_id,
            service="ai-gateway-service",
            route=path,
            status=400,
            latency_ms=int(time.time() * 1000) - started,
            extra={"errorCode": g_err.code},
        )
        return fastapi_error_response(
            g_err.code, g_err.message, g_err.message, path, correlation_id, 400
        )
    except ValueError as val_err:
        return fastapi_error_response(
            ErrorCodeEnum.VALIDATION_ERROR.value,
            "Invalid AI analysis request.",
            str(val_err),
            path,
            correlation_id,
            400,
        )
    except Exception as exc:
        err_msg = str(exc)
        status = 503 if ErrorCodeEnum.AI_PROVIDER_UNAVAILABLE.value in err_msg else 500
        code = (
            ErrorCodeEnum.AI_PROVIDER_UNAVAILABLE.value
            if status == 503
            else ErrorCodeEnum.INTERNAL_ERROR.value
        )
        log_structured(
            correlation_id=correlation_id,
            service="ai-gateway-service",
            route=path,
            status=status,
            latency_ms=int(time.time() * 1000) - started,
            extra={"errorCode": code},
        )
        return fastapi_error_response(code, "AI perception failed.", err_msg, path, correlation_id, status)


@router.post("/fallback-office")
def fallback_office(req: AiFallbackOfficeReq, request: Request):
    started = int(time.time() * 1000)
    correlation_id = get_correlation_id(dict(request.headers))
    path = str(request.url.path)

    try:
        result = get_ai_service().predict_fallback_office(req)
        log_structured(
            correlation_id=correlation_id,
            service="ai-gateway-service",
            route=path,
            status=200,
            latency_ms=int(time.time() * 1000) - started,
            extra={"manualReviewRequired": result.manualReviewRequired},
        )
        return ok_envelope(
            result.model_dump(),
            "AI geographic fallback office inferred.",
            path,
            correlation_id,
            200,
        )
    except Exception as exc:
        return fastapi_error_response(
            ErrorCodeEnum.INTERNAL_ERROR.value,
            "Fallback office prediction failed.",
            str(exc),
            path,
            correlation_id,
            500,
        )
