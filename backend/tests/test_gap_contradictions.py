import asyncio

from app.schemas.gap_explorer import (
    GAP_LABEL,
    CreateReportRequest,
    GapAnalysisRequest,
    GapEvidenceExcerpt,
    GapPaperRecord,
    SaveFindingsRequest,
)
from app.services.gap_explorer.mining import (
    attach_contradictions_to_findings,
    build_gap_findings,
    validate_ai_suggestions,
)
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService

from test_gap_explorer import (
    _FakeAI,
    _FakeFullText,
    _StaticProvider,
    _full_text_result,
    _paper,
)


def _evidence(
    ev_id: str,
    paper_id: str,
    excerpt: str,
    *,
    title: str = "Supporting Paper",
    doi: str | None = "10.1000/p1",
    provider: str = "openalex",
    year: int | None = 2024,
    section: str = "limitations",
    access_level: str = "full_text",
    url: str | None = "https://example.org/p1",
) -> GapEvidenceExcerpt:
    return GapEvidenceExcerpt(
        id=ev_id,
        paper_id=paper_id,
        paper_title=title,
        doi=doi,
        provider=provider,
        providers=[provider],
        canonical_url=url,
        year=year,
        section=section,
        excerpt=excerpt,
        access_level=access_level,
        extracted_at="2026-12-21T10:00:00+00:00",
        extraction_method="test_section_extraction",
    )


def _record(
    paper_id: str,
    title: str,
    *,
    abstract: str | None = None,
    doi: str | None = None,
    year: int | None = 2024,
    provider: str = "openalex",
    url: str | None = None,
) -> GapPaperRecord:
    return GapPaperRecord(
        id=paper_id,
        title=title,
        abstract=abstract,
        doi=doi,
        publication_year=year,
        source=provider,
        url=url,
        providers=[provider],
        first_provider=provider,
        retrieved_at="2026-12-21T10:00:00+00:00",
        abstract_available=bool(abstract),
    )


def test_contradiction_detection_maps_cross_paper_counter_evidence_with_provenance() -> None:
    limitation = _evidence(
        "ev-1",
        "p1",
        "The study is limited to English-language papers and datasets.",
    )
    gaps = build_gap_findings([limitation], [], corpus_size=5)
    assert len(gaps) == 1

    papers = {
        "p1": _record(
            "p1",
            "Supporting Paper",
            doi="10.1000/p1",
            abstract="We evaluate limitations in evidence extraction.",
        ),
        "p2": _record(
            "p2",
            "Contrasting Multilingual Study",
            abstract=(
                "In contrast, our multilingual study evaluates twelve languages using "
                "English-language and multilingual datasets."
            ),
            doi="10.1000/p2",
            year=2025,
            provider="crossref",
            url="https://example.org/p2",
        ),
        "p3": _record(
            "p3",
            "Resolving Study",
            abstract="We study multilingual evaluation across languages.",
            doi="10.1000/p3",
            year=2023,
        ),
        "p4": _record(
            "p4",
            "Null Result Study",
            abstract=(
                "We find no evidence that English-language papers and datasets are limited."
            ),
            doi="10.1000/p4",
            year=2022,
        ),
        "p5": _record(
            "p5",
            "Unrelated Paper",
            abstract="We describe marine sensors and a new taxonomy for algae.",
            doi="10.1000/p5",
        ),
    }
    full_texts = {
        "p3": (
            "Methods. We overcome the English-language restriction by collecting "
            "multilingual papers and datasets."
        )
    }

    updated = attach_contradictions_to_findings(
        gaps,
        papers,
        [limitation],
        [],
        full_texts,
        extracted_at="2026-12-21T10:05:00+00:00",
        max_per_finding=5,
    )
    assert len(updated) == 1
    gap = updated[0]
    assert gap.label == GAP_LABEL
    assert gap.evidence == [limitation]  # supporting evidence unchanged

    by_paper = {item.evidence.paper_id: item for item in gap.contradictory_evidence}
    assert set(by_paper) == {"p2", "p3", "p4"}
    assert "p1" not in by_paper  # supporting paper is not mapped against itself

    contrast = by_paper["p2"]
    assert contrast.reason == "contrastive_cue"
    assert set(contrast.matched_terms) >= {"english", "language", "dataset"}
    assert contrast.evidence.paper_title == "Contrasting Multilingual Study"
    assert contrast.evidence.doi == "10.1000/p2"
    assert contrast.evidence.provider == "crossref"
    assert contrast.evidence.canonical_url == "https://example.org/p2"
    assert contrast.evidence.year == 2025
    assert contrast.evidence.section == "abstract"
    assert contrast.evidence.access_level == "abstract"
    assert contrast.evidence.extracted_at == "2026-12-21T10:05:00+00:00"
    assert contrast.evidence.extraction_method == "abstract_contradiction_cue_sentence"
    assert "In contrast, our multilingual study" in contrast.evidence.excerpt
    assert "Lexically detected contrast only" in contrast.note
    assert "not global evidence" in contrast.note

    mitigating = by_paper["p3"]
    assert mitigating.reason == "mitigating_or_resolving_claim"
    # Existing full-text sentence was captured with full-text provenance/method.
    assert mitigating.evidence.access_level == "full_text"
    assert mitigating.evidence.extraction_method == "full_text_contradiction_cue_sentence"
    assert mitigating.evidence.paper_id == "p3"

    null_result = by_paper["p4"]
    assert null_result.reason == "null_or_opposing_result"
    assert "find no evidence" in null_result.evidence.excerpt

    assert gap.evidence_coverage.contradictory_evidence_count == 3
    assert "3 contradictory excerpt(s) mapped in this corpus" in gap.confidence_explanation
    assert "not proof" in gap.confidence_explanation


