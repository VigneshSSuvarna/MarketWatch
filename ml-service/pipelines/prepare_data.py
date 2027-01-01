from pathlib import Path
import glob
import os
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = Path(os.getenv("RAW_DATA_DIR", BASE_DIR / "data" / "raw")).resolve()
PROCESSED_DIR = Path(os.getenv("PROCESSED_DATA_DIR", BASE_DIR / "data" / "processed")).resolve()
OUTPUT_FILE = PROCESSED_DIR / os.getenv("FEATURES_OUTPUT_FILENAME", "features.csv")

FEATURE_COLS = [
    "lag_1",
    "lag_2",
    "lag_3",
    "lag_7",
    "lag_14",
    "delta_1",
    "delta_2",
    "rolling_mean_7",
    "rolling_std_7",
    "ewma_3d",
    "cross_market_mean",
    "cross_market_spread",
    "day_of_week",
    "month",
]

COLUMN_ALIASES = {
    "date": ["date", "arrival_date", "price_date", "reported_date", "timestamp"],
    "commodity": ["commodity", "commodity_name", "crop", "item"],
    "market": ["market", "market_name", "mandi", "center", "district"],
    "modal_price": [
        "modal_price",
        "modal price (rs./quintal)",
        "price",
        "modal",
        "avg_price",
        "close",
    ],
    "min_price": [
        "min_price",
        "min price (rs./quintal)",
        "min",
        "low_price",
    ],
    "max_price": [
        "max_price",
        "max price (rs./quintal)",
        "max",
        "high_price",
    ],
}


def _get_reference_markets(override: set[str] | None = None) -> set[str]:
    if override is not None:
        return {m.strip().lower() for m in override if str(m).strip()}
    raw = os.getenv("REFERENCE_MARKETS", "")
    return {m.strip().lower() for m in raw.split(",") if m.strip()}


def _clean_col_name(col: str) -> str:
    return str(col).strip().strip("'\"").strip().lower()


def _resolve_columns(df: pd.DataFrame) -> pd.DataFrame:
    lower_map = {_clean_col_name(c): c for c in df.columns}
    rename_map = {}
    for target, candidates in COLUMN_ALIASES.items():
        for cand in candidates:
            clean_cand = _clean_col_name(cand)
            if clean_cand in lower_map:
                rename_map[lower_map[clean_cand]] = target
                break
    df = df.rename(columns=rename_map)
    required = {"date", "commodity", "market", "modal_price"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"CSV missing required columns: {sorted(missing)}")
    return df


def load_raw_data(raw_dir: Path = RAW_DIR) -> pd.DataFrame:
    csv_files = sorted(glob.glob(str(raw_dir / "*.csv")))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {raw_dir}")

    frames = []
    for path in csv_files:
        raw_df = pd.read_csv(path, encoding="utf-8-sig", low_memory=False)
        norm_df = _resolve_columns(raw_df)
        frames.append(norm_df)

    df = pd.concat(frames, ignore_index=True)
    df["date"] = pd.to_datetime(df["date"], format="mixed", dayfirst=True, errors="coerce")
    df["commodity"] = df["commodity"].astype(str).str.strip().str.strip("'\"")
    df["market"] = df["market"].astype(str).str.strip().str.strip("'\"")
    df["modal_price"] = pd.to_numeric(df["modal_price"], errors="coerce")

    for col in ("min_price", "max_price"):
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
        else:
            df[col] = df["modal_price"]

    df = df.dropna(subset=["date", "commodity", "market", "modal_price"])
    df = df[df["modal_price"] > 0]

    df = (
        df.groupby(["commodity", "market", "date"], as_index=False)
        .agg(
            modal_price=("modal_price", "mean"),
            min_price=("min_price", "min"),
            max_price=("max_price", "max"),
        )
        .sort_values(["commodity", "market", "date"])
        .reset_index(drop=True)
    )
    return df


