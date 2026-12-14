import pytest

READ_ROUTES = [
    "/api/health", "/api/datasets", "/api/settings", "/api/fleet/overview", "/api/fleet/sites", "/api/fleet/turbines",
    "/api/operations?days=30", "/api/maintenance", "/api/financial", "/api/esg", "/api/weather", "/api/ai/insights",
    "/api/ai/suggestions", "/api/datasets/turbines/template",
]
REPORTS = ["turbine-health", "maintenance-plan", "risk-forecast", "financial-monthly", "kpi-summary"]


@pytest.mark.parametrize("path", READ_ROUTES)
def test_read_routes(client, path):
    assert client.get(path).status_code == 200


@pytest.mark.parametrize("kind", REPORTS)
def test_reports(client, kind):
    r = client.get(f"/api/reports/{kind}.csv")
    assert r.status_code == 200
    assert r.text.count("\n") > 1


def test_unknown_things_404(client):
    assert client.get("/api/reports/bogus.csv").status_code == 404
    assert client.get("/api/datasets/bogus/template").status_code == 404


def test_overview_kpis(client):
    k = {x["key"]: x["value"] for x in client.get("/api/fleet/overview").json()["kpis"]}
    assert k["turbines"] == 40 and k["wind_farms"] == 8


@pytest.mark.parametrize("question,title", [
    ("Which turbines are at highest risk?", "Failure risk ranking"),
    ("Which turbines are likely to fail?", "Failure risk ranking"),
    ("What are our ESG risks?", "ESG risk summary"),
    ("Which turbines require maintenance?", "Maintenance priorities"),
    ("Predict downtime next week", "Downtime forecast"),
    ("What is today's revenue?", "Revenue summary"),
    ("hello", "Fleet snapshot"),
])
def test_copilot_intents(client, question, title):
    r = client.post("/api/ai/copilot", json={"question": question})
    assert r.status_code == 200
    assert r.json()["title"] == title


# ---- write protection ------------------------------------------------------------------
WRITES = [
    ("put", "/api/settings", {"json": {"tariff_inr_per_kwh": 4.0}}),
    ("delete", "/api/settings", {}),
    ("delete", "/api/datasets", {}),
    ("delete", "/api/datasets/turbines", {}),
    ("post", "/api/datasets/upload", {"files": {"files": ("t.csv", b"turbine_id,site,manufacturer,capacity_mw\nT1,A,B,3\n")}}),
]


@pytest.mark.parametrize("method,path,kw", WRITES)
def test_writes_blocked_for_remote_clients_without_token(client, method, path, kw):
    # TestClient's client address is "testclient", i.e. not localhost.
    assert getattr(client, method)(path, **kw).status_code == 403


@pytest.mark.parametrize("method,path,kw", WRITES)
def test_writes_need_correct_token(admin, method, path, kw):
    r = getattr(admin, method)(path, headers={"X-Admin-Token": "wrong"}, **kw)
    assert r.status_code == 401


def test_admin_can_change_settings_and_upload(admin):
    assert admin.get("/api/health").json()["admin_token_required"] is True
    r = admin.put("/api/settings", json={"tariff_inr_per_kwh": 4.0})
    assert r.status_code == 200 and r.json()["tariff_inr_per_kwh"] == 4.0
    assert admin.delete("/api/settings").status_code == 200

    csv = b"turbine_id,site,manufacturer,capacity_mw\nT1,A,B,3\nT2,A,B,3\n"
    r = admin.post("/api/datasets/upload", files={"files": ("t.csv", csv)})
    res = r.json()["results"][0]
    assert res["ok"] and res["dataset"] == "turbines"
    assert admin.delete("/api/datasets").status_code == 200


def test_upload_cannot_choose_arbitrary_dataset_name(admin):
    r = admin.post("/api/datasets/upload", files={"files": ("t.csv", b"a,b\n1,2\n")}, data={"dataset": "../../evil"})
    assert r.json()["results"][0]["ok"] is False


def test_server_errors_hide_internals(client, monkeypatch):
    from analytics import fleet

    def boom():
        raise RuntimeError("secret path /etc/something")
    monkeypatch.setattr(fleet, "overview", boom)
    from fastapi.testclient import TestClient
    from main import app
    r = TestClient(app, raise_server_exceptions=False).get("/api/fleet/overview")
    assert r.status_code == 500
    assert "secret" not in r.text
