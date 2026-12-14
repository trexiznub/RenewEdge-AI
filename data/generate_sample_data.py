#!/usr/bin/env python3
"""Generate the sample datasets that ship with RenewEdge AI.

    python generate_sample_data.py --end 2026-10-07 --days 90

Writes turbines.csv, generation.csv, maintenance.csv, weather.csv and esg.csv next to
this script. Pure standard library, deterministic (seeded) output.

The data is synthetic. A handful of turbines are deliberately "troubled" (rising gearbox
temperature, growing downtime) so the analytics and AI features have something to find.
"""
import argparse
import csv
import math
import random
from datetime import date, timedelta
from pathlib import Path

OUT = Path(__file__).resolve().parent

# code, name, state, lat, lon, manufacturer, model, MW/turbine, count, mean wind m/s, prevailing dir, mean temp C
SITES = [
    ("KA", "Karnataka Wind Farm", "Karnataka", 14.23, 76.40, "Vestas", "V150-4.2", 4.2, 6, 7.6, 250, 27),
    ("TN", "Tamil Nadu Coastal Wind Farm", "Tamil Nadu", 8.93, 77.55, "GE Vernova", "2.7-120", 2.7, 6, 8.4, 255, 30),
    ("GJ", "Gujarat Kutch Wind Farm", "Gujarat", 23.25, 69.67, "Suzlon", "S120-2.1", 2.1, 5, 6.9, 240, 31),
    ("RJ", "Rajasthan Wind Cluster", "Rajasthan", 26.92, 70.90, "Siemens Gamesa", "SG 3.4-132", 3.4, 6, 7.5, 235, 32),
    ("MH", "Maharashtra Satara Wind Farm", "Maharashtra", 17.68, 73.99, "Vestas", "V150-4.2", 4.2, 4, 7.0, 260, 26),
    ("AP", "Andhra Pradesh Anantapur Wind Farm", "Andhra Pradesh", 14.68, 77.60, "Suzlon", "S120-2.1", 2.1, 5, 6.9, 245, 29),
    ("MP", "Madhya Pradesh Dewas Wind Farm", "Madhya Pradesh", 22.96, 76.05, "Siemens Gamesa", "SG 3.4-132", 3.4, 4, 6.3, 230, 29),
    ("TS", "Telangana Nagarkurnool Wind Farm", "Telangana", 16.48, 78.32, "GE Vernova", "2.7-120", 2.7, 4, 6.1, 250, 30),
]

# turbine -> severity (0..1). Drives temperature ramp and downtime over the last 4 weeks.
TROUBLED = {"RJ-T03": 1.0, "RJ-T05": 0.95, "RJ-T01": 0.7, "MP-T02": 0.75, "TN-T04": 0.65, "GJ-T02": 0.6, "AP-T03": 0.5}
STALE_SERVICE = {"KA-T05", "MH-T02", "TS-T03"}  # last service >240 days ago

TECHS = {
    "KA": ["A. Rao", "S. Iyer", "K. Nair"], "TN": ["S. Iyer", "K. Nair", "A. Rao"],
    "AP": ["A. Rao", "K. Nair"], "TS": ["A. Rao", "S. Iyer"],
    "GJ": ["M. Khan", "P. Verma"], "MH": ["M. Khan", "P. Verma"],
    "RJ": ["R. Singh", "M. Khan"], "MP": ["P. Verma", "R. Singh"],
}
CORRECTIVE_DESC = [
    "Gearbox oil temperature alarm: inspect cooling circuit and bearings",
    "Yaw drive fault: replace yaw motor brake",
    "Blade pitch system error: recalibrate pitch encoder",
    "Generator vibration above threshold: balance and inspect",
    "Anemometer drift: replace and recalibrate sensor",
    "Converter fault: replace IGBT module",
]


def power_cf(v: float) -> float:
    if v < 3 or v > 25:
        return 0.0
    if v >= 12:
        return 1.0
    return ((v - 3) / 9) ** 2


