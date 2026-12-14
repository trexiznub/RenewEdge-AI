"""Read client files (CSV / Excel), recognise which dataset they are, validate and clean them."""
import io
import re

import numpy as np
import pandas as pd

from models.schemas import SPECS, DatasetSpec


class DatasetError(Exception):
    """A problem with a client file that the client can fix. `extra` is returned to the UI."""

    def __init__(self, message: str, **extra):
        super().__init__(message)
        self.message = message
        self.extra = extra


# ------------------------------------------------------------------ reading
def read_table(content: bytes, filename: str) -> pd.DataFrame:
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else "csv"
    try:
        if ext in ("xlsx", "xlsm", "xls"):
            df = pd.read_excel(io.BytesIO(content))
        else:
            df = None
            for enc in ("utf-8-sig", "latin-1"):
                try:
                    df = pd.read_csv(io.BytesIO(content), encoding=enc)
                    if df.shape[1] == 1:  # probably ; or tab separated
                        df = pd.read_csv(io.BytesIO(content), encoding=enc, sep=None, engine="python")
                    break
                except UnicodeDecodeError:
                    continue
    except Exception as exc:  # noqa: BLE001 - surface any parser failure to the client
        raise DatasetError(f"Could not read '{filename}': {exc}") from exc
    if df is None or df.empty:
        raise DatasetError(f"'{filename}' contains no rows.")
    return df


def norm_header(h) -> str:
    return re.sub(r"[^0-9a-z]+", "_", str(h).strip().lower()).strip("_")


def standardize_columns(df: pd.DataFrame, spec: DatasetSpec) -> pd.DataFrame:
    df = df.copy()
    df.columns = [norm_header(c) for c in df.columns]
    df = df.loc[:, ~pd.Index(df.columns).duplicated()]
    for canonical, aliases in spec.aliases.items():
        if canonical not in df.columns:
            for alt in aliases:
                if alt in df.columns:
                    df = df.rename(columns={alt: canonical})
                    break
    return df


def detect_dataset(df: pd.DataFrame):
    """Return the dataset name whose required columns are all present (best optional-column match wins)."""
    best, best_score = None, 0
    for name, spec in SPECS.items():
        cols = set(standardize_columns(df, spec).columns)
        if all(c in cols for c in spec.required):
            score = len(spec.required) + sum(c in cols for c in spec.optional)
            if score > best_score:
                best, best_score = name, score
    return best


# ------------------------------------------------------------------ cleaning
def _parse_dates(s: pd.Series) -> pd.Series:
    """ISO dates are parsed strictly; anything else falls back to day-first (e.g. 31/07/2026)."""
    out = pd.to_datetime(s, errors="coerce", format="ISO8601")
    rest = out.isna() & s.notna()
    if rest.any():
        out.loc[rest] = pd.to_datetime(s[rest], errors="coerce", format="mixed", dayfirst=True)
    return out.dt.normalize()


def _clean_str(s: pd.Series) -> pd.Series:
    return s.astype(object).map(lambda v: (str(v).strip() or None) if pd.notna(v) else None)


def _map_category(value, rules, default):
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return default
    v = str(value).lower()
    for needles, label in rules:
        if any(n in v for n in needles):
            return label
    return default


def prepare(raw: pd.DataFrame, spec: DatasetSpec):
    """Validate + clean a raw frame. Returns (clean_df, report). Raises DatasetError on blocking problems."""
    rows_in, warnings = len(raw), []
    df = standardize_columns(raw, spec)

    missing = [c for c in spec.required if c not in df.columns]
    if missing:
        raise DatasetError(
            f"This doesn't look like a {spec.label.lower()} file. Missing required column(s): {', '.join(missing)}.",
            missing=missing, expected=spec.required, found=list(df.columns)[:30],
        )
    for c in spec.optional:
        if c not in df.columns:
            df[c] = np.nan
    df = df[spec.columns].copy()

    for c in spec.dates:
        df[c] = _parse_dates(df[c])
    for c in spec.numbers:
        df[c] = pd.to_numeric(df[c], errors="coerce")
    for c in spec.strings:
        df[c] = _clean_str(df[c])

    before = len(df)
    df = df.dropna(subset=spec.required)
    if before - len(df):
        warnings.append(f"{before - len(df)} row(s) skipped: a required value was blank or unreadable (check date formats and numbers).")

    df = HOOKS[spec.name](df, warnings)
    if df.empty:
        raise DatasetError("No usable rows remained after validation.")

    sort_cols = [c for c in (spec.primary_date, "turbine_id", "site") if c and c in df.columns]
    df = df.sort_values(sort_cols).reset_index(drop=True)
    report = {
        "rows_in": rows_in, "rows_kept": len(df), "warnings": warnings, "columns": list(df.columns),
        "unfilled_optional": [c for c in spec.optional if df[c].isna().all()],
    }
    if spec.primary_date:
        report["date_min"], report["date_max"] = df[spec.primary_date].min(), df[spec.primary_date].max()
    return df, report


