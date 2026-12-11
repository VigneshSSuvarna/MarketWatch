from datetime import datetime, timedelta, timezone
from typing import List, Optional
import joblib
import numpy as np
import pandas as pd

from pipelines.train_models import (
    BLEND_WEIGHT_EWMA,
    BLEND_WEIGHT_ML,
    FEATURE_COLS,
    MODEL_STORE_DIR,
    slugify,
)

DRIVER_LABELS = {
    "lag_1": "Yesterday's modal price momentum",
    "lag_2": "2-day short-term price lag",
    "lag_3": "3-day short-term price lag",
    "lag_7": "7-day weekly price cycle",
    "lag_14": "14-day bi-weekly trend",
    "delta_1": "Latest day-over-day price change",
    "delta_2": "Prior day-over-day price change",
    "rolling_mean_7": "7-day moving average baseline",
    "rolling_std_7": "7-day market price volatility",
    "ewma_3d": "3-day exponential moving average anchor",
    "cross_market_mean": "Cross-mandi average price benchmark",
    "cross_market_spread": "Local vs. cross-mandi price spread",
    "day_of_week": "Weekday mandi arrival pattern",
    "month": "Seasonal monthly supply cycle",
}


def _find_artifact(commodity: str, market: Optional[str] = None) -> Optional[dict]:
    c_slug = slugify(commodity)
    if market:
        exact = MODEL_STORE_DIR / f"{c_slug}__{slugify(market)}.pkl"
        if exact.exists():
            return joblib.load(exact)

    matches = sorted(MODEL_STORE_DIR.glob(f"{c_slug}__*.pkl"))
    if matches:
        return joblib.load(matches[0])
    return None


def _detect_anomaly(prices: List[float]) -> dict:
    if len(prices) < 5:
        return {"is_anomaly": False, "z_score": 0.0, "reason": "Insufficient history for anomaly check"}

    latest = float(prices[-1])
    window = np.array(prices[-14:-1], dtype=float)
    mean = float(np.mean(window))
    std = float(np.std(window))

    if std < 1e-6:
        pct_jump = ((latest - mean) / mean * 100.0) if mean > 0 else 0.0
        is_anom = abs(pct_jump) >= 15.0
        return {
            "is_anomaly": bool(is_anom),
            "z_score": round(pct_jump / 5.0, 2),
            "reason": (
                f"Sudden {pct_jump:+.1f}% price shift against flat recent baseline"
                if is_anom
                else "Price within normal historical range"
            ),
        }

    z_score = (latest - mean) / std
    is_anom = abs(z_score) >= 2.0
    direction = "spike" if z_score > 0 else "drop"
    return {
        "is_anomaly": bool(is_anom),
        "z_score": round(float(z_score), 2),
        "reason": (
            f"Unusual price {direction} detected (z-score {z_score:+.2f} vs 14-day window)"
            if is_anom
            else "Price movement within normal 2σ band"
        ),
    }


