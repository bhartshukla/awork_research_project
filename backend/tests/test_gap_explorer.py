import asyncio
import json
from typing import Any, Dict, List, Optional

import fitz
import pytest
from fastapi.testclient import TestClient

from app.api.v1.gap_explorer import get_gap_service
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.main import app
from app.schemas.gap_explorer import (
    AI_FUTURE_WORK_DISCLAIMER,
    AI_GAP_SUGGESTION_LABEL,
    AI_THEME_DISCLAIMER,
    EVIDENCE_DISCLAIMER,
    GAP_LABEL,
    CreateReportRequest,
    GapAnalysisRequest,
    SaveFindingsRequest,
)
from app.schemas.paper import NormalizedPaper
from app.services.gap_explorer.fulltext import (
    FullTextService,
    FullTextTooLarge,
    FullTextUnsupported,
    is_safe_public_url,
    parse_jats_xml,
    split_pdf_sections,
)
from app.services.gap_explorer.mining import (
    derive_themes,
    mine_evidence,
    parse_ai_json,
    validate_ai_suggestions,
)
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService
from app.schemas.gap_explorer import GapEvidenceExcerpt, GapPaperRecord

JATS_XML = """<?xml version="1.0"?>
<article article-type="research-article">
  <front>
    <article-meta>
      <title-group><article-title>Evidence-Grounded Literature Analysis</article-title></title-group>
      <abstract><p>We study evidence grounded literature analysis across open corpora.</p></abstract>
    </article-meta>
  </front>
  <body>
    <sec><title>Introduction</title>
      <p>Literature reviews often require careful provenance.</p>
    </sec>
    <sec><title>Methods</title>
      <p>We retrieve papers from multiple open academic providers.</p>
    </sec>
    <sec><title>Discussion</title>
      <p>Our findings suggest that evidence extraction must remain verbatim.</p>
      <p>Future research should evaluate multilingual corpora.</p>
    </sec>
    <sec><title>Limitations</title>
      <p>The study is limited to English-language open-access papers.</p>
      <p>Only two providers were evaluated in this analysis.</p>
    </sec>
    <sec><title>Future Work</title>
      <p>Further research should examine longitudinal citation patterns.</p>
    </sec>
  </body>
  <back>
    <ref-list><ref><mixed-citation>Should not be included as full text body.</mixed-citation></ref></ref-list>
  </back>
</article>
"""


def _make_pdf_bytes(text: str) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text)
    data = doc.tobytes()
    doc.close()
    return data


def _paper(
    pid: str,
    title: str,
    *,
    abstract: Optional[str] = None,
    doi: Optional[str] = None,
    year: int = 2024,
    source: str = "OpenAlex",
    providers: Optional[List[str]] = None,
    topics: Optional[List[str]] = None,
    pdf_url: Optional[str] = None,
    url: Optional[str] = None,
) -> NormalizedPaper:
    return NormalizedPaper(
        id=pid,
        title=title,
        abstract=abstract,
        authors=["Ada Researcher", "Ben Scholar"],
        publication_year=year,
        doi=doi,
        source=source,
        journal="Journal of Evidence",
        citation_count=12,
        url=url,
        pdf_url=pdf_url,
        is_open_access=True if pdf_url else None,
        topics=topics or [],
        providers=providers or [],
    )


class _StaticProvider(AcademicProvider):
    def __init__(self, name: str, papers: List[NormalizedPaper], *, fail_state: Optional[str] = None) -> None:
        super().__init__()
        self.name = name
        self.display_name = name
        self.papers = papers
        self.fail_state = fail_state
        self.calls = 0
        self.queries: List[str] = []

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        self.calls += 1
        self.queries.append(query)
        if self.fail_state:
            message = (
                "Provider rate limit reached (HTTP 429)."
                if self.fail_state == ProviderStates.RATE_LIMITED
                else "Provider is temporarily unavailable (HTTP 503)."
            )
            raise ProviderRequestError(self.fail_state, message)
        start = (filters.page - 1) * filters.page_size
        return [p.model_copy(deep=True) for p in self.papers[start : start + filters.page_size]]

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        return None


class _FakeFullText:
    def __init__(self, results: Optional[Dict[str, Dict[str, Any]]] = None) -> None:
        self.results = results or {}
        self.cached_cleared = 0
        self.calls: List[str] = []

    def clear_cache(self) -> None:
        self.cached_cleared += 1

    def get_unpaywall_status(self) -> Dict[str, Any]:
        return {
            "id": "unpaywall",
            "name": "Unpaywall",
            "configured": False,
            "state": ProviderStates.NOT_CONFIGURED,
            "state_label": "Not configured",
            "message": "Optional contact email not configured (UNPAYWALL_EMAIL).",
        }

    async def retrieve(self, paper: NormalizedPaper, *, include_full_text: bool = True) -> Dict[str, Any]:
        self.calls.append(paper.id)
        if not include_full_text:
            return {
                "status": "not_attempted",
                "format": None,
                "text": "",
                "sections": {},
                "chars": 0,
                "source_url": None,
                "error": "Full-text retrieval was not requested.",
            }
        if paper.id in self.results:
            return dict(self.results[paper.id])
        return {
            "status": "not_available",
            "format": None,
            "text": "",
            "sections": {},
            "chars": 0,
            "source_url": None,
            "error": "No accessible open-access full-text URL was exposed by the retrieved metadata.",
        }


class _FakeAI:
    def __init__(
        self,
        *,
        available: bool = True,
        response: Optional[str] = None,
        details: str = "Local model ready",
        raise_on_generate: bool = False,
    ) -> None:
        self.model = "test-local-model"
        self.available = available
        self.response = response
        self.details = details
        self.raise_on_generate = raise_on_generate
        self.check_calls = 0
        self.generate_calls = 0
        self.payloads: List[Dict[str, Any]] = []

    async def check_status(self):
        self.check_calls += 1
        return self.available, self.details

    async def generate(self, payload: Dict[str, Any]) -> str:
        self.generate_calls += 1
        self.payloads.append(payload)
        if self.raise_on_generate:
            raise RuntimeError("local generation failed")
        return self.response or "{}"