def test_attach_contradictions_respects_max_and_no_false_positive_for_unrelated_text() -> None:
    limitation = _evidence(
        "ev-1",
        "p1",
        "The study is limited to English-language papers and datasets.",
    )
    gap = build_gap_findings([limitation], [], corpus_size=3)[0]
    papers = {
        "p1": _record("p1", "Supporting Paper"),
        "p2": _record(
            "p2",
            "Unrelated Paper",
            abstract="In contrast, marine sensors improve algae taxonomy in coastal water.",
        ),
    }
    updated = attach_contradictions_to_findings(
        [gap],
        papers,
        [limitation],
        [],
        {},
        extracted_at="t",
    )
    assert updated[0].contradictory_evidence == []
    assert updated[0].evidence_coverage.contradictory_evidence_count == 0
    assert "0 contradictory excerpt(s) mapped in this corpus" in updated[0].confidence_explanation


def test_service_maps_contradictions_into_result_notes_and_report() -> None:
    provider = _StaticProvider(
        "openalex",
        [
            _paper(
                "openalex:P1",
                "English-Only Evaluation",
                abstract="We evaluate an evidence extraction pipeline.",
                doi="10.1000/p1",
                year=2023,
                providers=["openalex"],
                url="https://example.org/p1",
            ),
            _paper(
                "openalex:P2",
                "Multilingual Evaluation",
                abstract=(
                    "In contrast, our study overcomes English-language barriers by "
                    "evaluating multilingual datasets across twelve languages."
                ),
                doi="10.1000/p2",
                year=2024,
                providers=["openalex"],
                url="https://example.org/p2",
            ),
        ],
    )
    retrieval = ResearchSearchService()
    retrieval.providers = {"openalex": provider}
    full_text = _FakeFullText(
        {
            "openalex:P1": _full_text_result(
                "Abstract text. Limitations. The study is limited to English-language papers and datasets.",
                {
                    "limitations": (
                        "The study is limited to English-language papers and datasets."
                    )
                },
                "jats_xml",
            )
        }
    )
    service = GapExplorerService(
        retrieval_service=retrieval,
        full_text_service=full_text,
        ai_synthesizer=_FakeAI(available=False),
    )
    result = asyncio.run(
        service.start_analysis(
            "user-contradictions",
            GapAnalysisRequest(topic="contradiction detection", max_papers=5, use_ai=False),
        )
    )
    assert result["gaps"]
    contradicted = [
        gap for gap in result["gaps"] if gap.get("contradictory_evidence")
    ]
    assert len(contradicted) == 1
    gap = contradicted[0]
    assert gap["evidence_coverage"]["contradictory_evidence_count"] == 1
    assert "1 contradictory excerpt(s) mapped in this corpus" in gap["confidence_explanation"]
    mapped = gap["contradictory_evidence"][0]
    assert mapped["evidence"]["paper_id"] == "openalex:P2"
    assert mapped["evidence"]["doi"] == "10.1000/p2"
    assert mapped["evidence"]["section"] == "abstract"
    assert mapped["reason"] == "contrastive_cue"

    saved = asyncio.run(
        service.save_findings_to_notes(
            "user-contradictions", result["id"], SaveFindingsRequest()
        )
    )
    note_content = saved["note"]["content"]
    assert "Contradictory evidence mapped in the retrieved corpus:" in note_content
    assert "In contrast, our study overcomes English-language barriers" in note_content

    report = asyncio.run(
        service.create_report_from_findings(
            "user-contradictions", result["id"], CreateReportRequest()
        )
    )
    report_text = "\n".join(section["content"] for section in report["report"]["sections"])
    assert "Contradictory evidence mapped in the retrieved corpus:" in report_text
    assert "In contrast, our study overcomes English-language barriers" in report_text


