from typing import Protocol

from ..models import SearchQuery, TripOffer


class TransportProvider(Protocol):
    name: str

    async def search(self, query: SearchQuery) -> list[TripOffer]: ...
