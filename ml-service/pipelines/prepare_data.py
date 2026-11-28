from pathlib import Path
import glob
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = BASE_DIR / "data" / "raw"
PROCESSED_DIR = BASE_DIR / "data" / "processed"
OUTPUT_FILE = PROCESSED_DIR / "features.csv"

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


def load_raw_data() -> pd.DataFrame:
    csv_files = sorted(glob.glob(str(RAW_DIR / "*.csv")))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in {RAW_DIR}")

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


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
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

        g["lag_1"] = g["modal_price"].shift(1)
        g["lag_7"] = g["modal_price"].shift(7)
        g["lag_14"] = g["modal_price"].shift(14)

        shifted = g["modal_price"].shift(1)
        g["roll_mean_7"] = shifted.rolling(window=7, min_periods=2).mean()
        g["roll_std_7"] = shifted.rolling(window=7, min_periods=2).std().fillna(0.0)

        g["day_of_week"] = g["date"].dt.dayofweek
        g["month"] = g["date"].dt.month

        grouped_frames.append(g)

    featured = pd.concat(grouped_frames, ignore_index=True)
    featured = featured.dropna(subset=["lag_1", "lag_7", "lag_14", "roll_mean_7"]).reset_index(drop=True)
    return featured


def run_prepare() -> pd.DataFrame:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    raw_df = load_raw_data()
    featured_df = engineer_features(raw_df)
    featured_df.to_csv(OUTPUT_FILE, index=False)
    print(f"[prepare_data] Saved {len(featured_df)} processed rows -> {OUTPUT_FILE}")
    return featured_df


if __name__ == "__main__":
    run_prepare()
