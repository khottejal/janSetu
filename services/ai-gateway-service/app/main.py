from fastapi import FastAPI
from mangum import Mangum
from app.controller.ai_controller import router as ai_router

app = FastAPI(title="JanSetu AI Perception Gateway", version="1.0.0")
app.include_router(ai_router)


@app.get("/health")
def health():
    return {"status": "ok", "service": "ai-gateway-service"}


lambda_handler = Mangum(app, lifespan="off")
