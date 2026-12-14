"""Fleet overview: headline KPIs, per-site status (for the map) and the turbine health table."""
import pandas as pd

from analytics import common as c
from analytics.health import turbine_health
from services import settings


def overview() -> dict:
    t, g, m, d = c.turbines(), c.gen_enriched(), c.maintenance(), c.ref_date()
    s = settings.get_settings()
    today = g[g["date"] == d]
    prior = c.window(g, d - pd.Timedelta(days=1), 7)

    energy = float(today["energy_mwh"].sum())
    prior_energy = prior.groupby("date")["energy_mwh"].sum().mean()
    energy_delta = c.pct_change(energy, prior_energy)

    avail = c.availability_pct(today)
    prior_avail = c.availability_pct(prior)
    avail_delta = None if avail is None or prior_avail is None else avail - prior_avail

    open_jobs = m[m["status"] != "Completed"]
    kpis = [
        {"key": "wind_farms", "label": "Wind Farms", "value": t["site"].nunique(), "unit": "count"},
        {"key": "turbines", "label": "Total Turbines", "value": len(t), "unit": "count"},
        {"key": "capacity", "label": "Capacity", "value": float(t["capacity_mw"].sum()), "unit": "MW"},
        {"key": "availability", "label": "Availability", "value": avail, "unit": "%", "delta": avail_delta, "delta_unit": "pts"},
        {"key": "generation", "label": "Today's Generation", "value": energy, "unit": "MWh", "delta": energy_delta, "delta_unit": "%"},
        {"key": "revenue", "label": "Revenue", "value": energy * 1000 * s["tariff_inr_per_kwh"], "unit": "INR", "delta": energy_delta, "delta_unit": "%"},
        {"key": "carbon", "label": "Carbon Avoided", "value": energy * s["emission_factor_t_per_mwh"], "unit": "tCO2", "delta": energy_delta, "delta_unit": "%"},
        {"key": "open_jobs", "label": "Open Maintenance Jobs", "value": len(open_jobs), "unit": "count",
         "note": f"{int((open_jobs['priority'] == 'High').sum())} high priority"},
    ]
    return {"as_of": d, "kpis": kpis, "tariff_inr_per_kwh": s["tariff_inr_per_kwh"]}


def _status(avail, health) -> str:
    level = 0
    if avail is not None and pd.notna(avail):
        level = 2 if avail < 92 else 1 if avail < 96 else 0
    level = max(level, 2 if health < 65 else 1 if health < 80 else 0)
    return ["Healthy", "Attention", "Critical"][level]


def sites() -> list:
    t, g, d = c.turbines(), c.gen_enriched(), c.ref_date()
    health = turbine_health()
    w7 = c.window(g, d, 7)
    out = []
    for site, grp in t.groupby("site"):
        rows = w7[w7["site"] == site]
        avail = c.availability_pct(rows)
        h = float(health.loc[health["site"] == site, "health"].mean())
        cap = float(grp["capacity_mw"].sum())
        cf = float(rows["energy_mwh"].sum() / (rows["capacity_mw"].sum() * 24) * 100) if len(rows) else None

        lat, lon = grp["latitude"].mean(), grp["longitude"].mean()
        state = grp["state"].dropna().iloc[0] if grp["state"].notna().any() else None
        if pd.isna(lat) or pd.isna(lon):
            lat, lon = c.STATE_COORDS.get((state or "").lower(), (None, None))
        out.append({
            "site": site, "state": state, "latitude": lat, "longitude": lon, "turbines": len(grp), "capacity_mw": cap,
            "availability": avail, "avg_health": h, "capacity_factor": cf,
            "generation_today_mwh": float(g[(g["date"] == d) & (g["site"] == site)]["energy_mwh"].sum()),
            "at_risk_turbines": int((health.loc[health["site"] == site, "priority"] == "High").sum()),
            "status": _status(avail, h),
        })
    return sorted(out, key=lambda r: r["site"])


def turbine_table() -> list:
    h = turbine_health().sort_values(["health", "turbine_id"])
    cols = ["turbine_id", "site", "manufacturer", "model", "capacity_mw", "health", "temp", "temp_latest", "down",
            "downtime_30d", "last_maintenance", "priority", "open_jobs", "cf", "energy_today", "wind", "factors"]
    return h[cols].rename(columns={"temp": "temp_14d", "down": "downtime_per_day_14d", "cf": "capacity_factor_14d", "wind": "wind_14d"}).to_dict("records")
