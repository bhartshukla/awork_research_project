import fitz
from fastapi.testclient import TestClient


def _make_sample_pdf_bytes() -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text(
        (72, 72),
        "Abstract\nThis paper investigates modular academic search architectures.\n\n"
        "1. Methodology\nWe evaluate OpenAlex and Crossref APIs using Python and FastAPI.\n\n"
        "2. Findings\nUnified deduplication reduces duplicate records by 42 percent in our test corpus.\n\n"
        "3. Limitations\nRate limits on public endpoints constrain high-volume queries.",
    )
    data = doc.tobytes()
    doc.close()
    return data


def test_pdf_extract_and_analyze(client: TestClient, auth_headers_user1: dict) -> None:
    pdf_bytes = _make_sample_pdf_bytes()
    resp = client.post(
        "/api/v1/pdf/extract",
        headers=auth_headers_user1,
        files={"file": ("sample_paper.pdf", pdf_bytes, "application/pdf")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["page_count"] == 1
    assert "modular academic search" in data["text"]

    analyze_resp = client.post(
        "/api/v1/pdf/analyze",
        headers=auth_headers_user1,
        files={"file": ("sample_paper.pdf", pdf_bytes, "application/pdf")},
        data={"title": "Modular Search", "save": "true"},
    )
    assert analyze_resp.status_code == 200
    analysis = analyze_resp.json()
    assert analysis["title"] == "Modular Search"
    assert analysis["methodology"] is not None
    assert len(analysis["main_findings"]) >= 1


def test_pdf_rejects_invalid_extension(client: TestClient, auth_headers_user1: dict) -> None:
    resp = client.post(
        "/api/v1/pdf/extract",
        headers=auth_headers_user1,
        files={"file": ("notes.txt", b"not a pdf", "text/plain")},
    )
    assert resp.status_code == 400


def test_ai_status_and_unavailable_graceful_response(
    client: TestClient, auth_headers_user1: dict, monkeypatch
) -> None:
    async def mock_check_status(self):
        return False, "Ollama is not running in test environment"

    monkeypatch.setattr(
        "app.integrations.ai.ollama.OllamaProvider.check_status",
        mock_check_status,
    )
    status_resp = client.get("/api/v1/ai/status", headers=auth_headers_user1)
    assert status_resp.status_code == 200
    assert status_resp.json()["available"] is False

    chat_resp = client.post(
        "/api/v1/ai/chat",
        headers=auth_headers_user1,
        json={"messages": [{"role": "user", "content": "Summarize transformers"}]},
    )
    assert chat_resp.status_code == 200
    data = chat_resp.json()
    assert data["available"] is False
    assert "Ollama" in (data["error"] or "")

