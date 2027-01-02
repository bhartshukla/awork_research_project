from __future__ import annotations

import asyncio

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app
from app.providers.registry import build_registry
from app.schemas.literature import LiteratureSearchRequest
from app.services.orchestrator import run_literature_search
from support import FakeProviderRouter

PROVIDER_ORDER = [
    "openalex",
    "crossref",
    "semantic_scholar",
    "arxiv",
    "pubmed",
    "europe_pmc",
    "unpaywall",
]


def make_settings(**overrides) -> Settings:
    base = dict(
        app_name="AWORK.RE API",
        version="0.2.0",
        environment="test",
        cors_origins=("http://localhost:5173",),
        contact_email="research@example.org",
        provider_max_retries=0,
        provider_retry_backoff_seconds=0.05,
        provider_timeout_seconds=2.0,
        search_concurrency=4,
        search_deadline_seconds=10.0,
        per_provider_limit=4,
        unpaywall_max_lookups=3,
    )
    base.update(overrides)
    return Settings(**base)


def make_client(settings: Settings, router: FakeProviderRouter) -> TestClient:
    app = create_app(settings, transport=router.transport())
    return TestClient(app)


def test_literature_response_and_unified_corpus_keep_the_interpreted_topic():
    topic = "  Effects of night lighting on moth emergence in southern Quebec after 2018  "
    with make_client(make_settings(), FakeProviderRouter()) as client:
        response = client.post("/api/v1/literature/search", json={"topic": topic, "providers": ["openalex"]})
    assert response.status_code == 200
    body = response.json()
    plan = body["queryPlan"]
    assert plan == body["corpus"]["queryPlan"]
    assert plan["originalTopic"] == body["corpus"]["input"]["topic"] == topic
    assert plan["queries"][0]["text"] == topic
    assert body["providerStatuses"][0]["queriesExecuted"][0] == topic
    assert {("exposure", "night lighting"), ("outcome", "moth emergence"),
            ("setting", "southern Quebec"), ("period", "after 2018")} <= {
        (facet["role"], facet["text"]) for facet in plan["facets"] if facet["origin"] == "topic"
    }


def test_gap_search_executes_a_review_query_and_preserves_topic_relevance() -> None:
    topic = "Artificial intelligence in healthcare"
    with make_client(make_settings(), FakeProviderRouter()) as client:
        response = client.post("/api/v1/literature/search", json={
            "topic": topic, "evidenceFocus": "gaps", "providers": ["openalex"],
        })
    assert response.status_code == 200
    data = response.json()
    assert data["queryPlan"]["originalTopic"] == topic
    assert data["queryPlan"]["queries"][0]["text"] == topic
    review = data["queryPlan"]["queries"][1]
    assert review["source"] == "gap_review"
    assert review["text"] == "artificial intelligence healthcare systematic review"
    assert review["text"] in data["providerStatuses"][0]["queriesExecuted"]
    assert "systematic review" not in {term["term"] for term in data["queryPlan"]["concepts"]}


def test_corroboration_search_adds_gap_terms_without_rescoping_the_corpus() -> None:
    topic = "Artificial intelligence in healthcare"
    with make_client(make_settings(), FakeProviderRouter()) as client:
        response = client.post("/api/v1/literature/search", json={
            "topic": topic, "evidenceFocus": "gaps", "evidenceTerms": "independent validation",
            "providers": ["openalex"],
        })
    assert response.status_code == 200
    plan = response.json()["queryPlan"]
    assert plan["originalTopic"] == topic
    assert plan["queries"][0]["text"] == topic
    assert plan["queries"][1]["text"] == "artificial intelligence healthcare independent validation"
    assert "validation" not in {term["term"] for term in plan["concepts"]}


