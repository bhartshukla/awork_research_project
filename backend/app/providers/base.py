from __future__ import annotations

import asyncio
import math
import random
import re
import time
from abc import ABC, abstractmethod
from collections import OrderedDict
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from contextvars import ContextVar
from dataclasses import dataclass, field
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from typing import Any, Literal

import httpx

from app.core.config import Settings
from app.core.logging import get_logger
from app.schemas.literature import (
    ProviderId,
    ProviderRecord,
    ProviderRunStatus,
    utc_now_iso,
)

logger = get_logger("awork.providers")
_CIRCUIT_FAILURES = 3
_CIRCUIT_COOLDOWN_SECONDS = 15.0
_CIRCUIT_FAILURE_CODES = {"timeout", "network_error", "upstream_unavailable"}


class ProviderError(Exception):
    """Safe, user-presentable provider failure without request content."""

    def __init__(
        self,
        code: str,
        message: str,
        *,
        retryable: bool = False,
        retry_after: float | None = None,
        status_code: int | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.retryable = retryable
        self.retry_after = retry_after
        self.status_code = status_code


def _parse_retry_after(value: str | None) -> float | None:
    if not value:
        return None
    try:
        seconds = float(value.strip())
    except ValueError:
        try:
            date = parsedate_to_datetime(value)
            if date.tzinfo is None:
                date = date.replace(tzinfo=timezone.utc)
            seconds = (date - datetime.now(timezone.utc)).total_seconds()
        except (ValueError, TypeError, OverflowError):
            return None
    return min(max(0.0, seconds), 86_400.0) if math.isfinite(seconds) else None


@dataclass
class ProviderRunStats:
    request_count: int = 0
    attempts: int = 0
    rate_limited: bool = False
    retry_after_seconds: float | None = None
    cache_hits: int = 0


@dataclass
class CacheRequestLock:
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    users: int = 0


class ProviderHttpClient:
    """Bounded HTTP client with per-provider spacing and exponential retries."""

    def __init__(
        self,
        provider: str,
        settings: Settings,
        *,
        base_url: str = "",
        headers: dict[str, str] | None = None,
        min_interval_seconds: float = 0.0,
        timeout_seconds: float | None = None,
        max_concurrent_requests: int = 2,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.provider = provider
        self.settings = settings
        self.min_interval_seconds = max(0.0, min_interval_seconds)
        self.timeout_seconds = timeout_seconds or settings.provider_timeout_seconds
        default_headers = {
            "User-Agent": settings.polite_user_agent,
            "Accept": "application/json",
        }
        if headers:
            default_headers.update(headers)
        self._client = httpx.AsyncClient(
            base_url=base_url,
            headers=default_headers,
            timeout=httpx.Timeout(self.timeout_seconds),
            follow_redirects=True,
            transport=transport,
        )
        self._rate_lock = asyncio.Lock()
        self._last_request_started = 0.0
        self._stats: ContextVar[ProviderRunStats | None] = ContextVar("provider_stats", default=None)
        self._cooldown_until = 0.0
        self._service_pause_until = 0.0
        self._transient_failures = 0
        self._circuit_until = 0.0
        self._recovery_in_flight = False
        self._slots = asyncio.Semaphore(max_concurrent_requests)
        self._cache_locks: dict[tuple, CacheRequestLock] = {}
        self._cache: OrderedDict[tuple, tuple[float, httpx.Response]] = OrderedDict()

    @property
    def stats(self) -> ProviderRunStats:
        stats = self._stats.get()
        if stats is None:
            stats = ProviderRunStats()
            self._stats.set(stats)
        return stats

    def reset_stats(self) -> None:
        self._stats.set(ProviderRunStats())

    async def _wait_for_slot(self) -> None:
        if self.min_interval_seconds <= 0:
            return
        async with self._rate_lock:
            elapsed = time.monotonic() - self._last_request_started
            wait_for = self.min_interval_seconds - elapsed
            if wait_for > 0:
                await asyncio.sleep(wait_for)
            self._last_request_started = time.monotonic()

    @asynccontextmanager
    async def _coalesce_cached_read(self, key: tuple) -> AsyncIterator[None]:
        state = self._cache_locks.get(key)
        if state is None:
            state = self._cache_locks[key] = CacheRequestLock()
        state.users += 1
        try:
            async with state.lock:
                yield
        finally:
            state.users -= 1
            if state.users == 0:
                del self._cache_locks[key]

    async def request(
        self,
        method: str,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        json: Any = None,
        cacheable_read: bool = False,
        cache_json_if: Callable[[Any], bool] | None = None,
    ) -> httpx.Response:
        if method != "GET" and not cacheable_read:
            return await self._request(method, url, params=params, headers=headers, json=json)
        request = self._client.build_request(method, url, params=params, headers=headers, json=json)
        key = (request.method, str(request.url), tuple(sorted(request.headers.multi_items())), request.content)
        async with self._coalesce_cached_read(key):
            cached = self._cache.get(key)
            if cached and cached[0] > time.monotonic():
                self._cache.move_to_end(key)
                self.stats.cache_hits += 1
                return cached[1]
            self._cache.pop(key, None)
            response = await self._request(method, url, params=params, headers=headers, json=json)
            cache_control = response.headers.get("cache-control", "").lower()
            max_age = re.search(r"(?:^|,)\s*max-age=(\d+)", cache_control)
            ttl = min(120, int(max_age[1])) if max_age else 120
            if ttl and len(response.content) <= 256_000 and not any(
                flag in cache_control for flag in ("no-store", "no-cache", "private")
            ):
                # Cache only parseable payloads. A malformed upstream response must be retryable.
                content_type = response.headers.get("content-type", "")
                try:
                    if cache_json_if is not None:
                        if not cache_json_if(response.json()):
                            return response
                    elif "json" in content_type:
                        response.json()
                except ValueError:
                    return response
                self._cache[key] = (time.monotonic() + ttl, response)
                if len(self._cache) > 48:
                    self._cache.popitem(last=False)
            return response

    async def _request(
        self, method: str, url: str, *, params: dict[str, Any] | None,
        headers: dict[str, str] | None, json: Any,
    ) -> httpx.Response:
        self._check_pause()
        if self._recovery_in_flight:
            raise ProviderError("circuit_open", "The provider is checking whether service has recovered.")
        recovering = bool(self._circuit_until)
        if recovering:
            self._recovery_in_flight = True
        try:
            response = await self._send_with_retries(
                method, url, params=params, headers=headers, json=json,
                max_attempts=1 if recovering else max(1, self.settings.provider_max_retries + 1),
            )
        except ProviderError as error:
            if error.code in _CIRCUIT_FAILURE_CODES:
                self._transient_failures += 1
                if self._transient_failures >= _CIRCUIT_FAILURES:
                    self._circuit_until = time.monotonic() + _CIRCUIT_COOLDOWN_SECONDS
            elif error.status_code is not None and error.code != "rate_limited":
                # An explicit upstream response confirms connectivity, even when access was denied.
                self._transient_failures = 0
                self._circuit_until = 0.0
            raise
        else:
            self._transient_failures = 0
            self._circuit_until = 0.0
            return response
        finally:
            if recovering:
                self._recovery_in_flight = False

    def _check_pause(self) -> None:
        now = time.monotonic()
        remaining = self._cooldown_until - now
        if remaining > 0:
            self.stats.rate_limited = True
            self.stats.retry_after_seconds = round(remaining, 2)
            raise ProviderError("rate_limited", "The provider is in a rate-limit cooldown.",
                                retry_after=remaining, status_code=429)
        remaining = self._service_pause_until - now
        if remaining > 0:
            self.stats.retry_after_seconds = round(remaining, 2)
            raise ProviderError("provider_cooldown", "The provider asked clients to wait before retrying.",
                                retry_after=remaining)
        remaining = self._circuit_until - now
        if remaining > 0:
            raise ProviderError("circuit_open", "The provider is temporarily paused after transport failures.",
                                retry_after=remaining)

    async def _send_with_retries(
        self, method: str, url: str, *, params: dict[str, Any] | None,
        headers: dict[str, str] | None, json: Any, max_attempts: int,
    ) -> httpx.Response:
        last_error: ProviderError | None = None

        for attempt in range(max_attempts):
            try:
                async with self._slots:
                    self._check_pause()
                    await self._wait_for_slot()
                    self._check_pause()
                    self.stats.attempts += 1
                    if attempt == 0:
                        self.stats.request_count += 1
                    response = await self._client.request(
                        method, url, params=params, headers=headers, json=json
                    )
                    if response.status_code == 429:
                        retry_after = _parse_retry_after(response.headers.get("retry-after"))
                        if retry_after:
                            self._cooldown_until = max(self._cooldown_until, time.monotonic() + retry_after)
                    elif response.status_code == 503:
                        retry_after = _parse_retry_after(response.headers.get("retry-after"))
                        if retry_after:
                            self._service_pause_until = max(self._service_pause_until, time.monotonic() + retry_after)
            except httpx.TimeoutException:
                last_error = ProviderError(
                    "timeout",
                    "The provider did not respond before the timeout.",
                    retryable=True,
                )
            except httpx.RequestError:
                last_error = ProviderError(
                    "network_error",
                    "The provider could not be reached from the backend.",
                    retryable=True,
                )
            else:
                if 200 <= response.status_code < 300:
                    return response
                retry_after = _parse_retry_after(response.headers.get("retry-after"))
                if response.status_code == 429:
                    self.stats.rate_limited = True
                    if retry_after is not None:
                        self.stats.retry_after_seconds = retry_after
                    last_error = ProviderError(
                        "rate_limited",
                        "The provider rate-limited this request. Partial results were kept where available.",
                        retryable=True,
                        retry_after=retry_after,
                        status_code=429,
                    )
                elif 500 <= response.status_code < 600:
                    if retry_after is not None:
                        self.stats.retry_after_seconds = retry_after
                    last_error = ProviderError(
                        "upstream_unavailable",
                        f"The provider returned a temporary server error ({response.status_code}).",
                        retryable=True,
                        retry_after=retry_after,
                        status_code=response.status_code,
                    )
                else:
                    raise ProviderError(
                        "authentication_rejected" if response.status_code in {401, 403} else "upstream_rejected",
                        f"The provider rejected the request ({response.status_code}).",
                        retryable=False,
                        status_code=response.status_code,
                    )

            if last_error.retryable and attempt < max_attempts - 1:
                backoff = self.settings.provider_retry_backoff_seconds * (2**attempt)
                wait_seconds = last_error.retry_after
                if wait_seconds is None:
                    wait_seconds = backoff * random.uniform(0.75, 1.25)
                if wait_seconds > min(10.0, self.settings.search_deadline_seconds / 2):
                    break
                wait_seconds = max(wait_seconds, 0.05)
                await asyncio.sleep(wait_seconds)

        assert last_error is not None
        if last_error.code == "rate_limited" and last_error.retry_after is None:
            self._cooldown_until = max(self._cooldown_until, time.monotonic() + 5)
        logger.warning(
            "provider_request_failed provider=%s code=%s status=%s",
            self.provider,
            last_error.code,
            last_error.status_code,
        )
        raise last_error

    async def get_json(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
        cache_json_if: Callable[[Any], bool] | None = None,
    ) -> Any:
        response = await self.request("GET", url, params=params, headers=headers, cache_json_if=cache_json_if)
        try:
            return response.json()
        except ValueError as exc:
            raise ProviderError(
                "invalid_response",
                "The provider returned a response that was not valid JSON.",
            ) from exc

    async def get_text(
        self,
        url: str,
        *,
        params: dict[str, Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> str:
        response = await self.request("GET", url, params=params, headers=headers)
        return response.text

    async def aclose(self) -> None:
        await self._client.aclose()


class ProviderAdapter(ABC):
    provider: ProviderId
    label: str
    role: Literal["search", "doi_enrichment"] = "search"
    capabilities: list[str] = ["search"]
    docs_url: str = ""
    rate_limit_note: str = ""
    config_requirements: list[str] = []
    max_queries: int = 2
    supports_pagination = False

    def __init__(
        self,
        settings: Settings,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self.settings = settings
        self.transport = transport
        self._fallback: ContextVar[str | None] = ContextVar("provider_fallback", default=None)

    @property
    def fallback_note(self) -> str | None:
        return self._fallback.get()

    @abstractmethod
    def is_configured(self) -> bool:
        raise NotImplementedError

    def configuration_message(self) -> str | None:
        return None

    @abstractmethod
    async def search(
        self, query: str, *, limit: int, query_id: str | None = None, page: int = 1,
    ) -> list[ProviderRecord]:
        raise NotImplementedError

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        return None

    async def lookup_identifier(self, identifier_type: str, value: str) -> list[ProviderRecord]:
        return []

    def reset_stats(self) -> None:
        self._fallback.set(None)

    def request_stats(self) -> ProviderRunStats:
        return ProviderRunStats()

    def overridden_status(
        self, default_status: ProviderRunStatus
    ) -> tuple[ProviderRunStatus, str | None] | None:
        return None

    async def aclose(self) -> None:
        return None


def status_from_error(error: ProviderError) -> ProviderRunStatus:
    if error.code == "timeout":
        return "timeout"
    if error.code == "rate_limited":
        return "rate_limited"
    return "error"


def finish_status(
    *,
    provider: ProviderId,
    label: str,
    role: Literal["search", "doi_enrichment"],
    status: ProviderRunStatus,
    message: str,
    started_at: str,
    started_monotonic: float,
    request_count: int = 0,
    result_count: int = 0,
    attempts: int = 0,
    queries_executed: list[str] | None = None,
    rate_limited: bool = False,
    retry_after_seconds: float | None = None,
) -> dict[str, Any]:
    finished = time.monotonic()
    return {
        "provider": provider,
        "label": label,
        "role": role,
        "status": status,
        "message": message,
        "request_count": request_count,
        "result_count": result_count,
        "attempts": attempts,
        "queries_executed": queries_executed or [],
        "rate_limited": rate_limited,
        "retry_after_seconds": retry_after_seconds,
        "started_at": started_at,
        "finished_at": utc_now_iso(),
        "duration_ms": round((finished - started_monotonic) * 1000, 1),
    }
