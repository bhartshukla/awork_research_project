import asyncio
import json
from typing import Any, Dict, List

import httpx
import pytest

from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.integrations.academic.core import CoreProvider
from app.integrations.academic.europe_pmc import EuropePMCProvider
from app.integrations.academic.openalex import OpenAlexProvider
from app.integrations.academic.pubmed import PubMedProvider
from app.integrations.academic.semantic_scholar import SemanticScholarProvider
from app.schemas.paper import NormalizedPaper
from app.services.research.service import ResearchSearchService


class _CountingProvider(AcademicProvider):
    name = "counting"

    def __init__(self, response_payload: Dict[str, Any]) -> None:
        super().__init__()
        self.payload = response_payload
        self.search_calls = 0

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        self.search_calls += 1
        data = await self._get_json("https://api.openalex.org/works", params={"search": query})
        return [
            NormalizedPaper(
                id=f"openalex:{item['id']}",
                title=item["title"],
                source="OpenAlex",
                providers=["openalex", "counting"],
            )
            for item in data.get("results", [])
        ]

    async def _get_paper(self, identifier: str):
        return None


def _openalex_payload() -> Dict[str, Any]:
    return {
        "results": [
            {
                "id": "W1",
                "display_name": "Test Work",
                "title": "Test Work",
                "publication_year": 2024,
            }
        ]
    }


def test_provider_retries_timeouts_with_bounded_attempts_and_marks_state() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            raise httpx.ReadTimeout("timed out", request=request)

        provider = _CountingProvider(_openalex_payload())
        provider.timeout = 0.05
        provider.max_retries = 2
        provider.retry_base = 0.0
        provider.retry_max = 0.0
        provider._transport = httpx.MockTransport(handler)

        with pytest.raises(ProviderRequestError) as exc_info:
            await provider.search("retrieval augmented generation")
        assert exc_info.value.state == ProviderStates.TEMPORARILY_UNAVAILABLE
        assert calls["count"] == 3  # initial attempt + bounded 2 retries
        status = provider.status()
        assert status["state"] == ProviderStates.TEMPORARILY_UNAVAILABLE
        assert status["state_label"] == "Temporarily unavailable"
        assert "timed out" in status["message"].lower()

    asyncio.run(run())


def test_provider_rate_limit_retries_then_reports_rate_limited() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            return httpx.Response(429, headers={"Retry-After": "0"}, json={"error": "slow down"})

        provider = _CountingProvider(_openalex_payload())
        provider.max_retries = 2
        provider.retry_base = 0.0
        provider.retry_max = 0.0
        provider._transport = httpx.MockTransport(handler)

        with pytest.raises(ProviderRequestError) as exc_info:
            await provider.search("retrieval")
        assert exc_info.value.state == ProviderStates.RATE_LIMITED
        assert calls["count"] == 3
        status = provider.status()
        assert status["state"] == ProviderStates.RATE_LIMITED
        assert status["state_label"] == "Rate limited"

    asyncio.run(run())


def test_provider_recovers_after_transient_429_and_caches_success() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            if calls["count"] == 1:
                return httpx.Response(429, headers={"Retry-After": "0"})
            return httpx.Response(200, json=_openalex_payload())

        provider = _CountingProvider(_openalex_payload())
        provider.max_retries = 1
        provider.retry_base = 0.0
        provider.retry_max = 0.0
        provider.cache_ttl = 60.0
        provider._transport = httpx.MockTransport(handler)

        first = await provider.search("retrieval augmented generation")
        second = await provider.search("retrieval augmented generation")
        assert len(first) == 1 and len(second) == 1
        assert calls["count"] == 2  # one 429 + one success; second search hits cache
        assert provider.status()["state"] == ProviderStates.AVAILABLE

        provider.clear_cache()
        await provider.search("retrieval augmented generation")
        assert calls["count"] == 3

    asyncio.run(run())


def test_provider_5xx_retries_then_temporarily_unavailable() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            return httpx.Response(503, json={"error": "upstream"})

        provider = _CountingProvider(_openalex_payload())
        provider.max_retries = 2
        provider.retry_base = 0.0
        provider.retry_max = 0.0
        provider._transport = httpx.MockTransport(handler)

        with pytest.raises(ProviderRequestError) as exc_info:
            await provider.search("retrieval")
        assert exc_info.value.state == ProviderStates.TEMPORARILY_UNAVAILABLE
        assert calls["count"] == 3
        assert provider.status()["state"] == ProviderStates.TEMPORARILY_UNAVAILABLE

    asyncio.run(run())


