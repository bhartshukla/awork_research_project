from __future__ import annotations

import asyncio
import time

import httpx
import pytest

from app.core.config import Settings
from app.providers.arxiv import ArxivAdapter
from app.providers.base import ProviderError, ProviderHttpClient
from app.providers.crossref import CrossrefAdapter
from app.providers.europe_pmc import EuropePmcAdapter
from app.providers.openalex import OpenAlexAdapter
from app.providers.pubmed import PubMedAdapter
from app.providers.semantic_scholar import SemanticScholarAdapter
from app.providers.unpaywall import UnpaywallAdapter
from support import FakeProviderRouter


def make_settings(**overrides) -> Settings:
    base = dict(
        app_name="AWORK.RE API",
        version="0.2.0",
        environment="test",
        cors_origins=("http://localhost:5173",),
        contact_email="research@example.org",
        provider_max_retries=1,
        provider_retry_backoff_seconds=0.05,
        provider_timeout_seconds=2.0,
    )
    base.update(overrides)
    return Settings(**base)


def run(coroutine):
    return asyncio.run(coroutine)


def test_openalex_contract_normalizes_record_and_sends_optional_key() -> None:
    router = FakeProviderRouter()
    settings = make_settings(openalex_api_key="secret-openalex-key")

    async def scenario():
        adapter = OpenAlexAdapter(settings, transport=router.transport())
        try:
            records = await adapter.search("artificial intelligence in healthcare", limit=2)
            doi_record = await adapter.lookup_doi("10.1038/NATURE12373")
            by_id = await adapter.lookup_identifier("openalex", "https://openalex.org/W2741809807")
            return records, doi_record, by_id
        finally:
            await adapter.aclose()

    records, doi_record, by_id = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "openalex"
    assert first.provider_id == "W2741809807"
    assert first.doi == "10.1038/nature12373"
    assert first.title == "Nanometre-scale thermometry in a living cell"
    assert first.year == 2013
    assert first.publication_date == "2013-07-31"
    assert first.authors == ["G. Kucsko", "P. C. Maurer"]
    assert first.author_details[0].orcid == "0000-0002-1825-0097"
    assert first.author_details[0].affiliations
    assert first.abstract is not None and first.abstract.startswith("Sensitive probing of temperature")
    assert first.abstract_available is True
    assert first.venue == "Nature"
    assert first.publisher == "Springer Nature"
    assert first.pages == "54-58"
    assert first.volume == "500"
    assert first.issue == "7460"
    assert first.open_access_status == "open_access"
    assert first.open_access is True
    assert "is_oa=true" in (first.open_access_evidence or "")
    assert first.pdf_url and first.pdf_url.endswith(".pdf")
    assert first.landing_page_url == "https://www.nature.com/articles/nature12373"
    assert first.cited_by_count == 1234
    assert first.reference_count == 42
    assert first.keywords == ["Thermometry", "Nanoscale"]
    assert first.concepts[:2] == ["Cell biology", "Physics"]
    assert first.is_preprint is False

    closed = records[1]
    assert closed.abstract is None and closed.abstract_available is False
    assert closed.open_access_status == "closed"
    assert closed.open_access is False
    assert closed.venue == "Journal of Health Informatics"
    assert closed.authors == ["Asha Rao"]

    assert doi_record is not None and doi_record.title == first.title
    assert by_id and by_id[0].provider_id == "W2741809807"

    search_call = router.calls[0]
    assert all(call.headers["Authorization"] == "Bearer secret-openalex-key" for call in router.calls)
    assert all("secret-openalex-key" not in str(call.url) for call in router.calls)
    assert search_call.url.params["mailto"] == "research@example.org"