def test_search_endpoint_returns_unified_corpus_across_all_providers() -> None:
    router = FakeProviderRouter()
    settings = make_settings()
    with make_client(settings, router) as client:
        response = client.post(
            "/api/v1/literature/search",
            headers={"X-Request-ID": "req-test-123"},
            json={
                "topic": "Artificial intelligence in healthcare",
                "domain": "India",
                "keywords": "diagnosis",
                "perProviderLimit": 2,
            },
        )
    assert response.status_code == 200
    assert response.headers["X-Request-ID"] == "req-test-123"
    body = response.json()
    assert body["requestId"] == "req-test-123"
    assert body["partial"] is False
    assert body["warnings"] == []
    assert [p["provider"] for p in body["providerStatuses"]] == PROVIDER_ORDER
    assert all(p["status"] == "ok" for p in body["providerStatuses"])
    assert body["queryPlan"]["originalTopic"] == "Artificial intelligence in healthcare"
    assert body["queryPlan"]["queries"][0]["text"] == "Artificial intelligence in healthcare"
    assert body["queryPlan"]["queries"][0]["source"] == "topic"
    assert len(body["queryPlan"]["queries"]) <= 6

    corpus = body["corpus"]
    assert corpus["corpusVersion"] == "2.0"
    assert corpus["corpusId"].startswith("corpus_")
    assert corpus["fullTextRetrieved"] is False
    assert corpus["input"]["topic"] == "Artificial intelligence in healthcare"
    assert corpus["input"]["domain"] == "India"
    assert corpus["input"]["keywords"] == "diagnosis"
    assert corpus["partial"] is False
    assert corpus["totalPapers"] == len(corpus["papers"])
    assert corpus["dedupSummary"]["inputRecords"] > corpus["dedupSummary"]["uniquePapers"]
    assert corpus["dedupSummary"]["uniquePapers"] == len(corpus["papers"])

    papers = corpus["papers"]
    assert len(papers) >= 3
    merged_paper = next(
        paper for paper in papers if len(paper["providers"]) >= 4 and paper["doi"] == "10.1038/nature12373"
    )
    assert set(merged_paper["providers"]) >= {
        "openalex",
        "crossref",
        "semantic_scholar",
        "pubmed",
        "europe_pmc",
        "unpaywall",
    }
    assert merged_paper["title"] == "Nanometre-scale thermometry in a living cell"
    assert merged_paper["year"] == 2013
    assert merged_paper["authors"][0]["name"]
    assert merged_paper["abstract"]
    assert merged_paper["access"]["recordExists"] is True
    assert merged_paper["access"]["abstractAvailable"] is True
    assert merged_paper["access"]["fullTextRetrieved"] is False
    assert merged_paper["access"]["verifiedOpenAccess"] is True
    assert merged_paper["access"]["openAccessStatus"] == "open_access"
    assert merged_paper["access"]["landingPageUrl"]
    assert merged_paper["access"]["pdfUrl"]
    assert merged_paper["access"]["openAccessClaims"]
    assert merged_paper["dedup"]["merged"] is True
    assert merged_paper["dedup"]["confidence"] == "high"
    assert set(merged_paper["dedup"]["methods"]) == {"exact_doi"}
    assert merged_paper["providerRecords"]
    assert merged_paper["retrievalQueries"]
    assert merged_paper["relevance"]["explanation"]
    assert merged_paper["metadataConflicts"] is not None
    assert merged_paper["processing"]["corpusVersion"] == "2.0"
    assert merged_paper["id"].startswith("paper_")

    # Relevance categories are valid labels and ranking is score-descending.
    scores = [paper["relevance"]["score"] for paper in papers]
    assert scores == sorted(scores, reverse=True)
    assert {paper["relevance"]["category"] for paper in papers} <= {
        "highly_relevant",
        "relevant",
        "partially_relevant",
        "weakly_relevant",
    }
    preprint = next(paper for paper in papers if paper.get("isPreprint") is True)
    assert preprint["isPreprint"] is True
    assert preprint["providers"]

    # Each provider's query usage is bounded and recorded.
    statuses = {status["provider"]: status for status in body["providerStatuses"]}
    assert statuses["crossref"]["queriesExecuted"] == [
        "Artificial intelligence in healthcare", "Artificial intelligence in healthcare (page 2)",
    ]
    assert any(call.url.host == "api.crossref.org" and call.url.params.get("offset") == "2" for call in router.calls)
    assert len(statuses["semantic_scholar"]["queriesExecuted"]) == 1
    assert len(statuses["arxiv"]["queriesExecuted"]) == 1
    assert statuses["unpaywall"]["queriesExecuted"] == []
    assert statuses["unpaywall"]["resultCount"] == 3
    assert statuses["unpaywall"]["role"] == "doi_enrichment"
    assert statuses["openalex"]["requestCount"] >= 1
    assert all(status["finishedAt"] and status["durationMs"] >= 0 for status in statuses.values())

    # The expensive search providers were never called for Unpaywall search.
    unpaywall_calls = [call for call in router.calls if call.url.host == "api.unpaywall.org"]
    assert len(unpaywall_calls) == 3
    assert all(call.url.params["email"] == "research@example.org" for call in unpaywall_calls)


