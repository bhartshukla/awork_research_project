"""Opt-in live validation against real academic providers and full-text hosts.

Skipped by default so the normal test suite never depends on the network.
Run explicitly from the backend directory with the project virtualenv:

    RUN_LIVE_PROVIDER_TESTS=1 .\\.venv\\Scripts\\python.exe -m pytest tests/test_live_providers_opt_in.py -s -q

Optional environment variables:
- LIVE_TEST_TOPIC (default: "retrieval augmented generation evaluation")
- LIVE_TEST_MAX_PAPERS (default: "6")
- LIVE_TEST_PROVIDERS (comma-separated provider IDs; default: all registered)
- LIVE_TEST_USE_AI ("1" to request local Ollama synthesis; default: "0")

The test runs without API keys; configured optional keys in the environment are used
as-is, and workspace data is not modified (pytest's autouse fixture redirects the
development store to a temporary file).
"""

import asyncio
import json
import os
import time
from typing import Any, Dict, List, Optional

import pytest

from app.integrations.academic.base import ProviderStates
from app.schemas.gap_explorer import GapAnalysisRequest
from app.services.gap_explorer.service import GapExplorerService

_LIVE_ENABLED = os.getenv("RUN_LIVE_PROVIDER_TESTS", "").strip().lower() in {
    "1",
    "true",
    "yes",
    "on",
}

pytestmark = pytest.mark.skipif(
    not _LIVE_ENABLED,
    reason=(
        "Opt-in live network validation; set RUN_LIVE_PROVIDER_TESTS=1 to run "
        "real provider and full-text retrieval checks."
    ),
)

PUBLIC_REQUIRED_PROVIDERS = ["openalex", "crossref", "arxiv", "europe_pmc", "doaj"]
ALL_REGISTERED_PROVIDERS = [
    "openalex",
    "semantic_scholar",
    "crossref",
    "arxiv",
    "europe_pmc",
    "pubmed",
    "core",
    "doaj",
]


def _validate_excerpt(ev: Dict[str, Any], papers_by_id: Dict[str, Dict[str, Any]]) -> None:
    assert ev["paper_id"] in papers_by_id
    assert isinstance(ev["paper_title"], str) and ev["paper_title"].strip()
    assert isinstance(ev["provider"], str) and ev["provider"].strip()
    assert isinstance(ev["providers"], list)
    assert ev["access_level"] in {"full_text", "abstract", "metadata"}
    assert isinstance(ev["section"], str) and ev["section"].strip()
    assert isinstance(ev["excerpt"], str) and ev["excerpt"].strip()
    assert isinstance(ev["extracted_at"], str) and ev["extracted_at"].strip()
    assert isinstance(ev["extraction_method"], str) and ev["extraction_method"].strip()
    assert isinstance(ev["canonical_url"], str) and ev["canonical_url"].startswith(
        ("http://", "https://")
    )
    page_number = ev.get("page_number")
    if page_number is not None:
        assert isinstance(page_number, int) and page_number >= 1
        paper = papers_by_id[ev["paper_id"]]
        # Page numbers can only come from a retrieved PDF's extracted pages.
        assert paper["full_text_status"] == "retrieved"
        assert paper["full_text_format"] == "pdf"
        if ev["access_level"] == "full_text":
            assert ev["extraction_method"].startswith(("pdf_text", "full_text_"))


def test_live_provider_health_probe() -> None:
    async def run() -> tuple[Dict[str, Any], float]:
        service = GapExplorerService()
        started = time.perf_counter()
        health = await service.provider_health(probe=True)
        return health, round(time.perf_counter() - started, 2)

    health, elapsed = asyncio.run(run())
    statuses = {p["id"]: p for p in health["providers"]}
    summary = {
        "elapsed_seconds": elapsed,
        "probed": health["probed"],
        "providers": [
            {
                "id": p["id"],
                "configured": p.get("configured"),
                "state": p["state"],
                "result_count": p.get("result_count"),
                "message": p.get("message"),
            }
            for p in health["providers"]
        ],
        "ai": health["ai"],
    }
    print("\nLIVE PROVIDER HEALTH SUMMARY:\n" + json.dumps(summary, indent=2))

    assert health["probed"] is True
    assert set(ALL_REGISTERED_PROVIDERS) <= set(statuses)
    assert "unpaywall" in statuses
    for status in health["providers"]:
        assert status["state"] in ProviderStates.LABELS
    healthy_public = [
        provider_id
        for provider_id in PUBLIC_REQUIRED_PROVIDERS
        if statuses[provider_id]["state"] in {
            ProviderStates.AVAILABLE,
            ProviderStates.NO_RESULTS,
        }
    ]
    # Live networks and upstream APIs are variable: require the new DOAJ adapter
    # plus a majority of the public providers to respond, while recording any
    # degraded states above instead of hiding them.
    assert "doaj" in healthy_public, (
        f"DOAJ live probe state was {statuses['doaj']['state']}"
    )
    assert len(healthy_public) >= 3, (
        f"Expected at least 3 public providers responsive; got {healthy_public}"
    )
    assert isinstance(health["ai"].get("model"), str)