def test_provider_4xx_marks_request_failed_without_retry() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            return httpx.Response(400, json={"error": "bad request"})

        provider = _CountingProvider(_openalex_payload())
        provider.max_retries = 2
        provider._transport = httpx.MockTransport(handler)

        with pytest.raises(ProviderRequestError) as exc_info:
            await provider.search("retrieval")
        assert exc_info.value.state == ProviderStates.REQUEST_FAILED
        assert calls["count"] == 1
        assert provider.status()["state"] == ProviderStates.REQUEST_FAILED

    asyncio.run(run())


def test_provider_not_configured_and_no_results_states() -> None:
    async def run() -> None:
        core = CoreProvider()
        core._transport = httpx.MockTransport(
            lambda request: httpx.Response(200, json={"results": []})
        )
        # Force unconfigured regardless of developer environment.
        original_configured = type(core).configured
        try:
            type(core).configured = property(lambda self: False)
            results = await core.search("retrieval")
            assert results == []
            status = core.status()
            assert status["configured"] is False
            assert status["state"] == ProviderStates.NOT_CONFIGURED
            assert status["state_label"] == "Not configured"
        finally:
            type(core).configured = original_configured

        provider = _CountingProvider({"results": []})
        provider._transport = httpx.MockTransport(
            lambda request: httpx.Response(200, json={"results": []})
        )
        results = await provider.search("nothing matches")
        assert results == []
        assert provider.status()["state"] == ProviderStates.NO_RESULTS

    asyncio.run(run())


def test_doi_normalization_variants() -> None:
    assert normalize_doi("https://doi.org/10.1234/ABC") == "10.1234/abc"
    assert normalize_doi("http://dx.doi.org/10.1234/abc.") == "10.1234/abc"
    assert normalize_doi("doi: 10.1234/AbC") == "10.1234/abc"
    assert normalize_doi("10.1234/abc") == "10.1234/abc"
    assert normalize_doi("not-a-doi") is None
    assert normalize_doi("") is None
    assert normalize_doi(None) is None


def test_graceful_partial_results_across_merged_providers() -> None:
    class OkProvider(AcademicProvider):
        name = "openalex"

        async def _search(self, query, filters):
            return [
                NormalizedPaper(
                    id="ok:1",
                    title="Retrieval Study",
                    abstract="Abstract",
                    doi="10.1000/XYZ",
                    source="Ok",
                    providers=["ok"],
                )
            ]

        async def _get_paper(self, identifier):
            return None

    class FailingProvider(AcademicProvider):
        name = "semantic_scholar"

        async def _search(self, query, filters):
            raise ProviderRequestError(ProviderStates.RATE_LIMITED, "Provider rate limit reached (HTTP 429).")

        async def _get_paper(self, identifier):
            return None

    class EmptyProvider(AcademicProvider):
        name = "crossref"

        async def _search(self, query, filters):
            return []

        async def _get_paper(self, identifier):
            return None

    svc = ResearchSearchService()
    svc.providers = {
        "openalex": OkProvider(),
        "semantic_scholar": FailingProvider(),
        "crossref": EmptyProvider(),
    }
    response = asyncio.run(
        svc.search("retrieval", ["openalex", "semantic_scholar", "crossref"])
    )
    assert len(response.results) == 1
    assert response.results[0].doi == "10.1000/xyz"
    assert {e.provider for e in response.provider_errors} == {"semantic_scholar"}
    statuses = {s["id"]: s for s in svc.get_provider_statuses()}
    assert statuses["openalex"]["state"] == ProviderStates.AVAILABLE
    assert statuses["semantic_scholar"]["state"] == ProviderStates.RATE_LIMITED
    assert statuses["crossref"]["state"] == ProviderStates.NO_RESULTS


