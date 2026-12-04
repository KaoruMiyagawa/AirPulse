from datetime import UTC, datetime, time, timedelta
from decimal import Decimal
from hashlib import blake2b
from random import Random
from zoneinfo import ZoneInfo

from ..config import BUSINESS_TZ
from ..models import SearchQuery, TripOffer

# code -> (carrier_name, base_depart_hour, domestic_base_cny)
AIRLINES: dict[str, tuple[str, int, int]] = {
    "MU": ("中国东方航空", 8, 610),
    "CZ": ("中国南方航空", 10, 650),
    "CA": ("中国国际航空", 13, 720),
    "HU": ("海南航空", 9, 640),
    "MF": ("厦门航空", 11, 630),
    "HO": ("吉祥航空", 14, 580),
    "ZH": ("深圳航空", 15, 620),
    "3U": ("四川航空", 12, 590),
    "SC": ("山东航空", 16, 560),
    "9C": ("春秋航空", 18, 380),
    "AQ": ("九元航空", 7, 360),
    "KN": ("中国联合航空", 19, 390),
    "8L": ("祥鹏航空", 17, 410),
    "PN": ("西部航空", 20, 400),
    "CX": ("国泰航空", 10, 1180),
    "UO": ("香港快运", 21, 690),
    "NH": ("全日空", 11, 1260),
    "JL": ("日本航空", 13, 1290),
    "KE": ("大韩航空", 12, 1080),
    "MM": ("乐桃航空", 20, 740),
    "SQ": ("新加坡航空", 15, 1680),
    "TR": ("新加坡酷航", 22, 820),
    "TG": ("泰国国际航空", 14, 1320),
    "AK": ("亚洲航空", 21, 790),
    "MH": ("马来西亚航空", 16, 1260),
    "LH": ("汉莎航空", 11, 3580),
    "AF": ("法国航空", 12, 3620),
    "BA": ("英国航空", 11, 3690),
    "EK": ("阿联酋航空", 23, 3180),
    "QF": ("澳洲航空", 19, 3290),
    "UA": ("美国联合航空", 15, 4280),
}

MAINLAND = {
    "BJS", "PEK", "PKX", "SHA", "PVG", "CAN", "SZX", "CTU", "TFU", "HGH", "NKG", "TAO", "XIY", "XMN",
    "CKG", "KMG", "DLC", "WUH", "TSN", "FOC", "CSX", "NGB", "SHE", "CGO", "SYX", "HAK", "TNA", "HFE",
    "HRB", "URC", "LXA", "KWE", "NNG", "YNT", "ZUH",
}
REGIONAL = {"HKG", "MFM", "TPE", "KHH"}
JAPAN = {"TYO", "HND", "NRT", "OSA", "KIX", "NGO", "FUK", "CTS", "OKA"}
KOREA = {"SEL", "ICN", "GMP", "CJU", "PUS"}
SEA = {"SIN", "BKK", "DMK", "HKT", "CNX", "KUL", "DPS", "SGN", "HAN", "MNL"}
MIDDLE_EAST = {"DXB", "DOH", "IST"}
EUROPE = {"LON", "LHR", "PAR", "CDG", "FRA", "AMS", "MUC", "FCO", "MAD", "ZRH"}
OCEANIA = {"SYD", "MEL", "AKL"}
AMERICAS = {"LAX", "SFO", "NYC", "JFK", "YVR", "YYZ"}

ALL_AIRPORTS = MAINLAND | REGIONAL | JAPAN | KOREA | SEA | MIDDLE_EAST | EUROPE | OCEANIA | AMERICAS
TOKYO = {"TYO", "HND", "NRT"}

CITY_GROUPS = (
    {"BJS", "PEK", "PKX"},
    {"SHA", "PVG"},
    {"CTU", "TFU"},
    TOKYO,
    {"OSA", "KIX"},
    {"SEL", "ICN", "GMP"},
    {"BKK", "DMK"},
    {"LON", "LHR"},
    {"PAR", "CDG"},
    {"NYC", "JFK"},
)

