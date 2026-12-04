import asyncio
import logging
from contextlib import asynccontextmanager
from dataclasses import dataclass, field
from typing import Annotated
from uuid import UUID

import aiosqlite
import httpx
from fastapi import APIRouter, Depends, FastAPI, Header, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import UUID4

from .agent import AgentRateLimitExceeded, AgentUnavailable, PriceAgent, WatchIntent
from .cache import CACHE_SCHEMA, SearchCache
from .config import DEMO_DEVICE, Settings, business_date
from .models import Advice, ParseRequest, PriceSnapshot, PushToken, ScanResult, SearchQuery, SearchResult, Watch, WatchPatch, WatchRule
from .providers.registry import build_registry
from .push import ExpoPush
from .scheduler import WatchScanner, start_scheduler
from .store import WATCH_SCHEMA, WatchStore
from .upstream import UpstreamError

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1")
DeviceHeader = Annotated[UUID4 | None, Header(alias="X-Device-Id")]


@dataclass
class Services:
    cache: SearchCache
    store: WatchStore
    scanner: WatchScanner
    agent: PriceAgent
    mock_mode: bool
    write_lock: asyncio.Lock = field(default_factory=asyncio.Lock)

    def check_query(self, query: SearchQuery) -> None:
        if query.transport_type not in self.cache.registry.providers:
            raise HTTPException(422, f"Unsupported transport type: {query.transport_type}")
        if query.date < business_date():
            raise HTTPException(422, "Departure date must be today or later")


def get_services(request: Request) -> Services:
    return request.app.state.services


Service = Annotated[Services, Depends(get_services)]


def get_device(services: Service, device_id: DeviceHeader = None) -> UUID:
    if device_id is not None:
        return device_id
    if services.mock_mode:
        return DEMO_DEVICE
    raise HTTPException(422, "X-Device-Id must be a per-install UUIDv4")


DeviceId = Annotated[UUID, Depends(get_device)]


async def owned_watch(store: WatchStore, device: UUID, watch_id: UUID) -> Watch:
    watch = await store.get(device, watch_id)
    if watch is None:
        raise HTTPException(404, "Watch not found")
    return watch


def create_app(settings: Settings | None = None, *, transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    config = settings if settings is not None else Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with httpx.AsyncClient(timeout=20, transport=transport) as client:
            registry = build_registry(config, client)
            async with aiosqlite.connect(config.database_path, isolation_level=None) as db:
                db.row_factory = aiosqlite.Row
                await db.executescript("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;" + CACHE_SCHEMA + WATCH_SCHEMA)
                mock_mode = config.provider_mode == "mock"
                cache, store = SearchCache(db, registry), WatchStore(db, include_demo=mock_mode)
                access_token = config.expo_access_token.get_secret_value() if config.expo_access_token else None
                scanner = WatchScanner(store, cache, ExpoPush(client, access_token))
                app.state.services = Services(cache, store, scanner, PriceAgent(client, config), mock_mode)
                scheduler = start_scheduler(scanner) if config.scheduler_enabled else None
                try:
                    yield
                finally:
                    if scheduler is not None:
                        scheduler.pause()
                        async with scanner.lock:
                            scheduler.shutdown(wait=False)
                            await asyncio.sleep(0)

    app = FastAPI(title="AirPulse", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware, allow_origins=config.cors_origins, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "X-Device-Id"],
    )
    app.include_router(router)
    app.add_api_route("/health", health, methods=["GET"])
    app.add_exception_handler(UpstreamError, upstream_error)
    app.add_exception_handler(AgentUnavailable, agent_unavailable)
    app.add_exception_handler(AgentRateLimitExceeded, agent_rate_limited)
    return app


async def upstream_error(request: Request, exc: UpstreamError) -> JSONResponse:
    logger.error("%s %s: %s", request.method, request.url.path, exc)
    return JSONResponse({"detail": str(exc)}, status_code=502)


async def agent_unavailable(request: Request, exc: AgentUnavailable) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, status_code=503)


async def agent_rate_limited(request: Request, exc: AgentRateLimitExceeded) -> JSONResponse:
    return JSONResponse({"detail": str(exc)}, status_code=429)