def test_unpaywall_not_configured_is_reported_not_hidden() -> None:
    router = FakeProviderRouter()
    settings = make_settings(contact_email=None, unpaywall_email=None)
    with make_client(settings, router) as client:
        response = client.post(
            "/api/v1/literature/search",
            json={"topic": "thermometry", "perProviderLimit": 2},
        )
        status_response = client.get("/api/v1/providers/status")
    assert response.status_code == 200
    body = response.json()
    statuses = {status["provider"]: status for status in body["providerStatuses"]}
    assert statuses["unpaywall"]["status"] == "not_configured"
    assert statuses["unpaywall"]["resultCount"] == 0
    assert "UNPAYWALL_EMAIL" in statuses["unpaywall"]["message"]
    assert any("Unpaywall" in warning for warning in body["warnings"])
    assert body["partial"] is False
    assert not any(call.url.host == "api.unpaywall.org" for call in router.calls)

    providers = status_response.json()["providers"]
    assert [p["id"] for p in providers] == PROVIDER_ORDER
    unpaywall = next(p for p in providers if p["id"] == "unpaywall")
    assert unpaywall["configured"] is False
    assert unpaywall["name"] == "Unpaywall"
    assert unpaywall["role"] == "doi_enrichment"
    assert unpaywall["rateLimitNote"]
    assert unpaywall["configRequirements"]
    assert unpaywall["health"] == "unknown"
    openalex = next(p for p in providers if p["id"] == "openalex")
    assert openalex["configured"] is True
    assert openalex["health"] == "healthy"
    assert openalex["lastStatus"] == "ok"
    assert openalex["lastResultCount"] is not None


def test_partial_results_are_preserved_when_a_provider_fails() -> None:
    router = FakeProviderRouter()
    router.always_fail["api.openalex.org"] = 503
    router.always_fail["api.crossref.org"] = 429
    settings = make_settings(provider_max_retries=0)
    with make_client(settings, router) as client:
        response = client.post(
            "/api/v1/literature/search",
            json={"topic": "thermometry", "perProviderLimit": 2},
        )
    assert response.status_code == 200
    body = response.json()
    assert body["partial"] is True
    statuses = {status["provider"]: status for status in body["providerStatuses"]}
    assert statuses["openalex"]["status"] == "error"
    assert statuses["openalex"]["resultCount"] == 0
    assert statuses["crossref"]["status"] == "rate_limited"
    assert statuses["crossref"]["rateLimited"] is True
    assert statuses["arxiv"]["status"] == "ok"
    assert statuses["pubmed"]["status"] == "ok"
    assert body["corpus"]["papers"]
    assert body["corpus"]["partial"] is True
    assert len(body["corpus"]["papers"]) > 0
    assert any("OpenAlex" in warning for warning in body["warnings"])
    assert any("Crossref" in warning for warning in body["warnings"])
    assert all(
        "openalex" not in paper["providers"] and "crossref" not in paper["providers"]
        for paper in body["corpus"]["papers"]
    )


def test_result_limit_does_not_count_hidden_papers_as_duplicates() -> None:
    router = FakeProviderRouter()
    with make_client(make_settings(max_results=1), router) as client:
        response = client.post("/api/v1/literature/search", json={"topic": "thermometry", "perProviderLimit": 2})
    assert response.status_code == 200
    corpus = response.json()["corpus"]
    assert corpus["totalPapers"] == 1
    summary = corpus["dedupSummary"]
    assert summary["uniquePapers"] > 1
    assert summary["duplicatesMerged"] == summary["inputRecords"] - summary["uniquePapers"]
    assert any("result limit omitted" in warning for warning in corpus["warnings"])


