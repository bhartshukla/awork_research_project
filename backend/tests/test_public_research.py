import time
from typing import Any, Dict, List, Optional

import pytest
from fastapi.testclient import TestClient

from app.api.v1 import public_research
from app.api.v1.public_research import get_public_service
from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limiter
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
)
from app.main import app
from app.repositories import store as store_module
from app.schemas.paper import NormalizedPaper
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService

ENDPOINT = "/api/v1/research-intelligence"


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
        citation_count=7,
        url="https://example.org/paper",
        is_open_access=True,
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

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        self.calls += 1
        if self.fail_state:
            raise ProviderRequestError(self.fail_state, "Provider is temporarily unavailable (HTTP 503).")
        start = (filters.page - 1) * filters.page_size
        return [p.model_copy(deep=True) for p in self.papers[start : start + filters.page_size]]

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        return None


class _FakeFullText:
    def __init__(self, results: Optional[Dict[str, Dict[str, Any]]] = None) -> None:
        self.results = results or {}

    def clear_cache(self) -> None:
        return None

    def get_unpaywall_status(self) -> Dict[str, Any]:
        return {
            "id": "unpaywall",
            "name": "Unpaywall",
            "configured": False,
            "state": ProviderStates.NOT_CONFIGURED,
            "state_label": "Not configured",
            "message": "Optional contact email not configured.",
        }

    async def retrieve(self, paper: NormalizedPaper, *, include_full_text: bool = True) -> Dict[str, Any]:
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
            "error": "No accessible open-access full-text URL was exposed.",
        }


class _UnavailableAI:
    def __init__(self) -> None:
        self.model = "test-local-model"

    async def check_status(self):
        return False, "Local AI is not running"

    async def generate(self, payload: Dict[str, Any]) -> str:
        raise RuntimeError("should not be called")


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
    return {
        "openalex": _StaticProvider("openalex", [paper_a]),
        "crossref": _StaticProvider("crossref", [duplicate_a, paper_b]),
    }


def _build_service(providers: Dict[str, _StaticProvider]) -> GapExplorerService:
    retrieval = ResearchSearchService()
    retrieval.providers = providers
    full_text = _FakeFullText(
        {
            "openalex:W1": {
                "status": "retrieved",
                "format": "jats_xml",
                "text": "Abstract. Discussion. Limitations. Future work.",
                "sections": {
                    "abstract": "We investigate provenance-preserving extraction.",
                    "limitations": "The study is limited to English-language open-access papers.",
                    "future_scope": "Further research should examine longitudinal citation patterns.",
                },
                "chars": 50,
                "source_url": "https://example.org/fulltext.xml",
                "error": None,
            }
        }
    )
    return GapExplorerService(
        retrieval_service=retrieval,
        full_text_service=full_text,
        ai_synthesizer=_UnavailableAI(),
    )


@pytest.fixture(autouse=True)
def _reset_public_state():
    rate_limiter.reset()
    public_research.reset_public_jobs()
    app.dependency_overrides.pop(get_public_service, None)
    app.dependency_overrides.pop(get_settings, None)
    yield
    rate_limiter.reset()
    public_research.reset_public_jobs()
    app.dependency_overrides.pop(get_public_service, None)
    app.dependency_overrides.pop(get_settings, None)


@pytest.fixture()
def public_client() -> TestClient:
    app.dependency_overrides[get_public_service] = lambda: _build_service(_sample_providers())
    return TestClient(app)


def _start(client: TestClient, **overrides: Any):
    payload = {"topic": "Evidence-backed research gap discovery", "max_papers": 10}
    payload.update(overrides)
    return client.post(f"{ENDPOINT}/analyses", json=payload)


