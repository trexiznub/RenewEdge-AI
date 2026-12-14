"""Shared accessors and helpers for the analytics modules. Nothing here mutates the cached frames."""
import pandas as pd

from services import data_store as ds
from services.validation import DatasetError

# Approximate state centroids, used only when the turbine register has no latitude/longitude.
STATE_COORDS = {
    "karnataka": (15.32, 75.71), "tamil nadu": (11.13, 78.66), "gujarat": (22.26, 71.19), "rajasthan": (27.02, 74.22),
    "maharashtra": (19.75, 75.71), "andhra pradesh": (15.91, 79.74), "madhya pradesh": (22.97, 78.66),
    "telangana": (18.11, 79.02), "kerala": (10.85, 76.27), "odisha": (20.95, 85.10), "uttar pradesh": (26.85, 80.91),
    "punjab": (31.15, 75.34), "haryana": (29.06, 76.09), "west bengal": (22.99, 87.85), "bihar": (25.10, 85.31),
    "jharkhand": (23.61, 85.28), "chhattisgarh": (21.28, 81.87), "assam": (26.20, 92.94), "goa": (15.30, 74.12),
    "himachal pradesh": (31.10, 77.17), "uttarakhand": (30.07, 79.02), "delhi": (28.70, 77.10),
}


def turbines() -> pd.DataFrame:
    return ds.get("turbines")


def generation() -> pd.DataFrame:
    return ds.get("generation")


def maintenance() -> pd.DataFrame:
    return ds.get("maintenance")


def ref_date() -> pd.Timestamp:
    """'Today' for the dashboards = the latest day with generation data."""
    return generation()["date"].max()


def gen_enriched() -> pd.DataFrame:
    """Generation rows joined to the register (adds site and capacity_mw). Unknown turbines are dropped."""
    t = turbines()[["turbine_id", "site", "capacity_mw"]]
    g = generation().merge(t, on="turbine_id", how="inner")
    if g.empty:
        raise DatasetError("None of the turbine IDs in the generation data match the turbine register. Check that turbine_id values are identical in both files.")
    return g


def window(df: pd.DataFrame, end: pd.Timestamp, days: int, col: str = "date") -> pd.DataFrame:
    return df[(df[col] > end - pd.Timedelta(days=days)) & (df[col] <= end)]


def has(df: pd.DataFrame, col: str) -> bool:
    return col in df.columns and bool(df[col].notna().any())


def availability_pct(df: pd.DataFrame):
    """Time-based availability for a set of turbine-day rows; None when downtime isn't reported."""
    if len(df) == 0 or not has(df, "downtime_hours"):
        return None
    return float(100 * (1 - df["downtime_hours"].fillna(0).sum() / (len(df) * 24)))


def pct_change(new, old):
    if old in (None, 0) or pd.isna(old) or new is None or pd.isna(new):
        return None
    return float((new / old - 1) * 100)


def month_start(s: pd.Series) -> pd.Series:
    return s.dt.to_period("M").dt.start_time
