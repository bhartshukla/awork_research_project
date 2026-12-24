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
from app.services.public_research.jobs import (
    MemoryJobStore,
    ResearchJobRecord,
    get_job_store,
    hash_session_token,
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