def _build_service(
    *,
    providers: Dict[str, _StaticProvider],
    full_text: Optional[_FakeFullText] = None,
    ai: Optional[_FakeAI] = None,
) -> GapExplorerService:
    retrieval = ResearchSearchService()
    retrieval.providers = providers
    return GapExplorerService(
        retrieval_service=retrieval,
        full_text_service=full_text or _FakeFullText(),
        ai_synthesizer=ai or _FakeAI(available=False, details="Ollama is not running"),
    )


def _full_text_result(text: str, sections: Dict[str, str], fmt: str = "jats_xml") -> Dict[str, Any]:
    return {
        "status": "retrieved",
        "format": fmt,
        "text": text,
        "sections": sections,
        "chars": len(text),
        "source_url": "https://example.org/fulltext.xml",
        "error": None,
    }


def _sample_providers() -> Dict[str, _StaticProvider]:
    paper_a = _paper(
        "openalex:W1",
        "Evidence Grounding in Literature Reviews",
        abstract="We investigate provenance-preserving extraction of research limitations.",
        doi="https://doi.org/10.1000/ABC",
        year=2023,
        source="OpenAlex",
        providers=["openalex"],
        topics=["Evidence synthesis", "Provenance"],
        pdf_url="https://example.org/a.pdf",
        url="https://example.org/a",
    )
    duplicate_a = _paper(
        "crossref:10.1000/abc",
        "Evidence Grounding in Literature Reviews",
        abstract="Additional abstract from Crossref.",
        doi="10.1000/abc",
        year=2023,
        source="Crossref",
        providers=["crossref"],
        topics=["Evidence synthesis", "Provenance"],
    )
    paper_b = _paper(
        "crossref:10.1000/def",
        "Open Corpus Evaluation",
        abstract=(
            "This study evaluates an open corpus search pipeline. "
            "A limitation of this study is that only English papers were included. "
            "Future research should test multilingual retrieval."
        ),
        doi="10.5555/DEF",
        year=2024,
        source="Crossref",
        providers=["crossref"],
        topics=["Provenance", "Open access"],
    )
    paper_c = _paper(
        "openalex:W3",
        "Metadata Only Record",
        abstract=None,
        doi="10.7777/ghi",
        year=2022,
        source="OpenAlex",
        providers=["openalex"],
        topics=["Metadata"],
    )
    return {
        "openalex": _StaticProvider("openalex", [paper_a, paper_c]),
        "crossref": _StaticProvider("crossref", [duplicate_a, paper_b]),
    }


def _service_with_evidence(ai: Optional[_FakeAI] = None) -> GapExplorerService:
    providers = _sample_providers()
    full_text = _FakeFullText(
        {
            "openalex:W1": _full_text_result(
                "Abstract text. Discussion text. Limitations section text. "
                "Future work section text.",
                {
                    "abstract": "We investigate provenance-preserving extraction.",
                    "discussion": "Future research should evaluate multilingual corpora.",
                    "limitations": "The study is limited to English-language open-access papers.",
                    "future_scope": "Further research should examine longitudinal citation patterns.",
                },
                "jats_xml",
            )
        }
    )
    return _build_service(providers=providers, full_text=full_text, ai=ai or _FakeAI(available=False))


# --------------------------------------------------------------------------- parsing/unit


def test_jats_xml_parsing_sections_and_no_reference_text() -> None:
    full_text, sections = parse_jats_xml(JATS_XML)
    assert "abstract" in sections
    assert "limitations" in sections
    assert "future_scope" in sections
    assert "discussion" in sections
    assert "English-language open-access papers" in sections["limitations"]
    assert "Should not be included" not in full_text
    assert "Should not be included" not in sections.get("limitations", "")
    assert "multilingual corpora" in sections["discussion"]


def test_pdf_section_splitting_and_fulltext_service_bounds() -> None:
    pdf_text = (
        "Abstract\nWe analyze evidence extraction.\n\n"
        "1. Introduction\nLiterature reviews need provenance.\n\n"
        "2. Limitations\nThis study is limited to English papers.\n\n"
        "3. Future Work\nFurther research should examine other languages."
    )
    sections = split_pdf_sections(pdf_text)
    assert "English papers" in sections["limitations"]
    assert "other languages" in sections["future_scope"]

    async def run() -> None:
        service = FullTextService(max_bytes=200_000)
        paper = _paper(
            "openalex:W1",
            "PDF Full Text Study",
            doi="10.1000/pdf",
            pdf_url="https://example.org/paper.pdf",
            providers=["openalex"],
        )
        pdf_bytes = _make_pdf_bytes(
            "Abstract\nWe analyze evidence extraction.\n\n"
            "1. Limitations\nThis study is limited to English papers.\n\n"
            "2. Future Work\nFurther research should examine other languages."
        )

        async def fake_fetch(url: str) -> bytes:
            return pdf_bytes

        service._fetch_bytes = fake_fetch  # type: ignore[method-assign]
        result = await service.retrieve(paper)
        assert result["status"] == "retrieved"
        assert result["format"] == "pdf"
        assert "English papers" in result["sections"]["limitations"]
        assert "other languages" in result["sections"]["future_scope"]
        assert result["source_url"] == "https://example.org/paper.pdf"

        # Cached result avoids a second download.
        calls = {"count": 0}

        async def counting_fetch(url: str) -> bytes:
            calls["count"] += 1
            return pdf_bytes

        service._fetch_bytes = counting_fetch  # type: ignore[method-assign]
        service._cache.clear()
        await service.retrieve(paper)
        await service.retrieve(paper)
        assert calls["count"] == 1

        # Oversized content is rejected by FullTextTooLarge before parsing.
        oversized = FullTextService(max_bytes=50)

        async def too_big_fetch(url: str) -> bytes:
            raise FullTextTooLarge("Full-text download exceeds the configured size limit.")

        oversized._fetch_bytes = too_big_fetch  # type: ignore[method-assign]
        failed = await oversized.retrieve(paper)
        assert failed["status"] == "too_large"

        # HTML landing pages are unsupported and are not scraped.
        html_service = FullTextService()

        async def html_fetch(url: str) -> bytes:
            return b"<!DOCTYPE html><html><body>landing page</body></html>"

        html_service._fetch_bytes = html_fetch  # type: ignore[method-assign]
        html_result = await html_service.retrieve(paper)
        assert html_result["status"] == "unsupported_type"
        assert "not scraped" in (html_result["error"] or "").lower()

        # Full text not requested -> not_attempted.
        skipped = await service.retrieve(paper, include_full_text=False)
        assert skipped["status"] == "not_attempted"

    asyncio.run(run())


