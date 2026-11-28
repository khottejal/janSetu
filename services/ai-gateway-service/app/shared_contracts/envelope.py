from datetime import datetime, timezone
from typing import Any, Dict, Optional
from fastapi.responses import JSONResponse


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def ok_envelope(
    data: Any,
    message: str,
    path: str = "",
    correlation_id: str = "",
    status_code: int = 200,
) -> Dict[str, Any]:
    """Builds a canonical JanSetu success envelope mirroring shared/contracts/envelope.ts."""
    return {
        "success": True,
        "statusCode": status_code,
        "message": message,
        "data": data,
        "error": None,
        "metadata": {
            "timestamp": _utc_iso(),
            "correlationId": correlation_id,
            "path": path,
            "version": "v1",
        },
    }


def fastapi_error_response(
    error_code: str,
    message: str,
    details: str,
    path: str,
    correlation_id: str,
    status_code: int = 400,
) -> JSONResponse:
    """Builds a FastAPI JSONResponse with the canonical JanSetu error envelope."""
    return JSONResponse(
        status_code=status_code,
        content={
            "success": False,
            "statusCode": status_code,
            "message": message,
            "data": None,
            "error": {
                "errorCode": error_code,
                "details": details,
                "fieldErrors": [],
            },
            "metadata": {
                "timestamp": _utc_iso(),
                "correlationId": correlation_id,
                "path": path,
                "version": "v1",
            },
        },
    )