AIRPORT_TZ: dict[str, ZoneInfo] = {
    **{code: ZoneInfo("Asia/Tokyo") for code in JAPAN},
    **{code: ZoneInfo("Asia/Seoul") for code in KOREA},
    "SIN": ZoneInfo("Asia/Singapore"),
    "KUL": ZoneInfo("Asia/Kuala_Lumpur"),
    "DPS": ZoneInfo("Asia/Makassar"),
    "MNL": ZoneInfo("Asia/Manila"),
    "BKK": ZoneInfo("Asia/Bangkok"),
    "DMK": ZoneInfo("Asia/Bangkok"),
    "HKT": ZoneInfo("Asia/Bangkok"),
    "CNX": ZoneInfo("Asia/Bangkok"),
    "SGN": ZoneInfo("Asia/Ho_Chi_Minh"),
    "HAN": ZoneInfo("Asia/Ho_Chi_Minh"),
    "DXB": ZoneInfo("Asia/Dubai"),
    "DOH": ZoneInfo("Asia/Qatar"),
    "IST": ZoneInfo("Europe/Istanbul"),
    "LON": ZoneInfo("Europe/London"),
    "LHR": ZoneInfo("Europe/London"),
    "PAR": ZoneInfo("Europe/Paris"),
    "CDG": ZoneInfo("Europe/Paris"),
    "FRA": ZoneInfo("Europe/Berlin"),
    "MUC": ZoneInfo("Europe/Berlin"),
    "AMS": ZoneInfo("Europe/Amsterdam"),
    "FCO": ZoneInfo("Europe/Rome"),
    "MAD": ZoneInfo("Europe/Madrid"),
    "ZRH": ZoneInfo("Europe/Zurich"),
    "SYD": ZoneInfo("Australia/Sydney"),
    "MEL": ZoneInfo("Australia/Melbourne"),
    "AKL": ZoneInfo("Pacific/Auckland"),
    "LAX": ZoneInfo("America/Los_Angeles"),
    "SFO": ZoneInfo("America/Los_Angeles"),
    "YVR": ZoneInfo("America/Vancouver"),
    "NYC": ZoneInfo("America/New_York"),
    "JFK": ZoneInfo("America/New_York"),
    "YYZ": ZoneInfo("America/Toronto"),
}

# tier -> (base_surcharge_for_domestic_carriers, base_tax, base_duration_minutes)
TIER_PROFILE: dict[str, tuple[int, int, int]] = {
    "domestic": (0, 50, 125),
    "regional": (320, 260, 145),
    "jp_kr": (390, 320, 165),
    "sea": (620, 380, 295),
    "middle_east": (1950, 680, 540),
    "europe": (2650, 860, 690),
    "oceania": (2480, 790, 630),
    "americas": (3450, 980, 780),
}

LONG_HAUL_FOREIGN = {"LH", "AF", "BA", "EK", "QF", "UA"}
REGIONAL_FOREIGN = {"CX", "UO", "NH", "JL", "KE", "MM", "SQ", "TR", "TG", "AK", "MH"}


def _route_tier(origin: str, destination: str) -> str:
    airports = {origin, destination}
    if airports <= MAINLAND:
        return "domestic"
    if airports & AMERICAS:
        return "americas"
    if airports & EUROPE:
        return "europe"
    if airports & OCEANIA:
        return "oceania"
    if airports & MIDDLE_EAST:
        return "middle_east"
    if airports & SEA:
        return "sea"
    if airports & (JAPAN | KOREA):
        return "jp_kr"
    return "regional"