def test_crossref_contract_normalizes_record_and_mailto_header() -> None:
    router = FakeProviderRouter()
    settings = make_settings(crossref_mailto="crossref@example.org")

    async def scenario():
        adapter = CrossrefAdapter(settings, transport=router.transport())
        try:
            records = await adapter.search("thermometry", limit=2)
            looked = await adapter.lookup_doi("https://doi.org/10.1038/nature12373")
            return records, looked
        finally:
            await adapter.aclose()

    records, looked = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "crossref"
    assert first.doi == "10.1038/nature12373"
    assert first.title == "Nanometre-scale thermometry in a living cell"
    assert first.year == 2013
    assert first.publication_date == "2013-07-31"
    assert first.authors == ["G. Kucsko", "P. C. Maurer"]
    assert first.author_details[0].orcid == "0000-0002-1825-0097"
    assert first.abstract == "Nanoscale thermometry in living cells."
    assert first.venue == "Nature"
    assert first.publisher == "Springer Science and Business Media LLC"
    assert first.publication_type == "journal-article"
    assert first.pdf_url == "https://example.org/nature12373.pdf"
    assert first.landing_page_url == "https://www.nature.com/articles/nature12373"
    # Crossref does not assert open-access status, even when a PDF link exists.
    assert first.open_access_status == "unknown"
    assert first.open_access is None
    assert first.license is None
    assert first.cited_by_count == 1200
    assert first.reference_count == 40
    assert first.volume == "500"
    assert first.pages == "54-58"
    assert first.keywords == ["Physics", "Multidisciplinary"]

    assert looked is not None and looked.doi == "10.1038/nature12373"
    assert router.calls[0].headers["user-agent"].endswith("(mailto:crossref@example.org)")
    assert router.calls[0].url.params["mailto"] == "crossref@example.org"


def test_crossref_normalizes_deposited_doi_version_links() -> None:
    async def scenario():
        adapter = CrossrefAdapter(make_settings(), transport=FakeProviderRouter().transport())
        try:
            return adapter._to_record({
                "DOI": "10.5555/preprint", "title": ["Synthetic preprint"], "type": "posted-content",
                "relation": {"is-preprint-of": [
                    {"id-type": "doi", "id": "https://doi.org/10.5555/Article"},
                    {"id-type": "doi", "id": "10.5555/preprint"},
                    {"id-type": "url", "id": "https://example.org/unknown"},
                    None,
                ]},
            }, query=None)
        finally:
            await adapter.aclose()

    record = run(scenario())
    assert record is not None
    assert [(link.relation, link.doi) for link in record.publication_links] == [("is_preprint_of", "10.5555/article")]


def test_crossref_retries_once_after_rate_limit() -> None:
    router = FakeProviderRouter()
    router.fail_once["api.crossref.org"] = 429
    settings = make_settings(provider_max_retries=1)

    async def scenario():
        adapter = CrossrefAdapter(settings, transport=router.transport())
        try:
            records = await adapter.search("thermometry", limit=1)
            return records, adapter.request_stats()
        finally:
            await adapter.aclose()

    records, stats = run(scenario())
    assert len(records) == 2
    assert stats.request_count == 1
    assert stats.attempts == 2
    assert stats.rate_limited is True
    assert stats.retry_after_seconds == 0.0


def test_semantic_scholar_contract_and_exact_match_fallback() -> None:
    router = FakeProviderRouter()
    settings = make_settings(semantic_scholar_api_key="secret-s2-key")

    async def scenario():
        adapter = SemanticScholarAdapter(settings, transport=router.transport())
        try:
            records = await adapter.search("artificial intelligence in healthcare", limit=2)
            doi_record = await adapter.lookup_doi("10.1038/nature12373")
            return records, doi_record, adapter
        finally:
            await adapter.aclose()

    records, doi_record, adapter = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "semantic_scholar"
    assert first.provider_id == "a1b2c3d4e5f6"
    assert first.doi == "10.1038/nature12373"
    assert first.pmid == "23903748"
    assert first.arxiv_id == "1304.1068"
    assert first.venue == "Nature"
    assert first.authors == ["G. Kucsko", "P. C. Maurer"]
    assert first.open_access_status == "open_access"
    assert "openAccessPdf.status=GREEN" in (first.open_access_evidence or "")
    assert first.pdf_url and "nihms636072.pdf" in first.pdf_url
    assert first.cited_by_count == 1100
    assert first.reference_count == 41
    assert first.keywords == []
    assert first.concepts == ["Physics", "Medicine"]
    preprint = records[1]
    assert preprint.is_preprint is True
    assert preprint.arxiv_id == "2401.01234"
    assert preprint.open_access_status == "unknown"

    assert doi_record is not None and doi_record.doi == "10.1038/nature12373"
    assert router.calls[0].headers["x-api-key"] == "secret-s2-key"

    # A provider rate limit is reported without an alternate search request.
    fallback_router = FakeProviderRouter()
    fallback_router.always_fail["api.semanticscholar.org"] = 429

    async def fallback_scenario():
        fallback_adapter = SemanticScholarAdapter(settings, transport=fallback_router.transport())
        try:
            # Make only the search endpoint fail by intercepting and rewriting match calls.
            records = await fallback_adapter.search("thermometry living cell", limit=2)
            return records, fallback_adapter, fallback_adapter.request_stats()
        finally:
            await fallback_adapter.aclose()

    with pytest.raises(ProviderError) as excinfo:
        run(fallback_scenario())
    assert excinfo.value.code == "rate_limited"
    assert all(not call.url.path.endswith("/paper/search/match") for call in fallback_router.calls)