def test_parse_download_rejects_html_and_unsafe_urls() -> None:
    service = FullTextService()
    with pytest.raises(FullTextUnsupported):
        service._parse_download(b"<!DOCTYPE html><html></html>", "pdf")
    assert is_safe_public_url("https://example.org/paper.pdf")
    assert not is_safe_public_url("http://localhost:8000/secret")
    assert not is_safe_public_url("http://127.0.0.1/secret")
    assert not is_safe_public_url("http://10.0.0.5/secret")
    assert not is_safe_public_url("file:///etc/passwd")
    assert not is_safe_public_url("ftp://example.org/a.pdf")
    assert not is_safe_public_url(None)


def test_evidence_mining_provenance_and_no_invented_fields() -> None:
    paper = _paper(
        "openalex:W1",
        "Provenance Study",
        abstract="A limitation of this study is the small sample size used in the survey.",
        doi="https://doi.org/10.1234/ABC",
        year=2021,
        source="OpenAlex",
        providers=["openalex", "crossref"],
        url="https://example.org/provenance",
    )
    paper.doi = normalize_doi(paper.doi)
    extracted_at = "2026-01-01T00:00:00+00:00"
    limitations, future = mine_evidence(
        paper,
        {
            "status": "retrieved",
            "format": "jats_xml",
            "text": "body",
            "sections": {
                "limitations": "The study is limited to publicly available datasets.",
                "future_scope": "Future work should validate on proprietary datasets.",
            },
        },
        extracted_at,
    )
    assert limitations and future
    ev = limitations[0]
    assert ev.paper_id == "openalex:W1"
    assert ev.doi == "10.1234/abc"
    assert ev.provider == "openalex"
    assert ev.providers == ["openalex", "crossref"]
    assert ev.canonical_url == "https://example.org/provenance"
    assert ev.year == 2021
    assert ev.section in {"limitations", "abstract"}
    assert ev.access_level in {"full_text", "abstract"}
    assert ev.extracted_at == extracted_at
    assert ev.extraction_method
    assert "page" not in ev.model_dump()
    assert all(isinstance(e.excerpt, str) and len(e.excerpt) >= 25 for e in limitations + future)
    # Abstract-level limitation cue sentence was also captured as abstract evidence.
    levels = {e.access_level for e in limitations}
    assert "full_text" in levels and "abstract" in levels


# --------------------------------------------------------------------------- service analysis


def test_full_analysis_dedupes_enriches_and_produces_provenance_gaps() -> None:
    service = _service_with_evidence()
    request = GapAnalysisRequest(
        topic="evidence grounded literature analysis",
        research_question="How can provenance be preserved?",
        keywords=["provenance", "evidence"],
        domain="Research methodology",
        max_papers=10,
        use_ai=False,
    )
    result = asyncio.run(service.start_analysis("user-1", request))
    assert result["status"] == "completed"
    assert result["gap_status"] == "supported"
    assert result["corpus_note"] == EVIDENCE_DISCLAIMER
    assert EVIDENCE_DISCLAIMER in result["overview"]
    assert "Only retrieved corpus" not in result["overview"]  # disclaimer wording is authoritative

    # 4 raw records -> 3 unique papers (duplicate DOI merged, provider merged).
    assert len(result["papers"]) == 3
    merged = next(p for p in result["papers"] if p["doi"] == "10.1000/abc")
    assert set(merged["providers"]) == {"openalex", "crossref"}
    assert merged["full_text_status"] == "retrieved"
    assert merged["analysis_level"] == "full_text"

    metadata_only = next(p for p in result["papers"] if p["id"] == "openalex:W3")
    assert metadata_only["analysis_level"] == "metadata"
    assert metadata_only["evidence_count"] == 0

    coverage = result["coverage"]
    assert coverage["scope"] == "observed_retrieved_corpus_only"
    assert coverage["corpus_size"] == 3
    assert coverage["papers_full_text_retrieved"] == 1
    assert coverage["papers_abstract_only"] == 1
    assert coverage["papers_metadata_only"] == 1
    assert coverage["evidence_full_text"] >= 2
    assert coverage["evidence_abstract"] >= 1
    assert coverage["papers_with_limitations_or_future_work"] == 2

    assert result["gaps"]
    for gap in result["gaps"]:
        assert gap["label"] == GAP_LABEL
        assert gap["ai_assisted"] is False
        assert gap["origin"] == "deterministic_evidence_analysis"
        assert gap["evidence"]
        assert gap["disclaimer"] == EVIDENCE_DISCLAIMER
        for ev in gap["evidence"]:
            for field in (
                "paper_id",
                "paper_title",
                "provider",
                "year",
                "section",
                "excerpt",
                "access_level",
                "extracted_at",
                "extraction_method",
            ):
                assert ev[field] not in (None, "")
            assert ev["doi"] or ev["canonical_url"]
            assert metadata_only["id"] != ev["paper_id"]

    evidence_paper_ids = {
        ev["paper_id"] for ev in result["evidence"] + result["limitations"] + result["future_work"]
    }
    assert metadata_only["id"] not in evidence_paper_ids
    assert result["themes"]
    assert any(theme["label"] == "Provenance" for theme in result["themes"])
    coverage_analysis = result["coverage_analysis"]
    assert coverage_analysis["scope"] == "observed_retrieved_corpus_only"
    assert coverage_analysis["corpus_size"] == 3
    assert any(topic["label"] == "Provenance" for topic in coverage_analysis["topics"])
    assert [trend["year"] for trend in coverage_analysis["publication_trends"]] == [2022, 2023, 2024]
    assert result["questions"]
    assert all("suggest" in q["label"].lower() for q in result["questions"])
    assert result["ai"]["status"] == "not_requested"
    assert result["progress"]["percent"] == 100
    assert len(result["progress"]["timeline"]) >= 5
    assert result["retrieved_at"] and result["completed_at"]


