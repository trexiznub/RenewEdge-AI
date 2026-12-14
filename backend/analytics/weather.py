"""Weather intelligence. Observed = weather rows up to the latest generation day; later rows are the forecast.

Expected generation uses a generic power curve, calibrated against the site's own recent
output (actual vs. curve over the last 30 days), so it adapts to whatever turbines the client runs.
"""
import numpy as np
import pandas as pd

from analytics import common as c
from services import data_store as ds

GUST_ADVISORY_MS = 22.0
CUT_OUT_MS = 25.0
HEAT_C = 42.0


def power_curve(v):
    v = np.asarray(v, dtype=float)
    cf = np.where(v < 3, 0.0, np.where(v >= 12, 1.0, ((v - 3) / 9) ** 2))
    return np.where(v > CUT_OUT_MS, 0.0, cf)


def _circular_mean_deg(deg: pd.Series):
    deg = deg.dropna()
    if deg.empty:
        return None
    r = np.deg2rad(deg)
    return float(np.rad2deg(np.arctan2(np.sin(r).mean(), np.cos(r).mean())) % 360)


def _compass(deg):
    if deg is None:
        return None
    return ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"][int((deg + 11.25) // 22.5) % 16]


def _calibration(site, w_obs, g, d):
    """actual / curve-predicted energy over the last 30 days for a site (or the whole fleet)."""
    gg = c.window(g if site is None else g[g["site"] == site], d, 30)
    ww = c.window(w_obs if site is None else w_obs[w_obs["site"] == site], d, 30)
    if gg.empty or ww.empty:
        return 1.0
    cap = gg.groupby("date")["capacity_mw"].sum()
    wind = ww.groupby("date")["wind_speed_ms"].mean()
    pred = (power_curve(wind.reindex(cap.index).fillna(wind.mean()).values) * cap.values * 24).sum()
    actual = gg["energy_mwh"].sum()
    return float(np.clip(actual / pred, 0.3, 1.5)) if pred > 0 else 1.0


def weather(site: str | None = None) -> dict:
    w, t, g, d = ds.get("weather"), c.turbines(), c.gen_enriched(), c.ref_date()
    sites_list = sorted(t["site"].unique())
    if w.empty:
        return {"as_of": d, "available": False, "sites": sites_list, "selected": site, "current": None, "forecast": [], "alerts": [], "by_site": []}

    obs, fc = w[w["date"] <= d], w[w["date"] > d]
    sel = w if site is None else w[w["site"] == site]

    def agg(frame):
        return frame.groupby("date").agg(
            wind_speed_ms=("wind_speed_ms", "mean"), gust_ms=("gust_ms", "max"), temperature_c=("temperature_c", "mean"),
            humidity_pct=("humidity_pct", "mean"), wind_direction_deg=("wind_direction_deg", _circular_mean_deg)).reset_index()

    sel_obs, sel_fc = agg(sel[sel["date"] <= d]), agg(sel[sel["date"] > d])
    cur = sel_obs.iloc[-1].to_dict() if len(sel_obs) else None
    if cur:
        cur["direction_label"] = _compass(cur.get("wind_direction_deg") if pd.notna(cur.get("wind_direction_deg")) else None)

    # expected generation for forecast days
    cap = float(t["capacity_mw"].sum() if site is None else t.loc[t["site"] == site, "capacity_mw"].sum())
    k = _calibration(site, obs, g, d)
    if len(sel_fc):
        sel_fc["expected_mwh"] = power_curve(sel_fc["wind_speed_ms"].values) * cap * 24 * k
        sel_fc["expected_capacity_factor"] = sel_fc["expected_mwh"] / (cap * 24) * 100
        sel_fc["direction_label"] = sel_fc["wind_direction_deg"].map(lambda v: _compass(v) if pd.notna(v) else None)

    alerts = []
    for _, r in fc.iterrows():
        label = r["date"].strftime("%a %d %b")
        gust = r["gust_ms"]
        if pd.notna(gust) and gust >= GUST_ADVISORY_MS:
            alerts.append({"level": "warning", "site": r["site"], "date": r["date"],
                           "text": f"High-wind advisory: gusts up to {gust:.0f} m/s forecast for {r['site']} on {label}. Review curtailment plan."})
        if pd.notna(r["wind_speed_ms"]) and r["wind_speed_ms"] >= CUT_OUT_MS:
            alerts.append({"level": "critical", "site": r["site"], "date": r["date"], "text": f"Cut-out wind speed forecast at {r['site']} on {label}."})
        if pd.notna(r["temperature_c"]) and r["temperature_c"] >= HEAT_C:
            alerts.append({"level": "warning", "site": r["site"], "date": r["date"], "text": f"Extreme heat ({r['temperature_c']:.0f}°C) forecast at {r['site']} on {label}: watch gearbox temperatures."})
    alerts.sort(key=lambda a: a["date"])

    by_site = obs[obs["date"] == obs["date"].max()].drop(columns=["date"]).sort_values("site")
    return {"as_of": d, "available": True, "sites": sites_list, "selected": site, "current": cur, "forecast": sel_fc,
            "alerts": alerts, "by_site": by_site, "forecast_total_mwh": float(sel_fc["expected_mwh"].sum()) if len(sel_fc) else None,
            "calibration": k}