def generate_forecast(
    commodity: str,
    market: Optional[str] = None,
    horizon: int = 7,
    history: Optional[List[dict]] = None,
    cross_market_mean: Optional[float] = None,
) -> dict:
    horizon = 14 if int(horizon) >= 14 else 7
    artifact = _find_artifact(commodity, market)

    if artifact is None and not history:
        raise FileNotFoundError(
            f"No trained model artifact found for '{commodity}' ({market or 'any market'}) and no fallback history supplied."
        )

    # Prefer live history when available (or when no artifact exists), while keeping artifact metrics below
    if history and (len(history) >= 7 or artifact is None):
        hist_df = pd.DataFrame(history)
    else:
        hist_df = pd.DataFrame(artifact["recent_history"])

    hist_df["date"] = pd.to_datetime(hist_df["date"], utc=True).dt.tz_localize(None)
    hist_df["modal_price"] = pd.to_numeric(hist_df["modal_price"], errors="coerce")
    hist_df = hist_df.dropna(subset=["date", "modal_price"]).sort_values("date").reset_index(drop=True)

    if hist_df.empty:
        raise ValueError(f"No valid historical price points available for '{commodity}' ({market or 'any market'}).")

    prices = hist_df["modal_price"].astype(float).tolist()
    last_date = hist_df["date"].iloc[-1]

    # Ensure at least 14 points by left-padding with earliest value if needed
    if len(prices) < 14:
        prices = [prices[0]] * (14 - len(prices)) + prices

    model = artifact["model"] if artifact else None
    artifact_cols = artifact.get("feature_cols", FEATURE_COLS) if artifact else FEATURE_COLS
    target_type = artifact.get("target_type", "level") if artifact else "level"
    w_ml = float(artifact.get("blend_weight_ml", BLEND_WEIGHT_ML)) if artifact else BLEND_WEIGHT_ML
    w_ewma = float(artifact.get("blend_weight_ewma", BLEND_WEIGHT_EWMA)) if artifact else BLEND_WEIGHT_EWMA

    metrics = (
        dict(artifact["metrics"])
        if artifact and artifact.get("metrics")
        else {"mae": None, "rmse": None, "rf_mae": None, "rf_rmse": None, "baseline_mae": None}
    )
    raw_mae = metrics.get("mae") if metrics.get("mae") is not None else metrics.get("rf_mae")
    mae = (
        round(float(raw_mae), 2)
        if raw_mae is not None
        else round(float(np.mean(np.abs(np.diff(prices[-14:])))), 2)
    )
    metrics["mae"] = mae

    importances = (
        artifact["feature_importances"]
        if artifact and artifact.get("feature_importances")
        else {"lag_1": 0.45, "ewma_3d": 0.35, "rolling_mean_7": 0.20}
    )
    resolved_market = market or (artifact["market"] if artifact else "Default")

    # Initialize 3-day EWMA anchor (span=3 -> alpha = 2 / (3 + 1) = 0.5)
    ewma_3d = float(pd.Series(prices).ewm(span=3, adjust=False).mean().iloc[-1])

    # Maintain local-to-cross-market offset across Bengaluru, Mysuru, Chennai, Hyderabad
    latest_cross_mean = (
        float(cross_market_mean)
        if cross_market_mean is not None and float(cross_market_mean) > 0
        else float(np.mean(prices[-7:]))
    )
    market_spread = float(prices[-1]) - latest_cross_mean

    forecast_points = []
    rolling_series = list(prices)

    for step in range(1, horizon + 1):
        target_date = last_date + timedelta(days=step)
        lag_1 = rolling_series[-1]
        lag_2 = rolling_series[-2]
        lag_3 = rolling_series[-3]
        lag_7 = rolling_series[-7]
        lag_14 = rolling_series[-14]

        delta_1 = lag_1 - lag_2
        delta_2 = lag_2 - lag_3

        recent_7 = rolling_series[-7:]
        rolling_mean_7 = float(np.mean(recent_7))
        rolling_std_7 = float(np.std(recent_7, ddof=1)) if len(recent_7) > 1 else 0.0

        step_cross_mean = lag_1 - market_spread
        baseline_pred = float(0.6 * rolling_mean_7 + 0.4 * lag_7)

        if model is not None:
            feature_row = {
                "lag_1": lag_1,
                "lag_2": lag_2,
                "lag_3": lag_3,
                "lag_7": lag_7,
                "lag_14": lag_14,
                "delta_1": delta_1,
                "delta_2": delta_2,
                "rolling_mean_7": rolling_mean_7,
                "roll_mean_7": rolling_mean_7,
                "rolling_std_7": rolling_std_7,
                "roll_std_7": rolling_std_7,
                "ewma_3d": ewma_3d,
                "cross_market_mean": step_cross_mean,
                "cross_market_spread": market_spread,
                "day_of_week": int(target_date.weekday()),
                "month": int(target_date.month),
            }
            X_step = pd.DataFrame([feature_row])[artifact_cols]
            raw_pred = float(model.predict(X_step)[0])
            ml_pred = (lag_1 + raw_pred) if target_type == "delta" else raw_pred
        else:
            ml_pred = baseline_pred

        # Blend ML point forecast with short-term 3-day EWMA anchor
        point_price = max(0.0, float(w_ml * ml_pred + w_ewma * ewma_3d))
        rounded_point = round(point_price, 2)

        forecast_points.append(
            {
                "date": target_date.strftime("%Y-%m-%d"),
                "projectedPrice": rounded_point,
                "predictedPrice": rounded_point,
                "baselinePrice": round(baseline_pred, 2),
                "mae": mae,
                "lowerBound": round(max(0.0, point_price - mae), 2),
                "upperBound": round(point_price + mae, 2),
            }
        )

        rolling_series.append(point_price)
        ewma_3d = 0.5 * point_price + 0.5 * ewma_3d

    sorted_drivers = sorted(importances.items(), key=lambda kv: kv[1], reverse=True)[:3]
    key_drivers = [
        {
            "feature": feat,
            "label": DRIVER_LABELS.get(feat, feat),
            "importance": round(float(score) * 100, 1),
        }
        for feat, score in sorted_drivers
    ]

    anomaly = _detect_anomaly(prices)
    current_price = float(prices[-1])
    end_price = float(forecast_points[-1]["projectedPrice"])
    projected_delta_pct = (
        round(((end_price - current_price) / current_price) * 100.0, 2)
        if current_price > 0
        else 0.0
    )

    return {
        "commodity": commodity,
        "market": resolved_market,
        "horizon": horizon,
        "currentPrice": round(current_price, 2),
        "projectedPrice": round(end_price, 2),
        "projectedEndPrice": round(end_price, 2),
        "mae": mae,
        "projectedDeltaPercent": projected_delta_pct,
        "forecast": forecast_points,
        "keyDrivers": key_drivers,
        "anomaly": anomaly,
        "metrics": metrics,
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }