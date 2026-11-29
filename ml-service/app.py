import json
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from pipelines.predict import generate_forecast
from pipelines.train_models import REGISTRY_FILE, train_all

app = FastAPI(title="MarketWatch ML Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class HistoryPoint(BaseModel):
    date: str
    modal_price: float


class PredictRequest(BaseModel):
    commodity: str = Field(..., min_length=1)
    market: Optional[str] = None
    horizon: int = Field(default=7, ge=1, le=30)
    history: Optional[List[HistoryPoint]] = None


def _run_training_job() -> dict:
    try:
        registry = train_all()
        return {"status": "trained", "modelsCount": len(registry.get("models", {}))}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.get("/health")
def health():
    return {"status": "ok", "service": "marketwatch-ml"}


@app.post("/train")
def trigger_training():
    return _run_training_job()


@app.post("/retrain")
def retrain_models():
    return _run_training_job()


@app.get("/metrics")
def get_metrics():
    if not REGISTRY_FILE.exists():
        return {"models": {}}
    try:
        with open(REGISTRY_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@app.post("/predict")
def predict(payload: PredictRequest):
    try:
        hist_dicts = [h.model_dump() for h in payload.history] if payload.history else None
        result = generate_forecast(
            commodity=payload.commodity,
            market=payload.market,
            horizon=payload.horizon,
            history=hist_dicts,
        )
        return result
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))