def test_europe_pmc_normalization_includes_xml_and_pdf_candidates() -> None:
    provider = EuropePMCProvider()
    paper = provider._normalize(
        {
            "id": "PMC123",
            "source": "PMC",
            "pmid": "999",
            "pmcid": "PMC123",
            "doi": "https://doi.org/10.5555/ABC",
            "title": "An Open Access Study",
            "authorString": "Doe J., Smith A.",
            "pubYear": "2024",
            "abstractText": "Abstract text.",
            "isOpenAccess": "Y",
            "inEPMC": "Y",
            "hasPDF": "Y",
            "citedByCount": 7,
            "journalInfo": {"journal": {"title": "Journal of Tests"}},
            "keywordList": {"keyword": ["retrieval", "evidence"]},
        }
    )
    assert paper.doi == "10.5555/abc"
    assert paper.external_ids["pmcid"] == "PMC123"
    assert paper.external_ids["pmid"] == "999"
    assert any("fullTextXML" in url for url in paper.full_text_urls)
    assert any("pdf" in url for url in paper.full_text_urls)
    assert paper.is_open_access is True
    assert "retrieval" in paper.topics


def test_pubmed_xml_parsing_and_core_normalization(monkeypatch) -> None:
    xml = """<?xml version="1.0"?>
<PubmedArticleSet>
  <PubmedArticle>
    <MedlineCitation>
      <PMID>12345</PMID>
      <Article>
        <Journal><JournalIssue><PubDate><Year>2023</Year></PubDate></JournalIssue><Title>Test Journal</Title></Journal>
        <ArticleTitle>Biomedical Retrieval Study</ArticleTitle>
        <Abstract><AbstractText Label="BACKGROUND">Background text.</AbstractText><AbstractText>Limitations include small samples.</AbstractText></Abstract>
        <AuthorList><Author><LastName>Doe</LastName><ForeName>Jane</ForeName></Author></AuthorList>
        <ELocationID EIdType="doi">10.1000/pmed</ELocationID>
      </Article>
      <MeshHeadingList><MeshHeading><DescriptorName>Information Retrieval</DescriptorName></MeshHeading></MeshHeadingList>
    </MedlineCitation>
    <PubmedData><ArticleIdList><ArticleId IdType="pmc">PMC777</ArticleId></ArticleIdList></PubmedData>
  </PubmedArticle>
</PubmedArticleSet>"""
    provider = PubMedProvider()
    response = httpx.Response(200, text=xml)
    transport = httpx.MockTransport(lambda request: response)
    provider._transport = transport

    async def fake_fetch(pmids):
        import xml.etree.ElementTree as ET

        root = ET.fromstring(xml)
        return [provider._parse_article(root.find("PubmedArticle"))]

    papers = asyncio.run(fake_fetch(["12345"]))
    assert papers[0].title == "Biomedical Retrieval Study"
    assert papers[0].doi == "10.1000/pmed"
    assert papers[0].publication_year == 2023
    assert "BACKGROUND: Background text. Limitations include small samples." in (papers[0].abstract or "")
    assert "Information Retrieval" in papers[0].topics
    assert any("PMC777" in url for url in papers[0].full_text_urls)

    from app.integrations.academic.core import CoreProvider

    core = CoreProvider()
    item = core._normalize(
        {
            "id": 42,
            "title": "CORE Test",
            "doi": "10.5555/CORE",
            "abstract": "Abstract",
            "authors": ["Alice Smith"],
            "yearPublished": 2022,
            "downloadUrl": "https://core.ac.uk/download/pdf/42.pdf",
            "fieldOfStudy": ["Computer Science"],
        }
    )
    assert item.doi == "10.5555/core"
    assert item.pdf_url == "https://core.ac.uk/download/pdf/42.pdf"
    assert item.external_ids["core"] == "42"
    assert item.topics == ["Computer Science"]


def test_research_search_retry_after_cache_and_use_cache_false() -> None:
    async def run() -> None:
        calls = {"count": 0}

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            return httpx.Response(
                200,
                json={
                    "results": [
                        {
                            "id": "W9",
                            "title": "Resilient Retrieval",
                            "publication_year": 2024,
                            "doi": "10.1000/retry",
                        }
                    ]
                },
            )

        svc = ResearchSearchService()
        provider = OpenAlexProvider()
        provider._transport = httpx.MockTransport(handler)
        svc.providers = {"openalex": provider}
        first = await svc.search("retrieval", ["openalex"])
        second = await svc.search("retrieval", ["openalex"])
        assert len(first.results) == 1 and len(second.results) == 1
        assert calls["count"] == 1  # service-level cache

        forced = await svc.search("retrieval", ["openalex"], use_cache=False)
        assert len(forced.results) == 1
        # Provider-level GET cache still serves this identical request.
        assert calls["count"] == 1
        svc.clear_cache()
        await svc.search("retrieval", ["openalex"], use_cache=False)
        assert calls["count"] == 2

    asyncio.run(run())
