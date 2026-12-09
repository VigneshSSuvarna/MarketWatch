from datetime import datetime, timedelta, timezone
from typing import List, Optional
import joblib
import numpy as np
import pandas as pd

from pipelines.train_models import FEATURE_COLS, MODEL_STORE_DIR, slugify

DRIVER_LABELS = {
    "lag_1": "Yesterday's modal price momentum",
    "lag_7": "7-day weekly price cycle",
    "lag_14": "14-day bi-weekly trend",
    "roll_mean_7": "7-day moving average baseline",
    "roll_std_7": "7-day market price volatility",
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
    has_artifact_std = artifact is not None and artifact.get("residual_std") is not None
    residual_std = (
        float(artifact["residual_std"])
        if has_artifact_std
        else float(np.std(prices[-14:]) or prices[-1] * 0.04)
    )
    importances = (
        artifact["feature_importances"]
        if artifact and artifact.get("feature_importances")
        else {"lag_1": 0.45, "roll_mean_7": 0.35, "lag_7": 0.20}
    )
    metrics = (
        artifact["metrics"]
        if artifact and artifact.get("metrics")
        else {"rf_mae": None, "rf_rmse": None, "baseline_mae": None}
    )
    resolved_market = market or (artifact["market"] if artifact else "Default")

    forecast_points = []
    rolling_series = list(prices)

    for step in range(1, horizon + 1):
        target_date = last_date + timedelta(days=step)
        lag_1 = rolling_series[-1]
        lag_7 = rolling_series[-7]
        lag_14 = rolling_series[-14]
        recent_7 = rolling_series[-7:]
        roll_mean_7 = float(np.mean(recent_7))
        roll_std_7 = float(np.std(recent_7, ddof=1)) if len(recent_7) > 1 else 0.0

        baseline_pred = float(0.6 * roll_mean_7 + 0.4 * lag_7)

        if model is not None:
            row = pd.DataFrame(
                [
                    {
                        "lag_1": lag_1,
                        "lag_7": lag_7,
                        "lag_14": lag_14,
                        "roll_mean_7": roll_mean_7,
                        "roll_std_7": roll_std_7,
                        "day_of_week": int(target_date.weekday()),
                        "month": int(target_date.month),
                    }
                ]
            )[FEATURE_COLS]
            pred_price = float(model.predict(row)[0])
        else:
            pred_price = baseline_pred

        # Widen confidence band gently with forecast horizon
        band_half = 1.645 * residual_std * np.sqrt(1 + (step - 1) * 0.12)
        lower_bound = max(0.0, pred_price - band_half)
        upper_bound = pred_price + band_half

        forecast_points.append(
            {
                "date": target_date.strftime("%Y-%m-%d"),
                "predictedPrice": round(pred_price, 2),
                "baselinePrice": round(baseline_pred, 2),
                "lowerBound": round(lower_bound, 2),
                "upperBound": round(upper_bound, 2),
            }
        )
        rolling_series.append(pred_price)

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
    end_price = float(forecast_points[-1]["predictedPrice"])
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
        "projectedEndPrice": round(end_price, 2),
        "projectedDeltaPercent": projected_delta_pct,
        "forecast": forecast_points,
        "keyDrivers": key_drivers,
        "anomaly": anomaly,
        "metrics": metrics,
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }