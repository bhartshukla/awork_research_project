"""Shared job-state abstractions for the public Research Intelligence API.

Correctness never depends on a process-local dictionary being the only copy of
a job: the API talks to a :class:`JobStore` interface. The default memory
backend is suitable for local development and single-instance tests, while the
Redis backend stores job records, expiry/TTL, capacity counters and worker
queue/lease state in shared Redis so any API instance can read a job and any
worker can process queued work.

Session tokens are never stored in plaintext: records keep a SHA-256 hash and
verification uses a constant-time comparison.
"""

from __future__ import annotations

import json
import secrets
import threading
import time
import uuid
from abc import ABC, abstractmethod
from collections import deque
from dataclasses import asdict, dataclass, field
from typing import Any, Deque, Dict, List, Optional, Tuple


ACTIVE_STATUSES = {"queued", "running"}
TERMINAL_STATUSES = {"completed", "failed"}


def hash_session_token(token: str) -> str:
    import hashlib

    return hashlib.sha256((token or "").encode("utf-8")).hexdigest()


def verify_session_token(record: "ResearchJobRecord", token: Optional[str]) -> bool:
    candidate = (token or "").strip()
    if not candidate or not record.session_token_hash:
        return False
    return secrets.compare_digest(record.session_token_hash, hash_session_token(candidate))


@dataclass
class ResearchJobRecord:
    analysis_id: str
    session_token_hash: str
    request: Dict[str, Any]
    expires_at: float
    status: str = "running"
    stages: List[Dict[str, str]] = field(default_factory=list)
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    attempts: int = 0

    def to_json(self) -> str:
        return json.dumps(asdict(self), ensure_ascii=False, separators=(",", ":"))

    @classmethod
    def from_json(cls, raw: str) -> "ResearchJobRecord":
        data = json.loads(raw)
        return cls(
            analysis_id=str(data["analysis_id"]),
            session_token_hash=str(data["session_token_hash"]),
            request=dict(data.get("request") or {}),
            expires_at=float(data["expires_at"]),
            status=str(data.get("status") or "running"),
            stages=list(data.get("stages") or []),
            result=data.get("result"),
            error=data.get("error"),
            created_at=float(data.get("created_at") or time.time()),
            updated_at=float(data.get("updated_at") or time.time()),
            attempts=int(data.get("attempts") or 0),
        )


class JobStore(ABC):
    """Interface implemented by every shared job-state backend."""

    @abstractmethod
    async def initialize(self) -> None: ...

    @abstractmethod
    async def close(self) -> None: ...

    @abstractmethod
    async def create(
        self,
        record: ResearchJobRecord,
        *,
        max_active: int,
        max_retained: int,
    ) -> str:
        """Insert a job atomically. Returns ``ok``, ``active_limit``,
        ``retained_limit`` or ``error``."""

    @abstractmethod
    async def get(self, analysis_id: str) -> Optional[ResearchJobRecord]: ...

    @abstractmethod
    async def save(self, record: ResearchJobRecord) -> None: ...

    @abstractmethod
    async def delete(self, analysis_id: str) -> None: ...

    @abstractmethod
    async def purge_expired(self) -> int: ...

    @abstractmethod
    async def counts(self) -> Tuple[int, int]: ...

    @abstractmethod
    async def enqueue(self, analysis_id: str) -> None: ...

    @abstractmethod
    async def claim_next(
        self, *, lease_seconds: int, worker_id: str
    ) -> Optional[ResearchJobRecord]: ...

    @abstractmethod
    async def health(self) -> Tuple[bool, str]: ...