def test_insufficient_evidence_yields_no_gaps_or_questions() -> None:
    providers = {
        "openalex": _StaticProvider(
            "openalex",
            [
                _paper(
                    "openalex:W9",
                    "Descriptive Paper With No Explicit Limitations",
                    abstract="This paper describes a dataset and reports benchmark accuracy on three tasks.",
                    doi="10.1000/noev",
                    topics=["Benchmarks"],
                    providers=["openalex"],
                )
            ],
        )
    }
    service = _build_service(providers=providers, ai=_FakeAI(available=True))
    result = asyncio.run(
        service.start_analysis(
            "user-1",
            GapAnalysisRequest(topic="benchmark accuracy", max_papers=5, use_ai=True),
        )
    )
    assert result["status"] == "completed"
    assert result["gap_status"] == "insufficient_evidence"
    assert result["gaps"] == []
    assert result["questions"] == []
    assert result["evidence"] == []
    assert "insufficient" in result["evidence_status_message"].lower()
    assert result["coverage"]["gaps_supported"] == 0
    assert result["ai"]["status"] == "skipped_no_evidence"


def test_partial_provider_failures_preserve_results_and_states() -> None:
    providers = {
        "openalex": _StaticProvider(
            "openalex",
            [
                _paper(
                    "openalex:W1",
                    "Resilient Gap Study",
                    abstract="A limitation of this work is that only one dataset was used.",
                    doi="10.1000/ok",
                    providers=["openalex"],
                )
            ],
        ),
        "semantic_scholar": _StaticProvider(
            "semantic_scholar", [], fail_state=ProviderStates.RATE_LIMITED
        ),
        "crossref": _StaticProvider(
            "crossref", [], fail_state=ProviderStates.TEMPORARILY_UNAVAILABLE
        ),
    }
    service = _build_service(providers=providers)
    result = asyncio.run(
        service.start_analysis(
            "user-1",
            GapAnalysisRequest(
                topic="resilient gap study",
                providers=["openalex", "semantic_scholar", "crossref"],
                use_ai=False,
            ),
        )
    )
    assert result["status"] == "partial"
    assert result["gap_status"] == "supported"
    errors = {e["provider"]: e["message"] for e in result["provider_errors"]}
    assert set(errors) == {"semantic_scholar", "crossref"}
    statuses = {s["id"]: s for s in result["provider_statuses"]}
    assert statuses["openalex"]["state"] == ProviderStates.AVAILABLE
    assert statuses["semantic_scholar"]["state"] == ProviderStates.RATE_LIMITED
    assert statuses["crossref"]["state"] == ProviderStates.TEMPORARILY_UNAVAILABLE
    assert result["coverage"]["providers_failed"] == 2
    assert "partial" in result["overview"].lower()
    assert result["gaps"]


def test_all_providers_failing_and_no_results_states() -> None:
    failing = _build_service(
        providers={
            "openalex": _StaticProvider("openalex", [], fail_state=ProviderStates.RATE_LIMITED),
            "crossref": _StaticProvider("crossref", [], fail_state=ProviderStates.REQUEST_FAILED),
        }
    )
    failed = asyncio.run(
        failing.start_analysis("user-1", GapAnalysisRequest(topic="nothing retrievable", use_ai=False))
    )
    assert failed["status"] == "failed"
    assert failed["papers"] == []
    assert failed["gaps"] == []
    assert failed["gap_status"] == "insufficient_evidence"
    assert "no papers" in failed["evidence_status_message"].lower()

    empty = _build_service(
        providers={
            "openalex": _StaticProvider("openalex", []),
            "crossref": _StaticProvider("crossref", []),
        }
    )
    no_results = asyncio.run(
        empty.start_analysis(
            "user-1", GapAnalysisRequest(topic="very obscure query", use_ai=False)
        )
    )
    assert no_results["status"] == "no_results"
    assert no_results["papers"] == []
    assert no_results["gaps"] == []
    statuses = {s["id"]: s for s in no_results["provider_statuses"]}
    assert statuses["openalex"]["state"] == ProviderStates.NO_RESULTS
    assert statuses["crossref"]["state"] == ProviderStates.NO_RESULTS


def test_ai_unavailable_invalid_and_valid_validated_suggestions() -> None:
    request = GapAnalysisRequest(
        topic="evidence grounded literature analysis",
        keywords=["evidence"],
        max_papers=5,
        use_ai=True,
    )

    unavailable = _service_with_evidence(
        _FakeAI(available=False, details="Ollama is not running on localhost.")
    )
    result_u = asyncio.run(unavailable.start_analysis("user-1", request))
    assert result_u["ai"]["status"] == "unavailable"
    assert result_u["ai"]["used"] is False
    assert result_u["ai"]["available"] is False
    assert "Ollama" in result_u["ai"]["details"]
    assert result_u["gaps"]  # deterministic analysis preserved
    assert all(g["ai_assisted"] is False for g in result_u["gaps"])

    invalid = _service_with_evidence(_FakeAI(available=True, response="not json at all"))
    result_i = asyncio.run(invalid.start_analysis("user-1", request))
    assert result_i["ai"]["status"] == "invalid_response"
    assert result_i["ai"]["used"] is False
    assert result_i["ai"]["rejected_claims"]
    assert result_i["ai"]["rejected_claims"][0]["reason"] == "invalid_json"
    assert result_i["gaps"]

    failed = _service_with_evidence(_FakeAI(available=True, raise_on_generate=True))
    result_f = asyncio.run(failed.start_analysis("user-1", request))
    assert result_f["ai"]["status"] == "request_failed"
    assert result_f["gaps"]

    valid_payload = {
        "gap_suggestions": [
            {
                "title": "Limited English corpus evaluation",
                "rationale": "The cited studies report evaluation limited to English-language papers and datasets.",
                "paper_ids": ["openalex:W1", "crossref:10.1000/def"],
                "kind": "limitation",
            },
            {
                "title": "Fabricated claim about quantum protein folding",
                "rationale": "Quantum annealing resolves protein folding instantly.",
                "paper_ids": ["openalex:W1"],
                "kind": "limitation",
            },
            {
                "title": "Unknown paper citation",
                "rationale": "English corpus evaluation is limited.",
                "paper_ids": ["does-not-exist:1"],
                "kind": "limitation",
            },
        ],
        "research_questions": [
            {
                "question": "How can multilingual retrieval address the limited English corpus evaluation?",
                "rationale": "Grounded in the English-language limitation reported in the excerpts.",
                "paper_ids": ["openalex:W1", "crossref:10.1000/def"],
            },
            {
                "question": "Should quantum annealing replace all retrieval systems?",
                "rationale": "Quantum systems solve every ranking problem.",
                "paper_ids": ["openalex:W1"],
            },
        ],
    }
    valid = _service_with_evidence(
        _FakeAI(available=True, response=json.dumps(valid_payload))
    )
    result_v = asyncio.run(valid.start_analysis("user-1", request))
    assert result_v["ai"]["status"] == "used"
    assert result_v["ai"]["used"] is True
    assert result_v["ai"]["suggestion_count"] == 1
    assert result_v["ai"]["question_count"] == 1
    rejected = {r["reason"] for r in result_v["ai"]["rejected_claims"]}
    assert "unsupported_or_conflicting_with_cited_evidence" in rejected
    assert "unknown_paper_id" in rejected

    ai_gaps = [g for g in result_v["gaps"] if g["ai_assisted"]]
    assert len(ai_gaps) == 1
    assert ai_gaps[0]["label"] == GAP_LABEL
    assert ai_gaps[0]["origin"] == "ai_assisted_suggestion"
    assert ai_gaps[0]["evidence"]
    assert {e["paper_id"] for e in ai_gaps[0]["evidence"]} <= {"openalex:W1", "crossref:10.1000/def"}

    ai_questions = [q for q in result_v["questions"] if q["ai_assisted"]]
    assert len(ai_questions) == 1
    assert "suggestion" in ai_questions[0]["label"].lower()
    assert ai_questions[0]["evidence"]


