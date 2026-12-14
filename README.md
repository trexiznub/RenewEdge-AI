# RenewEdge AI

**AI-powered renewable energy operations intelligence.** Upload your turbine register, SCADA generation, maintenance jobs and weather files, and every dashboard, forecast, report and Copilot answer is calculated from *your* data.

```
renewedge/
├── frontend/                 React + Vite + Tailwind + Recharts + Leaflet + Framer Motion
│   └── src/
│       ├── components/       shared UI (shell, cards, toasts, theme) + landing/ marketing sections
│       ├── pages/            Landing + one page per dashboard (Overview, Operations, ...)
│       ├── charts/           theme-aware chart wrappers (trend, bars, donut)
│       ├── dashboard/        composite widgets (map, turbine table, upload, chat, twin ...)
│       └── api/              fetch client, data-version context, useApi hook
├── backend/                  FastAPI
│   ├── main.py               app, CORS, error handlers, serves the built frontend
│   ├── api/                  HTTP routes (datasets, dashboard, ai, reports)
│   ├── models/               dataset contracts (required/optional columns, aliases) + request models
│   ├── services/             data store (sample vs uploaded), validation/cleaning, settings, serialization
│   ├── analytics/            health, fleet, operations, maintenance, financial, esg, weather
│   └── ai/                   predictor (risk + downtime forecast) and Copilot
├── data/
│   ├── turbines.csv  generation.csv  maintenance.csv  weather.csv   sample data
│   ├── esg.csv                                                       optional sample ESG inputs
│   ├── generate_sample_data.py                                       regenerate the sample data
│   └── uploads/                                                      client uploads land here (git-ignored)
└── README.md
```

## Quick start

**Requirements:** Python 3.10+ and Node 20+.

