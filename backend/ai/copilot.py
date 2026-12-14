"""RenewEdge Copilot.

Every answer is computed from the client's own data. Two engines share the same grounding:

* rules engine (default, offline): intent detection -> analytics functions -> written answer + table
* LLM engine (optional): set OPENAI_API_KEY (and optionally OPENAI_MODEL). The model receives a compact JSON
  snapshot of the fleet and is instructed to answer only from it. Any failure falls back to the rules engine.
"""
import json
import os

import pandas as pd

from ai import predictor
from analytics import common as c
from analytics import esg as esg_mod
from analytics import financial, fleet, maintenance, operations, weather
from services.serialize import to_py

SUGGESTIONS = [
    "Which wind farm is performing the worst?", "What is today's revenue?", "Which turbines require maintenance?",
    "Predict downtime next week", "How can we improve availability?", "What are our ESG risks?",
]

# Order matters on ties: the first intent with the highest score wins (so "ESG risks" goes to ESG, not turbine risk).
INTENTS = {
    "worst": ["worst", "underperform", "weakest", "poorest", "lowest", "performing"],
    "revenue": ["revenue", "income", "earn", "money", "tariff", "sales"],
    "maintenance": ["maintenance", "require", "service", "repair", "attention", "inspect", "turbines need"],
    "weather": ["weather", "wind speed", "wind forecast", "storm", "gust", "wind condition"],
    "esg": ["esg", "carbon", "emission", "sustainab", "safety", "trir", "water", "scope"],
    "risk": ["risk", "fail", "breakdown", "break down", "health", "likely to"],
    "forecast": ["predict", "forecast", "next week", "downtime", "expect"],
    "improve": ["improve", "increase", "boost", "optimi", "availability"],
    "generation": ["generation", "generate", "energy", "output", "production", "capacity factor"],
}


def inr(x) -> str:
    x = float(x)
    return f"₹{x / 1e7:.2f} Cr" if abs(x) >= 1e7 else f"₹{x / 1e5:.1f} L" if abs(x) >= 1e5 else f"₹{x:,.0f}"


def _reply(title, answer, table=None, follow_up=None, source="rules"):
    return {"title": title, "answer": answer, "table": table, "suggestions": follow_up or [], "source": source}


# ------------------------------------------------------------------ rules engine
def _worst():
    sites = pd.DataFrame(fleet.sites())
    sites["score"] = 0.5 * sites["availability"].fillna(100) + 0.5 * sites["avg_health"]
    sites = sites.sort_values("score")
    w = sites.iloc[0]
    fin = financial.financial()["by_site"]
    loss = fin.loc[fin["site"] == w["site"], "downtime_cost"]
    risky = predictor.risk_scores()
    bad = risky[(risky["site"] == w["site"]) & (risky["band"] != "Low")].head(3)
    lines = [f"**{w['site']}** is the weakest site right now: availability **{w['availability']:.1f}%** over the last 7 days, "
             f"average turbine health **{w['avg_health']:.0f}/100**, capacity factor {w['capacity_factor']:.1f}%."]
    if len(loss) and loss.iloc[0] > 0:
        lines.append(f"Estimated generation lost to downtime over 30 days: **{inr(loss.iloc[0])}**.")
    if len(bad):
        lines.append("Main drivers: " + "; ".join(f"**{r['turbine_id']}** ({r['reasons'][0] if r['reasons'] else 'low health'})" for _, r in bad.iterrows()) + ".")
        lines.append(f"Recommended: {bad.iloc[0]['action']}")
    table = {"columns": ["Site", "Availability", "Avg health", "Status"],
             "rows": [[r["site"], f"{r['availability']:.1f}%" if pd.notna(r["availability"]) else "n/a", f"{r['avg_health']:.0f}", r["status"]]
                      for _, r in sites.head(5).iterrows()]}
    return _reply("Underperformance analysis", "\n\n".join(lines), table, ["Which turbines require maintenance?", "How can we improve availability?"])


def _revenue():
    k = {x["key"]: x for x in fleet.overview()["kpis"]}
    fin = financial.financial()
    d = c.ref_date()
    g = c.gen_enriched()
    today = g[g["date"] == d]
    top = today.groupby("site")["energy_mwh"].sum().sort_values(ascending=False)
    tariff = fleet.overview()["tariff_inr_per_kwh"]
    delta = k["revenue"].get("delta")
    lines = [f"Revenue for **{d:%d %b %Y}** is **{inr(k['revenue']['value'])}** from {k['generation']['value']:,.0f} MWh at ₹{tariff:.2f}/kWh"
             + (f", {delta:+.1f}% vs the previous 7-day average." if delta is not None else "."),
             f"Last 30 days: **{inr(fin['kpis']['revenue_30d'])}**. Projected next {fin['forecast']['horizon_days']} days: **{inr(fin['forecast']['projected_revenue'])}**.",
             f"Top site today: **{top.index[0]}** ({top.iloc[0]:,.0f} MWh)."]
    return _reply("Revenue summary", "\n\n".join(lines), None, ["Which wind farm is performing the worst?", "Predict downtime next week"])