def _poll(client: TestClient, analysis_id: str, token: str, timeout: float = 8.0) -> Dict[str, Any]:
    deadline = time.monotonic() + timeout
    last: Dict[str, Any] = {}
    while time.monotonic() < deadline:
        response = client.get(f"{ENDPOINT}/analyses/{analysis_id}", headers={"X-Research-Session": token})
        assert response.status_code == 200, response.text
        last = response.json()
        if last["status"] != "running":
            return last
        time.sleep(0.05)
    raise AssertionError(f"Analysis did not finish in time: {last}")


def test_provider_health_is_public_and_never_requires_auth(public_client: TestClient) -> None:
    response = public_client.get(f"{ENDPOINT}/providers")
    assert response.status_code == 200
    data = response.json()
    ids = {provider["id"] for provider in data["providers"]}
    assert {"openalex", "crossref"} <= ids
    assert data["probed"] is False


def test_public_analysis_runs_without_auth_and_returns_evidence(public_client: TestClient) -> None:
    started = _start(public_client)
    assert started.status_code == 202, started.text
    start_data = started.json()
    assert start_data["status"] == "running"
    assert start_data["analysis_id"]
    assert start_data["session_token"]
    assert "Authorization" not in started.request.headers

    job = _poll(public_client, start_data["analysis_id"], start_data["session_token"])
    assert job["status"] == "completed", job
    assert [stage["key"] for stage in job["stages"]][0] == "retrieval_started"
    assert any(stage["key"] == "completed" for stage in job["stages"])

    result = job["result"]
    assert result["status"] == "completed"
    assert "userId" not in result
    # Duplicate DOI/title record merged.
    assert len(result["papers"]) == 2
    titles = [paper["title"] for paper in result["papers"]]
    assert titles.count("Evidence Grounding in Literature Reviews") == 1
    assert all(paper["doi"] for paper in result["papers"])
    # Evidence is verbatim and keeps provenance.
    assert result["limitations"], "expected extracted author limitation"
    evidence = result["limitations"][0]
    assert evidence["paper_id"] == "openalex:W1"
    assert evidence["access_level"] == "full_text"
    assert evidence["section"] == "limitations"
    assert "English-language open-access papers" in evidence["excerpt"]
    assert result["gaps"], "expected evidence-backed potential gap"
    assert result["gaps"][0]["label"] == "Potential gap in the retrieved literature"
    assert result["gaps"][0]["evidence"], "gap must carry supporting evidence"
    assert result["questions"], "expected evidence-linked research question"
    assert all(q["evidence"] for q in result["questions"])
    assert result["coverage_analysis"]["corpus_size"] == 2

    # Nothing persisted to the workspace store.
    dev_store = store_module._DEV_STORE_PATH
    if dev_store.exists():
        assert "gap_analyses" not in dev_store.read_text(encoding="utf-8")


def test_session_token_protects_analysis_and_export(public_client: TestClient) -> None:
    start_data = _start(public_client).json()
    analysis_id = start_data["analysis_id"]
    token = start_data["session_token"]
    _poll(public_client, analysis_id, token)

    assert public_client.get(f"{ENDPOINT}/analyses/{analysis_id}").status_code == 404
    assert (
        public_client.get(
            f"{ENDPOINT}/analyses/{analysis_id}", headers={"X-Research-Session": "wrong-token"}
        ).status_code
        == 404
    )
    assert (
        public_client.get(
            f"{ENDPOINT}/analyses/{analysis_id}/export", params={"format": "markdown"}
        ).status_code
        == 404
    )
    assert (
        public_client.get(
            f"{ENDPOINT}/analyses/does-not-exist", headers={"X-Research-Session": token}
        ).status_code
        == 404
    )


