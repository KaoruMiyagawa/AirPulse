from datetime import timedelta
from decimal import Decimal

from .models import AlertReason, PricePattern, PriceSnapshot


def analyze(snapshots: list[PriceSnapshot], target_price: Decimal | None = None) -> PricePattern:
    *history, latest = snapshots
    current = latest.total_price
    cutoff = latest.fetched_at - timedelta(days=30)
    recent = sorted(point.total_price for point in history if point.fetched_at >= cutoff)
    samples = len(recent)
    p10 = recent[(samples - 1) // 10] if recent else None
    rank = Decimal(sum(price <= current for price in recent) * 100) / samples if samples else None
    previous = history[-1].total_price if history else None
    drop = (previous - current) * 100 / previous if previous else None

    reasons: list[AlertReason] = []
    if target_price is not None and current <= target_price:
        reasons.append("target_price")
    if samples >= 5 and p10 is not None and current <= p10 and previous is not None and current < previous:
        reasons.append("unusually_low")
    return PricePattern(
        current_total_price=current, historical_low=min(point.total_price for point in snapshots),
        prior_30d_samples=samples, prior_30d_p10=p10,
        percentile_30d=round(rank, 2) if rank is not None else None,
        drop_percent=round(drop, 2) if drop is not None else None, reasons=reasons,
    )
