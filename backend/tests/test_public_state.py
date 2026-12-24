import asyncio
import importlib
import time

import pytest
from fastapi.testclient import TestClient
from starlette.requests import Request

from app.api.v1.public_research import get_public_service
from app.core.config import Settings, get_settings
from app.core.rate_limit import extract_client_ip
from app.main import app
from app.core import rate_limit as rate_limit_module
from app.core.rate_limit import (
    RedisRateLimiter,
    configure_rate_limiter,
    reset_rate_limiter_to_memory,
)
from app.services.public_research.jobs import (
    MemoryJobStore,
    RedisJobStore,
    ResearchJobRecord,
    configure_job_store,
    create_job_store,
    get_job_store,
    hash_session_token,
    reset_job_store,
    verify_session_token,
)
from app.services.public_research.runner import run_one_worker_job

ENDPOINT = "/api/v1/research-intelligence"


class _StubService:
    def _resolve_providers(self, request):
        return ["openalex"]

    async def run_public_analysis(self, request, *, on_stage=None):
        if on_stage:
            on_stage("retrieval_started", "Searching academic sources")
            on_stage("completed", "Analysis complete")
        return {
            "id": "stub-analysis",
            "createdAt": "2026-01-01T00:00:00+00:00",
            "updatedAt": "2026-01-01T00:00:01+00:00",
            "request": request.model_dump(),
            "status": "completed",
            "gap_status": "insufficient_evidence",
            "evidence_status_message": "Stub analysis completed.",
            "overview": "Stub analysis completed.",
        }


@pytest.fixture(autouse=True)
def _clean_state():
    from app.api.v1.public_research import reset_public_jobs

    reset_public_jobs()
    app.dependency_overrides.pop(get_public_service, None)
    app.dependency_overrides.pop(get_settings, None)
    yield
    reset_public_jobs()
    app.dependency_overrides.pop(get_public_service, None)
    app.dependency_overrides.pop(get_settings, None)


def _make_request(xff: str = "", peer: str = "10.0.0.1") -> Request:
    headers = []
    if xff:
        headers.append((b"x-forwarded-for", xff.encode()))
    return Request(
        {
            "type": "http",
            "method": "GET",
            "path": "/",
            "headers": headers,
            "client": (peer, 1234),
            "scheme": "http",
            "server": ("test", 80),
            "query_string": b"",
            "root_path": "",
            "http_version": "1.1",
        }
    )


def test_client_ip_proxy_headers_are_ignored_unless_explicitly_trusted() -> None:
    request = _make_request("203.0.113.9, 198.51.100.7")
    untrusted = Settings(APP_ENV="test", TRUST_PROXY_HEADERS=False)
    assert extract_client_ip(request, untrusted) == "10.0.0.1"

    not_trusted_peer = Settings(
        APP_ENV="test", TRUST_PROXY_HEADERS=True, TRUSTED_PROXY_IPS=["192.0.2.1"]
    )
    assert extract_client_ip(request, not_trusted_peer) == "10.0.0.1"

    trusted = Settings(
        APP_ENV="test", TRUST_PROXY_HEADERS=True, TRUSTED_PROXY_IPS=["10.0.0.1"]
    )
    # Right-most non-proxy hop is used; a client-prepended spoof is ignored.
    assert extract_client_ip(request, trusted) == "198.51.100.7"
    spoofed = _make_request("1.1.1.1, 203.0.113.9, 10.0.0.2")
    trusted_chain = Settings(
        APP_ENV="test",
        TRUST_PROXY_HEADERS=True,
        TRUSTED_PROXY_IPS=["10.0.0.1", "10.0.0.2"],
    )
    assert extract_client_ip(spoofed, trusted_chain) == "203.0.113.9"