def _carriers_for_route(origin: str, destination: str, tier: str) -> tuple[str, ...]:
    airports = {origin, destination}
    if tier == "domestic":
        carriers = ["MU", "CZ", "CA", "HO", "9C", "AQ"]
        if airports & {"BJS", "PEK", "PKX"}:
            carriers.append("KN")
        if airports & {"CTU", "TFU", "CKG", "KMG", "KWE"}:
            carriers.extend(["3U", "8L", "PN"])
        if airports & {"SZX", "CAN", "ZUH"}:
            carriers.append("ZH")
        if airports & {"XMN", "FOC", "HGH"}:
            carriers.append("MF")
        if airports & {"SYX", "HAK"}:
            carriers.append("HU")
        return tuple(dict.fromkeys(carriers))

    if tier == "regional":
        return ("MU", "CZ", "CA", "CX", "HO", "9C", "UO")

    if tier == "jp_kr":
        carriers = ["MU", "CZ", "CA", "HO", "9C"]
        if airports & TOKYO:
            carriers.extend(["NH", "JL", "MM"])
        elif airports & JAPAN:
            carriers.extend(["JL", "MM", "AQ"])
        if airports & KOREA:
            carriers.extend(["KE", "AQ"])
        return tuple(dict.fromkeys(carriers))

    if tier == "sea":
        carriers = ["MU", "CZ", "CA", "HO", "9C", "AQ"]
        if "SIN" in airports:
            carriers.extend(["SQ", "TR"])
        if airports & {"BKK", "DMK", "HKT", "CNX"}:
            carriers.extend(["TG", "AK"])
        if airports & {"KUL", "DPS"}:
            carriers.extend(["MH", "AK"])
        if len(carriers) == 6:
            carriers.extend(["SQ", "TR"])
        return tuple(dict.fromkeys(carriers))

    if tier == "middle_east":
        return ("CA", "MU", "CZ", "EK")

    if tier == "europe":
        carriers = ["CA", "MU", "CZ"]
        if airports & {"LON", "LHR"}:
            carriers.append("BA")
        if airports & {"PAR", "CDG"}:
            carriers.append("AF")
        if airports & {"FRA", "MUC", "ZRH", "AMS"}:
            carriers.append("LH")
        carriers.append("EK")
        return tuple(dict.fromkeys(carriers))

    if tier == "oceania":
        return ("CZ", "MU", "CA", "QF", "SQ")

    # americas
    return ("CA", "MU", "CZ", "UA", "CX")


class MockFlightProvider:
    name = "mock_flight"

    async def search(self, query: SearchQuery) -> list[TripOffer]:
        airports = {query.origin, query.destination}
        if not airports <= ALL_AIRPORTS:
            return []
        if airports <= JAPAN:
            return []
        if any(airports <= city for city in CITY_GROUPS):
            return []

        tier = _route_tier(query.origin, query.destination)
        carriers = _carriers_for_route(query.origin, query.destination, tier)
        now = datetime.now(UTC)
        route = f"{query.origin}-{query.destination}"
        seed = int.from_bytes(blake2b(route.encode(), digest_size=2).digest(), "big")
        random = Random(f"{route}:{query.date}:{int(now.timestamp()) // 1800}")
        return [self.offer(query, code, tier, seed, random, now) for code in carriers]

    def offer(self, query: SearchQuery, code: str, tier: str, seed: int, random: Random, now: datetime) -> TripOffer:
        name, hour, typical_base = AIRLINES[code]
        surcharge, base_tax, base_duration = TIER_PROFILE[tier]
        jitter_step = 50 if tier in {"europe", "oceania", "americas", "middle_east"} else 10
        jitter_range = (-250, 351) if jitter_step == 50 else (-100, 141)

        base = Decimal(typical_base + seed % 90 + random.randrange(jitter_range[0], jitter_range[1], jitter_step))
        if tier != "domestic":
            if code in LONG_HAUL_FOREIGN:
                if tier == "americas" and code != "UA":
                    base += 550
            elif code in REGIONAL_FOREIGN:
                if tier in {"europe", "oceania", "americas"}:
                    base += surcharge - 800
            else:
                base += surcharge

        tax = Decimal(base_tax + (seed % 5) * (40 if tier in {"europe", "oceania", "americas"} else 30)
                      if tier != "domestic" else base_tax + (40 if seed % 2 else 20))
        origin_tz = AIRPORT_TZ.get(query.origin, BUSINESS_TZ)
        destination_tz = AIRPORT_TZ.get(query.destination, BUSINESS_TZ)
        depart = datetime.combine(query.date, time(hour, seed % 12 * 5), origin_tz)
        duration = timedelta(minutes=base_duration + seed % 10 * 5)
        arrive = (depart + duration).astimezone(destination_tz)
        return TripOffer(
            carrier_code=code, carrier_name=name, flight_no=f"{code}{100 + seed % 8900}",
            depart_at=depart.replace(tzinfo=None), arrive_at=arrive.replace(tzinfo=None),
            base_price=base, tax_fee=tax, total_price=base + tax, source=self.name, fetched_at=now,
        )
