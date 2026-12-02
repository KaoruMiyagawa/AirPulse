import json
from datetime import UTC, datetime, timedelta
from threading import Event
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient
from pydantic import SecretStr

from backend import main
from backend.analyzer import analyze
from backend.models import PriceSnapshot

WATCHES = "/api/v1/watches"
TOKEN = "ExponentPushToken[AirPulseTest]"


def test_target_price_uses_total_and_sends_one_push_per_quote(settings, flight):
    messages = []

    def expo(request):
        assert str(request.url) == "https://exp.host/--/api/v2/push/send"
        messages.append(json.loads(request.content))
        return httpx.Response(200, json={"data": {"status": "ok", "id": "ticket-1"}})

    headers = {"X-Device-Id": str(uuid4())}
    with TestClient(main.create_app(settings, transport=httpx.MockTransport(expo)), headers=headers) as client:
        quote = client.get("/api/v1/search", params=flight).json()["offers"][0]
        assert client.post("/api/v1/devices/push-token", json={"token": TOKEN}).status_code == 204
        under_total = client.post(WATCHES, json={"query": flight, "target_price": quote["base_price"]}).json()
        eligible = client.post(WATCHES, json={"query": flight, "target_price": quote["total_price"]}).json()
        first = client.post(f"{WATCHES}/scan")
        assert first.status_code == 200
        assert first.json() == {"checked": 2, "snapshots_written": 2, "no_offers": 0, "notifications_sent": 1, "failures": []}
        assert client.post(f"{WATCHES}/{eligible['id']}/scan").json()["notifications_sent"] == 0
        assert len(messages) == 1
        assert messages[0]["to"] == TOKEN
        assert messages[0]["data"] == {"watch_id": eligible["id"], "reasons": ["target_price"]}
        paid = client.get(f"{WATCHES}/{eligible['id']}/history").json()
        assert paid[0]["push_ticket"] == "ticket-1"
        assert paid[0]["total_price"] == quote["total_price"]
        assert client.get(f"{WATCHES}/{under_total['id']}/history").json()[0]["push_ticket"] is None


def test_rejected_push_is_reported_and_retried_without_duplicate_snapshot(settings, flight):
    attempts = 0

    def expo(request):
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            return httpx.Response(503)
        return httpx.Response(200, json={"data": {"status": "ok", "id": "retry-ticket"}})

    with TestClient(main.create_app(settings, transport=httpx.MockTransport(expo))) as client:
        client.post("/api/v1/devices/push-token", json={"token": TOKEN})
        watch = client.post(WATCHES, json={"query": flight, "target_price": 9000}).json()
        first = client.post(f"{WATCHES}/scan")
        assert first.status_code == 502
        assert first.json()["snapshots_written"] == 1
        assert first.json()["failures"] == [{"watch_id": watch["id"], "error": "Expo Push returned HTTP 503"}]
        retry = client.post(f"{WATCHES}/scan").json()
        assert retry["snapshots_written"] == 0
        assert retry["notifications_sent"] == 1
        assert attempts == 2


def test_watch_crud_device_scoping_and_patch(settings, flight):
    owner = {"X-Device-Id": str(uuid4())}
    stranger = {"X-Device-Id": str(uuid4())}
    with TestClient(main.create_app(settings)) as client:
        created = client.post(WATCHES, headers=owner, json={"query": flight, "target_price": 800})
        assert created.status_code == 201
        path = f"{WATCHES}/{created.json()['id']}"
        assert client.get(WATCHES, headers=stranger).json() == []
        assert client.get(path, headers=stranger).status_code == 404
        assert client.post(f"{path}/scan", headers=stranger).status_code == 404
        assert client.get(WATCHES, headers=owner).json() == [created.json()]
        paused = client.patch(path, headers=owner, json={"active": False, "target_price": None}).json()
        assert paused["active"] is False and paused["target_price"] is None
        assert paused["query"] == created.json()["query"]
        assert client.post(f"{WATCHES}/scan", headers=owner).json()["checked"] == 0
        assert client.patch(path, headers=owner, json={"active": None}).status_code == 422
        assert client.put(path, headers=owner, json={"query": flight, "target_price": 850}).json()["target_price"] == "850"
        assert client.delete(path, headers=owner).status_code == 204
        assert client.get(path, headers=owner).status_code == 404


def test_live_mode_requires_device_id_and_excludes_anonymous_mock_watches(settings, flight):
    with TestClient(main.create_app(settings)) as client:
        assert client.post(WATCHES, json={"query": flight}).status_code == 201

    settings = settings.model_copy(update={"provider_mode": "live", "serpapi_api_key": SecretStr("serp")})
    with TestClient(main.create_app(settings)) as client:
        assert client.get(WATCHES).status_code == 422
        assert client.portal.call(client.app.state.services.scanner.scan).checked == 0


def test_scheduler_runs_scan_and_pushes(settings, flight, monkeypatch):
    dispatched = Event()
    start = main.start_scheduler

    def start_and_capture(scanner):
        nonlocal scheduler
        scheduler = start(scanner)
        return scheduler

    def expo(request):
        dispatched.set()
        return httpx.Response(200, json={"data": {"status": "ok", "id": "scheduled"}})

    scheduler = None
    monkeypatch.setattr(main, "start_scheduler", start_and_capture)
    settings = settings.model_copy(update={"scheduler_enabled": True})
    with TestClient(main.create_app(settings, transport=httpx.MockTransport(expo))) as client:
        client.post("/api/v1/devices/push-token", json={"token": TOKEN})
        watch = client.post(WATCHES, json={"query": flight, "target_price": 9000}).json()
        job, = scheduler.get_jobs()
        assert job.trigger.interval == timedelta(minutes=30)
        job.modify(next_run_time=datetime.now(UTC))
        assert dispatched.wait(timeout=5)
        assert len(client.get(f"{WATCHES}/{watch['id']}/history").json()) == 1


def test_price_pattern_uses_30_day_window_and_previous_total():
    now = datetime.now(UTC)
    history = [PriceSnapshot(fetched_at=now - timedelta(days=days), total_price=price, currency="CNY", source="test")
               for days, price in [(31, 510), (25, 680), (8, 700), (5, 720), (2, 750), (1, 800), (0, 640)]]
    pattern = analyze(history, history[-1].total_price)
    assert pattern.historical_low == 510
    assert pattern.prior_30d_samples == 5
    assert pattern.prior_30d_p10 == 680
    assert pattern.percentile_30d == 0
    assert pattern.drop_percent == 20
    assert pattern.reasons == ["target_price", "unusually_low"]
    assert analyze(history[-2:]).reasons == []