def test_memory_job_store_enforces_limits_expiry_and_token_hashing() -> None:
    async def run() -> None:
        store = MemoryJobStore()
        now = time.time()
        token = "raw-session-token-value"
        records = [
            ResearchJobRecord(
                analysis_id=f"job-{i}",
                session_token_hash=hash_session_token(token),
                request={"topic": "test"},
                expires_at=now + 60,
                status="running",
            )
            for i in range(3)
        ]
        assert await store.create(records[0], max_active=2, max_retained=5) == "ok"
        assert await store.create(records[1], max_active=2, max_retained=5) == "ok"
        assert await store.create(records[2], max_active=2, max_retained=5) == "active_limit"
        assert records[2].status == "running"

        stored = await store.get("job-0")
        assert stored is not None
        assert stored.session_token_hash == hash_session_token(token)
        assert token not in stored.to_json()
        assert verify_session_token(stored, token) is True
        assert verify_session_token(stored, "wrong-token") is False
        assert verify_session_token(stored, None) is False

        stored.status = "completed"
        await store.save(stored)
        assert await store.create(records[2], max_active=2, max_retained=5) == "ok"

        # Expired jobs are purged and cannot be resurrected by a late save.
        records[2].expires_at = now - 1
        await store.save(records[2])
        assert await store.get("job-2") is None
        assert await store.purge_expired() >= 0

    asyncio.run(run())


def test_worker_mode_queues_job_and_worker_persists_stages_and_result() -> None:
    settings = Settings(
        APP_ENV="test",
        PUBLIC_RESEARCH_MODE="worker",
        RATE_LIMIT_ENABLED=False,
        PUBLIC_RESEARCH_ALLOW_AI=False,
    )
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_public_service] = lambda: _StubService()
    client = TestClient(app)

    started = client.post(f"{ENDPOINT}/analyses", json={"topic": "queue architecture"})
    assert started.status_code == 202, started.text
    payload = started.json()
    assert payload["status"] == "queued"
    analysis_id = payload["analysis_id"]
    token = payload["session_token"]

    queued = client.get(
        f"{ENDPOINT}/analyses/{analysis_id}",
        headers={"X-Research-Session": token},
    )
    assert queued.status_code == 200
    assert queued.json()["status"] == "queued"

    store = get_job_store()
    processed = asyncio.run(
        run_one_worker_job(
            store,
            _StubService(),
            lease_seconds=30,
            worker_id="test-worker",
        )
    )
    assert processed is not None
    assert processed.analysis_id == analysis_id
    assert processed.status == "completed"

    done = client.get(
        f"{ENDPOINT}/analyses/{analysis_id}",
        headers={"X-Research-Session": token},
    )
    assert done.status_code == 200
    data = done.json()
    assert data["status"] == "completed"
    assert [stage["key"] for stage in data["stages"]] == ["retrieval_started", "completed"]
    assert data["result"]["id"] == "stub-analysis"

    # Raw session token is never persisted in job state.
    stored = asyncio.run(store.get(analysis_id))
    assert stored is not None
    assert token not in stored.to_json()
    assert stored.session_token_hash == hash_session_token(token)


def test_readiness_reports_shared_state_health_without_internal_details() -> None:
    client = TestClient(app)
    ready = client.get("/api/v1/health/ready")
    assert ready.status_code == 200
    assert ready.json() == {
        "status": "ready",
        "checks": {"job_store": "ok", "rate_limiter": "ok"},
    }

    health_module = importlib.import_module("app.api.v1.health")

    class _BrokenStore:
        async def health(self):
            return False, "unavailable"

    original = health_module.get_job_store
    health_module.get_job_store = lambda: _BrokenStore()
    try:
        degraded = client.get("/api/v1/health/ready")
    finally:
        health_module.get_job_store = original
    assert degraded.status_code == 503
    assert degraded.json()["status"] == "not_ready"
    assert degraded.json()["checks"]["job_store"] == "unavailable"
    assert "redis" not in degraded.text.lower()


def test_request_id_security_headers_and_safe_error_body() -> None:
    client = TestClient(app)
    ok = client.get("/api/v1/health", headers={"X-Request-ID": "req-12345678"})
    assert ok.status_code == 200
    assert ok.headers["x-request-id"] == "req-12345678"
    assert ok.headers["x-content-type-options"] == "nosniff"
    assert ok.headers["x-frame-options"] == "DENY"
    assert "content-security-policy" in ok.headers
    assert "referrer-policy" in ok.headers

    # Invalid supplied IDs are replaced, never reflected.
    replaced = client.get("/api/v1/health", headers={"X-Request-ID": "<script>"})
    assert replaced.status_code == 200
    assert replaced.headers["x-request-id"] != "<script>"

    missing = client.get(
        f"{ENDPOINT}/analyses/does-not-exist",
        headers={"X-Research-Session": "token"},
    )
    assert missing.status_code == 404
    body = missing.json()
    assert body["error"]["code"] == "NOT_FOUND"
    assert body["error"]["request_id"] == missing.headers["x-request-id"]
    assert missing.headers["cache-control"] == "no-store"


