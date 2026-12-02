import asyncio
import json
from datetime import UTC, datetime, timedelta

import aiosqlite

from .models import SearchQuery, SearchResult
from .providers.registry import ProviderRegistry

CACHE_TTL = timedelta(minutes=30)

CACHE_SCHEMA = """
CREATE TABLE IF NOT EXISTS search_cache (
    cache_key TEXT PRIMARY KEY,
    expires_at TEXT NOT NULL,
    result_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS search_cache_expiry ON search_cache (expires_at);
"""


class SearchCache:
    def __init__(self, db: aiosqlite.Connection, registry: ProviderRegistry, ttl: timedelta = CACHE_TTL):
        self.db = db
        self.registry = registry
        self.ttl = ttl
        self.locks = tuple(asyncio.Lock() for _ in range(64))

    def key(self, query: SearchQuery) -> str:
        providers = sorted(provider.name for provider in self.registry.providers[query.transport_type])
        return json.dumps((providers, query.transport_type, query.origin, query.destination, query.date.isoformat(), query.airlines))

    async def search(self, query: SearchQuery) -> SearchResult:
        key = self.key(query)
        async with self.locks[hash(key) % len(self.locks)]:
            started_at = datetime.now(UTC)
            async with self.db.execute(
                "SELECT result_json FROM search_cache WHERE cache_key = ? AND expires_at > ?",
                (key, started_at.isoformat()),
            ) as cursor:
                row = await cursor.fetchone()
            if row is not None:
                return SearchResult.model_validate_json(row["result_json"])

            offers = await self.registry.search(query)
            now = datetime.now(UTC)
            result = SearchResult(offers=offers, fetched_at=now)
            await self.db.execute("DELETE FROM search_cache WHERE expires_at <= ?", (now.isoformat(),))
            await self.db.execute(
                "INSERT INTO search_cache VALUES (?, ?, ?) "
                "ON CONFLICT(cache_key) DO UPDATE SET expires_at = excluded.expires_at, result_json = excluded.result_json",
                (key, (started_at + self.ttl).isoformat(), result.model_dump_json()),
            )
            return result