def test_ai_json_parser_and_validator_reject_cited_paper_without_evidence() -> None:
    assert parse_ai_json('```json\n{"gap_suggestions": []}\n```') == {"gap_suggestions": []}
    with pytest.raises(ValueError):
        parse_ai_json("no object here")

    papers = {
        "p1": GapPaperRecord(id="p1", title="Evidence Paper", source="OpenAlex", retrieved_at="t"),
        "p2": GapPaperRecord(id="p2", title="Metadata Only", source="OpenAlex", retrieved_at="t"),
    }
    limitation = GapEvidenceExcerpt(
        id="ev1",
        paper_id="p1",
        paper_title="Evidence Paper",
        provider="openalex",
        canonical_url="https://example.org/p1",
        year=2024,
        section="limitations",
        excerpt="The study is limited to English datasets.",
        access_level="full_text",
        extracted_at="t",
        extraction_method="jats_xml_section_heading",
    )
    gaps, questions, rejected = validate_ai_suggestions(
        {
            "gap_suggestions": [
                {
                    "title": "English dataset limitation",
                    "rationale": "Limited to English datasets in evaluation.",
                    "paper_ids": ["p2"],
                },
                {
                    "title": "English dataset coverage",
                    "rationale": "The paper reports English datasets restriction.",
                    "paper_ids": ["p1"],
                },
            ],
            "research_questions": [],
        },
        papers,
        [limitation],
        [],
    )
    assert len(gaps) == 1 and gaps[0].ai_assisted is True
    assert {r.reason for r in rejected} == {"cited_paper_has_no_limitations_or_future_work_evidence"}
    assert questions == []


