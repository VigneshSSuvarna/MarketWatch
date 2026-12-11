import gc
import json
import re
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import (
    HistGradientBoostingRegressor,
    RandomForestRegressor,
    VotingRegressor,
)
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from pipelines.prepare_data import (
    FEATURE_COLS,
    OUTPUT_FILE as FEATURES_FILE,
    engineer_features,
    run_prepare,
)

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_STORE_DIR = BASE_DIR / "artifacts" / "model_store"
REGISTRY_FILE = MODEL_STORE_DIR / "registry.json"

BLEND_WEIGHT_ML = 0.7
BLEND_WEIGHT_EWMA = 0.3


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", text.strip().lower()).strip("_")


def build_estimator() -> VotingRegressor:
    return VotingRegressor(
        estimators=[
            (
                "hgb",
                HistGradientBoostingRegressor(
                    max_iter=150,
                    learning_rate=0.05,
                    max_depth=5,
                    min_samples_leaf=5,
                    random_state=42,
                ),
            ),
            (
                "rf",
                RandomForestRegressor(
                    n_estimators=100,
                    max_depth=8,
                    min_samples_leaf=2,
                    random_state=42,
                    n_jobs=1,
                ),
            ),
            (
                "ridge",
                make_pipeline(StandardScaler(), Ridge(alpha=10.0)),
            ),
        ],
        weights=[0.45, 0.35, 0.20],
        n_jobs=1,
    )


def _extract_feature_importances(ensemble: VotingRegressor) -> dict[str, float]:
    rf_estimator = ensemble.named_estimators_.get("rf")
    if rf_estimator is not None and hasattr(rf_estimator, "feature_importances_"):
        return dict(
            zip(
                FEATURE_COLS,
                [round(float(v), 4) for v in rf_estimator.feature_importances_],
            )
        )
    return {col: round(1.0 / len(FEATURE_COLS), 4) for col in FEATURE_COLS}


def _train_pair_group(commodity: str, market: str, grp: pd.DataFrame) -> dict | None:
    g = grp.sort_values("date").reset_index(drop=True)
    if len(g) < 20:
        return None

    split_idx = max(int(len(g) * 0.8), len(g) - 14)
    split_idx = min(split_idx, len(g) - 4)

    train_df = g.iloc[:split_idx]
    test_df = g.iloc[split_idx:]

    X_train = train_df[FEATURE_COLS]
    y_train_delta = train_df["target_delta"].values
    X_test = test_df[FEATURE_COLS]
    y_test_price = test_df["modal_price"].values

    # 1. Baseline model: weighted moving-average / seasonal lag blend
    baseline_preds = 0.6 * test_df["rolling_mean_7"].values + 0.4 * test_df["lag_7"].values
    baseline_mae = float(mean_absolute_error(y_test_price, baseline_preds))
    baseline_rmse = float(root_mean_squared_error(y_test_price, baseline_preds))

    # 2. Delta-target ensemble + short-term EWMA anchor blend
    model = build_estimator()
    model.fit(X_train, y_train_delta)

    pred_deltas = model.predict(X_test)
    ml_prices = test_df["lag_1"].values + pred_deltas
    ewma_prices = test_df["ewma_3d"].values
    blended_preds = BLEND_WEIGHT_ML * ml_prices + BLEND_WEIGHT_EWMA * ewma_prices

    mae = float(mean_absolute_error(y_test_price, blended_preds))
    rmse = float(root_mean_squared_error(y_test_price, blended_preds))

    residuals = y_test_price - blended_preds
    residual_std = float(np.std(residuals)) if len(residuals) > 1 else float(mae)
    residual_std = max(residual_std, float(np.mean(train_df["modal_price"].values) * 0.01))

    # Refit ensemble on full series for forward inference
    full_model = build_estimator()
    full_model.fit(g[FEATURE_COLS], g["target_delta"].values)
    importances = _extract_feature_importances(full_model)

    key = f"{slugify(commodity)}__{slugify(market)}"
    artifact_path = MODEL_STORE_DIR / f"{key}.pkl"

    metrics = {
        "mae": round(mae, 2),
        "rmse": round(rmse, 2),
        "rf_mae": round(mae, 2),
        "rf_rmse": round(rmse, 2),
        "baseline_mae": round(baseline_mae, 2),
        "baseline_rmse": round(baseline_rmse, 2),
        "train_rows": int(len(train_df)),
        "test_rows": int(len(test_df)),
    }

    artifact = {
        "commodity": commodity,
        "market": market,
        "target_type": "delta",
        "blend_weight_ml": BLEND_WEIGHT_ML,
        "blend_weight_ewma": BLEND_WEIGHT_EWMA,
        "feature_cols": FEATURE_COLS,
        "model": full_model,
        "mae": round(mae, 2),
        "residual_std": round(residual_std, 2),
        "feature_importances": importances,
        "metrics": metrics,
        "recent_history": g[["date", "modal_price"]]
        .tail(30)
        .assign(date=lambda d: d["date"].dt.strftime("%Y-%m-%d"))
        .to_dict(orient="records"),
    }
    joblib.dump(artifact, artifact_path, compress=3)

    del model, full_model
    gc.collect()

    print(
        f"[train_models] {commodity} ({market}) -> "
        f"Blended MAE={mae:.2f}, RMSE={rmse:.2f} | Baseline MAE={baseline_mae:.2f}"
    )

    return {
        "key": key,
        "registry_entry": {
            "commodity": commodity,
            "market": market,
            "artifact": artifact_path.name,
            "metrics": metrics,
        },
    }


