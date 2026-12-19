import asyncio
from fastapi.testclient import TestClient

from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.paper import NormalizedPaper
from app.schemas.source import ResearchEvidence, ResearchSource, SourceCard
from app.services.evidence.service import EvidencePipelineService
from app.services.research.service import ResearchSearchService
from app.services.source_retrieval.service import SourceRetrievalService


def _paper(index: int, *, title: str | None = None, doi: str | None = None) -> NormalizedPaper:
    return NormalizedPaper(
        id=f"fake:{index}",
        title=title or f"Paper Number {index}",
        abstract=f"Abstract for paper {index}",
        authors=["Researcher"],
        publication_year=2020 + (index % 5),
        doi=doi,
        source="FakeProvider",
    )


class _FakeProvider(AcademicProvider):
    name = "fake"

    def __init__(self, papers):
        self.papers = papers
        self.calls = []

    async def search(self, query, filters=None):
        filters = filters or SearchFilters()
        self.calls.append((filters.page, filters.page_size))
        start = (filters.page - 1) * filters.page_size
        return self.papers[start:start + filters.page_size]

    async def get_paper(self, identifier):
        return None


class _RaisingProvider(AcademicProvider):
    name = "raising"

    async def search(self, query, filters=None):
        raise RuntimeError("provider rate limited")

    async def get_paper(self, identifier):
        return None


def test_research_search_globally_paginates_merged_results() -> None:
    svc = ResearchSearchService()
    svc.providers = {
        "provider_a": _FakeProvider([_paper(i) for i in range(1, 6)]),
        "provider_b": _FakeProvider([_paper(i) for i in range(6, 11)]),
    }

    page1 = asyncio.run(
        svc.search("test query", filters=SearchFilters(page=1, page_size=2))
    )
    assert len(page1.results) == 2
    assert page1.page == 1
    assert page1.total == 4
    assert page1.has_more is True

    page2 = asyncio.run(
        svc.search("test query", filters=SearchFilters(page=2, page_size=2))
    )
    assert len(page2.results) == 2
    assert page2.page == 2
    assert page2.total == 8
    assert {p.id for p in page1.results}.isdisjoint({p.id for p in page2.results})
    assert page2.has_more is True

    last_page = asyncio.run(
        svc.search("test query", filters=SearchFilters(page=5, page_size=2))
    )
    assert len(last_page.results) == 2
    assert last_page.total == 10
    assert last_page.has_more is False

    beyond = asyncio.run(
        svc.search("test query", filters=SearchFilters(page=8, page_size=2))
    )
    assert beyond.results == []
    assert beyond.has_more is False


def test_research_search_slices_and_reports_provider_errors() -> None:
    svc = ResearchSearchService()
    svc.providers = {
        "provider_a": _FakeProvider([_paper(i) for i in range(1, 8)]),
        "raising": _RaisingProvider(),
    }
    result = asyncio.run(
        svc.search("query", filters=SearchFilters(page=1, page_size=3))
    )
    assert len(result.results) == 3
    assert result.total == 3
    assert result.provider_errors
    assert result.provider_errors[0].provider == "raising"
    assert "rate limited" in result.provider_errors[0].message
    assert result.has_more is True


def test_dedup_registers_newly_merged_title_and_doi_aliases() -> None:
    svc = ResearchSearchService()
    p1 = _paper(1, title="Alpha Study", doi=None)
    p2 = _paper(2, title="Alpha Study!", doi="10.1234/abc")
    p3 = _paper(3, title="Completely Different Title", doi="10.1234/abc")
    merged = svc._deduplicate([p1, p2, p3])
    assert len(merged) == 1
    assert merged[0].doi == "10.1234/abc"


def test_workspace_export_and_reset_are_user_scoped(
    client: TestClient, auth_headers_user1: dict, auth_headers_user2: dict
) -> None:
    user1_project = client.post(
        "/api/v1/projects",
        headers=auth_headers_user1,
        json={"title": "User One Project"},
    )
    assert user1_project.status_code == 201
    user1_note = client.post(
        "/api/v1/notes",
        headers=auth_headers_user1,
        json={"title": "User One Note", "content": "Body"},
    )
    assert user1_note.status_code == 201
    client.post(
        "/api/v1/reports",
        headers=auth_headers_user1,
        json={"title": "User One Report"},
    )
    user2_project = client.post(
        "/api/v1/projects",
        headers=auth_headers_user2,
        json={"title": "User Two Project"},
    )
    assert user2_project.status_code == 201

    export1 = client.get("/api/v1/workspace/export", headers=auth_headers_user1)
    assert export1.status_code == 200
    data1 = export1.json()
    assert {p["title"] for p in data1["projects"]} == {"User One Project"}
    assert {n["title"] for n in data1["notes"]} == {"User One Note"}
    assert {r["title"] for r in data1["reports"]} == {"User One Report"}
    assert data1["papers"] == []
    assert data1["analyses"] == []

    reset1 = client.delete("/api/v1/workspace/reset", headers=auth_headers_user1)
    assert reset1.status_code == 204

    export1_after = client.get("/api/v1/workspace/export", headers=auth_headers_user1).json()
    assert all(len(export1_after[key]) == 0 for key in export1_after)

    # User 2's records are untouched by User 1's reset.
    export2 = client.get("/api/v1/workspace/export", headers=auth_headers_user2).json()
    assert {p["title"] for p in export2["projects"]} == {"User Two Project"}

    # Anonymous reset/export is rejected.
    assert client.delete("/api/v1/workspace/reset").status_code == 401
    assert client.get("/api/v1/workspace/export").status_code == 401