def write(name, header, rows):
    with open(OUT / name, "w", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(header)
        w.writerows(rows)
    print(f"  {name:<18} {len(rows):>6} rows")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--end", default="2026-10-07", help="last observed day (YYYY-MM-DD)")
    ap.add_argument("--days", type=int, default=90)
    args = ap.parse_args()

    rnd = random.Random(42)
    end = date.fromisoformat(args.end)
    dates = [end - timedelta(days=args.days - 1 - i) for i in range(args.days)]
    fdates = [end + timedelta(days=i) for i in range(1, 6)]
    n_days = len(dates)

    # ---- site-level wind (shared by turbines + weather) ----
    site_wind = {}
    for code, *_rest, mean, _dir, _t in SITES:
        phase = rnd.uniform(0, 6.28)
        series = {}
        for i, d in enumerate(dates + fdates):
            v = mean + 1.5 * math.sin(i / 5.5 + phase) + rnd.gauss(0, 1.1)
            series[d] = max(1.5, min(16.0, v))
        site_wind[code] = series
    site_wind["RJ"][fdates[2]] = 17.2  # forecast storm so the weather alert has something to say
    site_wind["RJ"][fdates[3]] = 15.1

    print("Writing sample data to", OUT)

    # ---- turbines ----
    t_rows, t_meta = [], []
    for code, name, state, lat, lon, mk, model, mw, count, *_ in SITES:
        for k in range(1, count + 1):
            tid = f"{code}-T{k:02d}"
            t_rows.append([tid, name, state, round(lat + rnd.uniform(-.06, .06), 4), round(lon + rnd.uniform(-.06, .06), 4),
                           mk, model, mw, f"{rnd.randint(2016, 2022)}-{rnd.randint(1, 12):02d}-15"])
            t_meta.append((tid, code, mw))
    write("turbines.csv", ["turbine_id", "site", "state", "latitude", "longitude", "manufacturer", "model",
                           "capacity_mw", "commissioned_date"], t_rows)

    # ---- generation (daily per turbine) ----
    site_mean_temp = {s[0]: s[11] for s in SITES}
    g_rows = []
    for tid, code, mw in t_meta:
        sev = TROUBLED.get(tid, 0.0)
        for i, d in enumerate(dates):
            ramp = max(0.0, (i - (n_days - 28)) / 28)
            v = max(0.5, site_wind[code][d] + rnd.gauss(0, 0.35))
            down = 0.0
            if sev:
                if rnd.random() < 0.15 + 0.6 * sev * ramp:
                    down = rnd.uniform(2, 6 + 10 * sev * ramp)
            elif rnd.random() < 0.10:
                down = rnd.choice([0.5, 1, 1.5, 2, 3])
            cf = power_cf(v)
            energy = mw * 24 * cf * (1 - down / 24) * rnd.uniform(0.96, 1.03)
            temp = 50 + 14 * cf + (site_mean_temp[code] - 25) * 0.35 + rnd.gauss(0, 1.4) + 30 * sev * ramp
            g_rows.append([d.isoformat(), tid, round(energy, 2), round(v, 2), round(temp, 1), round(down, 2)])
    write("generation.csv", ["date", "turbine_id", "energy_mwh", "wind_speed_ms", "gearbox_temp_c", "downtime_hours"], g_rows)

    # ---- weather (observed + 5 forecast days) ----
    w_rows = []
    for code, name, state, lat, lon, mk, model, mw, count, mean, wdir, tbase in SITES:
        for i, d in enumerate(dates + fdates):
            v = site_wind[code][d]
            gust = v * (1.42 if (code == "RJ" and d in (fdates[2], fdates[3])) else 1.33) + rnd.gauss(0, 0.6)
            w_rows.append([d.isoformat(), name, round(v, 2), round((wdir + rnd.gauss(0, 18)) % 360),
                           round(tbase + 3 * math.sin(i / 9) + rnd.gauss(0, 1.3), 1),
                           round(max(25, min(95, 60 + rnd.gauss(0, 10)))), round(max(v, gust), 1)])
    write("weather.csv", ["date", "site", "wind_speed_ms", "wind_direction_deg", "temperature_c", "humidity_pct", "gust_ms"], w_rows)

    # ---- maintenance ----
    jobs, n = [], 1000

    def job(tid, code, typ, status, prio, sched, done, cost, desc):
        nonlocal n
        n += 1
        jobs.append([f"WO-{n}", tid, typ, status, prio, sched.isoformat(), done.isoformat() if done else "",
                     cost if cost is not None else "", rnd.choice(TECHS[code]), desc])

    for tid, code, mw in t_meta:
        stale = tid in STALE_SERVICE
        for _ in range(1 if stale else rnd.choice([1, 2])):
            s = end - timedelta(days=rnd.randint(260, 320) if stale else rnd.randint(18, 170))
            job(tid, code, "Preventive", "Completed", "Low", s, s + timedelta(days=rnd.randint(0, 3)),
                rnd.randint(45, 130) * 1000, "Scheduled preventive service")
        if rnd.random() < 0.3 and not stale:
            s = end - timedelta(days=rnd.randint(12, 150))
            job(tid, code, "Corrective", "Completed", rnd.choice(["Medium", "High"]), s, s + timedelta(days=rnd.randint(1, 4)),
                rnd.randint(150, 900) * 1000, rnd.choice(CORRECTIVE_DESC))
    code_of = {tid: code for tid, code, _ in t_meta}
    for tid, sev in TROUBLED.items():
        job(tid, code_of[tid], "Corrective", "In Progress" if tid == "RJ-T03" else "Open", "High" if sev >= .8 else "Medium" if sev >= .4 else "Low",
            end - timedelta(days=rnd.randint(0, 2)), None, None, CORRECTIVE_DESC[0])
    plain = [t for t in t_meta if t[0] not in TROUBLED]
    rnd.shuffle(plain)
    for tid, code, _ in plain[:7]:
        job(tid, code, "Corrective", "Open", "Medium", end + timedelta(days=rnd.randint(0, 6)), None, None, rnd.choice(CORRECTIVE_DESC[1:]))
    for tid, code, _ in plain[7:13]:
        job(tid, code, "Preventive", "Open", "Low", end + timedelta(days=rnd.randint(3, 40)), None, None, "Scheduled preventive service")
    for tid, code, _ in plain[13:17]:
        job(tid, code, "Inspection", "Open", "Medium", end + timedelta(days=rnd.randint(1, 21)), None, None, "Annual blade and tower inspection")
    for tid in STALE_SERVICE:
        job(tid, code_of[tid], "Preventive", "Open", "Medium", end - timedelta(days=rnd.randint(3, 20)), None, None, "Overdue preventive service")
    write("maintenance.csv", ["job_id", "turbine_id", "type", "status", "priority", "scheduled_date", "completed_date",
                              "cost_inr", "technician", "description"], jobs)

    # ---- esg (monthly, optional dataset) ----
    e_rows = []
    for k in range(5, -1, -1):
        y, m = end.year, end.month - k
        while m <= 0:
            y, m = y - 1, m + 12
        e_rows.append([f"{y}-{m:02d}-01", round(rnd.uniform(32, 46), 1), round(rnd.uniform(85, 110), 1),
                       round(rnd.uniform(1100, 1500) * (1.22 if k == 0 else 1)), round(rnd.uniform(10, 18), 1),
                       rnd.randint(1, 3), 1 if k == 3 else 0, 0, rnd.randint(48000, 56000)])
    write("esg.csv", ["month", "scope1_tco2e", "scope2_tco2e", "water_kl", "waste_t", "incidents",
                      "recordable_incidents", "lost_time_injuries", "man_hours"], e_rows)


if __name__ == "__main__":
    main()