def test_validation_and_error_shapes_are_safe_and_typed() -> None:
    router = FakeProviderRouter()
    with make_client(make_settings(), router) as client:
        empty = client.post("/api/v1/literature/search", json={"topic": "   "})
        missing = client.post("/api/v1/literature/search", json={})
        bad_provider = client.post(
            "/api/v1/literature/search",
            json={"topic": "valid topic", "providers": ["not_a_provider"]},
        )
        too_many = client.post(
            "/api/v1/literature/search",
            json={"topic": "valid topic", "perProviderLimit": 500},
        )
        bad_doi = client.get("/api/v1/papers/doi/not-a-doi")
        internal_id = client.get("/api/v1/papers/paper_abc123")
        unknown_prefix = client.get("/api/v1/papers/nonsense:123")
        session = client.get("/api/v1/literature/sessions/session_123")
        unknown_route = client.get("/api/v1/does-not-exist")
        wrong_method = client.get("/api/v1/literature/search")

    for response in (empty, missing, bad_provider, too_many):
        assert response.status_code == 422
        payload = response.json()
        assert payload["error"]["code"] == "invalid_request"
        assert payload["error"]["requestId"]
        assert payload["error"]["details"]
        assert "requestId" in payload["error"]

    assert bad_doi.status_code == 400
    assert bad_doi.json()["error"]["code"] == "invalid_doi"
    assert internal_id.status_code == 404
    assert internal_id.json()["error"]["code"] == "corpus_scoped_paper_id"
    assert unknown_prefix.status_code == 404
    assert unknown_prefix.json()["error"]["code"] == "paper_not_found"
    assert session.status_code == 404
    assert session.json()["error"]["code"] == "server_sessions_not_stored"
    assert unknown_route.status_code == 404
    assert unknown_route.json()["error"]["code"] == "not_found"
    assert wrong_method.status_code == 405
    assert wrong_method.json()["error"]["code"] == "method_not_allowed"
    assert router.calls == []


def test_paper_by_doi_and_provider_identifier_resolution() -> None:
    router = FakeProviderRouter()
    with make_client(make_settings(), router) as client:
        by_doi = client.get("/api/v1/papers/doi/10.1038/nature12373")
        by_doi_path = client.get("/api/v1/papers/doi/10.1038%2Fnature12373")
        by_openalex = client.get("/api/v1/papers/openalex:W2741809807")
        by_pmid = client.get("/api/v1/papers/pmid:23903748")
        by_arxiv = client.get("/api/v1/papers/arxiv:2401.01234")
        by_pmcid = client.get("/api/v1/papers/pmcid:PMC4221854")

    for response in (by_doi, by_doi_path):
        assert response.status_code == 200
        body = response.json()
        paper = body["paper"]
        assert paper["doi"] == "10.1038/nature12373"
        assert paper["title"] == "Nanometre-scale thermometry in a living cell"
        assert paper["dedup"]["merged"] is True
        assert paper["dedup"]["confidence"] == "high"
        assert set(body["resolvedFrom"]) >= {
            "openalex",
            "crossref",
            "semantic_scholar",
            "pubmed",
            "europe_pmc",
            "unpaywall",
        }
        assert body["requestId"]
        assert body["warnings"] == []

    assert by_openalex.status_code == 200
    assert by_openalex.json()["paper"]["openalexId"] == "W2741809807"
    assert "openalex" in by_openalex.json()["resolvedFrom"]

    assert by_pmid.status_code == 200
    assert by_pmid.json()["paper"]["pmid"] == "23903748"
    assert set(by_pmid.json()["resolvedFrom"]) >= {"pubmed", "europe_pmc", "unpaywall"}

    assert by_arxiv.status_code == 200
    assert by_arxiv.json()["paper"]["arxivId"] == "2401.01234"
    assert "arxiv" in by_arxiv.json()["resolvedFrom"]
    assert by_arxiv.json()["paper"]["isPreprint"] is True

    assert by_pmcid.status_code == 200
    assert by_pmcid.json()["paper"]["pmcid"] == "PMC4221854"