def test_source_metadata_verification_status_is_not_overstated() -> None:
    svc = SourceRetrievalService()
    valid = svc._paper_to_source(
        NormalizedPaper(
            id="fake:1",
            title="Valid Metadata Paper",
            authors=["A. Author"],
            doi="10.1234/abc",
            url="https://example.com/paper",
            source="Fake",
        ),
        "openalex",
    )
    assert valid.verification_status == "verified"
    assert valid.metadata["verification_basis"] == "doi+url_metadata_syntax_only"

    invalid = svc._paper_to_source(
        NormalizedPaper(
            id="fake:2",
            title="Invalid Metadata Paper",
            authors=[],
            doi="not-a-doi",
            url="javascript:alert(1)",
            source="Fake",
        ),
        "openalex",
    )
    assert invalid.verification_status == "unverified"
    assert invalid.original_url is None

    partial = svc._paper_to_source(
        NormalizedPaper(
            id="fake:3",
            title="URL Only Paper",
            authors=[],
            doi=None,
            url="https://example.com/paper",
            source="Fake",
        ),
        "openalex",
    )
    assert partial.verification_status == "partial"

    no_metadata = svc._paper_to_source(
        NormalizedPaper(
            id="fake:4",
            title="Bare Metadata Paper",
            authors=[],
            source="Fake",
        ),
        "openalex",
    )
    assert no_metadata.verification_status == "unverified"


def test_claim_mapping_links_supported_claim_ids_and_requires_strong_overlap() -> None:
    pipeline = EvidencePipelineService()
    source = ResearchSource(
        id="src-1",
        title="Paper on Transformers",
        authors=["Vaswani"],
        doi="10.1234/x",
        original_url="https://example.com",
        verification_status="verified",
    )
    evidence = [
        ResearchEvidence(
            id="ev-1",
            source_id="src-1",
            excerpt="attention mechanism improves translation",
            section="abstract",
            relevance=0.9,
        )
    ]
    card = SourceCard(source=source, evidence=evidence, claims=[])
    claims = pipeline._extract_claims_from_answer(
        "The attention mechanism improves translation quality.",
        [card],
    )
    assert len(claims) == 1
    assert claims[0].claim_type == "fact"
    assert claims[0].evidence_ids == ["ev-1"]
    assert evidence[0].supported_claim_ids == [claims[0].id]
    assert [c.id for c in card.claims] == [claims[0].id]

    weak_card = SourceCard(
        source=source,
        evidence=[
            ResearchEvidence(
                id="ev-2",
                source_id="src-1",
                excerpt="methods",
                section="abstract",
                relevance=0.4,
            )
        ],
        claims=[],
    )
    weak_claims = pipeline._extract_claims_from_answer(
        "Novel methods improve accuracy on benchmarks.",
        [weak_card],
    )
    assert weak_claims[0].claim_type == "interpretation"
    assert weak_claims[0].confidence < 0.55


def test_conflict_detection_uses_explicit_cues_not_substrings() -> None:
    pipeline = EvidencePipelineService()
    source = ResearchSource(id="src-1", title="Paper", verification_status="partial")
    evidence = [
        ResearchEvidence(
            id="ev-1",
            source_id="src-1",
            excerpt="attention mechanism improves translation",
            relevance=0.9,
        )
    ]
    card = SourceCard(source=source, evidence=evidence, claims=[])
    claims = pipeline._extract_claims_from_answer(
        "The attention mechanism improves translation quality. This does not change the conclusion.",
        [card],
    )
    assert pipeline._detect_conflicts(
        "The attention mechanism improves translation quality. This does not change the conclusion.",
        [card],
        claims,
    ) == []

    explicit_claims = pipeline._extract_claims_from_answer(
        "The evidence is conflicting across sources.",
        [card],
    )
    conflicts = pipeline._detect_conflicts(
        "The evidence is conflicting across sources.",
        [card],
        explicit_claims,
    )
    assert conflicts == ["src-1"]


class _EmptyWithErrorsSourceService:
    last_errors = [{"provider": "openalex", "message": "429 rate limited"}]

    async def search_sources(self, query, provider_ids=None, filters=None):
        return []

    async def enrich_with_unpaywall(self, source):
        return source


def test_evidence_reports_provider_error_state_distinctly() -> None:
    pipeline = EvidencePipelineService()
    pipeline.source_service = _EmptyWithErrorsSourceService()
    answer = asyncio.run(pipeline.process(query="quantum entanglement applications"))
    assert answer.insufficient_evidence is True
    assert "unavailable or returned errors" in (answer.insufficient_message or "")
    assert "No reliable supporting sources were found" not in (answer.insufficient_message or "")
