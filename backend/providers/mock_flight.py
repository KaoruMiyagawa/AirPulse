from datetime import UTC, datetime, time, timedelta
from decimal import Decimal
from hashlib import blake2b
from random import Random
from zoneinfo import ZoneInfo

from ..config import BUSINESS_TZ
from ..models import SearchQuery, TripOffer

AIRLINES = {
    "MU": ("中国东方航空", 8, 610),
    "CZ": ("中国南方航空", 10, 650),
    "CA": ("中国国际航空", 13, 720),
    "9C": ("春秋航空", 18, 380),
    "NH": ("全日空", 11, 1260),
}
JAPAN = {"TYO", "HND", "NRT", "OSA", "KIX", "NGO", "FUK", "CTS", "OKA"}
JAPAN_TZ = ZoneInfo("Asia/Tokyo")
TOKYO = {"TYO", "HND", "NRT"}
REGIONAL = {"HKG", "MFM", "TPE"}
MAINLAND = {
    "BJS", "PEK", "PKX", "SHA", "PVG", "CAN", "SZX", "CTU", "TFU", "HGH", "NKG", "TAO", "XIY", "XMN",
    "CKG", "KMG", "DLC", "WUH", "TSN", "FOC", "CSX", "NGB", "SHE", "CGO", "SYX", "HAK", "TNA", "HFE",
}
CITY_GROUPS = ({"BJS", "PEK", "PKX"}, {"SHA", "PVG"}, {"CTU", "TFU"}, TOKYO, {"OSA", "KIX"})


class MockFlightProvider:
    name = "mock_flight"

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        airports = {query.origin, query.destination}
        if not airports <= MAINLAND | REGIONAL | JAPAN or airports <= JAPAN:
            return []
        if any(airports <= city for city in CITY_GROUPS):
            return []
        carriers = ("MU", "CZ", "CA", "9C")
        if airports & TOKYO:
            carriers += ("NH",)
        now = datetime.now(UTC)
        route = f"{query.origin}-{query.destination}"
        seed = int.from_bytes(blake2b(route.encode(), digest_size=2).digest(), "big")
        random = Random(f"{route}:{query.date}:{int(now.timestamp()) // 1800}")
        cross_border = not airports <= MAINLAND
        return [self.offer(query, code, cross_border, seed, random, now) for code in carriers]

    def offer(self, query: SearchQuery, code: str, international: bool, seed: int, random: Random, now: datetime) -> TripOffer:
        name, hour, typical_base = AIRLINES[code]
        base = Decimal(typical_base + seed % 90 + random.randrange(-100, 141, 10))
        tax = Decimal(320 + (seed % 5) * 30 if international else 50 + (40 if seed % 2 else 20))
        if international and code != "NH":
            base += 390
        origin_tz = JAPAN_TZ if query.origin in JAPAN else BUSINESS_TZ
        destination_tz = JAPAN_TZ if query.destination in JAPAN else BUSINESS_TZ
        depart = datetime.combine(query.date, time(hour, seed % 12 * 5), origin_tz)
        duration = timedelta(minutes=(165 if international else 100) + seed % 10 * 5)
        arrive = (depart + duration).astimezone(destination_tz)
        return TripOffer(
            carrier_code=code, carrier_name=name, flight_no=f"{code}{100 + seed % 8900}",
            depart_at=depart.replace(tzinfo=None), arrive_at=arrive.replace(tzinfo=None),
            base_price=base, tax_fee=tax, total_price=base + tax, source=self.name, fetched_at=now,
        )
