from fastapi.testclient import TestClient


def test_project_workspace_persistence_and_ownership(
    client: TestClient, auth_headers_user1: dict, auth_headers_user2: dict
) -> None:
    project = client.post(
        "/api/v1/projects",
        headers=auth_headers_user1,
        json={
            "title": "Evidence-Grounded Research Planning",
            "description": "Test workspace persistence",
            "research_domain": "Education Technology",
            "research_objective": "Evaluate evidence-grounding workflows",
            "academic_discipline": "Information Science",
            "year_from": 2018,
            "year_to": 2026,
            "research_stage": "Literature discovery",
            "objectives": ["Map limitations"],
            "keywords": ["evidence", "planning"],
        },
    )
    assert project.status_code == 201
    body = project.json()
    project_id = body["id"]
    assert body["research_objective"] == "Evaluate evidence-grounding workflows"
    assert body["year_from"] == 2018

    initial = client.get(
        f"/api/v1/projects/{project_id}/workspace", headers=auth_headers_user1
    )
    assert initial.status_code == 200
    assert initial.json()["methodology"]["approach"] == ""
    assert initial.json()["tasks"] == []

    payload = {
        "methodology": {
            "approach": "mixed",
            "design": "Explanatory sequential",
            "variables": "Evidence access level; gap verification",
            "population": "Postgraduate researchers",
            "sampling": "Purposive",
            "data_collection": "Interviews and document analysis",
            "analysis": "Thematic analysis",
            "feasibility_notes": "Requires ethics approval",
        },
        "datasets": [
            {
                "id": "ds-1",
                "title": "Institutional repository metadata",
                "source": "University repository",
                "status": "candidate",
                "origin": "manual",
            }
        ],
        "tasks": [
            {
                "id": "task-1",
                "title": "Verify two potential gaps against wider literature",
                "stage": "Gap identification",
                "priority": "high",
                "status": "todo",
                "depends_on": [],
                "milestone_id": "ms-1",
            },
            {
                "id": "task-2",
                "title": "Draft methodology using verified evidence",
                "stage": "Methodology",
                "priority": "medium",
                "status": "todo",
                "due_date": "2026-04-15",
                "notes": "Needs supervisor review",
                "depends_on": ["task-1"],
                "milestone_id": "ms-1",
            },
        ],
        "milestones": [
            {
                "id": "ms-1",
                "title": "Literature review complete",
                "due_date": "2026-03-01",
                "status": "open",
            }
        ],
        "decisions": [
            {
                "id": "dec-1",
                "recommendation": "Use mixed methods after verifying evidence coverage",
                "evidence": ["ev-1"],
                "status": "accepted",
                "source": "user",
            },
            {
                "id": "dec-2",
                "recommendation": "AI suggests narrowing scope to full-text sources",
                "status": "suggested",
                "source": "ai_copilot",
                "reasoning": "Untested suggestion awaiting researcher approval",
            },
        ],
        "selected_questions": [
            {
                "id": "q-1",
                "question": "How does access level affect gap verification?",
                "reason_for_selection": "Directly linked to limitation excerpts",
            }
        ],
        "copilot_threads": [
            {
                "id": "thread-1",
                "title": "Scope review",
                "mode": "critical_review",
                "messages": [
                    {"role": "user", "content": "Is the scope too broad?"},
                    {"role": "assistant", "content": "Check the evidence coverage first."},
                ],
            }
        ],
    }
    saved = client.put(
        f"/api/v1/projects/{project_id}/workspace",
        headers=auth_headers_user1,
        json=payload,
    )
    assert saved.status_code == 200
    saved_body = saved.json()
    assert saved_body["project_id"] == project_id
    assert saved_body["tasks"][0]["title"].startswith("Verify two potential gaps")
    assert saved_body["tasks"][0]["milestone_id"] == "ms-1"
    assert saved_body["tasks"][1]["depends_on"] == ["task-1"]
    assert saved_body["tasks"][1]["notes"] == "Needs supervisor review"
    assert saved_body["decisions"][0]["status"] == "accepted"
    assert saved_body["decisions"][1]["status"] == "suggested"
    assert saved_body["decisions"][1]["source"] == "ai_copilot"
    assert saved_body["selected_questions"][0]["question"].startswith("How does access")

    reloaded = client.get(
        f"/api/v1/projects/{project_id}/workspace", headers=auth_headers_user1
    )
    assert reloaded.status_code == 200
    assert reloaded.json()["methodology"]["approach"] == "mixed"
    assert len(reloaded.json()["datasets"]) == 1
    assert len(reloaded.json()["copilot_threads"]) == 1
    assert reloaded.json()["tasks"][1]["depends_on"] == ["task-1"]
    assert reloaded.json()["decisions"][1]["status"] == "suggested"

    # Another identity cannot read or overwrite the workspace.
    assert (
        client.get(
            f"/api/v1/projects/{project_id}/workspace", headers=auth_headers_user2
        ).status_code
        == 403
    )
    assert (
        client.put(
            f"/api/v1/projects/{project_id}/workspace",
            headers=auth_headers_user2,
            json=payload,
        ).status_code
        == 403
    )

    exported = client.get("/api/v1/workspace/export", headers=auth_headers_user1)
    assert exported.status_code == 200
    exported_body = exported.json()
    assert len(exported_body["project_workspaces"]) == 1
    exported_ws = exported_body["project_workspaces"][0]
    assert exported_ws["project_id"] == project_id
    assert exported_ws["tasks"][1]["depends_on"] == ["task-1"]

    # Tasks submitted without the optional planning fields still receive safe defaults.
    legacy_payload = dict(payload)
    legacy_payload["tasks"] = [
        {
            "id": "task-legacy",
            "title": "Legacy task without dependencies",
        }
    ]
    legacy_saved = client.put(
        f"/api/v1/projects/{project_id}/workspace",
        headers=auth_headers_user1,
        json=legacy_payload,
    )
    assert legacy_saved.status_code == 200
    legacy_task = legacy_saved.json()["tasks"][0]
    assert legacy_task["depends_on"] == []
    assert legacy_task["milestone_id"] is None

    # Reject a task missing its required title without corrupting the stored workspace.
    invalid_payload = dict(legacy_payload)
    invalid_payload["tasks"] = [{"id": "task-invalid", "title": ""}]
    invalid = client.put(
        f"/api/v1/projects/{project_id}/workspace",
        headers=auth_headers_user1,
        json=invalid_payload,
    )
    assert invalid.status_code == 422
    assert (
        client.get(
            f"/api/v1/projects/{project_id}/workspace", headers=auth_headers_user1
        ).json()["tasks"][0]["id"]
        == "task-legacy"
    )

    # Deleting the project also removes the workspace record.
    assert (
        client.delete(f"/api/v1/projects/{project_id}", headers=auth_headers_user1).status_code
        == 204
    )
    reset = client.delete("/api/v1/workspace/reset", headers=auth_headers_user1)
    assert reset.status_code == 204
    # Reset clears project workspaces along with projects, papers and activity.
    after_reset = client.get("/api/v1/workspace/export", headers=auth_headers_user1)
    assert after_reset.status_code == 200
    after_reset_body = after_reset.json()
    assert after_reset_body["project_workspaces"] == []
    assert after_reset_body["projects"] == []
