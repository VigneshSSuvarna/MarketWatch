import json
import re
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error

from pipelines.prepare_data import OUTPUT_FILE as FEATURES_FILE, run_prepare

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_STORE_DIR = BASE_DIR / "artifacts" / "model_store"
REGISTRY_FILE = MODEL_STORE_DIR / "registry.json"

FEATURE_COLS = [
    "lag_1",
    "lag_7",
    "lag_14",
    "roll_mean_7",
    "roll_std_7",
    "day_of_week",
    "month",
]


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.strip().lower()).strip("_")


def train_all() -> dict:
    MODEL_STORE_DIR.mkdir(parents=True, exist_ok=True)

    if not FEATURES_FILE.exists():
        df = run_prepare()
    else:
        df = pd.read_csv(FEATURES_FILE)
        df["date"] = pd.to_datetime(df["date"])

    registry = {"models": {}}

    for (commodity, market), grp in df.groupby(["commodity", "market"]):
        g = grp.sort_values("date").reset_index(drop=True)
        if len(g) < 20:
            continue

        split_idx = max(int(len(g) * 0.8), len(g) - 14)
        split_idx = min(split_idx, len(g) - 4)

        train_df = g.iloc[:split_idx]
        test_df = g.iloc[split_idx:]

        X_train = train_df[FEATURE_COLS]
        y_train = train_df["modal_price"].values
        X_test = test_df[FEATURE_COLS]
        y_test = test_df["modal_price"].values

        # 1. Baseline model: weighted moving-average / seasonal lag blend
        baseline_preds = 0.6 * test_df["roll_mean_7"].values + 0.4 * test_df["lag_7"].values
        baseline_mae = float(mean_absolute_error(y_test, baseline_preds))
        baseline_rmse = float(root_mean_squared_error(y_test, baseline_preds))

        # 2. RandomForestRegressor
        rf = RandomForestRegressor(
            n_estimators=160,
            max_depth=10,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1,
        )
        rf.fit(X_train, y_train)
        rf_preds = rf.predict(X_test)
        rf_mae = float(mean_absolute_error(y_test, rf_preds))
        rf_rmse = float(root_mean_squared_error(y_test, rf_preds))

        residuals = y_test - rf_preds
        residual_std = float(np.std(residuals)) if len(residuals) > 1 else float(rf_mae)
        residual_std = max(residual_std, float(np.mean(y_train) * 0.02))

        importances = dict(zip(FEATURE_COLS, [round(float(v), 4) for v in rf.feature_importances_]))

        # Retrain RF on full series for forward inference
        rf_full = RandomForestRegressor(
            n_estimators=160,
            max_depth=10,
            min_samples_leaf=2,
            random_state=42,
            n_jobs=-1,
        )
        rf_full.fit(g[FEATURE_COLS], g["modal_price"].values)

        key = f"{slugify(commodity)}__{slugify(market)}"
        artifact_path = MODEL_STORE_DIR / f"{key}.pkl"

        artifact = {
            "commodity": commodity,
            "market": market,
            "feature_cols": FEATURE_COLS,
            "model": rf_full,
            "residual_std": residual_std,
            "feature_importances": importances,
            "metrics": {
                "rf_mae": round(rf_mae, 2),
                "rf_rmse": round(rf_rmse, 2),
                "baseline_mae": round(baseline_mae, 2),
                "baseline_rmse": round(baseline_rmse, 2),
                "train_rows": int(len(train_df)),
                "test_rows": int(len(test_df)),
            },
            "recent_history": g[["date", "modal_price"]]
            .tail(30)
            .assign(date=lambda d: d["date"].dt.strftime("%Y-%m-%d"))
            .to_dict(orient="records"),
        }
        joblib.dump(artifact, artifact_path)

        registry["models"][key] = {
            "commodity": commodity,
            "market": market,
            "artifact": artifact_path.name,
            "metrics": artifact["metrics"],
        }
        print(
            f"[train_models] {commodity} ({market}) -> "
            f"RF MAE={rf_mae:.2f}, RMSE={rf_rmse:.2f} | Baseline MAE={baseline_mae:.2f}"
        )

    with open(REGISTRY_FILE, "w", encoding="utf-8") as f:
        json.dump(registry, f, indent=2)

    print(f"[train_models] Saved {len(registry['models'])} artifacts -> {MODEL_STORE_DIR}")
    return registry


if __name__ == "__main__":
    train_all()