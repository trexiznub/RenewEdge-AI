"""RenewEdge AI API.

Run (from this folder):   uvicorn main:app --reload --port 8000
Interactive API docs:     http://localhost:8000/docs

If the frontend has been built (frontend/dist exists) this process also serves it, so a single
`uvicorn` command is enough for a production-style deployment.
"""
import logging
import os

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from api import ai, dashboard, datasets, reports
from services import auth, settings
from services.data_store import DatasetMissing
from services.serialize import json_response
from services.validation import DatasetError

log = logging.getLogger("renewedge")
if not auth.token_required():
    log.warning("RENEWEDGE_ADMIN_TOKEN is not set: uploads and settings changes are only accepted from localhost.")

app = FastAPI(
    title="RenewEdge AI API", version="1.0.0",
    description="Renewable energy operations intelligence: upload turbine, generation, maintenance and weather data, get analytics back.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")],
    allow_methods=["*"], allow_headers=["*"],
)


@app.exception_handler(DatasetError)
async def dataset_error(_: Request, exc: DatasetError):
    return json_response({"detail": {"message": exc.message, **exc.extra}}, 422)


@app.exception_handler(DatasetMissing)
async def dataset_missing(_: Request, exc: DatasetMissing):
    return json_response({"detail": {"message": str(exc), "dataset": exc.name}}, 409)


@app.exception_handler(Exception)
async def unexpected(request: Request, exc: Exception):
    # Log the details on the server; don't show internals (paths, data values) to the browser.
    log.exception("Unhandled error on %s %s", request.method, request.url.path)
    return json_response({"detail": {"message": "Something went wrong on the server. Check the server log for details."}}, 500)


for router in (datasets.router, datasets.settings_router, dashboard.router, ai.router, reports.router):
    app.include_router(router, prefix="/api")


@app.get("/api/health", tags=["system"])
def health():
    return {"status": "ok", "llm_enabled": bool(os.getenv("OPENAI_API_KEY")), "admin_token_required": auth.token_required()}


# ---- serve the built frontend, if present (single-process deployment) ----
DIST = settings.ROOT / "frontend" / "dist"
if (DIST / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(404)
        target = (DIST / full_path).resolve()
        if full_path and target.is_file() and DIST.resolve() in target.parents:
            return FileResponse(target)
        return FileResponse(DIST / "index.html")
