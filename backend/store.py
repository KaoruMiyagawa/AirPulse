from datetime import datetime
from uuid import UUID, uuid4

import aiosqlite

from .config import DEMO_DEVICE, business_date
from .models import PriceSnapshot, Watch, WatchRule

WATCH_SCHEMA = """
CREATE TABLE IF NOT EXISTS watches (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL,
    rule_json TEXT NOT NULL,
    departure_date TEXT NOT NULL,
    active INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS watches_device ON watches (device_id);
CREATE INDEX IF NOT EXISTS watches_active ON watches (active, departure_date);

CREATE TABLE IF NOT EXISTS devices (
    device_id TEXT PRIMARY KEY,
    token TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS price_snapshots (
    watch_id TEXT NOT NULL REFERENCES watches(id) ON DELETE CASCADE,
    search_key TEXT NOT NULL,
    fetched_at TEXT NOT NULL,
    total_price TEXT NOT NULL,
    currency TEXT NOT NULL,
    source TEXT NOT NULL,
    push_ticket TEXT,
    PRIMARY KEY (watch_id, search_key, fetched_at)
);
"""


def read_watch(row: aiosqlite.Row) -> Watch:
    rule = WatchRule.model_validate_json(row["rule_json"])
    return Watch(id=row["id"], **rule.model_dump())


class WatchStore:
    def __init__(self, db: aiosqlite.Connection, include_demo: bool):
        self.db = db
        self.include_demo = include_demo

    async def create(self, device_id: UUID, rule: WatchRule) -> Watch:
        watch_id = uuid4()
        await self.db.execute(
            "INSERT INTO watches VALUES (?, ?, ?, ?, ?)",
            (str(watch_id), str(device_id), rule.model_dump_json(), rule.query.date.isoformat(), rule.active),
        )
        return Watch(id=watch_id, **rule.model_dump())

    async def list_watches(self, device_id: UUID) -> list[Watch]:
        rows = await self.db.execute_fetchall("SELECT * FROM watches WHERE device_id = ? ORDER BY rowid", (str(device_id),))
        return [read_watch(row) for row in rows]

    async def get(self, device_id: UUID, watch_id: UUID) -> Watch | None:
        async with self.db.execute("SELECT * FROM watches WHERE id = ? AND device_id = ?", (str(watch_id), str(device_id))) as cursor:
            row = await cursor.fetchone()
        return read_watch(row) if row is not None else None

    async def update(self, device_id: UUID, watch_id: UUID, rule: WatchRule) -> Watch | None:
        async with self.db.execute(
            "UPDATE watches SET rule_json = ?, departure_date = ?, active = ? WHERE id = ? AND device_id = ?",
            (rule.model_dump_json(), rule.query.date.isoformat(), rule.active, str(watch_id), str(device_id)),
        ) as cursor:
            return Watch(id=watch_id, **rule.model_dump()) if cursor.rowcount else None

    async def delete(self, device_id: UUID, watch_id: UUID) -> bool:
        async with self.db.execute("DELETE FROM watches WHERE id = ? AND device_id = ?", (str(watch_id), str(device_id))) as cursor:
            return bool(cursor.rowcount)

    async def active(self, device_id: UUID | None, watch_id: UUID | None) -> list[tuple[UUID, Watch]]:
        owner = str(device_id) if device_id is not None else None
        watch = str(watch_id) if watch_id is not None else None
        rows = await self.db.execute_fetchall(
            "SELECT * FROM watches WHERE active = 1 AND departure_date >= ? "
            "AND (? OR device_id != ?) AND (? IS NULL OR device_id = ?) AND (? IS NULL OR id = ?) ORDER BY rowid",
            (business_date().isoformat(), self.include_demo, str(DEMO_DEVICE), owner, owner, watch, watch),
        )
        return [(UUID(row["device_id"]), read_watch(row)) for row in rows]

    async def history(self, watch_id: UUID, search_key: str) -> list[PriceSnapshot]:
        rows = await self.db.execute_fetchall(
            "SELECT fetched_at, total_price, currency, source, push_ticket FROM price_snapshots "
            "WHERE watch_id = ? AND search_key = ? ORDER BY fetched_at",
            (str(watch_id), search_key),
        )
        return [PriceSnapshot.model_validate(dict(row)) for row in rows]

    async def record(self, watch: Watch, search_key: str, snapshot: PriceSnapshot) -> bool:
        rule = watch.model_dump_json(exclude={"id"})
        async with self.db.execute(
            "INSERT INTO price_snapshots (watch_id, search_key, fetched_at, total_price, currency, source) "
            "SELECT id, ?, ?, ?, ?, ? FROM watches WHERE id = ? AND rule_json = ? "
            "ON CONFLICT(watch_id, search_key, fetched_at) DO NOTHING",
            (search_key, snapshot.fetched_at.isoformat(), str(snapshot.total_price), snapshot.currency,
             snapshot.source, str(watch.id), rule),
        ) as cursor:
            return bool(cursor.rowcount)

    async def mark_pushed(self, watch_id: UUID, search_key: str, fetched_at: datetime, ticket: str) -> None:
        await self.db.execute(
            "UPDATE price_snapshots SET push_ticket = ? WHERE watch_id = ? AND search_key = ? AND fetched_at = ?",
            (ticket, str(watch_id), search_key, fetched_at.isoformat()),
        )

    async def register_device(self, device_id: UUID, token: str) -> None:
        await self.db.execute("INSERT OR REPLACE INTO devices VALUES (?, ?)", (str(device_id), token))

    async def push_token(self, device_id: UUID) -> str | None:
        async with self.db.execute("SELECT token FROM devices WHERE device_id = ?", (str(device_id),)) as cursor:
            row = await cursor.fetchone()
        return row["token"] if row is not None else None

    async def remove_device_token(self, device_id: UUID, token: str) -> None:
        await self.db.execute("DELETE FROM devices WHERE device_id = ? AND token = ?", (str(device_id), token))
