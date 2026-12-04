import asyncio
import logging
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

import httpx
from fastapi.testclient import TestClient
from pydantic import SecretStr

from backend.main import create_app
from backend.providers.mock_flight import MockFlightProvider

SEARCH = "/api/v1/search"


def test_cache_coalesces_requests_persists_and_expires(settings, flight, monkeypatch):
    calls = 0
    original = MockFlightProvider.search

    async def counted(self, query):
        nonlocal calls
        calls += 1
        await asyncio.sleep(0.02)
        return await original(self, query)

    monkeypatch.setattr(MockFlightProvider, "search", counted)
    first = {**flight, "origin": "pvg", "airlines": ["mu", "9C", "9C"]}
    second = {**flight, "airlines": ["9C", "MU"]}
    with TestClient(create_app(settings)) as client, ThreadPoolExecutor(max_workers=4) as pool:
        responses = list(pool.map(lambda params: client.get(SEARCH, params=params), [first, second] * 2))
        assert all(response.status_code == 200 for response in responses)
        result = responses[0].json()
        assert all(response.json() == result for response in responses)
        assert calls == 1
        assert {offer["carrier_code"] for offer in result["offers"]} == {"MU", "9C"}

    with TestClient(create_app(settings)) as client:
        assert client.get(SEARCH, params=second).json() == result
        assert calls == 1
        with sqlite3.connect(settings.database_path) as db:
            db.execute("UPDATE search_cache SET expires_at = '2000-01-01'")
        assert client.get(SEARCH, params=second).json()["fetched_at"] != result["fetched_at"]
        assert calls == 2


def test_mock_provider_and_mobile_search_contract(settings, flight):
    with TestClient(create_app(settings)) as client:
        assert client.get("/health").json() == {"status": "ok"}
        domestic = client.get("/api/v1/trips/search", params=flight).json()["offers"]
        international = client.get(SEARCH, params={**flight, "destination": "HND"}).json()["offers"]
        assert {"MU", "CZ", "CA", "9C"} <= {offer["carrier_code"] for offer in domestic}
        assert "NH" in {offer["carrier_code"] for offer in international}
        for offers in (domestic, international):
            totals = [Decimal(offer["total_price"]) for offer in offers]
            assert sorted(totals) == totals
            assert all(offer["source"] == "mock_flight" for offer in offers)
            assert all(Decimal(o["base_price"]) + Decimal(o["tax_fee"]) == Decimal(o["total_price"]) for o in offers)
        assert min(Decimal(o["tax_fee"]) for o in international) > max(Decimal(o["tax_fee"]) for o in domestic)
        trains = client.get(SEARCH, params={**flight, "transport_type": "train"}).json()["offers"]
        assert len(trains) >= 4
        assert all(o["transport_type"] == "train" and o["source"] == "mock_train" for o in trains)
        assert "G0" in {o["carrier_code"] for o in trains}
        assert client.get(SEARCH, params={**flight, "destination": "pvg"}).status_code == 422


def amadeus_offer(code, number, date, base, total):
    return {
        "itineraries": [{"segments": [{"carrierCode": code, "number": number,
                                       "departure": {"at": f"{date}T08:00:00"},
                                       "arrival": {"at": f"{date}T10:00:00"}}]}],
        "price": {"currency": "CNY", "base": str(base), "total": str(base + 20), "grandTotal": str(total)},
    }


def test_live_providers_filter_deduplicate_and_sort_by_grand_total(settings, flight):
    settings = settings.model_copy(update={"provider_mode": "live", "amadeus_client_id": SecretStr("client"),
                                           "amadeus_client_secret": SecretStr("secret"), "serpapi_api_key": SecretStr("serp")})
    day = flight["date"]
    auth_calls = 0

    def upstream(request):
        nonlocal auth_calls
        if request.url.path.endswith("/token"):
            auth_calls += 1
            return httpx.Response(200, json={"access_token": "token", "expires_in": 1799})
        if request.url.host == "test.api.amadeus.com":
            assert request.headers["Authorization"] == "Bearer token"
            assert request.url.params["includedAirlineCodes"] == "CA,MU"
            return httpx.Response(200, json={"data": [amadeus_offer("MU", "100", day, 100, 540),
                                                       amadeus_offer("CA", "200", day, 250, 340),
                                                       amadeus_offer("CZ", "300", day, 80, 120)]})
        assert request.url.params["api_key"] == "serp"
        assert request.url.params["type"] == "2"
        return httpx.Response(200, json={"search_metadata": {"status": "Success"}, "other_flights": [
            {"price": 430, "flights": [{"airline": "China Eastern", "flight_number": "MU 100",
                                         "departure_airport": {"time": f"{day} 08:00"},
                                         "arrival_airport": {"time": f"{day} 10:00"}}]},
        ]})

    with TestClient(create_app(settings, transport=httpx.MockTransport(upstream))) as client:
        params = {**flight, "airlines": ["MU", "CA"]}
        offers = client.get(SEARCH, params=params).json()["offers"]
        assert [(o["flight_no"], Decimal(o["total_price"])) for o in offers] == [("CA200", 340), ("MU100", 430)]
        assert Decimal(offers[0]["tax_fee"]) == 90
        assert offers[1]["base_price"] is offers[1]["tax_fee"] is None
        assert client.get(SEARCH, params={**params, "origin": "SHA"}).status_code == 200
        assert auth_calls == 1


def test_live_failure_is_reported_and_never_cached(settings, flight, caplog):
    settings = settings.model_copy(update={"provider_mode": "live", "serpapi_api_key": SecretStr("private-key")})
    caplog.set_level(logging.INFO, logger="httpx")
    calls = 0

    def upstream(request):
        nonlocal calls
        calls += 1
        return httpx.Response(429 if calls == 1 else 200, json={
            "search_metadata": {"status": "Success"}, "error": "Google hasn't returned any results for this query.",
        })

    with TestClient(create_app(settings, transport=httpx.MockTransport(upstream))) as client:
        first = client.get(SEARCH, params=flight)
        assert first.status_code == 502
        assert first.json()["detail"] == "serpapi_google_flights returned HTTP 429"
        assert "private-key" not in caplog.text
        assert "HTTP 429" in caplog.text
        assert client.get(SEARCH, params=flight).json()["offers"] == []
        assert client.get(SEARCH, params=flight).json()["offers"] == []
        assert calls == 2


def test_mock_flight_expanded_routes_and_same_city_guard(settings, flight):
    day = flight["date"]
    with TestClient(create_app(settings)) as client:
        # Expanded international regions return regional carriers & realistic pricing
        sin_offers = client.get(SEARCH, params={"origin": "SHA", "destination": "SIN", "date": day}).json()["offers"]
        assert any(o["carrier_code"] == "SQ" for o in sin_offers)
        bkk_offers = client.get(SEARCH, params={"origin": "CAN", "destination": "BKK", "date": day}).json()["offers"]
        assert any(o["carrier_code"] == "TG" for o in bkk_offers)
        lon_offers = client.get(SEARCH, params={"origin": "BJS", "destination": "LON", "date": day}).json()["offers"]
        assert any(o["carrier_code"] == "BA" for o in lon_offers)
        assert all(Decimal(o["total_price"]) >= Decimal("3000") for o in lon_offers)
        # Same-city multi-airport pairs are rejected cleanly
        assert client.get(SEARCH, params={"origin": "PVG", "destination": "SHA", "date": day}).json()["offers"] == []
        assert client.get(SEARCH, params={"origin": "LHR", "destination": "LON", "date": day}).json()["offers"] == []