def test_export_markdown_and_json_preserve_references_and_evidence(public_client: TestClient) -> None:
    start_data = _start(public_client).json()
    analysis_id, token = start_data["analysis_id"], start_data["session_token"]
    _poll(public_client, analysis_id, token)

    md = public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}/export",
        params={"format": "markdown"},
        headers={"X-Research-Session": token},
    )
    assert md.status_code == 200
    assert md.headers["content-type"].startswith("text/markdown")
    assert "attachment" in md.headers["content-disposition"]
    text = md.text
    for heading in [
        "## 1. Research Overview",
        "## 2. Literature Landscape",
        "## 3. Research Themes",
        "## 4. Author-Reported Limitations",
        "## 5. Future Research Directions",
        "## 6. Potential Research Gaps",
        "## 7. Evidence-Backed Research Questions",
        "## 8. Supporting Evidence",
        "## 9. References",
        "## 10. Export",
    ]:
        assert heading in text
    assert "Potential gap in the retrieved literature" in text
    assert "English-language open-access papers" in text
    assert "https://doi.org/10.1000/abc" in text
    assert "https://doi.org/10.5555/def" in text
    assert "not proof" in text.lower()

    js = public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}/export",
        params={"format": "json"},
        headers={"X-Research-Session": token},
    )
    assert js.status_code == 200
    report = js.json()
    assert report["report_type"] == "awork_research_intelligence"
    assert report["potential_research_gaps"]
    assert report["supporting_evidence"]
    assert report["references"]
    assert all(ref["paper_id"] for ref in report["references"])
    assert {ref["doi"] for ref in report["references"]} == {"10.1000/abc", "10.5555/def"}
    assert "userId" not in js.text

    bad_format = public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}/export",
        params={"format": "pdf"},
        headers={"X-Research-Session": token},
    )
    assert bad_format.status_code == 422



def test_public_exports_hide_internal_ai_details(public_client: TestClient) -> None:
    start_data = _start(public_client).json()
    analysis_id, token = start_data["analysis_id"], start_data["session_token"]
    status_data = _poll(public_client, analysis_id, token)
    assert "use_ai" not in status_data["result"]["request"]
    assert status_data["result"]["ai"]["model"] == ""

    md = public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}/export",
        params={"format": "markdown"},
        headers={"X-Research-Session": token},
    )
    assert md.status_code == 200
    assert "## 1. Research Overview" in md.text
    assert "## 10. Export" in md.text
    assert "ollama" not in md.text.lower()
    assert "ai-assisted" not in md.text.lower()
    assert "deterministic evidence analysis" not in md.text.lower()

    js = public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}/export",
        params={"format": "json"},
        headers={"X-Research-Session": token},
    )
    assert js.status_code == 200
    payload = js.json()
    assert payload["report_sections"] == [
        "Research Overview",
        "Literature Landscape",
        "Research Themes",
        "Author-Reported Limitations",
        "Future Research Directions",
        "Potential Research Gaps",
        "Evidence-Backed Research Questions",
        "Supporting Evidence",
        "References",
        "Export",
    ]
    assert "ai_status" not in payload
    assert "ai_theme_interpretations" not in payload
    assert "ai_future_work_interpretations" not in payload


def test_input_validation_rejects_invalid_public_requests(public_client: TestClient) -> None:
    assert _start(public_client, topic="ab").status_code == 422
    assert _start(public_client, topic="x" * 301).status_code == 422
    assert _start(public_client, max_papers=1_000).status_code == 422
    assert _start(public_client, year_from=2024, year_to=2020).status_code == 422
    assert _start(public_client, project_id="proj-1").status_code == 422
    unknown = _start(public_client, providers=["not-a-provider"])
    assert unknown.status_code == 400
    assert "Unknown academic provider" in unknown.json()["error"]["message"]


def test_partial_provider_failure_returns_partial_results(public_client: TestClient) -> None:
    providers = _sample_providers()
    providers["crossref"] = _StaticProvider("crossref", [], fail_state=ProviderStates.RATE_LIMITED)
    app.dependency_overrides[get_public_service] = lambda: _build_service(providers)

    start_data = _start(public_client).json()
    job = _poll(public_client, start_data["analysis_id"], start_data["session_token"])
    assert job["status"] == "completed"
    result = job["result"]
    assert result["status"] == "partial"
    assert result["provider_errors"], "provider failure must be reported"
    assert len(result["papers"]) == 1
    assert result["papers"][0]["id"] == "openalex:W1"
    assert result["limitations"], "partial corpus evidence must still be analyzed"


