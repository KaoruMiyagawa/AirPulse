import asyncio
import logging
from collections import defaultdict
from datetime import UTC
from uuid import UUID

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from .analyzer import analyze
from .cache import SearchCache
from .models import PriceSnapshot, ScanFailure, ScanResult, SearchResult, Watch
from .push import DeviceNotRegistered, ExpoPush
from .store import WatchStore
from .upstream import UpstreamError

logger = logging.getLogger(__name__)


class WatchScanner:
    def __init__(self, store: WatchStore, cache: SearchCache, push: ExpoPush):
        self.store = store
        self.cache = cache
        self.push = push
        self.lock = asyncio.Lock()

    async def scan(self, device_id: UUID | None = None, watch_id: UUID | None = None) -> ScanResult:
        async with self.lock:
            watches = await self.store.active(device_id, watch_id)
            result = ScanResult(checked=len(watches))
            groups: dict[str, list[tuple[UUID, Watch]]] = defaultdict(list)
            for owner, watch in watches:
                groups[self.cache.key(watch.query)].append((owner, watch))
            for key, group in groups.items():
                await self.scan_group(key, group, result)
            return result

    async def scan_group(self, key: str, group: list[tuple[UUID, Watch]], result: ScanResult) -> None:
        try:
            quotes = await self.cache.search(group[0][1].query)
        except UpstreamError as exc:
            logger.error("Watch search failed: %s", exc)
            result.failures.extend(ScanFailure(watch_id=watch.id, error=str(exc)) for _, watch in group)
            return
        if not quotes.offers:
            result.no_offers += len(group)
            return
        for owner, watch in group:
            try:
                await self.scan_watch(owner, watch, key, quotes, result)
            except UpstreamError as exc:
                logger.error("Watch %s push failed: %s", watch.id, exc)
                result.failures.append(ScanFailure(watch_id=watch.id, error=str(exc)))

    async def scan_watch(self, owner: UUID, watch: Watch, key: str, quotes: SearchResult, result: ScanResult) -> None:
        best = quotes.offers[0]
        snapshot = PriceSnapshot(fetched_at=quotes.fetched_at, total_price=best.total_price,
                                 currency=best.currency, source=best.source)
        if await self.store.get(owner, watch.id) != watch:
            return
        result.snapshots_written += await self.store.record(watch, key, snapshot)
        history = await self.store.history(watch.id, key)
        if not history or history[-1].fetched_at != snapshot.fetched_at or history[-1].push_ticket:
            return
        pattern = analyze(history, watch.target_price)
        if not pattern.reasons:
            return
        token = await self.store.push_token(owner)
        if not token or await self.store.get(owner, watch.id) != watch:
            return
        try:
            ticket = await self.push.send(token, watch, pattern)
        except DeviceNotRegistered:
            await self.store.remove_device_token(owner, token)
            raise
        await self.store.mark_pushed(watch.id, key, snapshot.fetched_at, ticket)
        result.notifications_sent += 1


def start_scheduler(scanner: WatchScanner) -> AsyncIOScheduler:
    scheduler = AsyncIOScheduler(timezone=UTC)
    scheduler.add_job(scanner.scan, "interval", minutes=30, max_instances=1, coalesce=True, misfire_grace_time=1800)
    scheduler.start()
    return scheduler
