"""Predictive maintenance signals.

These are transparent, trend-based heuristics (no black box), designed so a trained model can replace
`risk_scores()` later without changing the API:

    risk = 1.0 x (100 - health) + 6 x rising gearbox-temp slope (°C/day) + 3 x rising downtime slope (h/day²)
"""
import numpy as np
import pandas as pd

from analytics import common as c
from analytics.health import turbine_health
from analytics.weather import weather

ACTIONS = {
    "temp": "Inspect gearbox cooling circuit and oil condition; schedule within 7 days.",
    "down": "Review fault logs and yaw/pitch systems before the next outage.",
    "perf": "Check blade condition and power-curve deviation.",
    "maint": "Close the open high-priority job and confirm the service interval.",
}


def _slope(series: pd.Series) -> float:
    s = series.dropna()
    return float(np.polyfit(np.arange(len(s)), s.values, 1)[0]) if len(s) >= 5 else 0.0


def risk_scores(window: int = 14) -> pd.DataFrame:
    h = turbine_health().set_index("turbine_id")
    g = c.window(c.gen_enriched(), c.ref_date(), window).sort_values("date")
    temp_slope = g.groupby("turbine_id")["gearbox_temp_c"].apply(_slope)
    down_slope = g.groupby("turbine_id")["downtime_hours"].apply(_slope)
    h["temp_slope"] = temp_slope.reindex(h.index).fillna(0.0)
    h["down_slope"] = down_slope.reindex(h.index).fillna(0.0)
    h["risk"] = ((100 - h["health"]) + 6 * h["temp_slope"].clip(lower=0) + 3 * h["down_slope"].clip(lower=0)).clip(0, 100).round(0)
    h["band"] = np.select([h["risk"] >= 45, h["risk"] >= 25], ["High", "Medium"], "Low")

    def explain(r):
        out = list(r["factors"])
        if r["temp_slope"] > 0.3:
            out.append(f"Gearbox temperature rising {r['temp_slope']:.1f}°C/day")
        if r["down_slope"] > 0.15:
            out.append("Downtime trend is increasing")
        return out

    def action(r):
        if r["p_temp"] >= 10 or r["temp_slope"] > 0.5:
            return ACTIONS["temp"]
        key = max(("temp", r["p_temp"]), ("down", r["p_down"]), ("perf", r["p_perf"]), ("maint", r["p_maint"]), key=lambda kv: kv[1])
        return ACTIONS[key[0]] if key[1] > 0 else "No action needed."

    h["reasons"] = h.apply(explain, axis=1)
    h["action"] = h.apply(action, axis=1)
    return h.reset_index().sort_values("risk", ascending=False)


def downtime_forecast(days: int = 7) -> dict:
    """Expected fleet downtime hours for the next `days` days = recent run-rate + weather-driven curtailment."""
    g, d, t = c.gen_enriched(), c.ref_date(), c.turbines()
    if not c.has(g, "downtime_hours"):
        return {"available": False, "reason": "Downtime hours are not present in the generation data."}
    daily = c.window(g, d, 14).groupby("date")["downtime_hours"].sum()
    base, spread = float(daily.mean()), float(daily.std() or 0.0)
    prev7 = float(c.window(g, d, 7).groupby("date")["downtime_hours"].sum().sum())

    storm = {}
    drivers = []
    w = weather()
    if w["available"]:
        counts = t.groupby("site").size().to_dict()
        for a in w["alerts"]:
            if "advisory" in a["text"].lower():
                storm[a["date"]] = storm.get(a["date"], 0.0) + counts.get(a["site"], 0) * 1.0
                drivers.append(a["text"])

    risky = risk_scores()
    top = risky[risky["band"] == "High"]
    if len(top):
        drivers.append(f"{len(top)} high-risk turbine(s) already driving {top['down'].sum():.1f} h/day of downtime: " + ", ".join(top["turbine_id"].head(4)))

    rows = []
    for i in range(1, days + 1):
        day = d + pd.Timedelta(days=i)
        expected = base + storm.get(day, 0.0)
        rows.append({"date": day, "expected_hours": expected, "low": max(0.0, expected - spread), "high": expected + spread,
                     "weather_driven_hours": storm.get(day, 0.0)})
    total = sum(r["expected_hours"] for r in rows)
    return {"available": True, "days": rows, "total_expected_hours": total,
            "total_low": sum(r["low"] for r in rows), "total_high": sum(r["high"] for r in rows),
            "previous_period_hours": prev7, "change_pct": c.pct_change(total, prev7), "drivers": drivers,
            "method": "14-day downtime run-rate plus 1 h per turbine at sites with a high-wind advisory"}


def insights() -> dict:
    r = risk_scores()
    cols = ["turbine_id", "site", "risk", "band", "health", "reasons", "action"]
    return {"as_of": c.ref_date(), "top_risks": r[cols].head(10), "high_risk_count": int((r["band"] == "High").sum()),
            "medium_risk_count": int((r["band"] == "Medium").sum()), "downtime_forecast": downtime_forecast()}
