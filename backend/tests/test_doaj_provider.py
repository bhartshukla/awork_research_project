import asyncio
import json
from typing import Any, Dict
from urllib.parse import unquote

import httpx
import pytest

from app.integrations.academic.base import (
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
)
from app.integrations.academic.doaj import DoajProvider
from app.integrations.academic.registry import (
    academic_provider_ids,
    build_academic_providers,
)
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService
from app.services.source_retrieval.service import SourceRetrievalService


def _item(
    *,
    item_id: str = "abc123",
    title: str = "Open Access Retrieval Study",
    year: str = "2024",
    doi: str = "10.5555/DOAJ.CASE",
    pdf_url: str = "https://example.org/article.pdf",
) -> Dict[str, Any]:
    identifiers = [{"id": "1234-5678", "type": "pissn"}]
    if doi:
        identifiers.append({"id": doi, "type": "doi"})
    links = [{"type": "fulltext", "content_type": "HTML", "url": "https://example.org/article"}]
    if pdf_url:
        links.append({"type": "fulltext", "content_type": "PDF", "url": pdf_url})
    return {
        "id": item_id,
        "last_updated": "2025-08-19T18:03:33Z",
        "bibjson": {
            "title": title,
            "year": year,
            "month": "6",
            "abstract": "We investigate open-access literature retrieval with provenance.",
            "author": [{"name": "Ada Researcher"}, {"given": "Ben", "family": "Scholar"}],
            "journal": {
                "title": "Journal of Open Tests",
                "volume": "12",
                "country": "IN",
                "issns": ["1234-5678"],
                "publisher": "Open Press",
                "language": ["EN"],
            },
            "identifier": identifiers,
            "link": links,
            "keywords": ["retrieval", "evidence", "retrieval"],
            "subject": [{"term": "Information retrieval", "code": "Z"}],
        },
    }


def test_doaj_normalization_maps_metadata_and_pdf_links() -> None:
    provider = DoajProvider()
    assert provider.configured is True
    assert provider.requires_api_key is False
    assert provider.min_request_interval == 0.5

    paper = provider._normalize(
        {
            **_item(pdf_url="https://example.org/article.pdf"),
            "bibjson": {
                **_item()["bibjson"],
                "link": [
                    {
                        "type": "fulltext",
                        "content_type": "HTML",
                        "url": "https://example.org/article",
                    },
                    {
                        "type": "fulltext",
                        "content_type": "PDF",
                        "url": "https://example.org/article.pdf",
                    },
                    {
                        "type": "fulltext",
                        "content_type": "PDF",
                        "url": "https://example.org/download?id=9",
                    },
                ],
            },
        }
    )

    assert paper.id == "doaj:abc123"
    assert paper.title == "Open Access Retrieval Study"
    assert paper.abstract and "provenance" in paper.abstract
    assert paper.authors == ["Ada Researcher", "Ben Scholar"]
    assert paper.publication_year == 2024
    assert paper.doi == "10.5555/doaj.case"
    assert paper.source == "DOAJ"
    assert paper.journal == "Journal of Open Tests"
    assert paper.url == "https://doi.org/10.5555/doaj.case"
    assert paper.pdf_url == "https://example.org/article.pdf"
    assert paper.full_text_urls == [
        "https://example.org/article.pdf",
        "https://example.org/download?id=9",
    ]
    assert paper.is_open_access is True
    assert paper.citation_count is None
    assert paper.topics == ["retrieval", "evidence", "Information retrieval"]
    assert paper.external_ids == {
        "doaj": "abc123",
        "doi": "10.5555/doaj.case",
        "issn": "1234-5678",
    }
    assert paper.providers == ["doaj"]
    assert paper.metadata["publisher"] == "Open Press"
    assert paper.metadata["journal_country"] == "IN"
    assert paper.metadata["journal_languages"] == ["EN"]
    assert paper.metadata["landing_links"] == ["https://example.org/article"]
    assert "https://example.org/article" not in paper.full_text_urls


def test_doaj_normalization_without_doi_or_pdf_uses_record_page() -> None:
    provider = DoajProvider()
    paper = provider._normalize(_item(item_id="metaonly", doi="", pdf_url=""))
    assert paper.id == "doaj:metaonly"
    assert paper.doi is None
    assert paper.url == "https://doaj.org/article/metaonly"
    assert paper.pdf_url is None
    assert paper.full_text_urls == []


