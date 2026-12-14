"""Data Center endpoints: upload client files, inspect what's loaded, download templates, revert to sample data."""
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response

from models.requests import SettingsUpdate
from models.schemas import SPECS
from services import data_store as store
from services import settings
from services.auth import require_admin
from services.serialize import json_response
from services.validation import DatasetError

router = APIRouter(prefix="/datasets", tags=["datasets"])
settings_router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("")
def list_datasets():
    """What is loaded for each dataset (sample or uploaded), row counts, date ranges and cross-file issues."""
    return json_response(store.status())


@router.post("/upload", dependencies=[Depends(require_admin)])
async def upload(files: list[UploadFile] = File(...), dataset: Optional[str] = Form(None)):
    """Upload one or more CSV/Excel files. Each file's dataset type is auto-detected from its columns,
    unless `dataset` forces it. Returns a per-file result so one bad file doesn't block the others."""
    limit = settings.MAX_UPLOAD_MB * 1024 * 1024
    results = []
    for f in files:
        name = f.filename or "upload.csv"
        content = await f.read()
        if len(content) > limit:
            results.append({"ok": False, "filename": name, "error": f"File is larger than {settings.MAX_UPLOAD_MB} MB."})
            continue
        try:
            results.append({"ok": True, **store.ingest(content, name, forced=dataset or None)})
        except DatasetError as exc:
            results.append({"ok": False, "filename": name, "error": exc.message, **exc.extra})
    return json_response({"results": results, "status": store.status()})


@router.delete("", dependencies=[Depends(require_admin)])
def revert_all():
    """Discard every upload and return to the bundled sample data."""
    store.reset()
    return json_response(store.status())


@router.delete("/{name}", dependencies=[Depends(require_admin)])
def revert_one(name: str):
    if name not in SPECS:
        raise HTTPException(404, f"Unknown dataset '{name}'.")
    store.reset(name)
    return json_response(store.status())


@router.get("/{name}/template")
def template(name: str):
    if name not in SPECS:
        raise HTTPException(404, f"Unknown dataset '{name}'.")
    return Response(store.template_csv(name), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="{name}_template.csv"'})


@settings_router.get("")
def read_settings():
    return json_response(settings.get_settings())


@settings_router.put("", dependencies=[Depends(require_admin)])
def write_settings(body: SettingsUpdate):
    try:
        return json_response(settings.update_settings(body.model_dump(exclude_none=True)))
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from exc


@settings_router.delete("", dependencies=[Depends(require_admin)])
def reset_settings():
    return json_response(settings.reset_settings())
