"""Maintenance intelligence: priority queue, technician load, calendar, planned-vs-reactive trend and alerts."""
import pandas as pd

from analytics import common as c
from analytics.health import turbine_health

PRIORITY_RANK = {"High": 0, "Medium": 1, "Low": 2}


def _jobs() -> pd.DataFrame:
    m = c.maintenance().merge(c.turbines()[["turbine_id", "site"]], on="turbine_id", how="left")
    m["technician"] = m["technician"].fillna("Unassigned")
    return m


def _job_dict(r, d) -> dict:
    due = (r["scheduled_date"] - d).days
    return {
        "job_id": r["job_id"], "turbine_id": r["turbine_id"], "site": r["site"], "type": r["type"], "priority": r["priority"],
        "status": r["status"], "scheduled_date": r["scheduled_date"], "due_in_days": due, "overdue": bool(due < 0),
        "technician": r["technician"], "description": r["description"],
    }


def open_jobs() -> list:
    d, m = c.ref_date(), _jobs()
    o = m[m["status"] != "Completed"].copy()
    o["rank"] = o["priority"].map(PRIORITY_RANK)
    o = o.sort_values(["rank", "scheduled_date"])
    return [_job_dict(r, d) for _, r in o.iterrows()]


def maintenance() -> dict:
    d, m = c.ref_date(), _jobs()
    o = m[m["status"] != "Completed"]
    done = m[m["status"] == "Completed"].copy()
    done["when"] = done["completed_date"].fillna(done["scheduled_date"])

    jobs = open_jobs()
    cost_30 = done[(done["when"] > d - pd.Timedelta(days=30)) & (done["when"] <= d)]["cost_inr"].sum()
    kpis = {
        "open": len(o), "in_progress": int((o["status"] == "In Progress").sum()),
        "overdue": int((o["scheduled_date"] < d).sum()), "high_priority": int((o["priority"] == "High").sum()),
        "completed_30d": int(((done["when"] > d - pd.Timedelta(days=30)) & (done["when"] <= d)).sum()),
        "cost_30d_inr": float(cost_30),
    }

    # technician load
    tech = o.groupby("technician").agg(
        open_jobs=("job_id", "size"), in_progress=("status", lambda s: int((s == "In Progress").sum())),
        high_priority=("priority", lambda s: int((s == "High").sum())), sites=("site", lambda s: sorted(set(s.dropna()))),
    ).reset_index().sort_values(["high_priority", "open_jobs"], ascending=False)

    # planned vs reactive, last 6 months (by scheduled month)
    mm = m.copy()
    mm["month"] = c.month_start(mm["scheduled_date"])
    mm["kind"] = mm["type"].map(lambda v: "reactive" if v == "Corrective" else "planned")
    start = c.month_start(pd.Series([d - pd.DateOffset(months=5)])).iloc[0]
    trend = mm[(mm["month"] >= start) & (mm["month"] <= d)].pivot_table(index="month", columns="kind", values="job_id", aggfunc="count", fill_value=0)
    for col in ("planned", "reactive"):
        if col not in trend:
            trend[col] = 0
    trend = trend[["planned", "reactive"]].reset_index()

    # next 14 days
    cal = []
    for i in range(14):
        day = d + pd.Timedelta(days=i)
        todays = o[o["scheduled_date"] == day]
        cal.append({"date": day, "jobs": [{"job_id": r["job_id"], "turbine_id": r["turbine_id"], "type": r["type"], "priority": r["priority"]}
                                          for _, r in todays.iterrows()]})

    upcoming = [j for j in jobs if j["type"] in ("Inspection", "Preventive") and 0 <= j["due_in_days"] <= 30]
    upcoming.sort(key=lambda j: j["due_in_days"])

    h = turbine_health()
    flagged = h[(h["health"] < 70) | (h["temp_latest"] >= 80)].sort_values("health")
    alerts = [{
        "turbine_id": r["turbine_id"], "site": r["site"], "health": r["health"],
        "severity": "critical" if r["health"] < 60 else "warning",
        "message": "; ".join(r["factors"]) or "Health score below threshold",
    } for _, r in flagged.iterrows()]

    return {"as_of": d, "kpis": kpis, "tasks": jobs[:15], "technicians": tech, "trend": trend,
            "calendar": cal, "upcoming": upcoming[:10], "alerts": alerts}