def test_semantic_scholar_match_fallback_marks_partial() -> None:
    settings = make_settings(provider_max_retries=0)
    calls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request.url.path)
        if request.url.path.endswith("/paper/search"):
            return httpx.Response(503, json={"error": "unavailable"})
        return httpx.Response(
            200,
            json={
                "paperId": "a1b2c3d4e5f6",
                "title": "Nanometre-scale thermometry in a living cell",
                "year": 2013,
                "externalIds": {"DOI": "10.1038/nature12373"},
                "authors": [{"name": "G. Kucsko"}],
            },
        )

    async def scenario():
        adapter = SemanticScholarAdapter(settings, transport=httpx.MockTransport(handler))
        try:
            records = await adapter.search("Nanometre-scale thermometry in a living cell", limit=1)
            return records, adapter.overridden_status("ok")
        finally:
            await adapter.aclose()

    records, outcome = run(scenario())
    assert len(records) == 1
    assert outcome and outcome[0] == "partial" and outcome[1]
    assert any(path.endswith("/paper/search") for path in calls)
    assert any(path.endswith("/paper/search/match") for path in calls)


def test_arxiv_contract_preprint_flags_and_urls() -> None:
    router = FakeProviderRouter()
    adapter_settings = make_settings()

    async def scenario():
        adapter = ArxivAdapter(adapter_settings, transport=router.transport())
        try:
            records = await adapter.search("artificial intelligence in healthcare", limit=2)
            looked = await adapter.lookup_identifier("arxiv", "2401.01234v2")
            return records, looked
        finally:
            await adapter.aclose()

    records, looked = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "arxiv"
    assert first.provider_id == "2401.01234"
    assert first.arxiv_id == "2401.01234"
    assert first.doi == "10.1000/preprint-doi"
    assert first.title == "Artificial intelligence in healthcare: a preprint study"
    assert first.year == 2024
    assert first.publication_date == "2024-01-02"
    assert first.authors == ["Asha Rao", "Vikram Mehta"]
    assert first.is_preprint is True
    assert first.publication_type == "preprint"
    assert first.venue == "arXiv"
    assert first.open_access_status == "open_access"
    assert first.landing_page_url == "https://arxiv.org/abs/2401.01234"
    assert first.pdf_url == "https://arxiv.org/pdf/2401.01234"
    assert first.abstract and first.abstract.startswith("We study")
    assert first.concepts[:2] == ["cs.AI", "cs.CY"]
    assert first.keywords == ["cs.AI", "cs.CY"]
    assert looked and looked[0].provider_id == "2401.01234"

    search_params = router.calls[0].url.params
    assert search_params["search_query"] == 'all:"artificial" AND all:"intelligence" AND all:"healthcare"'
    assert search_params["max_results"] == "2"


