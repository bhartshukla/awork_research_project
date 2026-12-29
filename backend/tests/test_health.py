from __future__ import annotations

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


def _test_settings() -> Settings:
    return Settings(
        app_name="AWORK.RE API",
        version="0.1.0",
        environment="test",
        cors_origins=("http://localhost:5173",),
    )


def test_health_returns_service_metadata_and_request_id() -> None:
    client = TestClient(create_app(_test_settings()))

    response = client.get("/api/health", headers={"X-Request-ID": "test-request-1"})

    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "test-request-1"
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "AWORK.RE API"
    assert body["version"] == "0.1.0"
    assert body["environment"] == "test"
    assert body["timestamp"]


def test_request_id_is_generated_when_missing_or_invalid() -> None:
    client = TestClient(create_app(_test_settings()))

    missing = client.get("/api/health")
    invalid = client.get("/api/health", headers={"X-Request-ID": "bad id !!"})

    assert missing.headers["X-Request-ID"]
    assert invalid.headers["X-Request-ID"] != "bad id !!"
    assert len(invalid.headers["X-Request-ID"]) == 32


def test_cors_allows_configured_origin_and_rejects_unknown_origin() -> None:
    client = TestClient(create_app(_test_settings()))

    allowed = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    blocked = client.options(
        "/api/health",
        headers={
            "Origin": "https://untrusted.example",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert allowed.status_code == 200
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:5173"
    assert "access-control-allow-origin" not in blocked.headers


def test_service_info_and_api_root() -> None:
    client = TestClient(create_app(_test_settings()))

    response = client.get("/api")

    assert response.status_code == 200
    assert response.json() == {
        "name": "AWORK.RE API",
        "version": "0.1.0",
        "documentation": "/docs",
        "phase": "phase-2-literature-retrieval",
    }


def test_production_disables_interactive_docs() -> None:
    production = Settings(
        app_name="AWORK.RE API",
        version="0.1.0",
        environment="production",
        cors_origins=("https://awork.example",),
    )
    client = TestClient(create_app(production))

    assert client.get("/api/health").status_code == 200
    assert client.get("/docs").status_code == 404
    assert client.get("/openapi.json").status_code == 404
