import asyncio
from typing import Any, Dict, List

import fitz
import httpx
import pytest

from app.integrations.academic.openalex import OpenAlexProvider
from app.integrations.academic.unpaywall import UnpaywallClient
from app.schemas.gap_explorer import GapAnalysisRequest
from app.services.gap_explorer.fulltext import FullTextService
from app.services.gap_explorer.mining import (
    attach_contradictions_to_findings,
    build_gap_findings,
    exact_pdf_page_number,
    mine_evidence,
)

from test_gap_explorer import (
    _FakeAI,
    _StaticProvider,
    _paper,
)


def _make_pdf_pages(pages: List[str]) -> bytes:
    doc = fitz.open()
    for text in pages:
        page = doc.new_page()
        y = 72.0
        for line in text.splitlines() or [""]:
            page.insert_text((72, y), line)
            y += 14.0
    data = doc.tobytes()
    doc.close()
    return data


def test_pdf_page_provenance_matches_only_exact_page_text() -> None:
    limitation = "This study is limited to English-language papers and datasets."
    pdf_bytes = _make_pdf_pages(
        [
            "Abstract\nWe evaluate an evidence extraction pipeline.",
            f"2. Limitations\n{limitation}",
        ]
    )

    async def run() -> Dict[str, Any]:
        service = FullTextService(max_bytes=200_000)
        paper = _paper(
            "openalex:PDF1",
            "Multi Page PDF Study",
            doi="10.1000/multipage",
            pdf_url="https://example.org/multipage.pdf",
            providers=["openalex"],
        )

        async def fake_fetch(url: str) -> bytes:
            return pdf_bytes

        service._fetch_bytes = fake_fetch  # type: ignore[method-assign]
        return await service.retrieve(paper)

    result = asyncio.run(run())
    assert result["status"] == "retrieved"
    assert result["format"] == "pdf"
    assert [page["page"] for page in result["pages"]] == [1, 2]
    assert limitation in result["sections"]["limitations"]
    assert limitation in result["pages"][1]["text"]

    paper = _paper(
        "openalex:PDF1",
        "Multi Page PDF Study",
        doi="10.1000/multipage",
        providers=["openalex"],
    )
    limitations, future = mine_evidence(
        paper,
        {
            "status": "retrieved",
            "format": "pdf",
            "text": result["text"],
            "sections": result["sections"],
            "pages": result["pages"],
        },
        "2026-12-21T10:00:00+00:00",
    )
    assert future == []
    assert len(limitations) == 1
    assert limitations[0].page_number == 2
    assert limitations[0].access_level == "full_text"
    assert limitations[0].extraction_method == "pdf_text_section_heading"
    assert limitations[0].excerpt == limitation

    # A sentence repeated on multiple pages is ambiguous: never infer a page.
    duplicate_pages = [
        {"page": 1, "text": f"Intro\n{limitation}"},
        {"page": 2, "text": f"Limitations\n{limitation}"},
    ]
    assert exact_pdf_page_number(limitation, duplicate_pages) is None

    # A sentence absent from page text gets no page number.
    assert exact_pdf_page_number(limitation, result["pages"][:1]) is None

    # Abstract-only evidence has no PDF pages and therefore no page number.
    abstract_paper = _paper(
        "crossref:ABS1",
        "Abstract Only Paper",
        abstract=(
            "This study evaluates evidence extraction. "
            "A limitation of this study is that only English papers were included."
        ),
        doi="10.1000/abs1",
        providers=["crossref"],
    )
    abs_limitations, _ = mine_evidence(
        abstract_paper,
        {"status": "not_available", "text": "", "sections": {}, "pages": [], "format": None},
        "2026-12-21T10:00:00+00:00",
    )
    assert abs_limitations
    assert all(ev.page_number is None for ev in abs_limitations)
    assert all(ev.access_level == "abstract" for ev in abs_limitations)