def test_pubmed_contract_esearch_efetch_and_lookup() -> None:
    router = FakeProviderRouter()
    settings = make_settings(ncbi_api_key="secret-ncbi", pubmed_email="pubmed@example.org")

    async def scenario():
        adapter = PubMedAdapter(settings, transport=router.transport())
        try:
            records = await adapter.search("artificial intelligence in healthcare", limit=2)
            looked = await adapter.lookup_doi("10.1038/nature12373")
            by_pmid = await adapter.lookup_identifier("pmid", "23903748")
            return records, looked, by_pmid
        finally:
            await adapter.aclose()

    records, looked, by_pmid = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "pubmed"
    assert first.pmid == "23903748"
    assert first.pmcid == "PMC4221854"
    assert first.doi == "10.1038/nature12373"
    assert first.title == "Nanometre-scale thermometry in a living cell."
    assert "<i>" not in first.title
    assert first.year == 2013
    assert first.publication_date == "2013-08-01"
    assert first.venue == "Nature"
    assert first.authors == ["G Kucsko", "P C Maurer"]
    assert first.author_details[0].orcid == "0000-0002-1825-0097"
    assert first.author_details[0].affiliations
    assert first.abstract == "Nanoscale thermometry in living cells."
    assert first.keywords == ["temperature"]
    assert first.concepts == ["Thermometry"]
    assert first.landing_page_url == "https://pubmed.ncbi.nlm.nih.gov/23903748/"
    assert first.pdf_url is None
    assert first.open_access_status == "unknown"
    assert first.open_access_evidence is None
    assert first.volume == "500"
    assert first.issue == "7460"
    assert first.pages == "54-58"

    second = records[1]
    assert second.title == "Artificial intelligence in medical education - perception among medical students."
    assert second.abstract and "BACKGROUND:" in second.abstract and "METHODS:" in second.abstract

    assert looked is not None and looked.pmid == "23903748"
    assert by_pmid and by_pmid[0].doi == "10.1038/nature12373"
    esearch = router.calls[0]
    assert esearch.url.path.endswith("esearch.fcgi")
    assert esearch.url.params["api_key"] == "secret-ncbi"
    assert esearch.url.params["email"] == "pubmed@example.org"
    assert esearch.url.params["tool"] == "awork-re"
    assert router.calls[1].url.path.endswith("efetch.fcgi")


def test_europe_pmc_contract_open_access_and_full_text_urls() -> None:
    router = FakeProviderRouter()

    async def scenario():
        adapter = EuropePmcAdapter(make_settings(), transport=router.transport())
        try:
            records = await adapter.search("thermometry", limit=2)
            looked = await adapter.lookup_doi("10.1038/nature12373")
            by_pmid = await adapter.lookup_identifier("pmid", "23903748")
            return records, looked, by_pmid
        finally:
            await adapter.aclose()

    records, looked, by_pmid = run(scenario())
    assert len(records) == 2
    first = records[0]
    assert first.provider == "europe_pmc"
    assert first.provider_id == "PMC:PMC4221854"
    assert first.pmid == "23903748"
    assert first.pmcid == "PMC4221854"
    assert first.doi == "10.1038/nature12373"
    assert first.title == "Nanometre-scale thermometry in a living cell"
    assert first.year == 2013
    assert first.publication_date == "2013-07-31"
    assert first.venue == "Nature"
    assert first.authors == ["G Kucsko"]
    assert first.author_details[0].orcid == "0000-0002-1825-0097"
    assert first.abstract == "Nanoscale thermometry in living cells."
    assert first.open_access_status == "open_access"
    assert first.open_access is True
    assert "isOpenAccess=Y" in (first.open_access_evidence or "")
    assert first.landing_page_url == "https://europepmc.org/articles/PMC4221854"
    assert first.pdf_url == "https://europepmc.org/articles/PMC4221854?pdf=render"
    assert first.record_url == "https://europepmc.org/article/PMC/PMC4221854"
    assert first.cited_by_count == 1234
    assert first.volume == "500"
    assert first.pages == "54-58"
    assert first.keywords == ["Thermometry", "Physics"]
    assert first.concepts == ["Thermometry"]

    preprint = records[1]
    assert preprint.is_preprint is True
    assert preprint.provider_id == "PPR:PPR12345"
    assert preprint.open_access_status == "closed"
    assert preprint.open_access_evidence == "Europe PMC isOpenAccess=N"
    # Europe PMC reports a free PDF link, not a verified OA claim; the closed
    # provider claim is preserved and no OA truth is invented here.
    assert preprint.pdf_url == "https://preprints.example/ai-healthcare.pdf"

    assert looked and looked.doi == "10.1038/nature12373"
    assert by_pmid and by_pmid[0].pmcid == "PMC4221854"
    assert router.calls[0].url.params["resultType"] == "core"
    assert router.calls[0].url.params["format"] == "json"