```bash
# 1) backend  (http://localhost:8000, API docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 2) frontend  (http://localhost:5173), in a second terminal
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. The landing page is at `/`; the working platform is at `/app`.

**Single-process / production-style:** `cd frontend && npm run build`, then run `uvicorn main:app --port 8000` from `backend/`. The API now also serves the built app at <http://localhost:8000>.

## Protecting uploads and settings

Endpoints that change data (upload, revert, settings) are protected:

* **Locally**, with no extra setup, they only accept requests from the same machine (`localhost`), so the dev setup above just works.
* **On a server**, set an admin token before starting the backend. Anyone can then view the dashboards, but only people with the token can change data. They enter it once in the Data Center (it's kept in their browser).

```bash
export RENEWEDGE_ADMIN_TOKEN="$(openssl rand -hex 24)"
```

Always set the token when the app sits behind a reverse proxy (nginx, a load balancer, etc.): the proxy makes every visitor look like `localhost`. Without the token, a public server is read-only.

## Live demo (GitHub Pages)

Every push to `main` publishes a read-only demo at **https://trexiznub.github.io/RenewEdge-AI/** (workflow: `.github/workflows/pages.yml`).

GitHub Pages only serves static files, so it can't run the FastAPI backend. Instead, the workflow runs `backend/scripts/export_static.py` to save every API response for the bundled sample data as JSON, then builds the frontend with `VITE_DEMO=1` so it reads those files. In the demo all pages, charts, report downloads and the Copilot's built-in answers work; uploads and settings changes are turned off.

To try the demo build locally:

```bash
python backend/scripts/export_static.py frontend/public/demo-api
cd frontend && VITE_DEMO=1 npx vite build --base=/RenewEdge-AI/ && cp dist/index.html dist/404.html
```

## Using your own data

Open **Data Center** (`/app/data`) and drop your files in. You can upload several at once: each file's type is detected from its column headers, cleaned, and becomes the active dataset. Every page refreshes immediately. "Replace", "Template" and "Use sample" buttons on each dataset card let you manage files one by one.

Accepted: `.csv`, `.tsv`, `.xlsx`. Headers are matched flexibly (`WTG ID`, `Generation (MWh)` and `Timestamp` all work), dates may be ISO or day-first (`31/07/2026`), and sub-daily SCADA rows are aggregated to daily automatically.

| Dataset | Required columns | Optional columns |
|---|---|---|
| `turbines` | `turbine_id, site, manufacturer, capacity_mw` | `state, latitude, longitude, model, commissioned_date` |
| `generation` | `date, turbine_id, energy_mwh` | `wind_speed_ms, gearbox_temp_c, downtime_hours` |
| `maintenance` | `turbine_id, type, status, scheduled_date` | `job_id, priority, completed_date, cost_inr, technician, description` |
| `weather` | `date, site, wind_speed_ms` | `wind_direction_deg, temperature_c, humidity_pct, gust_ms` |
| `esg` *(optional)* | `month` | `scope1_tco2e, scope2_tco2e, water_kl, waste_t, incidents, recordable_incidents, lost_time_injuries, man_hours` |

Optional columns unlock more analysis (for example, `downtime_hours` enables availability and downtime cost; `gearbox_temp_c` feeds the health score). Missing ones never break a page: the related charts say what to add. Download exact templates from the Data Center.

Notes:

* `turbine_id` and `site` values must match across files (the Data Center's *Data health* panel flags mismatches).
* Rows in `weather` dated **after** your latest generation day are treated as the forecast.
* Sites are placed on the map from `latitude`/`longitude`, or from the `state` name if coordinates are missing.
* `esg.csv` is an addition to the four core files: scope, water, waste and safety figures can't be derived from SCADA data.

## How the numbers are calculated

| Metric | Definition |
|---|---|
| "Today" | The latest day present in `generation` |
| Availability | `1 - downtime_hours / (turbine-days × 24)` |
| Capacity factor | `energy / (rated MW × 24 h)` |
| Revenue | `energy × tariff` (₹/kWh, editable in Data Center; default 3.2) |
| Downtime loss | `downtime h × rated MW × fleet capacity factor that day × tariff` |
| Carbon avoided | `MWh × grid emission factor` (editable; default 0.716 tCO₂/MWh. Set your applicable CEA value) |
| Health score (0-100) | `100 − gearbox-temperature − downtime − output-shortfall-vs-site − maintenance-backlog` penalties, each capped; the *reasons* are shown per turbine |
| Failure risk | `(100 − health) + 6 × rising temperature slope + 3 × rising downtime slope` (14-day trends) |
| Downtime forecast | 14-day downtime run-rate + weather-driven curtailment at sites with a high-wind advisory |
| Expected generation | Generic power curve, scaled to match your own output over the last 30 days |
| TRIR / LTIFR | `recordables × 200,000 / man-hours` / `lost-time injuries × 1,000,000 / man-hours` |
| "Retained after maintenance" | `revenue − maintenance job cost`. Only job costs are in the data; it is **not** a full operating margin |

The risk and forecast models are transparent heuristics, not trained ML models. `ai/predictor.py` is written so a trained model can replace `risk_scores()` without touching the API or UI.

## AI Copilot

Works out of the box with a built-in engine: it detects the question's intent, runs the real analytics, and writes the answer (with a table where useful). To have an LLM phrase answers instead, set an environment variable before starting the backend:

```bash
export OPENAI_API_KEY=sk-...        # optional
export OPENAI_MODEL=gpt-4o-mini     # optional
```

The Copilot endpoint is open to anyone who can view the app, so with a key set each question costs you an LLM call; keep the server private if that matters.

The model receives a compact JSON snapshot of your fleet and is instructed to answer only from it. If the call fails, the built-in engine answers instead. Your data leaves your infrastructure only when this key is set.

## API

Interactive docs at `/docs`. Main endpoints:

```
GET    /api/datasets                     status, row counts, date ranges, cross-file issues
POST   /api/datasets/upload              multipart `files` (+ optional `dataset` to force type)
DELETE /api/datasets[/{name}]            revert to sample data
GET    /api/datasets/{name}/template     CSV template
GET/PUT/DELETE /api/settings             tariff, emission factor
# POST/PUT/DELETE need the X-Admin-Token header when RENEWEDGE_ADMIN_TOKEN is set
GET    /api/fleet/overview | sites | turbines
GET    /api/operations?days=30
GET    /api/maintenance   /api/financial   /api/esg   /api/weather?site=
GET    /api/ai/insights                  risk ranking + downtime forecast
POST   /api/ai/copilot                   {"question": "..."}
GET    /api/reports/{kind}.csv           turbine-health | maintenance-plan | risk-forecast | financial-monthly | kpi-summary
```

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest -q tests
```

GitHub Actions runs these tests, `npm audit` and the frontend build on every pull request.

## Regenerating the sample data

```bash
cd data && python generate_sample_data.py --end 2026-10-07 --days 90
```

## Known limitations

* **Single workspace.** Uploads are stored in `data/uploads/` and shared by everyone using that server. The admin token protects changes, but there are no user accounts or multi-tenancy, and anyone who can reach the server can view the dashboards. Put it behind your own auth/VPN if the data is confidential, or run one instance per client.
* **Wind only.** The data model is turbines. Solar and battery assets are on the roadmap.
* Uploaded files are cached in memory per process; for very large fleets (millions of rows) move storage to a database (the `services/data_store.py` interface is the seam for this).