def test_contradiction_full_text_candidate_also_gets_exact_pdf_page_number() -> None:
    limitation = "The study is limited to English-language papers and datasets."
    counter_sentence = (
        "In contrast, our multilingual study overcomes the English-language "
        "restriction using papers and datasets in twelve languages."
    )
    limitation_ev = mine_evidence(
        _paper(
            "openalex:P1",
            "Supporting Study",
            abstract=limitation,
            doi="10.1000/p1",
            providers=["openalex"],
        ),
        {"status": "not_available", "text": "", "sections": {}, "pages": [], "format": None},
        "2026-12-21T10:00:00+00:00",
    )[0]
    gaps = build_gap_findings(limitation_ev, [], corpus_size=2)

    from app.schemas.gap_explorer import GapPaperRecord

    papers = {
        "openalex:P1": GapPaperRecord(
            id="openalex:P1",
            title="Supporting Study",
            abstract=limitation,
            doi="10.1000/p1",
            source="OpenAlex",
            retrieved_at="2026-12-21T10:00:00+00:00",
            providers=["openalex"],
            first_provider="openalex",
        ),
        "openalex:P2": GapPaperRecord(
            id="openalex:P2",
            title="Contrasting Study",
            doi="10.1000/p2",
            source="OpenAlex",
            retrieved_at="2026-12-21T10:00:00+00:00",
            providers=["openalex"],
            first_provider="openalex",
        ),
    }
    pages_by_paper = {
        "openalex:P2": [
            {"page": 1, "text": "Introduction\nWe review related work."},
            {"page": 2, "text": f"Discussion\n{counter_sentence}"},
        ]
    }
    updated = attach_contradictions_to_findings(
        gaps,
        papers,
        limitation_ev,
        [],
        {"openalex:P2": f"Discussion\n{counter_sentence}"},
        extracted_at="2026-12-21T10:05:00+00:00",
        full_text_pages=pages_by_paper,
    )
    contradiction = updated[0].contradictory_evidence[0]
    assert contradiction.evidence.paper_id == "openalex:P2"
    assert contradiction.evidence.access_level == "full_text"
    assert contradiction.evidence.section == "full_text"
    assert contradiction.evidence.page_number == 2


def test_service_preserves_pdf_page_number_in_result_evidence() -> None:
    limitation = "This study is limited to English-language papers and datasets."
    pdf_result = {
        "status": "retrieved",
        "format": "pdf",
        "text": f"Abstract\nWe study provenance.\n\n2. Limitations\n{limitation}",
        "sections": {"abstract": "We study provenance.", "limitations": limitation},
        "pages": [
            {"page": 1, "text": "Abstract\nWe study provenance."},
            {"page": 2, "text": f"2. Limitations\n{limitation}"},
        ],
        "chars": 100,
        "source_url": "https://example.org/paper.pdf",
        "error": None,
    }

    class _FakeFullText:
        async def retrieve(self, paper: Any, *, include_full_text: bool = True) -> Dict[str, Any]:
            if paper.id == "openalex:P1":
                return dict(pdf_result)
            return {
                "status": "not_available",
                "format": None,
                "text": "",
                "sections": {},
                "pages": [],
                "chars": 0,
                "source_url": None,
                "error": "No accessible open-access full-text URL was exposed.",
            }

        def get_unpaywall_status(self) -> Dict[str, Any]:
            return {"id": "unpaywall", "configured": False}

        def clear_cache(self) -> None:
            pass

    provider = _StaticProvider(
        "openalex",
        [
            _paper(
                "openalex:P1",
                "PDF Study",
                abstract="We study provenance.",
                doi="10.1000/p1",
                providers=["openalex"],
                url="https://example.org/p1",
            )
        ],
    )
    from app.services.gap_explorer.service import GapExplorerService
    from app.services.research.service import ResearchSearchService

    retrieval = ResearchSearchService()
    retrieval.providers = {"openalex": provider}
    service = GapExplorerService(
        retrieval_service=retrieval,
        full_text_service=_FakeFullText(),
        ai_synthesizer=_FakeAI(available=False),
    )
    result = asyncio.run(
        service.start_analysis(
            "user-pdf-pages",
            GapAnalysisRequest(topic="pdf page provenance", max_papers=3, use_ai=False),
        )
    )
    pdf_evidence = [
        ev for ev in result["limitations"] if ev["paper_id"] == "openalex:P1"
    ]
    assert pdf_evidence
    assert pdf_evidence[0]["page_number"] == 2
    assert pdf_evidence[0]["access_level"] == "full_text"


