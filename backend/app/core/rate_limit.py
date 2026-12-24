"""Pluggable rate limiting for public endpoints.

Two backends are provided:

* ``memory`` (default): dependency-free process-local sliding window. It is
  correct for a single process and keeps local development/tests simple.
* ``redis``: shared sliding-window limiter using Redis sorted sets and a Lua
  script, so limits hold across multiple workers/instances behind a load
  balancer.

The active limiter is configured once at application startup (or lazily). All
public routes go through :func:`get_rate_limiter`; none import a process-local
dictionary directly.
"""

from __future__ import annotations

import math
import threading
import time
from collections import deque
from typing import Any, Awaitable, Callable, Deque, Dict, Optional, Tuple


class SlidingWindowRateLimiter:
    """Process-local sliding-window limiter (thread-safe)."""

    def __init__(self) -> None:
        self._hits: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()
        self._last_sweep = time.monotonic()

    def check(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: float,
        max_tracked_keys: int = 10_000,
        now: float | None = None,
    ) -> Tuple[bool, int]:
        """Record a hit when allowed.

        Returns ``(allowed, retry_after_seconds)``. ``retry_after_seconds`` is 0
        when allowed and at least 1 when the limit has been reached.
        """
        if limit <= 0 or window_seconds <= 0:
            return True, 0
        current = time.monotonic() if now is None else now
        cutoff = current - window_seconds
        with self._lock:
            self._sweep(current, window_seconds, max_tracked_keys)
            bucket = self._hits.get(key)
            if bucket is None:
                bucket = deque()
                self._hits[key] = bucket
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                oldest = bucket[0] if bucket else current
                retry_after = max(1, int((oldest + window_seconds) - current) + 1)
                return False, retry_after
            bucket.append(current)
            return True, 0

    async def acheck(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: float,
        max_tracked_keys: int = 10_000,
    ) -> Tuple[bool, int]:
        return self.check(
            key,
            limit=limit,
            window_seconds=window_seconds,
            max_tracked_keys=max_tracked_keys,
        )

    async def health(self) -> Tuple[bool, str]:
        return True, "ok"

    async def close(self) -> None:
        return None

    def _sweep(self, now: float, window_seconds: float, max_tracked_keys: int) -> None:
        if len(self._hits) <= max_tracked_keys and now - self._last_sweep < window_seconds:
            return
        cutoff = now - window_seconds
        stale = [
            key
            for key, bucket in self._hits.items()
            if not bucket or bucket[-1] <= cutoff
        ]
        for key in stale:
            self._hits.pop(key, None)
        if len(self._hits) > max_tracked_keys:
            # Drop the oldest-inserted client buckets to keep memory bounded.
            overflow = len(self._hits) - max_tracked_keys
            for key in list(self._hits.keys())[:overflow]:
                self._hits.pop(key, None)
        self._last_sweep = now

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()
            self._last_sweep = time.monotonic()


_REDIS_SLIDING_WINDOW_LUA = """
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
redis.call('ZREMRANGEBYSCORE', key, '-inf', now - window)
local count = redis.call('ZCARD', key)
if count >= limit then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retry = 1
  if oldest[2] then
    retry = math.max(1, math.floor(tonumber(oldest[2]) + window - now) + 1)
  end
  return {0, retry}
end
local seq = redis.call('INCR', key .. ':seq')
redis.call('ZADD', key, now, tostring(now) .. ':' .. tostring(seq))
redis.call('PEXPIRE', key, math.ceil(window * 1000) + 1000)
return {1, 0}
"""


