from fastapi.testclient import TestClient


def test_guest_token_identity(client: TestClient) -> None:
    headers = {"Authorization": "Bearer dev-local:guest-abc:guest@awork.local:Guest Researcher"}
    resp = client.get("/api/v1/auth/me", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["uid"] == "guest-abc"
    assert data["email"] == "guest@awork.local"
    assert data["is_dev_user"] is True


def test_missing_and_invalid_tokens_rejected(client: TestClient) -> None:
    assert client.get("/api/v1/projects").status_code == 401
    resp = client.get(
        "/api/v1/projects",
        headers={"Authorization": "Bearer invalid-token"},
    )
    assert resp.status_code == 401


def test_guest_ownership_all_collections(client: TestClient) -> None:
    guest = {"Authorization": "Bearer dev-local:guest-owner:guest@awork.local:Guest"}
    other = {"Authorization": "Bearer dev-local:guest-other:other@awork.local:Other"}

    project = client.post(
        "/api/v1/projects",
        headers=guest,
        json={"title": "Guest Project", "objectives": [], "research_questions": [], "keywords": []},
    )
    note = client.post(
        "/api/v1/notes",
        headers=guest,
        json={"title": "Guest Note", "content": "body", "tags": []},
    )
    paper = client.post(
        "/api/v1/papers",
        headers=guest,
        json={"title": "Guest Paper", "authors": [], "source": "manual"},
    )
    report = client.post(
        "/api/v1/reports",
        headers=guest,
        json={"title": "Guest Report", "paper_ids": [], "selected_sections": ["abstract"], "sections": []},
    )

    for resp in (project, note, paper, report):
        assert resp.status_code == 201
        assert resp.json()["userId"] == "guest-owner"

    assert client.get(f"/api/v1/projects/{project.json()['id']}", headers=other).status_code == 403
    assert client.get(f"/api/v1/papers/{paper.json()['id']}", headers=other).status_code == 403
    assert client.get(f"/api/v1/reports/{report.json()['id']}", headers=other).status_code == 403
    assert client.patch(
        f"/api/v1/notes/{note.json()['id']}", headers=other, json={"content": "hijack"}
    ).status_code == 403
