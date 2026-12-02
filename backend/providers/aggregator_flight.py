import asyncio
import logging
import re
from datetime import UTC, datetime
from decimal import Decimal
from time import monotonic
from typing import Any

import httpx

from ..models import SearchQuery, TripOffer
from ..upstream import UpstreamError, upstream

AMADEUS_URL = "https://test.api.amadeus.com"
SERPAPI_URL = "https://serpapi.com/search.json"
FLIGHT_NUMBER = re.compile(r"([A-Z0-9]{2})\s*(\d+[A-Z]?)")
SERPAPI_KEY_PARAM = re.compile(r"([?&]api_key=)[^&\s\"]+")


class RedactSerpApiKey(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        if SERPAPI_URL in message:
            record.msg = SERPAPI_KEY_PARAM.sub(r"\1[redacted]", message)
            record.args = ()
        return True


logging.getLogger("httpx").addFilter(RedactSerpApiKey())


class AmadeusFlightProvider:
    name = "amadeus_test"

    def __init__(self, client: httpx.AsyncClient, client_id: str, client_secret: str):
        self.client = client
        self.credentials = {"grant_type": "client_credentials", "client_id": client_id, "client_secret": client_secret}
        self.token = ""
        self.expires_at = 0.0
        self.token_lock = asyncio.Lock()

    async def access_token(self) -> str:
        async with self.token_lock:
            if monotonic() >= self.expires_at:
                response = await self.client.post(f"{AMADEUS_URL}/v1/security/oauth2/token", data=self.credentials)
                body = response.raise_for_status().json()
                self.token = body["access_token"]
                self.expires_at = monotonic() + max(0, int(body["expires_in"]) - 30)
            return self.token

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        params: dict[str, str | int] = {
            "originLocationCode": query.origin, "destinationLocationCode": query.destination,
            "departureDate": query.date.isoformat(), "adults": 1, "travelClass": "ECONOMY",
            "nonStop": "true", "currencyCode": "CNY",
        }
        if query.airlines:
            params["includedAirlineCodes"] = ",".join(query.airlines)
        with upstream(self.name):
            response = await self.client.get(
                f"{AMADEUS_URL}/v2/shopping/flight-offers", params=params,
                headers={"Authorization": f"Bearer {await self.access_token()}"},
            )
            body = response.raise_for_status().json()
            carriers = body.get("dictionaries", {}).get("carriers", {})
            now = datetime.now(UTC)
            return [self.offer(item, carriers, now) for item in body["data"]]

    def offer(self, item: dict[str, Any], carriers: dict[str, str], now: datetime) -> TripOffer:
        itinerary, = item["itineraries"]
        segment, = itinerary["segments"]
        code = segment["carrierCode"]
        price = item["price"]
        base = Decimal(price["base"])
        total = Decimal(price["grandTotal"])
        return TripOffer(
            carrier_code=code, carrier_name=carriers.get(code, code), flight_no=f"{code}{segment['number']}",
            depart_at=segment["departure"]["at"], arrive_at=segment["arrival"]["at"],
            base_price=base, tax_fee=total - base, total_price=total, currency=price["currency"],
            source=self.name, fetched_at=now,
        )


class SerpApiFlightProvider:
    name = "serpapi_google_flights"

    def __init__(self, client: httpx.AsyncClient, api_key: str):
        self.client = client
        self.api_key = api_key

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        params: dict[str, str | int | bool] = {
            "engine": "google_flights", "api_key": self.api_key, "departure_id": query.origin,
            "arrival_id": query.destination, "outbound_date": query.date.isoformat(),
            "type": 2, "stops": 1, "adults": 1, "travel_class": 1, "currency": "CNY", "no_cache": True,
        }
        if query.airlines:
            params["include_airlines"] = ",".join(query.airlines)
        with upstream(self.name):
            response = await self.client.get(SERPAPI_URL, params=params)
            body = response.raise_for_status().json()
            if body["search_metadata"]["status"] != "Success":
                raise UpstreamError(f"{self.name} reported an unsuccessful search")
            items = body.get("best_flights", []) + body.get("other_flights", [])
            now = datetime.now(UTC)
            return [self.offer(item, now) for item in items]

    def offer(self, item: dict[str, Any], now: datetime) -> TripOffer:
        segment, = item["flights"]
        flight_number = segment["flight_number"].upper()
        match = FLIGHT_NUMBER.fullmatch(flight_number)
        if not match:
            raise ValueError("invalid IATA flight number")
        code, number = match.groups()
        return TripOffer(
            carrier_code=code, carrier_name=segment["airline"], flight_no=f"{code}{number}",
            depart_at=segment["departure_airport"]["time"], arrive_at=segment["arrival_airport"]["time"],
            base_price=None, tax_fee=None, total_price=item["price"], source=self.name, fetched_at=now,
        )