def train_all(
    df: pd.DataFrame | None = None,
    target_pairs: list[tuple[str, str]] | None = None,
) -> dict:
    MODEL_STORE_DIR.mkdir(parents=True, exist_ok=True)

    if df is None:
        if FEATURES_FILE.exists():
            df = pd.read_csv(FEATURES_FILE)
            df["date"] = pd.to_datetime(df["date"])
            required_cols = set(FEATURE_COLS) | {"target_delta"}
            if not required_cols.issubset(df.columns):
                print("[train_models] Stale features.csv schema detected; regenerating...")
                df = run_prepare()
        else:
            df = run_prepare()

    registry = {"models": {}}
    if target_pairs and REGISTRY_FILE.exists():
        with open(REGISTRY_FILE, "r", encoding="utf-8") as f:
            registry = json.load(f)

    normalized_targets = (
        {(c.strip().lower(), m.strip().lower()) for c, m in target_pairs}
        if target_pairs
        else None
    )

    retrained_keys = []
    for (commodity, market), grp in df.groupby(["commodity", "market"]):
        if normalized_targets is not None and (
            commodity.strip().lower(),
            market.strip().lower(),
        ) not in normalized_targets:
            continue

        result = _train_pair_group(commodity, market, grp)
        if result is not None:
            registry["models"][result["key"]] = result["registry_entry"]
            retrained_keys.append(result["key"])

    with open(REGISTRY_FILE, "w", encoding="utf-8") as f:
        json.dump(registry, f, indent=2)

    print(
        f"[train_models] Saved {len(retrained_keys)} updated artifacts "
        f"({len(registry['models'])} total) -> {MODEL_STORE_DIR}"
    )
    return {
        "retrained": retrained_keys,
        "retrained_count": len(retrained_keys),
        "total_models": len(registry["models"]),
        "models": registry["models"],
    }


def train_from_records(
    records: list[dict],
    target_pairs: list[tuple[str, str]] | None = None,
) -> dict:
    if not records:
        return {"retrained": [], "retrained_count": 0, "total_models": 0, "models": {}}

    raw_df = pd.DataFrame(records)
    raw_df["date"] = pd.to_datetime(raw_df["date"], errors="coerce")
    raw_df["commodity"] = raw_df["commodity"].astype(str).str.strip()
    raw_df["market"] = raw_df["market"].astype(str).str.strip()
    raw_df["modal_price"] = pd.to_numeric(raw_df["modal_price"], errors="coerce")

    for col in ("min_price", "max_price"):
        if col in raw_df.columns:
            raw_df[col] = pd.to_numeric(raw_df[col], errors="coerce").fillna(raw_df["modal_price"])
        else:
            raw_df[col] = raw_df["modal_price"]

    raw_df = raw_df.dropna(subset=["date", "commodity", "market", "modal_price"])
    raw_df = raw_df[raw_df["modal_price"] > 0]
    raw_df = (
        raw_df.groupby(["commodity", "market", "date"], as_index=False)
        .agg(
            modal_price=("modal_price", "mean"),
            min_price=("min_price", "min"),
            max_price=("max_price", "max"),
        )
        .sort_values(["commodity", "market", "date"])
        .reset_index(drop=True)
    )

    featured_df = engineer_features(raw_df)
    return train_all(df=featured_df, target_pairs=target_pairs)


if __name__ == "__main__":
    train_all()