def test_public_request_body_limit_returns_safe_413() -> None:
    client = TestClient(app)
    huge = {"topic": "x" * 70_000}
    response = client.post(f"{ENDPOINT}/analyses", json=huge)
    assert response.status_code == 413
    body = response.json()
    assert body["code"] == "PAYLOAD_TOO_LARGE"
    assert "request_id" in body
    assert response.headers["x-request-id"]


def test_health_endpoints_are_public_and_cache_controlled() -> None:
    client = TestClient(app)
    for path in ("/api/v1/health", "/api/v1/health/live", "/api/v1/health/ready"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.headers["x-request-id"]
    assert client.get("/api/v1/health/ready").headers.get("cache-control") == "no-store"


class _FakeRedisClient:
    """Minimal async Redis double for exercising shared-state code paths."""

    def __init__(self) -> None:
        self.kv = {}
        self.zsets = {}
        self.lists = {}
        self.kv_ttl = {}
        self.ping_ok = True

    async def ping(self):
        if not self.ping_ok:
            raise ConnectionError("down")
        return True

    async def get(self, key):
        return self.kv.get(key)

    async def set(self, key, value, nx=False, ex=None):
        if nx and key in self.kv:
            return None
        self.kv[key] = value
        return True

    async def delete(self, *keys):
        removed = 0
        for key in keys:
            for bucket in (self.kv, self.zsets, self.lists):
                if key in bucket:
                    bucket.pop(key, None)
                    removed += 1
        return removed

    async def zadd(self, key, mapping):
        self.zsets.setdefault(key, {}).update(mapping)
        return len(mapping)

    async def zrem(self, key, member):
        self.zsets.get(key, {}).pop(member, None)
        return 1

    async def zrangebyscore(self, key, low, high):
        items = self.zsets.get(key, {})
        upper = float("inf") if high == "+inf" else float(high)
        return [m for m, score in items.items() if float(low) <= score <= upper]

    async def zremrangebyscore(self, key, low, high):
        items = self.zsets.get(key, {})
        upper = float("inf") if high == "+inf" else float(high)
        doomed = [m for m, score in items.items() if float(low) <= score <= upper]
        for m in doomed:
            items.pop(m, None)
        return len(doomed)

    async def zcard(self, key):
        return len(self.zsets.get(key, {}))

    async def lpush(self, key, value):
        self.lists.setdefault(key, []).insert(0, value)
        return len(self.lists[key])

    async def rpop(self, key):
        bucket = self.lists.get(key) or []
        return bucket.pop() if bucket else None

    async def aclose(self):
        return None


class _FakeScript:
    def __init__(self, fn):
        self.fn = fn
        self.calls = []

    async def __call__(self, *, keys, args):
        self.calls.append((keys, args))
        return self.fn(keys, args)


def test_redis_job_store_create_get_claim_expiry_and_health() -> None:
    async def run() -> None:
        fake = _FakeRedisClient()
        store = RedisJobStore("redis://unused:6379/0", prefix="test:public")
        store._client = fake
        create_outcomes = []

        def create_fn(keys, args):
            outcome = create_outcomes.pop(0)
            if outcome == 1:
                fake.kv[keys[0]] = args[2]
            return outcome

        store._create_script = _FakeScript(create_fn)
        store._save_script = _FakeScript(lambda keys, args: fake.kv.__setitem__(keys[0], args[0]) or 1)

        now = time.time()
        token = "redis-session-secret"
        record = ResearchJobRecord(
            analysis_id="r1",
            session_token_hash=hash_session_token(token),
            request={"topic": "shared redis"},
            expires_at=now + 120,
            status="queued",
        )
        create_outcomes = [1]
        assert await store.create(record, max_active=3, max_retained=10) == "ok"
        assert token not in fake.kv["test:public:job:r1"]
        create_outcomes = [0]
        assert await store.create(record, max_active=3, max_retained=10) == "active_limit"
        create_outcomes = [-1]
        assert await store.create(record, max_active=3, max_retained=10) == "retained_limit"

        loaded = await store.get("r1")
        assert loaded is not None and loaded.analysis_id == "r1"
        assert verify_session_token(loaded, token) is True
        assert verify_session_token(loaded, "wrong") is False

        await store.enqueue("r1")
        claimed = await store.claim_next(lease_seconds=30, worker_id="worker-a")
        assert claimed is not None
        assert claimed.status == "running"
        assert claimed.attempts == 1
        assert fake.kv["test:public:lease:r1"] == "worker-a"
        # A second worker cannot hold a concurrent lease on the same job.
        await store.enqueue("r1")
        assert await store.claim_next(lease_seconds=30, worker_id="worker-b") is None

        # Expired payloads are deleted on read and never returned.
        expired = ResearchJobRecord(
            analysis_id="old",
            session_token_hash=hash_session_token(token),
            request={},
            expires_at=now - 5,
            status="completed",
        )
        fake.kv["test:public:job:old"] = expired.to_json()
        assert await store.get("old") is None
        assert "test:public:job:old" not in fake.kv

        ok, _ = await store.health()
        assert ok is True
        fake.ping_ok = False
        ok, _ = await store.health()
        assert ok is False

    asyncio.run(run())


def test_redis_rate_limiter_uses_shared_script_results() -> None:
    async def run() -> None:
        limiter = RedisRateLimiter("redis://unused:6379/0", prefix="test:rl")
        fake = _FakeRedisClient()
        responses = [[1, 0], [0, 7]]
        fake.register_script = lambda script: _FakeScript(lambda keys, args: responses.pop(0))
        limiter._client = fake
        allowed, retry = await limiter.acheck("analyze:1.2.3.4", limit=2, window_seconds=60)
        assert allowed is True and retry == 0
        allowed, retry = await limiter.acheck("analyze:1.2.3.4", limit=2, window_seconds=60)
        assert allowed is False and retry == 7
        ok, _ = await limiter.health()
        assert ok is True

    asyncio.run(run())


def test_backend_selection_switches_to_redis_and_resets() -> None:
    settings = Settings(
        APP_ENV="test",
        PUBLIC_RESEARCH_JOB_STORE="redis",
        PUBLIC_RESEARCH_RATE_LIMIT_BACKEND="redis",
        REDIS_URL="redis://unused:6379/0",
    )
    assert isinstance(create_job_store(settings), RedisJobStore)
    limiter = configure_rate_limiter(settings)
    assert isinstance(limiter, RedisRateLimiter)
    reset_rate_limiter_to_memory()
    assert not isinstance(rate_limit_module.get_rate_limiter(), RedisRateLimiter)
    reset_job_store()
    assert isinstance(get_job_store(), MemoryJobStore)


def test_rate_limiter_outage_fails_closed_with_safe_error() -> None:
    class _BrokenLimiter:
        async def acheck(self, *args, **kwargs):
            raise RuntimeError("redis://secret-host:6379 connection refused")

    settings = Settings(
        APP_ENV="test",
        RATE_LIMIT_ENABLED=True,
        PUBLIC_RESEARCH_JOB_STORE="memory",
    )
    app.dependency_overrides[get_settings] = lambda: settings
    original = rate_limit_module._active_limiter
    rate_limit_module._active_limiter = _BrokenLimiter()
    try:
        client = TestClient(app)
        response = client.post(f"{ENDPOINT}/analyses", json={"topic": "outage handling"})
    finally:
        rate_limit_module._active_limiter = original
    assert response.status_code == 503
    body = response.json()
    assert body["error"]["code"] == "RATE_LIMIT_UNAVAILABLE"
    assert "request_id" in body["error"]
    assert "redis" not in response.text.lower()
    assert "secret-host" not in response.text.lower()


def test_memory_job_store_concurrent_creates_respect_active_limit() -> None:
    async def run() -> None:
        store = MemoryJobStore()
        now = time.time()

        async def create(index: int) -> str:
            record = ResearchJobRecord(
                analysis_id=f"concurrent-{index}",
                session_token_hash=hash_session_token("token"),
                request={"topic": f"topic-{index}"},
                expires_at=now + 60,
                status="running",
            )
            return await store.create(record, max_active=3, max_retained=50)

        outcomes = await asyncio.gather(*(create(i) for i in range(10)))
        assert outcomes.count("ok") == 3
        assert outcomes.count("active_limit") == 7
        active, retained = await store.counts()
        assert active == 3 and retained == 3

    asyncio.run(run())
