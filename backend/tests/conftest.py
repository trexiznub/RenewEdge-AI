"""Run every test against a throwaway copy of the sample data, so uploads never touch data/."""
import os
import shutil
import sys
import tempfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
SAMPLE = BACKEND.parent / "data"
_tmp = Path(tempfile.mkdtemp(prefix="renewedge-test-"))
for csv in SAMPLE.glob("*.csv"):
    shutil.copy(csv, _tmp / csv.name)
os.environ["RENEWEDGE_DATA_DIR"] = str(_tmp)
os.environ.pop("RENEWEDGE_ADMIN_TOKEN", None)
os.environ.pop("OPENAI_API_KEY", None)
sys.path.insert(0, str(BACKEND))

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from main import app  # noqa: E402
from services import data_store  # noqa: E402


@pytest.fixture()
def client():
    yield TestClient(app)
    data_store.reset()


@pytest.fixture()
def admin(monkeypatch):
    monkeypatch.setenv("RENEWEDGE_ADMIN_TOKEN", "test-token")
    c = TestClient(app, headers={"X-Admin-Token": "test-token"})
    yield c
    data_store.reset()