def test_ai_validated_theme_and_future_work_interpretations_preserve_deterministic_fallback() -> None:
    request = GapAnalysisRequest(
        topic="evidence grounded literature analysis",
        keywords=["evidence"],
        max_papers=5,
        use_ai=True,
    )
    baseline_result = asyncio.run(
        _service_with_evidence(_FakeAI(available=False)).start_analysis("user-1", request)
    )
    theme = next(t for t in baseline_result["themes"] if t["label"] == "Provenance")
    theme_paper = next(
        p for p in baseline_result["papers"] if p["id"] in theme["paper_ids"]
    )
    future = baseline_result["future_work"][0]
    metadata_only = next(
        p for p in baseline_result["papers"] if p["id"] == "openalex:W3"
    )
    other_theme = next(
        t
        for t in baseline_result["themes"]
        if t["id"] != theme["id"] and metadata_only["id"] not in t["paper_ids"]
    )

    theme_projection = lambda r: [
        (t["id"], t["label"], t["paper_ids"], t["terms"], t["basis"])
        for t in r["themes"]
    ]
    future_projection = lambda r: [
        (e["paper_id"], e["section"], e["excerpt"], e["access_level"])
        for e in r["future_work"]
    ]

    valid_theme_interp = (
        f"{theme['label']} connects to {theme_paper['title']} through "
        f"{', '.join(theme['terms']) or theme['label']} in the retrieved corpus."
    )
    valid_future_interp = f"The authors call for further investigation: {future['excerpt']}"

    payload = {
        "theme_interpretations": [
            {
                "theme_id": theme["id"],
                "interpretation": valid_theme_interp,
                "paper_ids": [theme_paper["id"]],
            },
            {
                "theme_id": theme["id"],
                "interpretation": (
                    "This is the first study to confirm provenance globally; no prior research exists."
                ),
                "paper_ids": [theme_paper["id"]],
            },
            {
                "theme_id": "theme-does-not-exist",
                "interpretation": "Provenance evidence synthesis appears in the retrieved corpus.",
                "paper_ids": [theme_paper["id"]],
            },
            {
                "theme_id": other_theme["id"],
                "interpretation": f"{valid_theme_interp} Metadata record.",
                "paper_ids": [metadata_only["id"]],
            },
            {
                "theme_id": theme["id"],
                "interpretation": valid_theme_interp,
                "paper_ids": [theme_paper["id"]],
            },
            {
                "theme_id": theme["id"],
                "interpretation": "Quantum photosynthesis folding crystallography thermodynamics.",
                "paper_ids": [theme_paper["id"]],
            },
        ],
        "future_work_interpretations": [
            {"interpretation": valid_future_interp, "paper_ids": [future["paper_id"]]},
            {
                "interpretation": (
                    "This is the first study to test multilingual retrieval; no prior research exists."
                ),
                "paper_ids": [future["paper_id"]],
            },
            {
                "interpretation": "Further research should examine longitudinal citation patterns.",
                "paper_ids": [metadata_only["id"]],
            },
            {
                "interpretation": "Quantum photosynthesis folding crystallography thermodynamics.",
                "paper_ids": [future["paper_id"]],
            },
            {"interpretation": "Missing paper identifiers", "paper_ids": []},
        ],
        "gap_suggestions": [],
        "research_questions": [],
    }

    valid_service = _service_with_evidence(
        _FakeAI(available=True, response=json.dumps(payload))
    )
    result = asyncio.run(valid_service.start_analysis("user-1", request))

    assert result["ai"]["status"] == "used"
    assert result["ai"]["used"] is True
    assert result["ai"]["suggestion_count"] == 0
    assert result["ai"]["question_count"] == 0
    assert result["ai"]["theme_interpretation_count"] == 1
    assert result["ai"]["future_work_interpretation_count"] == 1
    rejected = {r["reason"] for r in result["ai"]["rejected_claims"]}
    assert {
        "global_absence_or_novelty_overclaim",
        "unknown_theme_id",
        "paper_id_not_in_theme",
        "duplicate_theme_interpretation",
        "unsupported_or_conflicting_with_cited_evidence",
        "cited_paper_has_no_future_work_evidence",
        "missing_paper_ids",
    } <= rejected

    # Deterministic themes, future-work excerpts and gaps are never altered by AI.
    assert theme_projection(result) == theme_projection(baseline_result)
    assert future_projection(result) == future_projection(baseline_result)
    assert [g["id"] for g in result["gaps"]] == [g["id"] for g in baseline_result["gaps"]]

    theme_items = result["ai_theme_interpretations"]
    assert len(theme_items) == 1
    accepted_theme = theme_items[0]
    assert accepted_theme["theme_id"] == theme["id"]
    assert accepted_theme["theme_label"] == "Provenance"
    assert accepted_theme["interpretation"] == valid_theme_interp
    assert accepted_theme["paper_ids"] == [theme_paper["id"]]
    assert accepted_theme["origin"] == "ai_assisted_interpretation"
    assert accepted_theme["ai_assisted"] is True
    assert accepted_theme["disclaimer"] == AI_THEME_DISCLAIMER
    assert len(accepted_theme["matched_terms"]) >= 2

    future_items = result["ai_future_work_interpretations"]
    assert len(future_items) == 1
    accepted_future = future_items[0]
    assert accepted_future["interpretation"] == valid_future_interp
    assert accepted_future["paper_ids"] == [future["paper_id"]]
    assert accepted_future["origin"] == "ai_assisted_interpretation"
    assert accepted_future["ai_assisted"] is True
    assert accepted_future["disclaimer"] == AI_FUTURE_WORK_DISCLAIMER
    assert len(accepted_future["matched_terms"]) >= 2
    assert accepted_future["evidence"]
    assert future["id"] in {e["id"] for e in accepted_future["evidence"]}
    for ev in accepted_future["evidence"]:
        assert ev["paper_id"] == future["paper_id"]
        assert ev["excerpt"]
        assert ev["provider"]
        assert ev["extraction_method"]
        assert ev["extracted_at"]

    # Unavailable AI leaves deterministic analysis untouched and emits no interpretations.
    assert baseline_result["ai"]["status"] == "unavailable"
    assert baseline_result["ai_theme_interpretations"] == []
    assert baseline_result["ai_future_work_interpretations"] == []
    assert baseline_result["ai"]["theme_interpretation_count"] == 0
    assert baseline_result["ai"]["future_work_interpretation_count"] == 0

    # Overclaim-only AI output is rejected with deterministic analysis preserved.
    overclaim_only = {
        "theme_interpretations": [
            {
                "theme_id": theme["id"],
                "interpretation": (
                    "This is the first study to confirm provenance globally; no prior research exists."
                ),
                "paper_ids": [theme_paper["id"]],
            }
        ],
        "future_work_interpretations": [
            {
                "interpretation": (
                    "This is the first study to test multilingual retrieval; no prior research exists."
                ),
                "paper_ids": [future["paper_id"]],
            }
        ],
        "gap_suggestions": [],
        "research_questions": [],
    }
    rejected_service = _service_with_evidence(
        _FakeAI(available=True, response=json.dumps(overclaim_only))
    )
    rejected_result = asyncio.run(rejected_service.start_analysis("user-1", request))
    assert rejected_result["ai"]["status"] == "no_valid_suggestions"
    assert rejected_result["ai"]["used"] is False
    assert rejected_result["ai_theme_interpretations"] == []
    assert rejected_result["ai_future_work_interpretations"] == []
    assert {r["reason"] for r in rejected_result["ai"]["rejected_claims"]} == {
        "global_absence_or_novelty_overclaim"
    }
    assert theme_projection(rejected_result) == theme_projection(baseline_result)
    assert future_projection(rejected_result) == future_projection(baseline_result)
    assert rejected_result["gaps"]

    # Notes and editable report include validated interpretations with provenance.
    saved = asyncio.run(
        valid_service.save_findings_to_notes(
            "user-1", result["id"], SaveFindingsRequest(include_questions=True)
        )
    )
    note = saved["note"]
    assert "ai-assisted" in note["tags"]
    assert "AI-Assisted Theme Interpretations (verify against cited papers)" in note["content"]
    assert valid_theme_interp in note["content"]
    assert "AI-Assisted Future-Work Interpretations (verify against cited excerpts)" in note["content"]
    assert valid_future_interp in note["content"]
    assert future["excerpt"] in note["content"]
    assert AI_FUTURE_WORK_DISCLAIMER in note["content"]

    report = asyncio.run(
        valid_service.create_report_from_findings(
            "user-1", result["id"], CreateReportRequest(include_questions=True)
        )
    )
    report_sections = {
        section["key"]: section["content"] for section in report["report"]["sections"]
    }
    assert "AI-Assisted Theme Interpretations" in report_sections["literature_review"]
    assert valid_theme_interp in report_sections["literature_review"]
    assert "AI-Assisted Future-Work Interpretations" in report_sections["future_scope"]
    assert valid_future_interp in report_sections["future_scope"]
    assert "AI theme interpretations retained" in report_sections["methodology"]
    assert "AI future-work interpretations retained" in report_sections["methodology"]


