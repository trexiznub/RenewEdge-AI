"""Export the API's responses for the bundled sample data as static files, for the GitHub Pages demo.

    python scripts/export_static.py ../frontend/public/demo-api

The frontend, built with VITE_DEMO=1, reads these files instead of calling the API. File names must
match `demoPath()` in frontend/src/api/client.js.
"""
import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
# Export from a clean copy of the bundled sample data, so a developer's local uploads or
# settings changes can never end up on the public demo.
_data = Path(tempfile.mkdtemp(prefix="renewedge-export-"))
for csv in (BACKEND.parent / "data").glob("*.csv"):
    shutil.copy(csv, _data / csv.name)
os.environ["RENEWEDGE_DATA_DIR"] = str(_data)
os.environ.pop("OPENAI_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402

from ai import copilot  # noqa: E402
from main import app  # noqa: E402
from services.serialize import to_py  # noqa: E402

OPERATION_RANGES = [14, 30, 90]  # must match RANGES in frontend/src/pages/Operations.jsx


def slug(value) -> str:
    return re.sub(r"[^a-z0-9]+", "-", str(value).lower()).strip("-")


def demo_path(path: str, params: dict | None = None) -> str:
    name = path.strip("/")
    for key, value in sorted((params or {}).items()):
        if value not in (None, ""):
            name += f"__{key}-{slug(value)}"
    return name + ".json"


def main(out: Path) -> None:
    client = TestClient(app)
    out.mkdir(parents=True, exist_ok=True)

    def save(rel: str, body) -> None:
        target = out / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(body if isinstance(body, str) else json.dumps(body, separators=(",", ":")))

    def get(path: str, params: dict | None = None):
        r = client.get("/api" + path, params={k: v for k, v in (params or {}).items() if v not in (None, "")})
        r.raise_for_status()
        data = r.json()
        save(demo_path(path, params), data)
        return data

    for path in ["/datasets", "/settings", "/fleet/overview", "/fleet/sites", "/fleet/turbines", "/maintenance",
                 "/financial", "/esg", "/ai/insights", "/ai/suggestions", "/reports"]:
        get(path)
    save("health.json", {"status": "ok", "demo": True, "llm_enabled": False, "admin_token_required": False})
    for days in OPERATION_RANGES:
        get("/operations", {"days": days})
    weather = get("/weather")
    for site in weather.get("sites", []):
        get("/weather", {"site": site})

    for report in client.get("/api/reports").json():
        save(f"reports/{report['kind']}.csv", client.get(f"/api/reports/{report['kind']}.csv").text)
    for ds in client.get("/api/datasets").json()["datasets"]:
        save(f"templates/{ds['name']}.csv", client.get(f"/api/datasets/{ds['name']}/template").text)

    # Copilot: one saved answer per intent; the frontend repeats the keyword matching in detect_intent().
    answers = {intent: handler() for intent, handler in copilot.HANDLERS.items()}
    answers["_fallback"] = copilot._fallback()  # noqa: SLF001
    save("ai/copilot.json", json.loads(json.dumps(to_py({"intents": copilot.INTENTS, "answers": answers}), default=str)))
    print(f"Exported {sum(1 for _ in out.rglob('*') if _.is_file())} files to {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else BACKEND.parent / "frontend" / "public" / "demo-api").resolve())
