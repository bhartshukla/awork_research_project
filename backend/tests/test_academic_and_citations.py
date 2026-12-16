from fastapi.testclient import TestClient
from app.integrations.academic.openalex import _reconstruct_inverted_abstract
from app.schemas.paper import NormalizedPaper
from app.services.research.service import ResearchSearchService


def test_openalex_inverted_abstract_reconstruction() -> None:
    inv = {"Deep": [0], "learning": [1], "improves": [2], "search": [3]}
    assert _reconstruct_inverted_abstract(inv) == "Deep learning improves search"
    assert _reconstruct_inverted_abstract(None) is None


def test_paper_deduplication_by_doi() -> None:
    svc = ResearchSearchService()
    p1 = NormalizedPaper(
        id="openalex:W1",
        title="Attention Is All You Need",
        abstract=None,
        authors=["Ashish Vaswani"],
        publication_year=2017,
        doi="10.5555/3295222.3295349",
        source="OpenAlex",
        citation_count=100000,
    )
    p2 = NormalizedPaper(
        id="s2:abc",
        title="Attention Is All You Need",
        abstract="We propose a new simple network architecture, the Transformer.",
        authors=["Ashish Vaswani"],
        publication_year=2017,
        doi="10.5555/3295222.3295349",
        source="Semantic Scholar",
        pdf_url="https://arxiv.org/pdf/1706.03762",
    )
    merged = svc._deduplicate([p1, p2])
    assert len(merged) == 1
    assert merged[0].abstract is not None
    assert merged[0].pdf_url == "https://arxiv.org/pdf/1706.03762"


def test_citation_generation_and_missing_metadata_warning(
    client: TestClient, auth_headers_user1: dict
) -> None:
    resp = client.post(
        "/api/v1/citations/generate",
        headers=auth_headers_user1,
        json={
            "paper": {
                "title": "A Study on Academic Discovery",
                "authors": ["Jane Doe", "John Smith"],
                "publication_year": 2024,
            }
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "journal" in data["missing_fields"]
    assert "doi_or_url" in data["missing_fields"]
    assert len(data["citations"]) == 4
    assert data["citations"][0]["is_complete"] is False

