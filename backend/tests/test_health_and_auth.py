from fastapi.testclient import TestClient


def test_health_endpoint(client: TestClient) -> None:
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["app_name"] == "AWORK.RE"


def test_services_health(client: TestClient) -> None:
    resp = client.get("/api/v1/health/services")
    assert resp.status_code == 200
    data = resp.json()
    names = {s["name"] for s in data["services"]}
    assert {"firebase_admin", "ollama_ai", "openalex", "semantic_scholar", "crossref", "arxiv", "europe_pmc", "pubmed", "doaj"} <= names


def test_protected_route_requires_auth(client: TestClient) -> None:
    resp = client.get("/api/v1/projects")
    assert resp.status_code == 401


def test_auth_me_dev_token(client: TestClient, auth_headers_user1: dict) -> None:
    resp = client.get("/api/v1/auth/me", headers=auth_headers_user1)
    assert resp.status_code == 200
    data = resp.json()
    assert data["uid"] == "user-1"
    assert data["is_dev_user"] is True