class RedisRateLimiter:
    """Shared sliding-window limiter backed by Redis.

    Import of the optional ``redis`` package is deferred until first use so the
    default memory backend has no extra dependency.
    """

    def __init__(self, redis_url: str, *, prefix: str = "awork:ratelimit") -> None:
        self._redis_url = redis_url
        self._prefix = prefix
        self._client: Any = None
        self._script: Any = None
        self._closed = False

    async def _get_client(self) -> Any:
        if self._client is None:
            try:
                from redis import asyncio as redis_asyncio  # type: ignore[import-not-found]
            except Exception as exc:  # pragma: no cover - depends on optional package
                raise RuntimeError(
                    "Redis rate-limit backend selected but the optional 'redis' package is not installed."
                ) from exc
            self._client = redis_asyncio.from_url(
                self._redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=2.0,
                socket_timeout=2.0,
            )
        return self._client

    async def acheck(
        self,
        key: str,
        *,
        limit: int,
        window_seconds: float,
        max_tracked_keys: int = 10_000,
    ) -> Tuple[bool, int]:
        if limit <= 0 or window_seconds <= 0:
            return True, 0
        client = await self._get_client()
        if self._script is None:
            self._script = client.register_script(_REDIS_SLIDING_WINDOW_LUA)
        now = time.time()
        result = await self._script(
            keys=[f"{self._prefix}:{key}"],
            args=[now, float(window_seconds), int(limit)],
        )
        allowed = bool(int(result[0]))
        retry_after = int(result[1]) if not allowed else 0
        return allowed, max(0, retry_after)

    def check(self, *args: Any, **kwargs: Any) -> Tuple[bool, int]:
        raise RuntimeError("RedisRateLimiter requires async check via acheck()")

    async def health(self) -> Tuple[bool, str]:
        try:
            client = await self._get_client()
            pong = await client.ping()
            return bool(pong), "ok" if pong else "unavailable"
        except Exception:
            return False, "unavailable"

    async def close(self) -> None:
        if self._client is not None and not self._closed:
            self._closed = True
            try:
                await self._client.aclose()
            except Exception:
                pass
            self._client = None


rate_limiter = SlidingWindowRateLimiter()
_active_limiter: Any = rate_limiter


def configure_rate_limiter(settings: Any) -> Any:
    """Select the configured limiter backend for this process."""
    global _active_limiter
    backend = str(getattr(settings, "PUBLIC_RESEARCH_RATE_LIMIT_BACKEND", "memory")).lower()
    if backend == "redis":
        _active_limiter = RedisRateLimiter(
            str(getattr(settings, "REDIS_URL", "redis://localhost:6379/0")),
            prefix=f"{getattr(settings, 'PUBLIC_RESEARCH_REDIS_PREFIX', 'awork:public')}:ratelimit",
        )
    else:
        _active_limiter = rate_limiter
    return _active_limiter


def get_rate_limiter() -> Any:
    return _active_limiter


def reset_rate_limiter_to_memory() -> None:
    """Test helper: restore the in-memory singleton."""
    global _active_limiter
    _active_limiter = rate_limiter


def extract_client_ip(request: Any, settings: Any) -> str:
    """Resolve a rate-limit client key without trusting spoofable headers.

    ``X-Forwarded-For`` is consulted only when ``TRUST_PROXY_HEADERS`` is on and
    the immediate peer is in ``TRUSTED_PROXY_IPS`` (or the list contains ``*``).
    The right-most non-proxy address is used so clients cannot prepend a forged
    address ahead of the value appended by the trusted proxy.
    """
    peer = ""
    client = getattr(request, "client", None)
    if client is not None:
        peer = str(getattr(client, "host", "") or "")
    peer = peer.strip()
    if not bool(getattr(settings, "TRUST_PROXY_HEADERS", False)):
        return (peer or "unknown")[:120]
    trusted = [str(ip).strip() for ip in getattr(settings, "TRUSTED_PROXY_IPS", []) or []]
    if "*" not in trusted and peer not in trusted:
        return (peer or "unknown")[:120]
    forwarded = str(request.headers.get("x-forwarded-for", "") or "")
    if not forwarded:
        return (peer or "unknown")[:120]
    hops = [part.strip() for part in forwarded.split(",") if part.strip()]
    for candidate in reversed(hops):
        if candidate in trusted:
            continue
        if len(candidate) <= 64 and all(ch.isalnum() or ch in ".:-_" for ch in candidate):
            return candidate[:120]
        break
    return (peer or "unknown")[:120]