def test_live_gap_analysis_retrieval_full_text_and_provenance() -> None:
    topic = os.getenv("LIVE_TEST_TOPIC", "retrieval augmented generation evaluation").strip()
    max_papers = int(os.getenv("LIVE_TEST_MAX_PAPERS", "6"))
    raw_providers = os.getenv("LIVE_TEST_PROVIDERS", "").strip()
    providers: Optional[List[str]] = (
        [item.strip() for item in raw_providers.split(",") if item.strip()]
        if raw_providers
        else None
    )
    use_ai = os.getenv("LIVE_TEST_USE_AI", "0").strip().lower() in {"1", "true", "yes", "on"}

    async def run() -> tuple[Dict[str, Any], float]:
        service = GapExplorerService()
        request = GapAnalysisRequest(
            topic=topic,
            max_papers=max_papers,
            providers=providers,
            include_full_text=True,
            use_ai=use_ai,
        )
        started = time.perf_counter()
        result = await service.start_analysis("live-validation-user", request)
        return result, round(time.perf_counter() - started, 2)

    result, elapsed = asyncio.run(run())
    papers = result["papers"]
    evidence = result["evidence"]
    gaps = result["gaps"]
    questions = result["questions"]
    summary = {
        "elapsed_seconds": elapsed,
        "topic": topic,
        "max_papers": max_papers,
        "providers_requested": result.get("providers_requested"),
        "status": result.get("status"),
        "gap_status": result.get("gap_status"),
        "provider_statuses": [
            {
                "id": p["id"],
                "configured": p.get("configured"),
                "state": p.get("state"),
                "result_count": p.get("result_count"),
            }
            for p in result.get("provider_statuses", [])
        ],
        "provider_errors": result.get("provider_errors"),
        "paper_count": len(papers),
        "papers": [
            {
                "id": p["id"],
                "title": p["title"],
                "year": p.get("publication_year"),
                "providers": p.get("providers"),
                "doi": p.get("doi"),
                "full_text_status": p.get("full_text_status"),
                "full_text_format": p.get("full_text_format"),
                "analysis_level": p.get("analysis_level"),
                "evidence_count": p.get("evidence_count"),
            }
            for p in papers
        ],
        "coverage": {
            key: result["coverage"].get(key)
            for key in (
                "scope",
                "corpus_size",
                "papers_full_text_retrieved",
                "papers_abstract_only",
                "papers_metadata_only",
                "evidence_total",
                "evidence_full_text",
                "evidence_abstract",
                "evidence_metadata",
                "limitation_excerpts",
                "future_work_excerpts",
                "gaps_supported",
                "questions_total",
            )
        },
        "excerpt_count": len(evidence),
        "excerpts_with_page_number": sum(
            1 for ev in evidence if ev.get("page_number") is not None
        ),
        "gap_count": len(gaps),
        "gap_classes": sorted({g.get("gap_class") for g in gaps}),
        "gap_types": sorted({g.get("gap_type") for g in gaps}),
        "gap_label_exact": all(
            g.get("label") == "Potential gap in the retrieved literature" for g in gaps
        ),
        "question_count": len(questions),
        "ai_theme_interpretation_count": len(
            result.get("ai_theme_interpretations") or []
        ),
        "ai_future_work_interpretation_count": len(
            result.get("ai_future_work_interpretations") or []
        ),
        "coverage_analysis": {
            key: len(result["coverage_analysis"].get(key, []))
            for key in (
                "topics",
                "methods",
                "datasets",
                "populations",
                "publication_trends",
                "underrepresented_areas",
            )
        },
        "ai": result.get("ai"),
    }
    print("\nLIVE GAP ANALYSIS SUMMARY:\n" + json.dumps(summary, indent=2, default=str))

    assert result["status"] in {"completed", "partial"}, result.get("status")
    assert papers, "Expected live retrieval to return at least one paper"
    assert len(papers) <= max_papers
    assert result["coverage"]["corpus_size"] == len(papers)
    assert result["coverage"]["scope"] == "observed_retrieved_corpus_only"
    assert result["coverage"]["evidence_total"] == len(evidence)
    assert result["coverage"]["limitation_excerpts"] == len(result["limitations"])
    assert result["coverage"]["future_work_excerpts"] == len(result["future_work"])
    assert evidence, "Expected at least one verbatim evidence excerpt from the live corpus"
    assert result["coverage"]["papers_full_text_retrieved"] >= 1, (
        "Expected the live full-text pipeline to retrieve at least one OA PDF/XML document"
    )

    papers_by_id = {p["id"]: p for p in papers}
    for paper in papers:
        assert paper["id"]
        assert paper["title"]
        assert paper["providers"], f"Paper {paper['id']} has no provider provenance"
        assert paper["retrieved_at"]
        assert paper["full_text_status"] in {
            "retrieved",
            "not_available",
            "too_large",
            "unsupported_type",
            "failed",
            "not_attempted",
        }
        if paper["full_text_status"] == "retrieved":
            assert paper["full_text_format"] in {"pdf", "jats_xml"}
            assert paper["full_text_chars"] > 0
            assert paper["full_text_source"]

    evidence_ids = {ev["id"] for ev in evidence}
    for ev in evidence:
        _validate_excerpt(ev, papers_by_id)

    for gap in gaps:
        assert gap["label"] == "Potential gap in the retrieved literature"
        assert gap["gap_type"] in {
            "theoretical",
            "methodological",
            "empirical",
            "contextual",
            "technological",
        }
        assert gap["gap_class"] in {"explicit", "inferred", "unverified_candidate"}
        assert gap["confidence_is_proof"] is False
        assert gap["support_count"] >= 1
        assert gap["evidence"], f"Gap {gap['id']} has no supporting evidence"
        assert gap["disclaimer"]
        assert gap["evidence_coverage"]["scope"] == "retrieved_corpus_only"
        for ev in gap["evidence"]:
            _validate_excerpt(ev, papers_by_id)
            assert ev["id"] in evidence_ids
        for contradiction in gap["contradictory_evidence"]:
            _validate_excerpt(contradiction["evidence"], papers_by_id)
            assert contradiction["reason"]
            assert contradiction["note"]

    for question in questions:
        assert question["question"].strip().endswith("?")
        assert question["disclaimer"]
        assert question["paper_ids"]
        assert set(question["paper_ids"]) <= set(papers_by_id)
        assert question["evidence"], f"Question {question['id']} has no supporting evidence"
        for ev in question["evidence"]:
            _validate_excerpt(ev, papers_by_id)

    ai_themes = result.get("ai_theme_interpretations") or []
    ai_future = result.get("ai_future_work_interpretations") or []
    assert result["ai"]["theme_interpretation_count"] == len(ai_themes)
    assert result["ai"]["future_work_interpretation_count"] == len(ai_future)
    if not use_ai:
        assert ai_themes == []
        assert ai_future == []
        assert result["ai"]["status"] == "not_requested"
    themes_by_id = {t["id"]: t for t in result.get("themes", [])}
    for item in ai_themes:
        assert item["theme_id"] in themes_by_id
        assert item["theme_label"] == themes_by_id[item["theme_id"]]["label"]
        assert item["paper_ids"]
        assert set(item["paper_ids"]) <= set(themes_by_id[item["theme_id"]]["paper_ids"])
        assert item["interpretation"]
        assert item["ai_assisted"] is True
        assert item["origin"] == "ai_assisted_interpretation"
        assert item["disclaimer"]
    for item in ai_future:
        assert item["interpretation"]
        assert item["paper_ids"]
        assert set(item["paper_ids"]) <= set(papers_by_id)
        assert item["evidence"], "AI future-work interpretation has no cited excerpts"
        for ev in item["evidence"]:
            _validate_excerpt(ev, papers_by_id)
        assert item["ai_assisted"] is True
        assert item["origin"] == "ai_assisted_interpretation"
        assert item["disclaimer"]

    coverage_analysis = result["coverage_analysis"]
    assert coverage_analysis["scope"] == "observed_retrieved_corpus_only"
    assert coverage_analysis["corpus_size"] == len(papers)
    assert coverage_analysis["note"]
    assert coverage_analysis["method_note"]