def _maintenance():
    risky = predictor.risk_scores()
    need = risky[risky["band"] != "Low"].head(8)
    mt = maintenance.maintenance()["kpis"]
    if need.empty:
        txt = f"No turbines are currently flagged. There are {mt['open']} open jobs ({mt['overdue']} overdue)."
        return _reply("Maintenance priorities", txt, None, ["Predict downtime next week"])
    lines = [f"**{(risky['band'] == 'High').sum()} high-risk** and **{(risky['band'] == 'Medium').sum()} medium-risk** turbines need attention. "
             f"There are {mt['open']} open jobs, {mt['overdue']} overdue and {mt['high_priority']} high priority.",
             f"Start with **{need.iloc[0]['turbine_id']}** at {need.iloc[0]['site']}: {need.iloc[0]['action']}"]
    table = {"columns": ["Turbine", "Site", "Risk", "Main reason"],
             "rows": [[r["turbine_id"], r["site"], f"{r['risk']:.0f} ({r['band']})", (r["reasons"] or ["-"])[0]] for _, r in need.iterrows()]}
    return _reply("Maintenance priorities", "\n\n".join(lines), table, ["Predict downtime next week", "How can we improve availability?"])


def _risk():
    risky = predictor.risk_scores()
    if risky.empty:
        return _reply("Failure risk", "No turbines with generation data were found, so there is nothing to rank yet.")
    top = risky.head(8)
    high, med = int((risky["band"] == "High").sum()), int((risky["band"] == "Medium").sum())
    first = top.iloc[0]
    lines = [f"**{high} high-risk** and **{med} medium-risk** turbines out of {len(risky)}.",
             f"Highest risk: **{first['turbine_id']}** at {first['site']} (risk **{first['risk']:.0f}**"
             + (f", {first['reasons'][0]}" if first["reasons"] else "") + f"). Recommended: {first['action']}"]
    table = {"columns": ["Turbine", "Site", "Risk", "Health", "Main reason"],
             "rows": [[r["turbine_id"], r["site"], f"{r['risk']:.0f} ({r['band']})", f"{r['health']:.0f}", (r["reasons"] or ["-"])[0]]
                      for _, r in top.iterrows()]}
    return _reply("Failure risk ranking", "\n\n".join(lines), table, ["Which turbines require maintenance?", "Predict downtime next week"])


def _forecast():
    f = predictor.downtime_forecast()
    if not f["available"]:
        return _reply("Downtime forecast", f["reason"])
    chg = f["change_pct"]
    lines = [f"Expected fleet downtime next 7 days: **{f['total_expected_hours']:.0f} hours** (range {f['total_low']:.0f} to {f['total_high']:.0f}), "
             + (f"{chg:+.0f}% vs the last 7 days ({f['previous_period_hours']:.0f} h)." if chg is not None else "")]
    if f["drivers"]:
        lines.append("Drivers:\n" + "\n".join(f"- {d}" for d in f["drivers"]))
    lines.append(f"Method: {f['method']}.")
    table = {"columns": ["Day", "Expected hours", "Of which weather"],
             "rows": [[r["date"].strftime("%a %d %b"), f"{r['expected_hours']:.0f}", f"{r['weather_driven_hours']:.0f}"] for r in f["days"]]}
    return _reply("Downtime forecast", "\n\n".join(lines), table, ["Which turbines require maintenance?", "What are our ESG risks?"])


def _improve():
    risky, g, d = predictor.risk_scores(), c.gen_enriched(), c.ref_date()
    n = max(g[g["date"] == d]["turbine_id"].nunique(), 1)
    top = risky.head(3)
    gain = float(top["down"].fillna(0).sum() / (n * 24) * 100)
    mt = maintenance.maintenance()
    trend = pd.DataFrame(mt["trend"])
    react = float(trend["reactive"].sum() / max(trend[["planned", "reactive"]].sum().sum(), 1) * 100) if len(trend) else 0
    levers = [f"**Fix the top-3 risk turbines** ({', '.join(top['turbine_id'])}). Their recent downtime equals about **+{gain:.1f} pts** of fleet availability.",
              f"**Shift reactive work to planned.** {react:.0f}% of jobs in the last 6 months were reactive; each planned service avoids an unplanned outage.",
              f"**Clear the backlog.** {mt['kpis']['overdue']} job(s) are overdue and {mt['kpis']['high_priority']} are high priority."]
    w = weather.weather()
    if w["available"] and w["alerts"]:
        levers.append("**Prepare for weather.** " + w["alerts"][0]["text"])
    return _reply("Availability improvement plan", "\n\n".join(f"{i + 1}. {t}" for i, t in enumerate(levers)), None,
                  ["Which turbines require maintenance?", "Predict downtime next week"])


