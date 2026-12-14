"""Turbine health score (0-100) built from transparent, explainable penalties.

    health = 100 - temperature - downtime - output shortfall - maintenance backlog

Every penalty is capped, and the factors that actually cost points are returned as plain-English
reasons so operators can see *why* a turbine scored low.
"""
import numpy as np
import pandas as pd

from analytics import common as c

WINDOW_DAYS = 14


def turbine_health(window: int = WINDOW_DAYS) -> pd.DataFrame:
    t = c.turbines().copy()
    g, m, d = c.gen_enriched(), c.maintenance(), c.ref_date()

    recent = c.window(g, d, window)
    agg = recent.groupby("turbine_id").agg(
        energy=("energy_mwh", "sum"), days=("date", "nunique"), temp=("gearbox_temp_c", "mean"),
        down=("downtime_hours", "mean"), wind=("wind_speed_ms", "mean"),
    ).reset_index()
    df = t.merge(agg, on="turbine_id", how="left")
    df["cf"] = df["energy"] / (df["capacity_mw"] * 24 * df["days"])

    latest = g[g["date"] == d].set_index("turbine_id")
    df["temp_latest"] = df["turbine_id"].map(latest["gearbox_temp_c"])
    df["energy_today"] = df["turbine_id"].map(latest["energy_mwh"])
    df["downtime_30d"] = df["turbine_id"].map(c.window(g, d, 30).groupby("turbine_id")["downtime_hours"].sum())

    # maintenance context
    done = m[m["status"] == "Completed"]
    when = done["completed_date"].fillna(done["scheduled_date"])
    df["last_maintenance"] = df["turbine_id"].map(when.groupby(done["turbine_id"]).max())
    open_jobs = m[m["status"] != "Completed"]
    df["open_jobs"] = df["turbine_id"].map(open_jobs.groupby("turbine_id").size()).fillna(0).astype(int)
    df["open_high"] = df["turbine_id"].map(open_jobs[open_jobs["priority"] == "High"].groupby("turbine_id").size()).fillna(0).astype(int)
    df["days_since_maint"] = (d - df["last_maintenance"]).dt.days

    # penalties
    temp_med = df["temp"].median()
    rel = (df["temp"] - temp_med - 8) * 1.4
    absolute = (df["temp"] - 70) * 1.2
    df["p_temp"] = pd.concat([rel, absolute], axis=1).max(axis=1).clip(0, 35).fillna(0)
    df["p_down"] = (df["down"] * 5).clip(0, 30).fillna(0)
    site_med = df.groupby("site")["cf"].transform("median")
    df["shortfall"] = ((site_med - df["cf"]) / site_med.replace(0, np.nan)).clip(lower=0)
    df["p_perf"] = (df["shortfall"] * 60).clip(0, 20).fillna(0)
    stale = (df["days_since_maint"] > 240).fillna(False)
    df["p_maint"] = (5 * df["open_high"] + np.where(stale, 4, 0)).clip(0, 12)

    df["health"] = (100 - df[["p_temp", "p_down", "p_perf", "p_maint"]].sum(axis=1)).clip(0, 100).round(0)
    df["priority"] = np.select([df["health"] < 60, df["health"] < 80], ["High", "Medium"], "Low")
    df["temp_median_fleet"] = temp_med

    def reasons(r):
        out = []
        if r["p_temp"] > 5:
            out.append(f"Gearbox temperature {r['temp']:.0f}°C ({r['temp'] - temp_med:+.0f}°C vs fleet median)")
        if r["p_down"] > 5:
            out.append(f"Downtime averaging {r['down']:.1f} h/day over the last {window} days")
        if r["p_perf"] > 4:
            out.append(f"Output {r['shortfall'] * 100:.0f}% below the site median")
        if r["open_high"]:
            out.append(f"{int(r['open_high'])} open high-priority job(s)")
        if pd.notna(r["days_since_maint"]) and r["days_since_maint"] > 240:
            out.append(f"Last service {int(r['days_since_maint'])} days ago")
        return out

    df["factors"] = df.apply(reasons, axis=1)
    return df