def test_unpaywall_requires_configured_email_and_normalizes_oa() -> None:
    router = FakeProviderRouter()

    async def scenario():
        unconfigured = UnpaywallAdapter(
            make_settings(contact_email=None, unpaywall_email=None),
            transport=router.transport(),
        )
        configured = UnpaywallAdapter(
            make_settings(unpaywall_email="oa@example.org"),
            transport=router.transport(),
        )
        try:
            assert unconfigured.is_configured() is False
            assert unconfigured.configuration_message()
            assert await unconfigured.lookup_doi("10.1038/nature12373") is None
            record = await configured.lookup_doi("https://doi.org/10.1038/NATURE12373")
            missing = await configured.lookup_doi("10.9999/does-not-exist")
            assert await configured.search("ignored query", limit=5) == []
            return record, missing, configured.request_stats()
        finally:
            await unconfigured.aclose()
            await configured.aclose()

    record, missing, stats = run(scenario())
    assert missing is None
    assert record is not None
    assert record.provider == "unpaywall"
    assert record.provider_id == "10.1038/nature12373"
    assert record.doi == "10.1038/nature12373"
    assert record.title == "Nanometre-scale thermometry in a living cell"
    assert record.year == 2013
    assert record.abstract is None and record.abstract_available is False
    assert record.authors == ["G. Kucsko", "P. C. Maurer"]
    assert record.open_access is True
    assert record.open_access_status == "open_access"
    assert "is_oa=true" in (record.open_access_evidence or "")
    assert "oa_status=green" in (record.open_access_evidence or "")
    assert record.landing_page_url == "https://pmc.ncbi.nlm.nih.gov/articles/PMC4221854/"
    assert record.pdf_url == "https://pmc.ncbi.nlm.nih.gov/articles/PMC4221854/pdf/nihms636072.pdf"
    assert record.license == "cc-by"
    assert record.record_url == "https://doi.org/10.1038/nature12373"
    assert stats.request_count == 2
    # Only the configured adapter made network calls, with the email param.
    assert len(router.calls) == 2
    assert all(call.url.params["email"] == "oa@example.org" for call in router.calls)


@pytest.mark.parametrize(
    ("status", "expected_code", "expected_attempts"),
    [
        (429, "rate_limited", 2),
        (503, "upstream_unavailable", 2),
        (400, "upstream_rejected", 1),
    ],
)
def test_http_client_error_classification_and_bounded_retries(
    status: int, expected_code: str, expected_attempts: int
) -> None:
    calls: list[int] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(1)
        return httpx.Response(status, json={"error": "failure"})

    async def scenario():
        settings = make_settings(provider_max_retries=1)
        client = ProviderHttpClient(
            "openalex",
            settings,
            base_url="https://example.test",
            transport=httpx.MockTransport(handler),
        )
        try:
            await client.get_json("/works")
        finally:
            await client.aclose()

    with pytest.raises(ProviderError) as excinfo:
        run(scenario())
    assert excinfo.value.code == expected_code
    assert len(calls) == expected_attempts


def test_http_client_coalesces_identical_reads_and_records_distinct_attempts():
    requests: list[str] = []

    async def handler(request: httpx.Request) -> httpx.Response:
        requests.append(str(request.url))
        await asyncio.sleep(0)
        return httpx.Response(200, json={"results": []})

    async def scenario():
        client = ProviderHttpClient("catalog", make_settings(), base_url="https://example.test",
                                    transport=httpx.MockTransport(handler))
        async def read(query):
            client.reset_stats()
            await client.get_json("/works", params={"search": query})
            return client.stats.request_count, client.stats.cache_hits
        try:
            return await asyncio.gather(read("repeat"), read("repeat"), read("other"))
        finally:
            await client.aclose()

    assert sorted(run(scenario())) == [(0, 1), (1, 0), (1, 0)]
    assert len(requests) == 2


def test_http_client_fails_fast_during_declared_provider_cooldown():
    requests: list[str] = []

    def handler(request):
        requests.append(request.url.path)
        return httpx.Response(429, headers={"Retry-After": "45"}, json={})

    async def scenario():
        client = ProviderHttpClient("catalog", make_settings(), base_url="https://example.test",
                                    transport=httpx.MockTransport(handler))
        try:
            for path in ("/works", "/other"):
                with pytest.raises(ProviderError) as failure:
                    await client.get_json(path)
                assert failure.value.code == "rate_limited"
                assert failure.value.retry_after and failure.value.retry_after > 40
        finally:
            await client.aclose()

    run(scenario())
    assert requests == ["/works"]