# ------------------------------------------------------------------ dataset-specific rules
def _turbines(df, warnings):
    dup = df.duplicated("turbine_id", keep="last").sum()
    if dup:
        warnings.append(f"{dup} duplicate turbine_id row(s) removed (last one kept).")
        df = df.drop_duplicates("turbine_id", keep="last")
    df = df[df["capacity_mw"] > 0]
    if len(df) and df["capacity_mw"].median() > 50:
        warnings.append("capacity_mw looks very large (median > 50). Values must be in MW, not kW.")
    return df


def _generation(df, warnings):
    neg = (df["energy_mwh"] < 0).sum()
    if neg:
        warnings.append(f"{neg} row(s) with negative energy_mwh were dropped.")
        df = df[df["energy_mwh"] >= 0]
    over = (df["downtime_hours"] > 24).sum()
    if over:
        warnings.append(f"{over} downtime_hours value(s) above 24 were capped at 24.")
        df["downtime_hours"] = df["downtime_hours"].clip(upper=24)
    dup = df.duplicated(["date", "turbine_id"]).sum()
    if dup:
        warnings.append(f"{dup} sub-daily row(s) were aggregated into daily values per turbine.")
        df = df.groupby(["date", "turbine_id"], as_index=False).agg(
            energy_mwh=("energy_mwh", "sum"), wind_speed_ms=("wind_speed_ms", "mean"),
            gearbox_temp_c=("gearbox_temp_c", "mean"), downtime_hours=("downtime_hours", lambda s: s.sum(min_count=1)),
        )
        df["downtime_hours"] = df["downtime_hours"].clip(upper=24)
    return df


def _maintenance(df, warnings):
    df["status"] = df["status"].map(lambda v: _map_category(v, [
        (["complete", "closed", "done", "finish"], "Completed"), (["progress", "ongoing", "wip", "started"], "In Progress")], "Open"))
    df["type"] = df["type"].map(lambda v: _map_category(v, [
        (["correct", "break", "repair", "react", "fault", "unplanned"], "Corrective"), (["inspect", "audit"], "Inspection")], "Preventive"))
    default_prio = df["type"].map({"Corrective": "Medium"}).fillna("Low")
    df["priority"] = [_map_category(v, [(["high", "crit", "urgent", "sev1", "p1"], "High"), (["med", "normal", "p2"], "Medium")], d)
                      if v is not None and not (isinstance(v, float) and np.isnan(v)) else d
                      for v, d in zip(df["priority"], default_prio)]
    ids = df["job_id"].copy()
    gen = pd.Series([f"JOB-{i + 1:04d}" for i in range(len(df))], index=df.index)
    df["job_id"] = ids.where(ids.notna(), gen)
    if df["job_id"].duplicated().any():
        warnings.append("Duplicate job_id values found; they were kept but may affect de-duplication in your source system.")
    return df


def _weather(df, warnings):
    df["wind_direction_deg"] = df["wind_direction_deg"] % 360
    if df.duplicated(["date", "site"]).any():
        warnings.append("Several weather rows per site and day were averaged.")
        df = df.groupby(["date", "site"], as_index=False).mean(numeric_only=True)
    return df


def _esg(df, warnings):
    metrics = [c for c in SPECS["esg"].optional]
    if not df[metrics].notna().any().any():
        raise DatasetError("The ESG file has a month column but none of the metric columns.", expected=SPECS["esg"].columns)
    df["month"] = df["month"].dt.to_period("M").dt.to_timestamp()
    return df.drop_duplicates("month", keep="last")


HOOKS = {"turbines": _turbines, "generation": _generation, "maintenance": _maintenance, "weather": _weather, "esg": _esg}
