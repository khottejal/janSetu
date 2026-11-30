import os
from pathlib import Path
from fastapi import FastAPI
from mangum import Mangum

_env_file = Path(__file__).resolve().parents[1] / ".env"
if _env_file.exists():
    for _line in _env_file.read_text(encoding="utf-8").splitlines():
        _line = _line.strip()
        if _line and not _line.startswith("#") and "=" in _line:
            _k, _v = _line.split("=", 1)
            os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

from app.controller.ai_controller import router as ai_router

app = FastAPI(title="JanSetu AI Perception Gateway", version="1.0.0")
app.include_router(ai_router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-gateway-service"}


_mangum_handler = Mangum(app, lifespan="off")


def lambda_handler(event, context):
    if isinstance(event, dict):
        req_ctx = event.setdefault("requestContext", {})
        http_ctx = req_ctx.setdefault("http", {})
        http_ctx.setdefault("sourceIp", "127.0.0.1")
        http_ctx.setdefault("method", "POST")
        http_ctx.setdefault("path", event.get("rawPath", "/"))
        http_ctx.setdefault("protocol", "HTTP/1.1")
        req_ctx.setdefault("stage", "$default")
        event.setdefault("version", "2.0")
    return _mangum_handler(event, context)