def test_server_retry_after_stops_an_independent_queued_request():
    async def scenario():
        entered = asyncio.Event()
        release = asyncio.Event()
        calls = []

        async def handler(request):
            calls.append(request.url.path)
            entered.set()
            await release.wait()
            return httpx.Response(503, headers={"Retry-After": "45"})

        client = ProviderHttpClient("catalog", make_settings(), base_url="https://example.test",
                                    max_concurrent_requests=1, transport=httpx.MockTransport(handler))
        try:
            first = asyncio.create_task(client.get_json("/first"))
            await entered.wait()
            queued = asyncio.create_task(client.get_json("/queued"))
            await asyncio.sleep(0)
            release.set()
            initial, paused = await asyncio.gather(first, queued, return_exceptions=True)
            assert isinstance(initial, ProviderError) and initial.code == "upstream_unavailable"
            assert isinstance(paused, ProviderError) and paused.code == "provider_cooldown"
            assert paused.retry_after and paused.retry_after > 40
            assert calls == ["/first"]
        finally:
            await client.aclose()

    run(asyncio.wait_for(scenario(), 5))


def test_read_only_post_coalesces_identical_bodies_without_merging_distinct_pages():
    async def scenario():
        calls = []

        async def handler(request):
            calls.append(request.content)
            await asyncio.sleep(0)
            return httpx.Response(200, json=[])

        client = ProviderHttpClient("Figshare", make_settings(), base_url="https://example.test",
                                    transport=httpx.MockTransport(handler))
        try:
            await asyncio.gather(*(client.request("POST", "/search", json={"page": page}, cacheable_read=True)
                                   for page in (1, 1, 2)))
            await client.request("POST", "/search", json={"page": 1})
            assert sorted(calls) == [b'{"page":1}', b'{"page":1}', b'{"page":2}']
        finally:
            await client.aclose()

    run(asyncio.wait_for(scenario(), 5))


def test_transient_circuit_limits_recovery_to_one_probe_and_releases_it_on_cancellation(monkeypatch):
    from app.providers import base

    # Distinct recovery requests should remain independent even if a hash-based
    # lock stripe would assign both keys to the same lock.
    monkeypatch.setattr(base, "hash", lambda _key: 0, raising=False)

    async def scenario():
        entered = asyncio.Event()
        recover = asyncio.Event()
        calls = 0

        async def handler(request):
            nonlocal calls
            calls += 1
            if calls <= 3:
                return httpx.Response(503)
            entered.set()
            await recover.wait()
            return httpx.Response(200, json={"results": []})

        client = ProviderHttpClient("catalog", make_settings(provider_max_retries=0),
                                    base_url="https://example.test", transport=httpx.MockTransport(handler))
        try:
            for _ in range(3):
                with pytest.raises(ProviderError, match="temporary server error"):
                    await client.get_json("/works")
            with pytest.raises(ProviderError) as open_circuit:
                await client.get_json("/works")
            assert open_circuit.value.code == "circuit_open"
            assert calls == 3
            client._circuit_until = time.monotonic() - 1
            probe = asyncio.create_task(client.get_json("/works"))
            await entered.wait()
            try:
                with pytest.raises(ProviderError) as concurrent:
                    await client.get_json("/other")
                assert concurrent.value.code == "circuit_open"
                assert calls == 4
            finally:
                probe.cancel()
                await asyncio.gather(probe, return_exceptions=True)
            recover.set()
            assert await client.get_json("/works") == {"results": []}
            assert await client.get_json("/other") == {"results": []}
            assert calls == 6
            assert not client._cache_locks
        finally:
            await client.aclose()

    run(asyncio.wait_for(scenario(), 5))


def test_http_client_timeout_and_network_errors_are_safe() -> None:
    def timeout_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("timed out", request=request)

    def network_handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("dns failure", request=request)

    async def scenario(handler):
        settings = make_settings(provider_max_retries=0)
        client = ProviderHttpClient(
            "openalex",
            settings,
            base_url="https://example.test",
            transport=httpx.MockTransport(handler),
        )
        try:
            await client.get_json("/works", params={"search": "secret query term"})
        finally:
            await client.aclose()

    for handler, code in ((timeout_handler, "timeout"), (network_handler, "network_error")):
        with pytest.raises(ProviderError) as excinfo:
            run(scenario(handler))
        assert excinfo.value.code == code
        assert "secret query term" not in excinfo.value.message


def test_http_client_rejects_invalid_json_safely() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="<html>not json</html>")

    async def scenario():
        client = ProviderHttpClient(
            "openalex",
            make_settings(),
            base_url="https://example.test",
            transport=httpx.MockTransport(handler),
        )
        try:
            await client.get_json("/works")
        finally:
            await client.aclose()

    with pytest.raises(ProviderError) as excinfo:
        run(scenario())
    assert excinfo.value.code == "invalid_response"
