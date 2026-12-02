from collections.abc import Iterator
from contextlib import contextmanager
from decimal import InvalidOperation

import httpx


class UpstreamError(Exception):
    pass


@contextmanager
def upstream(service: str) -> Iterator[None]:
    """Translate upstream transport and payload errors without logging credentials."""
    try:
        yield
    except httpx.HTTPStatusError as exc:
        raise UpstreamError(f"{service} returned HTTP {exc.response.status_code}") from None
    except httpx.RequestError as exc:
        raise UpstreamError(f"{service} request failed ({type(exc).__name__})") from None
    except (ValueError, TypeError, KeyError, IndexError, AttributeError, InvalidOperation):
        raise UpstreamError(f"{service} returned an invalid response") from None
