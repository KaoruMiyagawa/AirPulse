from datetime import UTC, datetime, time, timedelta
from decimal import Decimal
from hashlib import blake2b
from random import Random

from ..config import BUSINESS_TZ
from ..models import SearchQuery, TripOffer

RAIL_CITIES = {
    "BJS", "PEK", "PKX", "SHA", "PVG", "CAN", "SZX", "CTU", "TFU",
    "HGH", "NKG", "TAO", "XIY", "XMN", "CKG", "KMG", "DLC", "WUH",
    "TSN", "FOC", "CSX", "NGB", "SHE", "CGO", "SYX", "HAK", "TNA",
    "HFE", "HKG",
}

# 2-char carrier codes aligned with AirlineCode ^[A-Z0-9]{2}$
TRAIN_TYPES: dict[str, tuple[str, str, int, int, int]] = {
    # code: (name, prefix, depart_hour, typical_fare, base_minutes)
    "G0": ("复兴号高铁", "G", 8, 553, 275),
    "D0": ("和谐号动车", "D", 10, 346, 490),
    "C0": ("城际高铁", "C", 13, 188, 95),
    "Z0": ("直达特快", "Z", 19, 298, 760),
    "K0": ("普速快车", "K", 21, 178, 920),
}

# Realistic corridor overrides: (min_city, max_city) -> (base_hsr_fare, base_hsr_minutes, has_intercity)
CORRIDORS: dict[tuple[str, str], tuple[int, int, bool]] = {
    ("BJS", "SHA"): (553, 268, False),
    ("PEK", "SHA"): (553, 268, False),
    ("BJS", "PVG"): (553, 268, False),
    ("HGH", "SHA"): (73, 48, True),
    ("NKG", "SHA"): (139, 72, True),
    ("CAN", "SZX"): (79, 34, True),
    ("BJS", "TSN"): (55, 30, True),
    ("CKG", "CTU"): (154, 78, True),
    ("SHA", "WUH"): (336, 235, False),
    ("BJS", "XIY"): (515, 265, False),
    ("CAN", "CSX"): (314, 145, False),
}


class MockTrainProvider:
    name = "mock_train"

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        if not ({query.origin, query.destination} <= RAIL_CITIES):
            return []
        pair = tuple(sorted((query.origin, query.destination)))
        corridor = CORRIDORS.get(pair)
        has_intercity = corridor[2] if corridor else False

        types = ("G0", "D0", "C0", "Z0", "K0") if has_intercity else ("G0", "D0", "Z0", "K0")
        now = datetime.now(UTC)
        route = f"{query.origin}-{query.destination}"
        seed = int.from_bytes(blake2b(route.encode(), digest_size=2).digest(), "big")
        random = Random(f"train:{route}:{query.date}:{int(now.timestamp()) // 1800}")
        return [self.offer(query, code, corridor, seed, random, now) for code in types]

    def offer(
        self,
        query: SearchQuery,
        code: str,
        corridor: tuple[int, int, bool] | None,
        seed: int,
        random: Random,
        now: datetime,
    ) -> TripOffer:
        name, prefix, hour, default_fare, default_mins = TRAIN_TYPES[code]
        if corridor:
            hsr_fare, hsr_mins, _ = corridor
            scale = {"G0": 1.0, "C0": 0.92, "D0": 0.68, "Z0": 0.56, "K0": 0.36}[code]
            time_scale = {"G0": 1.0, "C0": 1.08, "D0": 1.45, "Z0": 2.35, "K0": 2.85}[code]
            fare = max(35, round(hsr_fare * scale) + random.randrange(-15, 26, 5))
            mins = max(25, round(hsr_mins * time_scale) + (seed % 4) * 5)
        else:
            fare = max(45, default_fare + (seed % 80) - 40 + random.randrange(-20, 31, 5))
            mins = max(45, default_mins + (seed % 7) * 8)

        total = Decimal(fare)
        depart = datetime.combine(query.date, time(hour, (seed % 12) * 5), BUSINESS_TZ)
        arrive = depart + timedelta(minutes=mins)
        train_num = f"{prefix}{10 + (seed + hour * 31) % 890}"

        return TripOffer(
            transport_type="train",
            carrier_code=code,
            carrier_name=name,
            flight_no=train_num,
            depart_at=depart.replace(tzinfo=None),
            arrive_at=arrive.replace(tzinfo=None),
            base_price=total,
            tax_fee=Decimal("0.00"),
            total_price=total,
            currency="CNY",
            source=self.name,
            fetched_at=now,
        )
