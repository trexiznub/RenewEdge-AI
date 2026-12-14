"""Operations intelligence: generation, capacity factor, availability and downtime trends."""
import pandas as pd

from analytics import common as c


def operations(days: int = 30) -> dict:
    g, d, t = c.gen_enriched(), c.ref_date(), c.turbines()
    w = c.window(g, d, days)
    has_down = c.has(w, "downtime_hours")

    daily = w.groupby("date").agg(
        energy_mwh=("energy_mwh", "sum"), cap=("capacity_mw", "sum"), n=("turbine_id", "size"),
        down=("downtime_hours", "sum"), wind=("wind_speed_ms", "mean"),
    ).reset_index()
    daily["capacity_factor"] = daily["energy_mwh"] / (daily["cap"] * 24) * 100
    daily["availability"] = 100 * (1 - daily["down"] / (daily["n"] * 24)) if has_down else None
    daily["avg_power_mw"] = daily["energy_mwh"] / 24

    w12 = c.window(g, d, 84).copy()
    w12["week"] = w12["date"].dt.to_period("W").dt.start_time
    weekly = w12.groupby("week").agg(down=("downtime_hours", "sum"), n=("turbine_id", "size"),
                                     energy=("energy_mwh", "sum"), cap=("capacity_mw", "sum")).reset_index()
    weekly["availability"] = 100 * (1 - weekly["down"] / (weekly["n"] * 24)) if has_down else None
    weekly["capacity_factor"] = weekly["energy"] / (weekly["cap"] * 24) * 100
    weekly = weekly.rename(columns={"week": "date", "down": "downtime_hours"})

    ndays = max(w["date"].nunique(), 1)
    by = w.groupby("site").agg(energy=("energy_mwh", "sum"), cap_days=("capacity_mw", "sum"), n=("turbine_id", "size"),
                               down=("downtime_hours", "sum")).reset_index()
    by["capacity_mw"] = by["site"].map(t.groupby("site")["capacity_mw"].sum())
    by["avg_power_mw"] = by["energy"] / (24 * ndays)
    by["capacity_factor"] = by["energy"] / (by["cap_days"] * 24) * 100
    by["availability"] = 100 * (1 - by["down"] / (by["n"] * 24)) if has_down else None
    by = by.rename(columns={"energy": "energy_mwh", "down": "downtime_hours"}).drop(columns=["cap_days", "n"])
    by = by.sort_values("capacity_factor", ascending=False)

    summary = {
        "energy_mwh": float(w["energy_mwh"].sum()),
        "avg_capacity_factor": float(w["energy_mwh"].sum() / (w["capacity_mw"].sum() * 24) * 100),
        "availability": c.availability_pct(w),
        "downtime_hours": float(w["downtime_hours"].sum()) if has_down else None,
        "best_site": by.iloc[0]["site"] if len(by) else None,
        "weakest_site": by.iloc[-1]["site"] if len(by) else None,
    }
    return {
        "as_of": d, "days": days, "summary": summary,
        "daily": daily.drop(columns=["cap", "n", "down"]), "weekly": weekly.drop(columns=["n", "energy", "cap"]),
        "by_site": by,
    }