class MemoryJobStore(JobStore):
    """Thread-safe in-process job store.

    This is the only place process-local state is used, and the API treats it
    purely as a :class:`JobStore` implementation. It is not suitable for
    multi-instance deployments without sticky routing; use Redis there.
    """

    def __init__(self) -> None:
        self._jobs: Dict[str, ResearchJobRecord] = {}
        self._queue: Deque[str] = deque()
        self._leases: Dict[str, Tuple[str, float]] = {}
        self._lock = threading.RLock()

    async def initialize(self) -> None:
        return None

    async def close(self) -> None:
        return None

    def _purge_locked(self, now: Optional[float] = None) -> int:
        current = time.time() if now is None else now
        expired = [jid for jid, job in self._jobs.items() if job.expires_at <= current]
        for jid in expired:
            self._jobs.pop(jid, None)
            self._leases.pop(jid, None)
        if expired:
            self._queue = deque(jid for jid in self._queue if jid in self._jobs)
        return len(expired)

    def _active_locked(self) -> int:
        return sum(1 for job in self._jobs.values() if job.status in ACTIVE_STATUSES)

    async def create(
        self,
        record: ResearchJobRecord,
        *,
        max_active: int,
        max_retained: int,
    ) -> str:
        with self._lock:
            self._purge_locked()
            if len(self._jobs) >= max(1, max_retained):
                return "retained_limit"
            if record.status in ACTIVE_STATUSES and self._active_locked() >= max(1, max_active):
                return "active_limit"
            self._jobs[record.analysis_id] = record
            return "ok"

    async def get(self, analysis_id: str) -> Optional[ResearchJobRecord]:
        with self._lock:
            self._purge_locked()
            return self._jobs.get(analysis_id)

    async def save(self, record: ResearchJobRecord) -> None:
        with self._lock:
            now = time.time()
            self._purge_locked(now)
            if record.analysis_id not in self._jobs:
                # Never resurrect an expired/deleted job.
                return
            record.updated_at = now
            self._jobs[record.analysis_id] = record
            if record.status in TERMINAL_STATUSES:
                self._leases.pop(record.analysis_id, None)
                if record.analysis_id in self._queue:
                    self._queue = deque(x for x in self._queue if x != record.analysis_id)

    async def delete(self, analysis_id: str) -> None:
        with self._lock:
            self._jobs.pop(analysis_id, None)
            self._leases.pop(analysis_id, None)
            if analysis_id in self._queue:
                self._queue = deque(x for x in self._queue if x != analysis_id)

    async def purge_expired(self) -> int:
        with self._lock:
            return self._purge_locked()

    async def counts(self) -> Tuple[int, int]:
        with self._lock:
            self._purge_locked()
            return self._active_locked(), len(self._jobs)

    async def enqueue(self, analysis_id: str) -> None:
        with self._lock:
            if analysis_id in self._jobs and analysis_id not in self._queue:
                self._queue.append(analysis_id)

    async def claim_next(
        self, *, lease_seconds: int, worker_id: str
    ) -> Optional[ResearchJobRecord]:
        with self._lock:
            now = time.time()
            self._purge_locked(now)
            # Requeue jobs whose worker lease expired.
            for jid, (_, lease_until) in list(self._leases.items()):
                if lease_until <= now:
                    self._leases.pop(jid, None)
                    job = self._jobs.get(jid)
                    if job and job.status == "running":
                        job.status = "queued"
                        job.updated_at = now
                        job.error = None
                        if jid not in self._queue:
                            self._queue.append(jid)
            while self._queue:
                jid = self._queue.popleft()
                job = self._jobs.get(jid)
                if not job or job.status in TERMINAL_STATUSES:
                    continue
                if job.status == "running":
                    continue
                self._leases[jid] = (worker_id, now + max(10, lease_seconds))
                job.status = "running"
                job.attempts += 1
                job.updated_at = now
                return job
            return None

    async def health(self) -> Tuple[bool, str]:
        return True, "ok"


_REDIS_CREATE_LUA = """
local now = tonumber(ARGV[4])
local expires = tonumber(ARGV[5])
local max_active = tonumber(ARGV[6])
local max_retained = tonumber(ARGV[7])
local ttl_ms = tonumber(ARGV[8])
local is_active = tonumber(ARGV[9])
local prefix = ARGV[1]
local expired = redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', now)
for _, id in ipairs(expired) do
  redis.call('DEL', prefix .. ':job:' .. id)
end
redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', now)
redis.call('ZREMRANGEBYSCORE', KEYS[3], '-inf', now)
if is_active == 1 and redis.call('ZCARD', KEYS[3]) >= max_active then
  return 0
end
if redis.call('ZCARD', KEYS[2]) >= max_retained then
  return -1
end
redis.call('SET', KEYS[1], ARGV[3], 'PX', ttl_ms)
redis.call('ZADD', KEYS[2], expires, ARGV[2])
if is_active == 1 then
  redis.call('ZADD', KEYS[3], expires, ARGV[2])
end
return 1
"""

_REDIS_SAVE_LUA = """
local now = tonumber(ARGV[2])
local expires = tonumber(ARGV[3])
local ttl_ms = tonumber(ARGV[4])
local is_terminal = tonumber(ARGV[5])
local is_active = tonumber(ARGV[6])
if redis.call('EXISTS', KEYS[1]) == 0 then
  return 0
end
redis.call('SET', KEYS[1], ARGV[1], 'PX', ttl_ms)
redis.call('ZADD', KEYS[2], expires, ARGV[7])
if is_active == 1 then
  redis.call('ZADD', KEYS[3], expires, ARGV[7])
else
  redis.call('ZREM', KEYS[3], ARGV[7])
end
if is_terminal == 1 then
  redis.call('ZREM', KEYS[4], ARGV[7])
end
return 1
"""