def test_all_providers_failing_never_invents_findings(public_client: TestClient) -> None:
    providers = {
        "openalex": _StaticProvider("openalex", [], fail_state=ProviderStates.TEMPORARILY_UNAVAILABLE),
        "crossref": _StaticProvider("crossref", [], fail_state=ProviderStates.REQUEST_FAILED),
    }
    app.dependency_overrides[get_public_service] = lambda: _build_service(providers)

    start_data = _start(public_client).json()
    job = _poll(public_client, start_data["analysis_id"], start_data["session_token"])
    assert job["status"] == "completed"
    result = job["result"]
    assert result["status"] == "failed"
    assert result["papers"] == []
    assert result["gaps"] == []
    assert result["questions"] == []
    assert result["evidence"] == []
    assert result["gap_status"] == "insufficient_evidence"


def test_rate_limit_returns_429_with_retry_after(public_client: TestClient) -> None:
    settings = Settings(
        APP_ENV="test",
        RATE_LIMIT_ENABLED=True,
        RATE_LIMIT_ANALYZE_PER_WINDOW=2,
        PUBLIC_RESEARCH_MAX_ACTIVE_JOBS=5,
    )
    app.dependency_overrides[get_settings] = lambda: settings

    first = _start(public_client)
    second = _start(public_client)
    third = _start(public_client)
    assert first.status_code == 202
    assert second.status_code == 202
    assert third.status_code == 429
    assert "Retry-After" in third.headers
    assert "Too many requests" in third.json()["detail"]


def test_local_ai_can_be_disabled_for_public_analyses(public_client: TestClient) -> None:
    settings = Settings(APP_ENV="test", PUBLIC_RESEARCH_ALLOW_AI=False, RATE_LIMIT_ENABLED=False)
    app.dependency_overrides[get_settings] = lambda: settings
    response = _start(public_client, use_ai=True)
    assert response.status_code == 400
    assert "not enabled" in response.json()["error"]["message"]


def test_expired_jobs_are_purged_and_unavailable(public_client: TestClient) -> None:
    import asyncio

    from app.services.public_research.jobs import get_job_store

    start_data = _start(public_client).json()
    analysis_id, token = start_data["analysis_id"], start_data["session_token"]
    _poll(public_client, analysis_id, token)
    store = get_job_store()
    job = asyncio.run(store.get(analysis_id))
    assert job is not None
    job.expires_at = time.time() - 1
    asyncio.run(store.save(job))
    assert public_client.get(
        f"{ENDPOINT}/analyses/{analysis_id}", headers={"X-Research-Session": token}
    ).status_code == 404
    assert asyncio.run(store.get(analysis_id)) is None


def test_cors_preflight_allows_public_research_session_header(public_client: TestClient) -> None:
    response = public_client.options(
        f"{ENDPOINT}/analyses/some-id",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "x-research-session",
        },
    )
    assert response.status_code == 200
    allowed = response.headers.get("access-control-allow-headers", "").lower()
    assert "x-research-session" in allowed


def test_unhandled_errors_return_safe_json(public_client: TestClient) -> None:
    class _BrokenService:
        async def provider_health(self, *, probe: bool = False):
            raise RuntimeError("secret internal detail /srv/app/keys")

    app.dependency_overrides[get_public_service] = lambda: _BrokenService()
    client = TestClient(app, raise_server_exceptions=False)
    response = client.get(f"{ENDPOINT}/providers")
    assert response.status_code == 500
    body = response.json()
    assert body["error"]["code"] == "INTERNAL_ERROR"
    assert "secret internal detail" not in response.text
    assert "Traceback" not in response.text