def test_doaj_search_filters_sorts_encodes_and_caches() -> None:
    async def run() -> None:
        calls = {"count": 0}
        seen_urls = []

        def handler(request: httpx.Request) -> httpx.Response:
            calls["count"] += 1
            seen_urls.append(str(request.url))
            return httpx.Response(
                200,
                json={
                    "total": 3,
                    "page": 1,
                    "pageSize": 2,
                    "results": [
                        _item(item_id="old", title="Old Study", year="2020", doi="10.5555/old"),
                        _item(item_id="new", title="New Study", year="2022", doi="10.5555/new"),
                        _item(item_id="mid", title="Mid Study", year="2021", doi="10.5555/mid"),
                    ],
                },
            )

        provider = DoajProvider()
        provider.min_request_interval = 0
        provider.cache_ttl = 60.0
        provider._transport = httpx.MockTransport(handler)

        filters = SearchFilters(
            year_from=2021,
            year_to=2022,
            sort="year_desc",
            page=2,
            page_size=2,
        )
        first = await provider.search("retrieval augmented generation", filters)
        assert [p.id for p in first] == ["doaj:new", "doaj:mid"]
        assert calls["count"] == 1
        assert "retrieval%20augmented%20generation" in seen_urls[0]
        assert "page=2" in seen_urls[0]
        assert "pageSize=2" in seen_urls[0]
        status = provider.status()
        assert status["state"] == ProviderStates.AVAILABLE
        assert status["result_count"] == 2

        second = await provider.search("retrieval augmented generation", filters)
        assert [p.id for p in second] == ["doaj:new", "doaj:mid"]
        assert calls["count"] == 1

    asyncio.run(run())


def test_doaj_get_paper_by_id_doi_and_not_found() -> None:
    async def run() -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            path = unquote(request.url.path)
            if path == "/api/v4/articles/abc123":
                return httpx.Response(200, json=_item(item_id="abc123"))
            if path == "/api/v4/articles/missing":
                return httpx.Response(404, json={"error": "not found"})
            if path == "/api/v4/search/articles/doi:10.5555/case":
                return httpx.Response(
                    200,
                    json={"total": 1, "results": [_item(item_id="doi-item", doi="10.5555/case")]},
                )
            return httpx.Response(404, json={"error": "not found"})

        provider = DoajProvider()
        provider.min_request_interval = 0
        provider._transport = httpx.MockTransport(handler)

        by_id = await provider.get_paper("doaj:abc123")
        assert by_id is not None and by_id.id == "doaj:abc123"
        by_doi = await provider.get_paper("10.5555/CASE")
        assert by_doi is not None and by_doi.id == "doaj:doi-item"
        assert by_doi.doi == "10.5555/case"
        assert await provider.get_paper("doaj:missing") is None
        assert provider.status()["state"] == ProviderStates.NO_RESULTS

    asyncio.run(run())


def test_doaj_invalid_json_marks_request_failed() -> None:
    async def run() -> None:
        provider = DoajProvider()
        provider.min_request_interval = 0
        provider.max_retries = 0
        provider._transport = httpx.MockTransport(
            lambda request: httpx.Response(200, text="not json")
        )
        with pytest.raises(ProviderRequestError) as exc_info:
            await provider.get_paper("doaj:badjson")
        assert exc_info.value.state == ProviderStates.REQUEST_FAILED
        assert provider.status()["state"] == ProviderStates.REQUEST_FAILED
        assert provider.status()["message"] == "DOAJ returned invalid JSON."

    asyncio.run(run())


def test_doaj_is_registered_in_provider_layers_and_health() -> None:
    assert "doaj" in academic_provider_ids()
    providers = build_academic_providers()
    assert isinstance(providers["doaj"], DoajProvider)
    status = providers["doaj"].status()
    assert status["id"] == "doaj"
    assert status["configured"] is True
    assert status["state"] == ProviderStates.NOT_CHECKED

    listed = {p["id"]: p for p in ResearchSearchService().list_providers()}
    assert listed["doaj"]["configured"] is True
    assert listed["doaj"]["requires_api_key"] is False
    assert "doaj" in {p["id"] for p in SourceRetrievalService().list_providers()}

    health = asyncio.run(GapExplorerService().provider_health(probe=False))
    health_ids = {p["id"] for p in health["providers"]}
    assert {"doaj", "openalex", "unpaywall"} <= health_ids
    doaj_status = next(p for p in health["providers"] if p["id"] == "doaj")
    assert doaj_status["configured"] is True
    assert doaj_status["state"] == ProviderStates.NOT_CHECKED