def _rate_limit_key(request: Request, device_id: UUID | None) -> str:
    if device_id is not None:
        return f"device:{device_id}"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return f"ip:{forwarded.split(',')[0].strip()}"
    if request.client and request.client.host:
        return f"ip:{request.client.host}"
    return "anonymous"


async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/search")
@router.get("/trips/search", include_in_schema=False)
async def search(query: Annotated[SearchQuery, Query()], services: Service) -> SearchResult:
    services.check_query(query)
    return await services.cache.search(query)


@router.post("/agent/parse")
async def parse_intent(
    body: ParseRequest, request: Request, services: Service, device_id: DeviceHeader = None
) -> WatchIntent:
    intent = await services.agent.parse_watch_intent(body.prompt, _rate_limit_key(request, device_id))
    if isinstance(intent, WatchRule):
        services.check_query(intent.query)
    return intent


@router.post("/devices/push-token", status_code=204)
async def register_push_token(body: PushToken, device: DeviceId, services: Service) -> Response:
    await services.store.register_device(device, body.token)
    return Response(status_code=204)


@router.get("/watches")
async def list_watches(device: DeviceId, services: Service) -> list[Watch]:
    return await services.store.list_watches(device)


@router.post("/watches", status_code=201)
async def create_watch(rule: WatchRule, device: DeviceId, services: Service) -> Watch:
    services.check_query(rule.query)
    return await services.store.create(device, rule)


@router.post("/watches/scan", responses={502: {"model": ScanResult}})
async def scan_watches(device: DeviceId, services: Service, response: Response) -> ScanResult:
    result = await services.scanner.scan(device)
    if result.failures:
        response.status_code = 502
    return result


@router.get("/watches/{watch_id}")
async def get_watch(watch_id: UUID, device: DeviceId, services: Service) -> Watch:
    return await owned_watch(services.store, device, watch_id)


@router.put("/watches/{watch_id}")
async def update_watch(watch_id: UUID, rule: WatchRule, device: DeviceId, services: Service) -> Watch:
    services.check_query(rule.query)
    async with services.write_lock:
        watch = await services.store.update(device, watch_id, rule)
    if watch is None:
        raise HTTPException(404, "Watch not found")
    return watch


@router.patch("/watches/{watch_id}")
async def patch_watch(watch_id: UUID, patch: WatchPatch, device: DeviceId, services: Service) -> Watch:
    async with services.write_lock:
        watch = await owned_watch(services.store, device, watch_id)
        changes = {key: getattr(patch, key) for key in patch.model_fields_set}
        if patch.query is not None:
            services.check_query(patch.query)
        rule = WatchRule(query=watch.query, target_price=watch.target_price, active=watch.active).model_copy(update=changes)
        updated = await services.store.update(device, watch_id, rule)
    if updated is None:
        raise HTTPException(404, "Watch not found")
    return updated


@router.delete("/watches/{watch_id}", status_code=204)
async def delete_watch(watch_id: UUID, device: DeviceId, services: Service) -> Response:
    if not await services.store.delete(device, watch_id):
        raise HTTPException(404, "Watch not found")
    return Response(status_code=204)


@router.post("/watches/{watch_id}/scan", responses={502: {"model": ScanResult}})
async def scan_watch(watch_id: UUID, device: DeviceId, services: Service, response: Response) -> ScanResult:
    await owned_watch(services.store, device, watch_id)
    result = await services.scanner.scan(device, watch_id)
    if result.failures:
        response.status_code = 502
    return result


@router.get("/watches/{watch_id}/history")
async def watch_history(watch_id: UUID, device: DeviceId, services: Service) -> list[PriceSnapshot]:
    watch = await owned_watch(services.store, device, watch_id)
    return await services.store.history(watch.id, services.cache.key(watch.query))


@router.get("/watches/{watch_id}/advice")
async def watch_advice(watch_id: UUID, request: Request, device: DeviceId, services: Service) -> Advice:
    watch = await owned_watch(services.store, device, watch_id)
    history = await services.store.history(watch.id, services.cache.key(watch.query))
    if not history:
        raise HTTPException(409, "Watch has no price snapshots")
    return await services.agent.summarize_price_pattern(history, watch.target_price, _rate_limit_key(request, device))


app = create_app()
