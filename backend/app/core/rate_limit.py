"""Configurable in-memory sliding-window rate limiter for public endpoints.

This limiter is process-local and deliberately dependency-free. For multi-worker
or multi-instance deployments, front it with a shared gateway limiter as well.
"""

from __future__ import annotations

import threading
import time
from collections import deque
from typing import Deque, Dict, Tuple


class SlidingWindowRateLimiter:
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


rate_limiter = SlidingWindowRateLimiter()
