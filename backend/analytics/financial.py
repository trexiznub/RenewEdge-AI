"""Financial intelligence. All money values are in INR (the UI chooses ₹ L / ₹ Cr for display).

Revenue        = energy x tariff (Settings)
Downtime cost  = estimated energy lost while stopped x tariff (lost = downtime h x capacity x fleet capacity factor that day)
Retained       = (revenue - maintenance job cost) / revenue. Only maintenance jobs are in the dataset;
                 add other operating costs outside RenewEdge for a full margin.
"""
import numpy as np
import pandas as pd

from analytics import common as c
from services import settings


def _enriched():
    g = c.gen_enriched().copy()
    per_mwh = settings.get_settings()["tariff_inr_per_kwh"] * 1000
    g["revenue"] = g["energy_mwh"] * per_mwh
    day = g.groupby("date").agg(e=("energy_mwh", "sum"), cap=("capacity_mw", "sum"))
    g["fleet_cf"] = g["date"].map(day["e"] / (day["cap"] * 24))
    g["downtime_cost"] = g["downtime_hours"].fillna(0) * g["capacity_mw"] * g["fleet_cf"] * per_mwh
    return g


def _completed_jobs():
    m = c.maintenance()
    done = m[m["status"] == "Completed"].copy()
    done["when"] = done["completed_date"].fillna(done["scheduled_date"])
    return done.merge(c.turbines()[["turbine_id", "site"]], on="turbine_id", how="left")


def financial() -> dict:
    g, d = _enriched(), c.ref_date()
    done = _completed_jobs()

    g["month"] = c.month_start(g["date"])
    monthly = g.groupby("month").agg(revenue=("revenue", "sum"), downtime_cost=("downtime_cost", "sum"),
                                     energy_mwh=("energy_mwh", "sum"), days=("date", "nunique")).reset_index()
    cost_by_month = done.groupby(c.month_start(done["when"]))["cost_inr"].sum()
    monthly["maintenance_cost"] = monthly["month"].map(cost_by_month).fillna(0.0)
    monthly["net"] = monthly["revenue"] - monthly["maintenance_cost"]
    monthly["retained_pct"] = monthly["net"] / monthly["revenue"] * 100

    w30 = c.window(g, d, 30)
    d30 = done[(done["when"] > d - pd.Timedelta(days=30)) & (done["when"] <= d)]
    rev30, maint30, down30 = float(w30["revenue"].sum()), float(d30["cost_inr"].sum()), float(w30["downtime_cost"].sum())
    kpis = {"revenue_30d": rev30, "maintenance_cost_30d": maint30, "downtime_cost_30d": down30,
            "net_30d": rev30 - maint30, "retained_pct": (rev30 - maint30) / rev30 * 100 if rev30 else None}

    by_site = w30.groupby("site").agg(revenue=("revenue", "sum"), downtime_cost=("downtime_cost", "sum")).reset_index()
    by_site["maintenance_cost"] = by_site["site"].map(d30.groupby("site")["cost_inr"].sum()).fillna(0.0)
    by_site = by_site.sort_values("revenue", ascending=False)

    return {"as_of": d, "kpis": kpis, "monthly": monthly.drop(columns=["days"]), "by_site": by_site, "forecast": forecast(g, d)}


def forecast(g=None, d=None, horizon: int = 14) -> dict:
    """Short-horizon revenue outlook: 7-day run-rate plus a damped linear trend, with an uncertainty band."""
    g = _enriched() if g is None else g
    d = c.ref_date() if d is None else d
    daily = c.window(g, d, 30).groupby("date")["revenue"].sum()
    last = daily.tail(21)
    x = np.arange(len(last))
    slope, intercept = np.polyfit(x, last.values, 1) if len(last) >= 7 else (0.0, float(last.mean()))
    level = float(daily.tail(7).mean())
    resid = float(np.std(last.values - (slope * x + intercept)))

    series = [{"date": dt, "actual": float(v)} for dt, v in daily.items()]
    series[-1].update(forecast=series[-1]["actual"], low=series[-1]["actual"], high=series[-1]["actual"])
    total = 0.0
    for i in range(1, horizon + 1):
        val = max(0.0, level + 0.5 * slope * i)
        band = resid * (1 + 0.5 * i / horizon)
        series.append({"date": d + pd.Timedelta(days=i), "forecast": val, "low": max(0.0, val - band), "high": val + band})
        total += val
    return {"series": series, "horizon_days": horizon, "projected_revenue": total,
            "daily_run_rate": level, "trend_per_day": float(slope)}
