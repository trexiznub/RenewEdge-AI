"""Downloadable outputs. Every report is generated from whatever data is currently loaded."""
import pandas as pd
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from ai import predictor
from analytics import financial, fleet, maintenance

router = APIRouter(prefix="/reports", tags=["reports"])


def _join(df: pd.DataFrame, col: str) -> pd.DataFrame:
    df = df.copy()
    df[col] = df[col].map(lambda v: "; ".join(v) if isinstance(v, list) else v)
    return df


def turbine_health() -> pd.DataFrame:
    return _join(pd.DataFrame(fleet.turbine_table()), "factors")


def maintenance_plan() -> pd.DataFrame:
    return pd.DataFrame(maintenance.open_jobs())


def financial_monthly() -> pd.DataFrame:
    return pd.DataFrame(financial.financial()["monthly"])


def risk_forecast() -> pd.DataFrame:
    r = predictor.risk_scores()
    out = r[["turbine_id", "site", "risk", "band", "health", "temp_slope", "down_slope", "reasons", "action"]]
    return _join(out, "reasons")


def kpi_summary() -> pd.DataFrame:
    return pd.DataFrame(fleet.overview()["kpis"])[["label", "value", "unit", "delta", "delta_unit"]]


REPORTS = {
    "turbine-health": (turbine_health, "Turbine health scores, factors and priority"),
    "maintenance-plan": (maintenance_plan, "Open work orders ranked by priority"),
    "risk-forecast": (risk_forecast, "Failure-risk ranking with recommended actions"),
    "financial-monthly": (financial_monthly, "Monthly revenue, maintenance and downtime cost"),
    "kpi-summary": (kpi_summary, "Headline fleet KPIs"),
}


@router.get("")
def catalog():
    return [{"kind": k, "description": v[1], "filename": f"renewedge_{k}.csv"} for k, v in REPORTS.items()]


@router.get("/{kind}.csv")
def download(kind: str):
    if kind not in REPORTS:
        raise HTTPException(404, f"Unknown report '{kind}'.")
    csv = REPORTS[kind][0]().to_csv(index=False)
    return Response(csv, media_type="text/csv", headers={"Content-Disposition": f'attachment; filename="renewedge_{kind}.csv"'})
