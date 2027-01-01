from contextlib import asynccontextmanager
import glob
import hmac
import json
import logging
import os
import threading
from typing import List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from pipelines.predict import generate_forecast
from pipelines.prepare_data import RAW_DIR
from pipelines.train_models import MODEL_STORE_DIR, REGISTRY_FILE, train_all

logger = logging.getLogger("marketwatch-ml")
EXPECTED_MODELS_COUNT = 72
_training_lock = threading.Lock()


def _parse_cors_origins() -> List[str]:
    raw = os.environ.get("ML_CORS_ORIGINS", "")
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    if origins:
        return origins
    return ["http://localhost:5000", "http://127.0.0.1:5000"]


def require_ml_admin_key(x_ml_admin_key: Optional[str] = Header(default=None)) -> None:
    expected = os.environ.get("ML_ADMIN_KEY", "")
    if not expected:
        raise HTTPException(status_code=503, detail="ML admin key is not configured")
    if not x_ml_admin_key or not hmac.compare_digest(x_ml_admin_key, expected):
        raise HTTPException(status_code=403, detail="Forbidden")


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
    allow_origins=_parse_cors_origins(),
    allow_methods=["GET", "POST", "HEAD", "OPTIONS"],
    allow_headers=["Content-Type", "X-ML-Admin-Key"],
)


class HistoryPoint(BaseModel):
    date: str
    modal_price: float


class PredictRequest(BaseModel):
    commodity: str = Field(..., min_length=1, max_length=120)
    market: Optional[str] = Field(default=None, max_length=100)
    horizon: int = Field(default=7, ge=1, le=30)
    history: Optional[List[HistoryPoint]] = None


def _run_training_job() -> dict:
    try:
        registry = train_all()
        return {"status": "trained", "modelsCount": len(registry.get("models", {}))}
    except Exception:
        logger.exception("[train] Model training failed")
        raise HTTPException(status_code=500, detail="Model training failed")


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    pkl_count = len(list(MODEL_STORE_DIR.glob("*.pkl")))
    return {
        "status": "ok",
        "service": "marketwatch-ml",
        "modelsLoaded": pkl_count,
    }


@app.post("/train", dependencies=[Depends(require_ml_admin_key)])
def trigger_training():
    return _run_training_job()


@app.post("/retrain", dependencies=[Depends(require_ml_admin_key)])
def retrain_models():
    return _run_training_job()


@app.get("/metrics")
def get_metrics():
    if not REGISTRY_FILE.exists():
        return {"models": {}}
    try:
        with open(REGISTRY_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        logger.exception("[metrics] Failed to read model registry")
        raise HTTPException(status_code=500, detail="Failed to load metrics")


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
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Model not found for commodity/market")
    except Exception:
        logger.exception("[predict] Forecast generation failed")
        raise HTTPException(status_code=500, detail="Forecast generation failed")