def engineer_features(
    df: pd.DataFrame,
    reference_markets: set[str] | None = None,
) -> pd.DataFrame:
    grouped_frames = []

    for (commodity, market), grp in df.groupby(["commodity", "market"], sort=False):
        g = grp.sort_values("date").copy()

        full_idx = pd.date_range(g["date"].min(), g["date"].max(), freq="D")
        g = g.set_index("date").reindex(full_idx)
        g.index.name = "date"
        g["commodity"] = commodity
        g["market"] = market
        g["modal_price"] = g["modal_price"].interpolate(method="linear", limit=3).ffill().bfill()
        g["min_price"] = g["min_price"].fillna(g["modal_price"])
        g["max_price"] = g["max_price"].fillna(g["modal_price"])
        g = g.reset_index()

        # Autoregressive price lags
        g["lag_1"] = g["modal_price"].shift(1)
        g["lag_2"] = g["modal_price"].shift(2)
        g["lag_3"] = g["modal_price"].shift(3)
        g["lag_7"] = g["modal_price"].shift(7)
        g["lag_14"] = g["modal_price"].shift(14)

        # Recent momentum (day-over-day price deltas up to t-1)
        g["delta_1"] = g["lag_1"] - g["lag_2"]
        g["delta_2"] = g["lag_2"] - g["lag_3"]

        # Rolling volatility & short-term EWMA anchor (computed strictly on t-1 and earlier)
        shifted = g["modal_price"].shift(1)
        g["rolling_mean_7"] = shifted.rolling(window=7, min_periods=2).mean()
        g["rolling_std_7"] = shifted.rolling(window=7, min_periods=2).std().fillna(0.0)
        g["ewma_3d"] = shifted.ewm(span=3, adjust=False).mean()

        # Calendar features
        g["day_of_week"] = g["date"].dt.dayofweek
        g["month"] = g["date"].dt.month

        # Stationary prediction targets (day-over-day delta & log return)
        g["target_delta"] = g["modal_price"] - g["lag_1"]
        g["target_log_return"] = np.log(g["modal_price"] / g["lag_1"])

        grouped_frames.append(g)

    featured = pd.concat(grouped_frames, ignore_index=True)

    # Cross-market average across configured reference markets (if any), else all markets
    ref_markets = _get_reference_markets(reference_markets)
    all_means = (
        featured.groupby(["commodity", "date"])["lag_1"]
        .mean()
        .rename("_all_cross_mean")
        .reset_index()
    )

    if ref_markets:
        ref_mask = featured["market"].str.lower().isin(ref_markets)
        ref_means = (
            featured[ref_mask]
            .groupby(["commodity", "date"])["lag_1"]
            .mean()
            .rename("_ref_cross_mean")
            .reset_index()
        )
        featured = featured.merge(ref_means, on=["commodity", "date"], how="left")
        ref_series = featured["_ref_cross_mean"]
    else:
        ref_series = pd.Series(np.nan, index=featured.index)

    featured = featured.merge(all_means, on=["commodity", "date"], how="left")
    featured["cross_market_mean"] = (
        ref_series
        .fillna(featured["_all_cross_mean"])
        .fillna(featured["lag_1"])
    )
    featured["cross_market_spread"] = featured["lag_1"] - featured["cross_market_mean"]
    drop_cols = [c for c in ("_ref_cross_mean", "_all_cross_mean") if c in featured.columns]
    featured = featured.drop(columns=drop_cols)

    featured = featured.dropna(
        subset=FEATURE_COLS + ["target_delta", "target_log_return"]
    ).reset_index(drop=True)
    return featured


def run_prepare(
    raw_dir: Path = RAW_DIR,
    processed_dir: Path = PROCESSED_DIR,
    output_file: Path = OUTPUT_FILE,
    reference_markets: set[str] | None = None,
) -> pd.DataFrame:
    processed_dir.mkdir(parents=True, exist_ok=True)
    raw_df = load_raw_data(raw_dir=raw_dir)
    featured_df = engineer_features(raw_df, reference_markets=reference_markets)
    featured_df.to_csv(output_file, index=False)
    print(f"[prepare_data] Saved {len(featured_df)} processed rows -> {output_file}")
    return featured_df


if __name__ == "__main__":
    run_prepare()