def test_missing_doi_returns_safe_404_without_fabrication() -> None:
    router = FakeProviderRouter()
    router.no_results = True
    with make_client(make_settings(), router) as client:
        response = client.get("/api/v1/papers/doi/10.9999/does-not-exist")
        identifier = client.get("/api/v1/papers/pmid:00000000")
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "paper_not_found"
    assert "not fabricated" in error["message"].lower()
    assert error["requestId"]
    assert identifier.status_code == 404
    assert identifier.json()["error"]["code"] == "paper_not_found"


def test_provider_timeout_and_deadline_preserve_partial_results() -> None:
    router = FakeProviderRouter()
    router.delay["api.openalex.org"] = 2.0
    settings = make_settings(search_deadline_seconds=1.0)
    with make_client(settings, router) as client:
        response = client.post(
            "/api/v1/literature/search",
            json={"topic": "thermometry", "perProviderLimit": 2},
        )
    assert response.status_code == 200
    body = response.json()
    statuses = {status["provider"]: status for status in body["providerStatuses"]}
    assert statuses["openalex"]["status"] == "timeout"
    assert statuses["openalex"]["errorCode"] == "timeout"
    assert statuses["openalex"]["attempts"] == 1
    assert statuses["openalex"]["resultCount"] == 0
    assert body["partial"] is True
    assert body["corpus"]["papers"]
    assert any("OpenAlex" in warning for warning in body["warnings"])


def test_search_concurrency_is_bounded() -> None:
    router = FakeProviderRouter()
    router.delay["api.openalex.org"] = 0.15
    router.delay["api.crossref.org"] = 0.15
    router.delay["api.semanticscholar.org"] = 0.15
    router.delay["export.arxiv.org"] = 0.15
    settings = make_settings(search_concurrency=2, search_deadline_seconds=10.0)
    with make_client(settings, router) as client:
        response = client.post(
            "/api/v1/literature/search",
            json={"topic": "thermometry", "perProviderLimit": 1},
        )
    assert response.status_code == 200
    assert router.max_active <= 2
    assert router.max_active >= 1


def test_cancellation_keeps_completed_results_and_marks_pending_cancelled() -> None:
    router = FakeProviderRouter()
    router.delay["export.arxiv.org"] = 5.0
    router.delay["api.openalex.org"] = 0.01
    router.delay["www.ebi.ac.uk"] = 5.0
    settings = make_settings(search_deadline_seconds=20.0, search_concurrency=6)
    registry = build_registry(settings, transport=router.transport())

    async def scenario():
        cancel_event = asyncio.Event()

        async def trigger():
            await asyncio.sleep(0.3)
            cancel_event.set()

        trigger_task = asyncio.create_task(trigger())
        started = asyncio.get_running_loop().time()
        try:
            response = await run_literature_search(
                request=LiteratureSearchRequest(topic="thermometry", per_provider_limit=2),
                registry=registry,
                settings=settings,
                request_id="req-cancel",
                cancel_event=cancel_event,
            )
        finally:
            await trigger_task
            await registry.aclose()
        elapsed = asyncio.get_running_loop().time() - started
        return response, elapsed

    response, elapsed = asyncio.run(scenario())
    assert elapsed < 2.5
    assert response.partial is True
    statuses = {status.provider: status for status in response.provider_statuses}
    assert statuses["arxiv"].status == "cancelled"
    assert statuses["europe_pmc"].status == "cancelled"
    assert statuses["openalex"].status == "ok"
    assert response.corpus.papers
    assert any("cancelled" in warning.lower() for warning in response.warnings)


def test_request_id_is_validated_and_generated() -> None:
    router = FakeProviderRouter()
    with make_client(make_settings(), router) as client:
        generated = client.get("/api/health")
        supplied = client.get("/api/health", headers={"X-Request-ID": "abc-123"})
        rejected = client.get("/api/health", headers={"X-Request-ID": "bad id with spaces"})
    assert generated.headers["X-Request-ID"]
    assert supplied.headers["X-Request-ID"] == "abc-123"
    assert rejected.headers["X-Request-ID"] != "bad id with spaces"
