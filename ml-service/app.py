from contextlib import asynccontextmanager
import glob
import json
import logging
import threading
from typing import List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from pipelines.predict import generate_forecast
from pipelines.prepare_data import RAW_DIR
from pipelines.train_models import MODEL_STORE_DIR, REGISTRY_FILE, train_all

logger = logging.getLogger("marketwatch-ml")
EXPECTED_MODELS_COUNT = 72
_training_lock = threading.Lock()


def _ensure_models_ready() -> None:
    if not _training_lock.acquire(blocking=False):
        logger.info("[startup] Model training already in progress; skipping duplicate run")
        return
    try:
        pkl_files = list(MODEL_STORE_DIR.glob("*.pkl"))
        raw_csvs = sorted(glob.glob(str(RAW_DIR / "*.csv")))

        if len(pkl_files) >= EXPECTED_MODELS_COUNT and REGISTRY_FILE.exists():
            logger.info("[startup] Found %d trained models; skipping auto-train", len(pkl_files))
            return

        if not raw_csvs:
            logger.warning("[startup] No raw CSVs found in %s; skipping auto-train", RAW_DIR)
            return

        logger.info(
            "[startup] Found %d/%d models; running background train from %s",
            len(pkl_files),
            EXPECTED_MODELS_COUNT,
            RAW_DIR,
        )
        registry = train_all()
        logger.info("[startup] Background train complete: %d models ready", len(registry.get("models", {})))
    except Exception as exc:
        logger.error("[startup] Background train skipped/failed: %s", exc)
    finally:
        _training_lock.release()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    threading.Thread(target=_ensure_models_ready, daemon=True).start()
    yield


app = FastAPI(title="MarketWatch ML Service", lifespan=lifespan)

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


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    pkl_count = len(list(MODEL_STORE_DIR.glob("*.pkl")))
    return {
        "status": "ok",
        "service": "marketwatch-ml",
        "modelsLoaded": pkl_count,
    }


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