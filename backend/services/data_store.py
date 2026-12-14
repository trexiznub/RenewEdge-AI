"""Single source of truth for datasets.

Resolution order for each dataset:  data/uploads/<name>.csv  (client upload)  ->  data/<name>.csv  (sample).
Uploaded files are stored in cleaned/normalised form, so reloading is deterministic.
"""
from datetime import datetime
from threading import RLock

import pandas as pd

from models.schemas import SPECS
from services import settings
from services.validation import DatasetError, detect_dataset, prepare, read_table, standardize_columns

_lock = RLock()
_cache: dict = {}


class DatasetMissing(Exception):
    def __init__(self, name: str):
        super().__init__(f"Dataset '{name}' is not loaded. Upload it in the Data Center.")
        self.name = name


def _upload_path(name):
    return settings.UPLOAD_DIR / f"{name}.csv"


def _sample_path(name):
    return settings.DATA_DIR / f"{name}.csv"


def source(name: str) -> str:
    if _upload_path(name).exists():
        return "uploaded"
    return "sample" if _sample_path(name).exists() else "missing"


def _empty(spec) -> pd.DataFrame:
    def dtype(c):
        return "datetime64[ns]" if c in spec.dates else "float64" if c in spec.numbers else "object"

    return pd.DataFrame({c: pd.Series(dtype=dtype(c)) for c in spec.columns})


def get(name: str) -> pd.DataFrame:
    """Cleaned DataFrame for a dataset (cached until the underlying file changes). Do not mutate."""
    spec = SPECS[name]
    src = source(name)
    if src == "missing":
        if spec.required_dataset:
            raise DatasetMissing(name)
        return _empty(spec)
    path = _upload_path(name) if src == "uploaded" else _sample_path(name)
    key = (str(path), path.stat().st_mtime_ns)
    with _lock:
        hit = _cache.get(name)
        if hit and hit[0] == key:
            return hit[1]
    df, _ = prepare(read_table(path.read_bytes(), path.name), spec)
    with _lock:
        _cache[name] = (key, df)
    return df


def ingest(content: bytes, filename: str, forced: str | None = None) -> dict:
    """Validate an uploaded file, detect which dataset it is, and make it the active copy."""
    raw = read_table(content, filename)
    name = forced or detect_dataset(raw)
    if name is None:
        raise DatasetError(
            "Couldn't tell which dataset this file is. Check the column headers against the templates.",
            expected={n: s.required for n, s in SPECS.items()}, found=[str(c) for c in raw.columns][:30],
        )
    if name not in SPECS:
        raise DatasetError(f"Unknown dataset '{name}'.")
    spec = SPECS[name]
    df, report = prepare(raw, spec)
    with _lock:
        df.to_csv(_upload_path(name), index=False, date_format="%Y-%m-%d")
        _cache.pop(name, None)
    report.update(dataset=name, label=spec.label, filename=filename, detected=forced is None)
    return report


def reset(name: str | None = None) -> None:
    """Delete client uploads and fall back to the sample data (one dataset, or all)."""
    with _lock:
        for n in ([name] if name else list(SPECS)):
            _upload_path(n).unlink(missing_ok=True)
            _cache.pop(n, None)


def status() -> dict:
    items = []
    for name, spec in SPECS.items():
        src = source(name)
        item = {"name": name, "label": spec.label, "description": spec.description, "required": spec.required,
                "optional": spec.optional, "source": src, "optional_dataset": not spec.required_dataset,
                "rows": 0, "date_min": None, "date_max": None, "updated_at": None, "unfilled_optional": [], "error": None}
        if src != "missing":
            path = _upload_path(name) if src == "uploaded" else _sample_path(name)
            item["updated_at"] = datetime.fromtimestamp(path.stat().st_mtime).isoformat(timespec="seconds")
            try:
                df = get(name)
                item["rows"] = len(df)
                item["unfilled_optional"] = [c for c in spec.optional if df[c].isna().all()]
                if spec.primary_date and len(df):
                    item["date_min"], item["date_max"] = df[spec.primary_date].min(), df[spec.primary_date].max()
            except DatasetError as exc:
                item["error"] = exc.message
        items.append(item)
    return {"datasets": items, "issues": consistency_issues()}


def consistency_issues() -> list:
    """Cross-file checks that help a client spot mismatched IDs before they trust the dashboards."""
    issues = []
    try:
        t, g = get("turbines"), get("generation")
    except (DatasetMissing, DatasetError):
        return [{"level": "error", "message": "Turbine register and generation data are both required."}]
    known = set(t["turbine_id"])
    unknown = sorted(set(g["turbine_id"]) - known)
    if unknown:
        issues.append({"level": "warning", "message": f"{len(unknown)} turbine ID(s) in generation data are not in the turbine register and are ignored (e.g. {', '.join(unknown[:4])})."})
    silent = sorted(known - set(g["turbine_id"]))
    if silent:
        issues.append({"level": "warning", "message": f"{len(silent)} turbine(s) in the register have no generation data (e.g. {', '.join(silent[:4])})."})
    try:
        m = get("maintenance")
        bad = sorted(set(m["turbine_id"]) - known)
        if bad:
            issues.append({"level": "warning", "message": f"{len(bad)} maintenance turbine ID(s) are not in the register (e.g. {', '.join(bad[:4])})."})
    except (DatasetMissing, DatasetError):
        pass
    try:
        w = get("weather")
        bad = sorted(set(w["site"]) - set(t["site"]))
        if bad:
            issues.append({"level": "warning", "message": f"Weather site name(s) don't match the turbine register: {', '.join(bad[:3])}."})
    except (DatasetMissing, DatasetError):
        pass
    if not issues:
        issues.append({"level": "ok", "message": "All datasets are consistent with each other."})
    return issues


def template_csv(name: str) -> str:
    spec = SPECS[name]
    df = pd.DataFrame(spec.example, columns=spec.columns)
    return df.to_csv(index=False)


__all__ = ["get", "ingest", "reset", "status", "template_csv", "source", "DatasetMissing", "standardize_columns"]
