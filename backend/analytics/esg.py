"""ESG intelligence.

Derived from generation data (always available): renewable energy generated, carbon avoided.
Derived from the optional esg.csv: Scope 1/2, water, waste, incidents, TRIR, LTIFR.

    TRIR  = recordable incidents x 200,000 / man-hours     LTIFR = lost-time injuries x 1,000,000 / man-hours
"""
import pandas as pd

from analytics import common as c
from services import data_store as ds
from services import settings


def _rate(num, hours, factor):
    return None if not hours or pd.isna(hours) or pd.isna(num) else float(num * factor / hours)


def esg() -> dict:
    g, d = c.gen_enriched(), c.ref_date()
    ef = settings.get_settings()["emission_factor_t_per_mwh"]
    g = g.assign(month=c.month_start(g["date"]))
    gen_monthly = g.groupby("month")["energy_mwh"].sum().reset_index()
    gen_monthly["carbon_avoided_t"] = gen_monthly["energy_mwh"] * ef

    w30 = c.window(g, d, 30)
    energy30 = float(w30["energy_mwh"].sum())

    e = ds.get("esg")
    available = len(e) > 0
    monthly, latest, ytd = [], None, None
    if available:
        e = e.sort_values("month").copy()
        e["trir"] = [_rate(r, h, 200_000) for r, h in zip(e["recordable_incidents"], e["man_hours"])]
        e["ltifr"] = [_rate(r, h, 1_000_000) for r, h in zip(e["lost_time_injuries"], e["man_hours"])]
        monthly = e.to_dict("records")
        latest = monthly[-1]
        tot = e[["scope1_tco2e", "scope2_tco2e", "water_kl", "waste_t", "incidents", "recordable_incidents", "lost_time_injuries", "man_hours"]].sum(min_count=1)
        ytd = {k: (None if pd.isna(v) else float(v)) for k, v in tot.items()}
        ytd["trir"] = _rate(tot["recordable_incidents"], tot["man_hours"], 200_000)
        ytd["ltifr"] = _rate(tot["lost_time_injuries"], tot["man_hours"], 1_000_000)

    risks = []
    if available:
        if len(e) >= 3 and pd.notna(e["water_kl"].iloc[-1]):
            base = e["water_kl"].iloc[:-1].mean()
            if base and e["water_kl"].iloc[-1] > base * 1.1:
                risks.append({"level": "warning", "text": f"Water consumption is {(e['water_kl'].iloc[-1] / base - 1) * 100:.0f}% above its prior-month average."})
        if ytd and ytd["trir"] is not None and ytd["trir"] > 1.0:
            risks.append({"level": "critical", "text": f"TRIR is {ytd['trir']:.2f}, above the common 1.0 benchmark."})
        if ytd and ytd["ltifr"] is not None and ytd["ltifr"] > 0.5:
            risks.append({"level": "warning", "text": f"LTIFR is {ytd['ltifr']:.2f}; lost-time injuries are being recorded."})
        if latest and (latest.get("lost_time_injuries") or 0) > 0:
            risks.append({"level": "warning", "text": f"{int(latest['lost_time_injuries'])} lost-time injury recorded in the latest month."})
    else:
        risks.append({"level": "info", "text": "Upload ESG inputs (esg.csv) to track Scope 1/2, water, waste and safety metrics."})
    avail = c.availability_pct(w30)
    if avail is not None and avail < 95:
        risks.append({"level": "warning", "text": f"30-day availability is {avail:.1f}%: lost generation reduces carbon avoided."})
    if not any(r["level"] in ("warning", "critical") for r in risks):
        risks.insert(0, {"level": "ok", "text": "No material ESG risks detected in the available data."})

    mwh = float(g["energy_mwh"].sum())
    sdg = [
        {"sdg": 7, "title": "Affordable and Clean Energy", "metric": f"{energy30:,.0f} MWh renewable energy in the last 30 days"},
        {"sdg": 13, "title": "Climate Action", "metric": f"{energy30 * ef:,.0f} tCO2 avoided in the last 30 days"},
        {"sdg": 9, "title": "Industry, Innovation and Infrastructure", "metric": f"{avail:.1f}% fleet availability (30 days)" if avail is not None else "Availability not reported"},
    ]
    return {
        "as_of": d, "esg_data_available": available, "emission_factor": ef,
        "carbon_avoided_30d_t": energy30 * ef, "renewable_30d_mwh": energy30,
        "carbon_avoided_total_t": mwh * ef, "renewable_total_mwh": mwh,
        "generation_monthly": gen_monthly, "monthly": monthly, "latest": latest, "ytd": ytd, "risks": risks, "sdg": sdg,
    }
