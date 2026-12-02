from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal, Self
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

TransportType = Literal["flight", "train"]
AirportCode = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z]{3}$")]
AirlineCode = Annotated[str, StringConstraints(strip_whitespace=True, to_upper=True, pattern=r"^[A-Za-z0-9]{2}$")]
Money = Annotated[Decimal, Field(ge=0, max_digits=12, decimal_places=2)]
AlertReason = Literal["target_price", "unusually_low"]
MissingField = Literal["origin", "destination", "date", "airlines", "target_price"]


class SearchQuery(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    transport_type: TransportType = "flight"
    origin: AirportCode
    destination: AirportCode
    date: date
    airlines: Annotated[tuple[AirlineCode, ...], Field(max_length=30)] = ()

    @field_validator("airlines")
    @classmethod
    def normalize_airlines(cls, codes: tuple[str, ...]) -> tuple[str, ...]:
        return tuple(sorted(set(codes)))

    @model_validator(mode="after")
    def distinct_locations(self) -> Self:
        if self.origin == self.destination:
            raise ValueError("origin and destination must differ")
        return self


class TripOffer(BaseModel):
    model_config = ConfigDict(frozen=True)

    transport_type: TransportType = "flight"
    carrier_code: str
    carrier_name: str
    flight_no: str
    depart_at: datetime
    arrive_at: datetime
    base_price: Money | None
    tax_fee: Money | None
    total_price: Money
    currency: Literal["CNY"] = "CNY"
    source: str
    fetched_at: datetime


class SearchResult(BaseModel):
    offers: list[TripOffer]
    fetched_at: datetime


class WatchRule(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)

    query: SearchQuery
    target_price: Annotated[Money, Field(gt=0)] | None = None
    active: bool = True


class Watch(WatchRule):
    id: UUID


class WatchPatch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    query: SearchQuery | None = None
    target_price: Annotated[Money, Field(gt=0)] | None = None
    active: bool | None = None

    @field_validator("query", "active")
    @classmethod
    def reject_null(cls, value: SearchQuery | bool | None) -> SearchQuery | bool:
        if value is None:
            raise ValueError("field cannot be null")
        return value


class PriceSnapshot(BaseModel):
    fetched_at: datetime
    total_price: Money
    currency: Literal["CNY"]
    source: str
    push_ticket: str | None = None


class PricePattern(BaseModel):
    current_total_price: Decimal
    historical_low: Decimal
    prior_30d_samples: int
    prior_30d_p10: Decimal | None
    percentile_30d: Decimal | None
    drop_percent: Decimal | None
    reasons: list[AlertReason]


class ParseRequest(BaseModel):
    prompt: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class IntentClarification(BaseModel):
    model_config = ConfigDict(extra="forbid")

    missing_fields: Annotated[list[MissingField], Field(min_length=1)]


class Advice(BaseModel):
    pattern: PricePattern
    advice: str


class PushToken(BaseModel):
    token: Annotated[str, StringConstraints(pattern=r"^(Exponent|Expo)PushToken\[[A-Za-z0-9_-]+\]$", max_length=200)]


class ScanFailure(BaseModel):
    watch_id: UUID
    error: str


class ScanResult(BaseModel):
    checked: int = 0
    snapshots_written: int = 0
    no_offers: int = 0
    notifications_sent: int = 0
    failures: list[ScanFailure] = Field(default_factory=list)