# --------------------------------------------------------------------------- API


@pytest.fixture()
def gap_api_service():
    service = _service_with_evidence()
    app.dependency_overrides[get_gap_service] = lambda: service
    try:
        yield service
    finally:
        app.dependency_overrides.pop(get_gap_service, None)


def _analysis_payload(**overrides: Any) -> Dict[str, Any]:
    payload: Dict[str, Any] = {
        "topic": "evidence grounded literature analysis",
        "research_question": "How can provenance be preserved?",
        "keywords": ["provenance", "evidence"],
        "domain": "Research methodology",
        "max_papers": 10,
        "providers": ["openalex", "crossref"],
        "include_full_text": True,
        "use_ai": False,
    }
    payload.update(overrides)
    return payload


def test_api_analysis_lifecycle_ownership_notes_report_and_refresh(
    client: TestClient,
    auth_headers_user1: dict,
    auth_headers_user2: dict,
    gap_api_service: GapExplorerService,
) -> None:
    created = client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(),
    )
    assert created.status_code == 201, created.text
    data = created.json()
    analysis_id = data["id"]
    assert data["status"] == "completed"
    assert data["gap_status"] == "supported"
    assert data["gaps"]
    assert data["gaps"][0]["label"] == GAP_LABEL

    # Status / results / evidence endpoints.
    status_resp = client.get(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/status", headers=auth_headers_user1
    )
    assert status_resp.status_code == 200
    status = status_resp.json()
    assert status["percent"] == 100
    assert status["papers_count"] == 3
    assert status["gaps_count"] == len(data["gaps"])

    fetched = client.get(f"/api/v1/gap-explorer/analyses/{analysis_id}", headers=auth_headers_user1)
    assert fetched.status_code == 200
    assert fetched.json()["id"] == analysis_id

    evidence = client.get(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/evidence", headers=auth_headers_user1
    )
    assert evidence.status_code == 200
    evidence_data = evidence.json()
    assert evidence_data["analysis_id"] == analysis_id
    assert evidence_data["disclaimer"] == EVIDENCE_DISCLAIMER
    assert evidence_data["coverage"]["scope"] == "observed_retrieved_corpus_only"
    assert evidence_data["limitations"] and evidence_data["future_work"]
    assert evidence_data["papers"]

    listing = client.get("/api/v1/gap-explorer/analyses", headers=auth_headers_user1)
    assert listing.status_code == 200
    assert [item["id"] for item in listing.json()] == [analysis_id]

    # Ownership enforcement for every analysis endpoint.
    assert client.get(
        f"/api/v1/gap-explorer/analyses/{analysis_id}", headers=auth_headers_user2
    ).status_code == 403
    assert client.get(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/status", headers=auth_headers_user2
    ).status_code == 403
    assert client.get(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/evidence", headers=auth_headers_user2
    ).status_code == 403
    assert client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/refresh", headers=auth_headers_user2
    ).status_code == 403
    assert client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/save-notes", headers=auth_headers_user2
    ).status_code == 403
    assert client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/create-report", headers=auth_headers_user2
    ).status_code == 403
    assert client.get(f"/api/v1/gap-explorer/analyses/{analysis_id}").status_code == 401
    assert client.get("/api/v1/gap-explorer/analyses").status_code == 401

    # Save supported findings to Notes.
    saved = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/save-notes",
        headers=auth_headers_user1,
        json={"include_questions": True},
    )
    assert saved.status_code == 201, saved.text
    saved_data = saved.json()
    assert saved_data["saved_finding_ids"]
    assert saved_data["note"]["title"].startswith("Gap Explorer:")
    assert GAP_LABEL in saved_data["note"]["content"]
    assert "Excerpt:" in saved_data["note"]["content"]
    assert "DOI:" in saved_data["note"]["content"]
    assert "Access level:" in saved_data["note"]["content"]
    assert "Extracted at:" in saved_data["note"]["content"]
    assert "Observed Coverage Analysis (retrieved corpus only)" in saved_data["note"]["content"]
    assert "Suggested Research Questions" in saved_data["note"]["content"]
    notes = client.get("/api/v1/notes", headers=auth_headers_user1).json()
    assert [n["id"] for n in notes] == [saved_data["note"]["id"]]
    assert client.get("/api/v1/notes", headers=auth_headers_user2).json() == []

    # Invalid finding selection is rejected.
    bad_save = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/save-notes",
        headers=auth_headers_user1,
        json={"finding_ids": ["missing-gap"]},
    )
    assert bad_save.status_code == 400

    # Create a report from supported findings with real citations.
    report = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/create-report",
        headers=auth_headers_user1,
        json={"include_questions": True},
    )
    assert report.status_code == 201, report.text
    report_data = report.json()
    assert report_data["supported_finding_ids"]
    assert report_data["cited_paper_ids"]
    rep = report_data["report"]
    assert "Potential gaps in the retrieved literature" in rep["title"] or GAP_LABEL in json.dumps(rep)
    assert rep["references"]
    section_text = "\n".join(s["content"] for s in rep["sections"])
    assert GAP_LABEL in section_text
    assert "Canonical URL:" in section_text
    assert "Extraction method:" in section_text
    assert "Observed Themes" in section_text
    assert "Observed Coverage Analysis (retrieved corpus only)" in section_text
    assert "Suggested Research Questions" in section_text
    reports = client.get("/api/v1/reports", headers=auth_headers_user1).json()
    assert [r["id"] for r in reports] == [rep["id"]]

    bad_report = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/create-report",
        headers=auth_headers_user1,
        json={"finding_ids": []},
    )
    # finding_ids=[] means explicit empty selection -> no supported findings match.
    assert bad_report.status_code == 400

    # Refresh re-runs retrieval and increments analysis version.
    provider_calls_before = gap_api_service.retrieval.providers["openalex"].calls
    refreshed = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/refresh", headers=auth_headers_user1
    )
    assert refreshed.status_code == 200, refreshed.text
    refreshed_data = refreshed.json()
    assert refreshed_data["analysis_version"] == 2
    assert refreshed_data["refresh_count"] == 1
    assert refreshed_data["saved_note_ids"] == [saved_data["note"]["id"]]
    assert refreshed_data["created_report_ids"] == [rep["id"]]
    assert gap_api_service.retrieval.providers["openalex"].calls > provider_calls_before
    assert gap_api_service.full_text.cached_cleared >= 1

    # Provider health endpoint reports statuses and AI availability.
    health = client.get("/api/v1/gap-explorer/providers/health", headers=auth_headers_user1)
    assert health.status_code == 200
    health_data = health.json()
    provider_ids = {p["id"] for p in health_data["providers"]}
    assert {"openalex", "crossref", "unpaywall"} <= provider_ids
    assert health_data["ai"]["model"] == "test-local-model"
    assert health_data["states"][ProviderStates.RATE_LIMITED] == "Rate limited"
    assert client.get("/api/v1/gap-explorer/providers/health").status_code == 401