class RedisJobStore(JobStore):
    """Shared Redis job store for multi-instance deployments.

    Keys are namespaced under ``prefix``. Job payloads are stored as JSON with
    a Redis TTL aligned to the job expiry; capacity counters (active/retained)
    are sorted sets scored by expiry so expired entries are cleaned atomically
    by Lua scripts. The optional ``redis`` package is imported lazily.
    """

    def __init__(self, redis_url: str, *, prefix: str = "awork:public") -> None:
        self._redis_url = redis_url
        self._prefix = prefix
        self._client: Any = None
        self._create_script: Any = None
        self._save_script: Any = None

    async def _get_client(self) -> Any:
        if self._client is None:
            try:
                from redis import asyncio as redis_asyncio  # type: ignore[import-not-found]
            except Exception as exc:  # pragma: no cover - optional dependency
                raise RuntimeError(
                    "Redis job store selected but the optional 'redis' package is not installed."
                ) from exc
            self._client = redis_asyncio.from_url(
                self._redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=2.0,
                socket_timeout=2.0,
            )
        return self._client

    def _job_key(self, analysis_id: str) -> str:
        return f"{self._prefix}:job:{analysis_id}"

    @property
    def _jobs_key(self) -> str:
        return f"{self._prefix}:jobs"

    @property
    def _active_key(self) -> str:
        return f"{self._prefix}:active"

    @property
    def _queue_key(self) -> str:
        return f"{self._prefix}:queue"

    @property
    def _leases_key(self) -> str:
        return f"{self._prefix}:leases"

    def _lease_key(self, analysis_id: str) -> str:
        return f"{self._prefix}:lease:{analysis_id}"

    async def _scripts(self) -> Any:
        client = await self._get_client()
        if self._create_script is None:
            self._create_script = client.register_script(_REDIS_CREATE_LUA)
            self._save_script = client.register_script(_REDIS_SAVE_LUA)
        return client, self._create_script, self._save_script

    async def initialize(self) -> None:
        try:
            client = await self._get_client()
            await client.ping()
        except Exception:
            # Startup must not crash if Redis is temporarily unreachable; the
            # readiness endpoint reports not-ready until it recovers.
            return None

    async def close(self) -> None:
        if self._client is not None:
            try:
                await self._client.aclose()
            except Exception:
                pass
            self._client = None

    async def create(
        self,
        record: ResearchJobRecord,
        *,
        max_active: int,
        max_retained: int,
    ) -> str:
        try:
            client, create_script, _ = await self._scripts()
        except Exception:
            return "error"
        now = time.time()
        ttl_seconds = max(1.0, record.expires_at - now) + 60.0
        try:
            result = int(
                await create_script(
                    keys=[
                        self._job_key(record.analysis_id),
                        self._jobs_key,
                        self._active_key,
                    ],
                    args=[
                        self._prefix,
                        record.analysis_id,
                        record.to_json(),
                        now,
                        record.expires_at,
                        max(1, int(max_active)),
                        max(1, int(max_retained)),
                        int(ttl_seconds * 1000),
                        1 if record.status in ACTIVE_STATUSES else 0,
                    ],
                )
            )
        except Exception:
            return "error"
        if result == 1:
            return "ok"
        if result == 0:
            return "active_limit"
        if result == -1:
            return "retained_limit"
        return "error"

    async def get(self, analysis_id: str) -> Optional[ResearchJobRecord]:
        try:
            client = await self._get_client()
            raw = await client.get(self._job_key(analysis_id))
        except Exception:
            raise RuntimeError("Job store unavailable")
        if not raw:
            return None
        try:
            record = ResearchJobRecord.from_json(raw)
        except Exception:
            await self.delete(analysis_id)
            return None
        if record.expires_at <= time.time():
            await self.delete(analysis_id)
            return None
        return record

    async def save(self, record: ResearchJobRecord) -> None:
        try:
            _, _, save_script = await self._scripts()
        except Exception:
            raise RuntimeError("Job store unavailable")
        now = time.time()
        ttl_seconds = max(1.0, record.expires_at - now) + 60.0
        record.updated_at = now
        is_terminal = 1 if record.status in TERMINAL_STATUSES else 0
        is_active = 1 if record.status in ACTIVE_STATUSES else 0
        try:
            await save_script(
                keys=[
                    self._job_key(record.analysis_id),
                    self._jobs_key,
                    self._active_key,
                    self._leases_key,
                ],
                args=[
                    record.to_json(),
                    now,
                    record.expires_at,
                    int(ttl_seconds * 1000),
                    is_terminal,
                    is_active,
                    record.analysis_id,
                ],
            )
        except Exception:
            raise RuntimeError("Job store unavailable")

    async def delete(self, analysis_id: str) -> None:
        try:
            client = await self._get_client()
            await client.delete(
                self._job_key(analysis_id), self._lease_key(analysis_id)
            )
            await client.zrem(self._jobs_key, analysis_id)
            await client.zrem(self._active_key, analysis_id)
            await client.zrem(self._leases_key, analysis_id)
        except Exception:
            return None

    async def purge_expired(self) -> int:
        try:
            client, _, _ = await self._scripts()
        except Exception:
            return 0
        now = time.time()
        expired = await client.zrangebyscore(self._jobs_key, "-inf", now)
        count = 0
        for jid in expired or []:
            await self.delete(str(jid))
            count += 1
        await client.zremrangebyscore(self._active_key, "-inf", now)
        return count

    async def counts(self) -> Tuple[int, int]:
        try:
            client = await self._get_client()
        except Exception:
            return 0, 0
        now = time.time()
        await client.zremrangebyscore(self._active_key, "-inf", now)
        await client.zremrangebyscore(self._jobs_key, "-inf", now)
        active = int(await client.zcard(self._active_key))
        retained = int(await client.zcard(self._jobs_key))
        return active, retained

    async def enqueue(self, analysis_id: str) -> None:
        try:
            client = await self._get_client()
            await client.lpush(self._queue_key, analysis_id)
        except Exception:
            raise RuntimeError("Job store unavailable")

    async def _requeue_expired_leases(self, client: Any, now: float) -> None:
        expired = await client.zrangebyscore(self._leases_key, "-inf", now)
        for jid in expired or []:
            jid = str(jid)
            raw = await client.get(self._job_key(jid))
            if raw:
                try:
                    record = ResearchJobRecord.from_json(raw)
                except Exception:
                    record = None
                if record is not None and record.status == "running":
                    record.status = "queued"
                    record.error = None
                    await self.save(record)
                    await client.lpush(self._queue_key, jid)
                await client.zrem(self._leases_key, jid)
                await client.delete(self._lease_key(jid))

    async def claim_next(
        self, *, lease_seconds: int, worker_id: str
    ) -> Optional[ResearchJobRecord]:
        try:
            client = await self._get_client()
        except Exception:
            return None
        now = time.time()
        try:
            await self._requeue_expired_leases(client, now)
        except Exception:
            pass
        lease = max(10, int(lease_seconds))
        for _ in range(50):
            jid = await client.rpop(self._queue_key)
            if not jid:
                return None
            jid = str(jid)
            acquired = await client.set(
                self._lease_key(jid), worker_id, nx=True, ex=lease
            )
            if not acquired:
                continue
            record = await self.get(jid)
            if record is None or record.status in TERMINAL_STATUSES:
                await client.delete(self._lease_key(jid))
                continue
            if record.status == "running":
                await client.delete(self._lease_key(jid))
                continue
            record.status = "running"
            record.attempts += 1
            record.updated_at = now
            await self.save(record)
            await client.zadd(self._leases_key, {jid: time.time() + lease})
            return record
        return None

    async def health(self) -> Tuple[bool, str]:
        try:
            client = await self._get_client()
            pong = await client.ping()
            return bool(pong), "ok" if pong else "unavailable"
        except Exception:
            return False, "unavailable"


_default_store: JobStore = MemoryJobStore()


def create_job_store(settings: Any) -> JobStore:
    backend = str(getattr(settings, "PUBLIC_RESEARCH_JOB_STORE", "memory")).lower()
    if backend == "redis":
        return RedisJobStore(
            str(getattr(settings, "REDIS_URL", "redis://localhost:6379/0")),
            prefix=str(getattr(settings, "PUBLIC_RESEARCH_REDIS_PREFIX", "awork:public")),
        )
    return MemoryJobStore()


def configure_job_store(settings: Any) -> JobStore:
    global _default_store
    store = create_job_store(settings)
    _default_store = store
    return store


def get_job_store() -> JobStore:
    return _default_store


def reset_job_store() -> JobStore:
    """Test helper: replace the active store with a fresh memory store."""
    global _default_store
    _default_store = MemoryJobStore()
    return _default_store
