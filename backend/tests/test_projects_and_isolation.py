from fastapi.testclient import TestClient


def test_project_crud_and_user_isolation(
    client: TestClient, auth_headers_user1: dict, auth_headers_user2: dict
) -> None:
    # Create project as user 1
    create_resp = client.post(
        "/api/v1/projects",
        headers=auth_headers_user1,
        json={
            "title": "Transformer Efficiency Study",
            "description": "Investigating linear attention mechanisms.",
            "research_domain": "Machine Learning",
            "objectives": ["Benchmark memory usage", "Compare perplexity"],
            "keywords": ["transformers", "attention"],
        },
    )
    assert create_resp.status_code == 201
    project = create_resp.json()
    project_id = project["id"]
    assert project["userId"] == "user-1"

    # User 1 can read and update
    get_resp = client.get(f"/api/v1/projects/{project_id}", headers=auth_headers_user1)
    assert get_resp.status_code == 200

    patch_resp = client.patch(
        f"/api/v1/projects/{project_id}",
        headers=auth_headers_user1,
        json={"status": "Literature Review", "progress": 35},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "Literature Review"

    # User 2 cannot read, update, or delete User 1's project
    assert client.get(f"/api/v1/projects/{project_id}", headers=auth_headers_user2).status_code == 403
    assert client.patch(
        f"/api/v1/projects/{project_id}",
        headers=auth_headers_user2,
        json={"title": "Hijacked"},
    ).status_code == 403
    assert client.delete(f"/api/v1/projects/{project_id}", headers=auth_headers_user2).status_code == 403

    # User 1 can delete
    assert client.delete(f"/api/v1/projects/{project_id}", headers=auth_headers_user1).status_code == 204


def test_notes_and_reports_crud(client: TestClient, auth_headers_user1: dict) -> None:
    note_resp = client.post(
        "/api/v1/notes",
        headers=auth_headers_user1,
        json={"title": "Key Finding", "content": "## Summary\nImportant insight.", "tags": ["nlp"]},
    )
    assert note_resp.status_code == 201
    note_id = note_resp.json()["id"]

    notes_list = client.get("/api/v1/notes", headers=auth_headers_user1).json()
    assert len(notes_list) == 1
    assert notes_list[0]["id"] == note_id

    draft_resp = client.post(
        "/api/v1/reports/draft",
        headers=auth_headers_user1,
        json={
            "title": "Survey Report",
            "selected_sections": ["abstract", "introduction", "literature_review"],
            "paper_ids": [],
        },
    )
    assert draft_resp.status_code == 200
    assert len(draft_resp.json()["sections"]) == 3

