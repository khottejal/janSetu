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


lambda_handler = Mangum(app, lifespan="off")