def test_ai_global_absence_and_novelty_overclaims_are_rejected() -> None:
    papers = {
        "p1": GapPaperRecord(
            id="p1", title="Evidence Paper", source="OpenAlex", retrieved_at="t"
        )
    }
    limitation = _evidence(
        "ev-1",
        "p1",
        "The study is limited to English-language papers and datasets.",
    )
    payload = {
        "gap_suggestions": [
            {
                "title": "No prior research has studied English-language datasets",
                "rationale": "The cited study is limited to English-language papers and datasets.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
            {
                "title": "First study to confirm a global research gap",
                "rationale": "English-language papers and datasets limitation is confirmed.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
            {
                "title": "There is no research on English-language papers and datasets",
                "rationale": "The cited study is limited to English-language papers and datasets.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
            {
                "title": "Fills the research gap in English-language datasets",
                "rationale": "The cited paper is limited to English-language papers and datasets.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
            {
                "title": "English-language dataset limitation",
                "rationale": "The cited study is limited to English-language papers and datasets.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
        ],
        "research_questions": [
            {
                "question": "Why has no research studied English-language datasets?",
                "rationale": "No studies exist on English-language papers and datasets.",
                "paper_ids": ["p1"],
            },
            {
                "question": (
                    "How can multilingual evaluation address the English-language "
                    "papers and datasets limitation?"
                ),
                "rationale": "Grounded in the English-language limitation on papers and datasets.",
                "paper_ids": ["p1"],
            },
        ],
    }
    gaps, questions, rejected = validate_ai_suggestions(
        payload, papers, [limitation], [], corpus_size=1
    )
    assert len(gaps) == 1
    assert gaps[0].title == "English-language dataset limitation"
    assert gaps[0].label == GAP_LABEL
    assert len(questions) == 1
    assert "How can multilingual evaluation address" in questions[0].question
    overclaim_rejections = [
        item
        for item in rejected
        if item.reason == "global_absence_or_novelty_overclaim"
    ]
    # 4 gap overclaims + 1 question overclaim.
    assert len(overclaim_rejections) == 5
    assert any("No prior research" in item.claim for item in overclaim_rejections)
    assert any("First study" in item.claim for item in overclaim_rejections)
    assert any("no research" in item.claim for item in overclaim_rejections)
    assert any("Fills the research gap" in item.claim for item in overclaim_rejections)
    assert any("Why has no research" in item.claim for item in overclaim_rejections)