def test_api_insufficient_analysis_cannot_save_or_create_report(
    client: TestClient, auth_headers_user1: dict
) -> None:
    service = _build_service(
        providers={
            "openalex": _StaticProvider(
                "openalex",
                [
                    _paper(
                        "openalex:W9",
                        "Plain dataset paper",
                        abstract="We describe a dataset without explicit limitations.",
                        doi="10.1000/plain",
                        providers=["openalex"],
                    )
                ],
            )
        },
        ai=_FakeAI(available=True),
    )
    app.dependency_overrides[get_gap_service] = lambda: service
    try:
        created = client.post(
            "/api/v1/gap-explorer/analyses",
            headers=auth_headers_user1,
            json={"topic": "plain dataset", "providers": ["openalex"], "use_ai": True},
        )
        assert created.status_code == 201
        data = created.json()
        assert data["gap_status"] == "insufficient_evidence"
        assert data["gaps"] == []
        assert data["status"] == "completed"
        analysis_id = data["id"]

        save = client.post(
            f"/api/v1/gap-explorer/analyses/{analysis_id}/save-notes",
            headers=auth_headers_user1,
            json={},
        )
        assert save.status_code == 400
        assert "no evidence-backed findings" in save.json()["error"]["message"].lower()

        report = client.post(
            f"/api/v1/gap-explorer/analyses/{analysis_id}/create-report",
            headers=auth_headers_user1,
            json={},
        )
        assert report.status_code == 400
        assert client.get("/api/v1/notes", headers=auth_headers_user1).json() == []
        assert client.get("/api/v1/reports", headers=auth_headers_user1).json() == []
    finally:
        app.dependency_overrides.pop(get_gap_service, None)


def test_api_validation_auth_and_workspace_export_reset(
    client: TestClient,
    auth_headers_user1: dict,
    auth_headers_user2: dict,
    gap_api_service: GapExplorerService,
) -> None:
    assert client.post(
        "/api/v1/gap-explorer/analyses", json=_analysis_payload()
    ).status_code == 401
    assert client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(topic="   "),
    ).status_code == 422
    assert client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(year_from=2024, year_to=2020),
    ).status_code == 422
    assert client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(providers=["unknown_provider"]),
    ).status_code == 400
    assert client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(max_papers=0),
    ).status_code == 422
    assert client.get(
        "/api/v1/gap-explorer/analyses/does-not-exist", headers=auth_headers_user1
    ).status_code == 404

    # Project ownership is enforced when linking a project.
    project1 = client.post(
        "/api/v1/projects", headers=auth_headers_user1, json={"title": "User 1 Project"}
    ).json()
    project2 = client.post(
        "/api/v1/projects", headers=auth_headers_user2, json={"title": "User 2 Project"}
    ).json()
    created = client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(project_id=project2["id"]),
    )
    assert created.status_code == 403

    created_ok = client.post(
        "/api/v1/gap-explorer/analyses",
        headers=auth_headers_user1,
        json=_analysis_payload(project_id=project1["id"]),
    )
    assert created_ok.status_code == 201
    analysis_id = created_ok.json()["id"]

    saved = client.post(
        f"/api/v1/gap-explorer/analyses/{analysis_id}/save-notes",
        headers=auth_headers_user1,
        json={"project_id": project1["id"]},
    )
    assert saved.status_code == 201
    assert saved.json()["note"]["project_id"] == project1["id"]

    export1 = client.get("/api/v1/workspace/export", headers=auth_headers_user1).json()
    assert "gap_analyses" in export1
    assert [g["id"] for g in export1["gap_analyses"]] == [analysis_id]
    assert export1["gap_analyses"][0]["papers"]
    assert export1["gap_analyses"][0]["provider_statuses"]
    assert len(export1["notes"]) == 1
    export2 = client.get("/api/v1/workspace/export", headers=auth_headers_user2).json()
    assert export2["gap_analyses"] == []
    assert export2["notes"] == []

    # User 2 cannot save into User 1's project via an owned analysis either.
    # (Their own analysis linked to user 1's project is rejected above.)
    assert client.delete("/api/v1/workspace/reset", headers=auth_headers_user1).status_code == 204
    after = client.get("/api/v1/workspace/export", headers=auth_headers_user1).json()
    assert all(len(after[key]) == 0 for key in after)
    export2_after = client.get("/api/v1/workspace/export", headers=auth_headers_user2).json()
    assert [p["id"] for p in export2_after["projects"]] == [project2["id"]]


def test_api_provider_health_probe_uses_service_providers(
    client: TestClient, auth_headers_user1: dict
) -> None:
    ai = _FakeAI(available=True)
    service = _service_with_evidence(ai)
    app.dependency_overrides[get_gap_service] = lambda: service
    try:
        resp = client.get(
            "/api/v1/gap-explorer/providers/health?probe=true",
            headers=auth_headers_user1,
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["probed"] is True
        states = {p["id"]: p["state"] for p in data["providers"]}
        assert states["openalex"] in {"available", "no_results"}
        assert states["crossref"] in {"available", "no_results"}
        assert data["ai"]["available"] is True
        assert service.retrieval.providers["openalex"].calls >= 1
    finally:
        app.dependency_overrides.pop(get_gap_service, None)