def test_unpaywall_returns_all_oa_locations(monkeypatch: pytest.MonkeyPatch) -> None:
    payload = {
        "is_oa": True,
        "best_oa_location": {
            "url_for_pdf": "https://example.org/best.pdf",
            "url_for_landing_page": "https://example.org/best",
            "license": "cc-by",
            "version": "publishedVersion",
            "host_type": "publisher",
        },
        "oa_locations": [
            {
                "url_for_pdf": "https://example.org/best.pdf",
                "url_for_landing_page": "https://example.org/best",
            },
            {
                "url_for_pdf": "https://repository.example.org/copy.pdf",
                "url_for_landing_page": "https://repository.example.org/record",
                "license": "cc-by-nc",
                "version": "acceptedVersion",
                "host_type": "repository",
            },
            {
                "url_for_pdf": None,
                "url_for_landing_page": "https://repository.example.org/landing",
            },
        ],
    }
    calls: List[Dict[str, Any]] = []

    class _FakeAsyncClient:
        def __init__(self, *args: Any, **kwargs: Any) -> None:
            pass

        async def __aenter__(self) -> "_FakeAsyncClient":
            return self

        async def __aexit__(self, *args: Any) -> None:
            return None

        async def get(self, url: str, params: Any = None) -> httpx.Response:
            calls.append({"url": url, "params": params})
            return httpx.Response(
                200, json=payload, request=httpx.Request("GET", url)
            )

    import app.integrations.academic.unpaywall as unpaywall_module

    monkeypatch.setattr(
        unpaywall_module.httpx, "AsyncClient", lambda *a, **kw: _FakeAsyncClient()
    )
    monkeypatch.setattr(UnpaywallClient, "configured", property(lambda self: True))

    client = UnpaywallClient()
    location = asyncio.run(client.lookup_oa_location("https://doi.org/10.1000/XYZ"))
    assert location is not None
    assert calls[0]["url"] == "https://api.unpaywall.org/v2/10.1000/xyz"
    assert location["pdf_url"] == "https://example.org/best.pdf"
    assert location["pdf_urls"] == [
        "https://example.org/best.pdf",
        "https://repository.example.org/copy.pdf",
    ]
    assert len(location["locations"]) == 3
    assert location["locations"][1]["host_type"] == "repository"
    assert location["locations"][2]["pdf_url"] is None


def test_fulltext_tries_all_unpaywall_pdf_locations_until_one_succeeds() -> None:
    pdf_bytes = _make_pdf_pages(
        ["Abstract\nWe analyze retrieval.\n\n2. Limitations\nThis study is limited to English papers."]
    )

    class _Unpaywall:
        configured = True

        async def lookup_oa_location(self, doi: str) -> Dict[str, Any]:
            return {
                "pdf_url": "https://example.org/first.pdf",
                "pdf_urls": [
                    "https://example.org/first.pdf",
                    "https://example.org/second.pdf",
                    "https://example.org/third.pdf",
                ],
                "is_oa": True,
            }

    async def run() -> Dict[str, Any]:
        service = FullTextService(unpaywall=_Unpaywall(), max_bytes=200_000)
        paper = _paper(
            "openalex:UP1",
            "Unpaywall Multi Location Study",
            doi="10.1000/up1",
            providers=["openalex"],
        )
        seen: List[str] = []

        async def fake_fetch(url: str) -> bytes:
            seen.append(url)
            if url.endswith("first.pdf"):
                raise RuntimeError("simulated failure")
            if url.endswith("second.pdf"):
                return pdf_bytes
            raise RuntimeError("should not be reached")

        service._fetch_bytes = fake_fetch  # type: ignore[method-assign]
        result = await service.retrieve(paper)
        assert seen == [
            "https://example.org/first.pdf",
            "https://example.org/second.pdf",
        ]
        return result

    result = asyncio.run(run())
    assert result["status"] == "retrieved"
    assert result["source_url"] == "https://example.org/second.pdf"
    assert result["pages"][0]["page"] == 1


def test_openalex_collects_additional_oa_location_pdf_urls() -> None:
    provider = OpenAlexProvider()
    paper = provider._normalize(
        {
            "id": "https://openalex.org/W999",
            "title": "Multi Location OpenAlex Work",
            "doi": "https://doi.org/10.1000/MULTI",
            "publication_year": 2024,
            "open_access": {"is_oa": True, "oa_url": "https://publisher.example.org/oa"},
            "primary_location": {
                "pdf_url": "https://publisher.example.org/primary.pdf",
                "landing_page_url": "https://publisher.example.org/landing",
                "source": {"display_name": "Journal"},
            },
            "best_oa_location": {
                "pdf_url": "https://publisher.example.org/best.pdf",
                "is_oa": True,
            },
            "locations": [
                {
                    "pdf_url": "https://repo.example.org/one.pdf",
                    "is_oa": True,
                    "landing_page_url": "https://repo.example.org/one",
                },
                {
                    "pdf_url": "https://publisher.example.org/best.pdf",
                    "is_oa": True,
                },
                {
                    "landing_page_url": "https://repo.example.org/two",
                    "is_oa": True,
                },
            ],
        }
    )
    assert paper.doi == "10.1000/multi"
    assert paper.pdf_url == "https://publisher.example.org/primary.pdf"
    assert paper.full_text_urls == [
        "https://publisher.example.org/best.pdf",
        "https://publisher.example.org/primary.pdf",
        "https://repo.example.org/one.pdf",
    ]