def _esg():
    e = esg_mod.esg()
    lines = [f"Carbon avoided in the last 30 days: **{e['carbon_avoided_30d_t']:,.0f} tCO₂** from {e['renewable_30d_mwh']:,.0f} MWh of renewable energy."]
    lines += [f"- {r['text']}" for r in e["risks"]]
    return _reply("ESG risk summary", "\n\n".join(lines[:1]) + "\n\n" + "\n".join(lines[1:]), None, ["What is today's revenue?", "Predict downtime next week"])


def _weather():
    w = weather.weather()
    if not w["available"]:
        return _reply("Weather", "No weather data is loaded. Upload weather.csv in the Data Center.")
    cur = w["current"]
    lines = [f"Current fleet wind: **{cur['wind_speed_ms']:.1f} m/s** from {cur.get('direction_label') or 'n/a'}."]
    lines += [f"- {a['text']}" for a in w["alerts"]] or ["No weather alerts in the forecast window."]
    if w.get("forecast_total_mwh"):
        lines.append(f"\nExpected generation over the forecast window: **{w['forecast_total_mwh']:,.0f} MWh**.")
    return _reply("Weather outlook", "\n".join(lines), None, ["Predict downtime next week"])


def _generation():
    o = operations.operations(30)["summary"]
    lines = [f"Last 30 days: **{o['energy_mwh']:,.0f} MWh** at an average capacity factor of **{o['avg_capacity_factor']:.1f}%**"
             + (f" and availability of {o['availability']:.1f}%." if o["availability"] is not None else "."),
             f"Best site: **{o['best_site']}**. Weakest: **{o['weakest_site']}**."]
    return _reply("Generation summary", "\n\n".join(lines), None, ["Which wind farm is performing the worst?"])


def _fallback():
    k = {x["key"]: x for x in fleet.overview()["kpis"]}
    av = k["availability"]["value"]
    txt = (f"Fleet snapshot: **{k['turbines']['value']} turbines** across {k['wind_farms']['value']} sites, "
           + (f"availability **{av:.1f}%**, " if av is not None else "") + f"today's generation **{k['generation']['value']:,.0f} MWh** "
           f"and revenue **{inr(k['revenue']['value'])}**.\n\nI can go deeper on revenue, maintenance priorities, downtime forecasts, availability, weather and ESG.")
    return _reply("Fleet snapshot", txt, None, SUGGESTIONS[:4])


HANDLERS = {"risk": _risk, "worst": _worst, "revenue": _revenue, "maintenance": _maintenance, "forecast": _forecast, "improve": _improve,
            "esg": _esg, "weather": _weather, "generation": _generation}


def detect_intent(q: str):
    q = q.lower()
    scores = {k: sum(w in q for w in words) for k, words in INTENTS.items()}
    best = max(scores, key=scores.get)
    return best if scores[best] > 0 else None


# ------------------------------------------------------------------ optional LLM engine
def _snapshot() -> dict:
    ov = fleet.overview()
    return to_py({
        "as_of": ov["as_of"], "kpis": ov["kpis"], "sites": fleet.sites(),
        "top_risks": predictor.insights()["top_risks"], "downtime_forecast": predictor.downtime_forecast(),
        "financial_30d": financial.financial()["kpis"], "maintenance": maintenance.maintenance()["kpis"],
        "weather_alerts": weather.weather()["alerts"], "esg_risks": esg_mod.esg()["risks"],
    })


def _llm_answer(question: str):
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        return None
    try:
        from openai import OpenAI

        resp = OpenAI(api_key=key).chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"), temperature=0.2,
            messages=[
                {"role": "system", "content": "You are RenewEdge Copilot, an operations analyst for a wind-energy operator. Answer ONLY from the JSON fleet snapshot. "
                 "Be concise and specific: name sites and turbines, give numbers with units, end with one recommended action. Use **bold** for key figures. "
                 "If the snapshot does not contain the answer, say so. Currency is INR."},
                {"role": "user", "content": f"Fleet snapshot:\n{json.dumps(_snapshot())}\n\nQuestion: {question}"},
            ])
        return _reply("Copilot", resp.choices[0].message.content.strip(), None, SUGGESTIONS[:3], source="llm")
    except Exception:  # noqa: BLE001 - never let the optional LLM break the product
        return None


def answer(question: str) -> dict:
    llm = _llm_answer(question)
    if llm:
        return llm
    intent = detect_intent(question)
    return HANDLERS.get(intent, _fallback)()
