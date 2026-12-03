import asyncio

import httpx

from ..config import Settings
from ..models import SearchQuery, TransportType, TripOffer
from ..upstream import UpstreamError
from .aggregator_flight import AmadeusFlightProvider, SerpApiFlightProvider
from .base import TransportProvider
from .mock_flight import MockFlightProvider
from .mock_train import MockTrainProvider


class ProviderRegistry:
    def __init__(self, providers: dict[TransportType, tuple[TransportProvider, ...]]):
        self.providers = providers

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        results = await asyncio.gather(
            *(provider.search(query) for provider in self.providers[query.transport_type]), return_exceptions=True,
        )
        errors = []
        offers = []
        for result in results:
            if isinstance(result, UpstreamError):
                errors.append(str(result))
            elif isinstance(result, BaseException):
                raise result
            else:
                offers.extend(result)
        if errors:
            raise UpstreamError("; ".join(errors))

        whitelist = set(query.airlines)
        unique = {}
        for offer in sorted(offers, key=lambda offer: offer.total_price):
            if not whitelist or offer.carrier_code in whitelist:
                unique.setdefault((offer.carrier_code, offer.flight_no, offer.depart_at), offer)
        return list(unique.values())


def build_registry(settings: Settings, client: httpx.AsyncClient) -> ProviderRegistry:
    if settings.provider_mode is None:
        raise ValueError("Set PROVIDER_MODE to mock or live")
    if settings.provider_mode == "mock":
        return ProviderRegistry({"flight": (MockFlightProvider(),), "train": (MockTrainProvider(),)})

    flights: list[TransportProvider] = []
    client_id, secret = settings.amadeus_client_id, settings.amadeus_client_secret
    if bool(client_id) != bool(secret):
        raise ValueError("Amadeus requires both AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET")
    if client_id and secret:
        flights.append(AmadeusFlightProvider(client, client_id.get_secret_value(), secret.get_secret_value()))
    if settings.serpapi_api_key:
        flights.append(SerpApiFlightProvider(client, settings.serpapi_api_key.get_secret_value()))
    if not flights:
        raise ValueError("PROVIDER_MODE=live requires Amadeus or SerpApi credentials")
    return ProviderRegistry({"flight": tuple(flights)})
