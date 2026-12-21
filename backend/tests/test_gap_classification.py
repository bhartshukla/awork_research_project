import asyncio

from app.schemas.gap_explorer import (
    GAP_CONFIDENCE_DISCLAIMER,
    GAP_LABEL,
    CreateReportRequest,
    GapAnalysisRequest,
    GapEvidenceExcerpt,
    GapPaperRecord,
    SaveFindingsRequest,
)
from app.services.gap_explorer.mining import (
    build_gap_findings,
    classify_gap_class,
    classify_gap_type,
    validate_ai_suggestions,
)

from test_gap_explorer import _service_with_evidence


def _evidence(
    ev_id: str,
    paper_id: str,
    excerpt: str,
    *,
    title: str = "Evidence Paper",
    doi: str | None = "10.1000/x",
    provider: str = "openalex",
    year: int | None = 2024,
    section: str = "limitations",
    access_level: str = "full_text",
    url: str | None = "https://example.org/paper",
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


def test_classify_gap_type_detects_five_taxonomy_classes_and_default() -> None:
    assert (
        classify_gap_type("A theoretical framework and conceptual model is missing.")
        == "theoretical"
    )
    assert (
        classify_gap_type(
            "Validated measurement instruments and sampling protocols are lacking."
        )
        == "methodological"
    )
    assert (
        classify_gap_type("No empirical dataset or experimental replication exists.")
        == "empirical"
    )
    assert (
        classify_gap_type(
            "Research in rural cultural contexts and regional policy settings is limited."
        )
        == "contextual"
    )
    assert (
        classify_gap_type(
            "A scalable software platform and algorithm infrastructure are not implemented."
        )
        == "technological"
    )
    # No type-specific cue: deterministic fallback documented as empirical default.
    assert classify_gap_type("Further work is needed on this topic.") == "empirical"


def test_classify_gap_class_distinguishes_explicit_inferred_and_unverified() -> None:
    assert (
        classify_gap_class(ai_assisted=False, supporting_papers=1, directly_stated=True)
        == "explicit"
    )
    assert (
        classify_gap_class(ai_assisted=True, supporting_papers=2, directly_stated=False)
        == "inferred"
    )
    assert (
        classify_gap_class(ai_assisted=True, supporting_papers=1, directly_stated=False)
        == "unverified_candidate"
    )


def test_deterministic_gap_includes_classification_coverage_confidence_and_provenance() -> None:
    limitation = _evidence(
        "ev-1",
        "p1",
        "The study lacks a theoretical framework and conceptual model for platform governance.",
        title="Platform Governance I",
        doi="10.1000/p1",
        section="limitations",
        access_level="full_text",
    )
    future = _evidence(
        "ev-2",
        "p2",
        "Future research should develop a theoretical framework and conceptual model for platform governance.",
        title="Platform Governance II",
        doi="10.1000/p2",
        provider="crossref",
        year=2023,
        section="future_scope",
        access_level="abstract",
    )

    gaps = build_gap_findings([limitation], [future], corpus_size=4)
    assert len(gaps) == 1
    gap = gaps[0]

    # Exact label is preserved and no global absence claim is made.
    assert gap.label == GAP_LABEL
    assert GAP_LABEL in gap.description
    assert "not a claim that the topic is absent" in gap.description

    # Classification taxonomy.
    assert gap.gap_class == "explicit"
    assert gap.gap_class_label == "Explicit Gap"
    assert "explicitly state" in gap.gap_class_note
    assert gap.gap_type == "theoretical"
    assert gap.gap_type_label == "Theoretical gap"

    # Supporting papers and excerpts retain provenance.
    assert gap.support_count == 2
    assert gap.paper_ids == ["p1", "p2"]
    assert [ev.id for ev in gap.evidence] == ["ev-1", "ev-2"]
    supporting = {paper.paper_id: paper for paper in gap.supporting_papers}
    assert set(supporting) == {"p1", "p2"}
    assert supporting["p1"].doi == "10.1000/p1"
    assert supporting["p1"].canonical_url == "https://example.org/paper"
    assert supporting["p1"].evidence_ids == ["ev-1"]
    assert supporting["p2"].providers == ["crossref"]
    assert supporting["p2"].access_levels == ["abstract"]

    # Evidence coverage is corpus-scoped and includes access-level breakdown.
    coverage = gap.evidence_coverage
    assert coverage.scope == "retrieved_corpus_only"
    assert coverage.corpus_size == 4
    assert coverage.supporting_papers_count == 2
    assert coverage.supporting_excerpts_count == 2
    assert coverage.full_text_excerpts == 1
    assert coverage.abstract_excerpts == 1
    assert coverage.metadata_excerpts == 0
    assert coverage.contradictory_evidence_count == 0
    assert coverage.supporting_paper_ratio == 0.5
    assert coverage.coverage_label == "partial"
    assert "not global evidence coverage" in coverage.note

    # Confidence is explained and explicitly not proof.
    assert gap.confidence_level == "moderate"
    assert gap.evidence_strength == "moderate"
    assert gap.confidence_is_proof is False
    assert "Moderate confidence within the retrieved corpus" in gap.confidence_explanation
    assert "Explicit Gap" in gap.confidence_explanation
    assert "Theoretical gap" in gap.confidence_explanation
    assert "2 of 4 retrieved paper(s)" in gap.confidence_explanation
    assert GAP_CONFIDENCE_DISCLAIMER in gap.confidence_explanation
    assert gap.contradictory_evidence == []


def test_single_paper_deterministic_gap_is_explicit_with_limited_coverage() -> None:
    limitation = _evidence(
        "ev-single",
        "p1",
        "A limitation of this study is that only English-language papers were evaluated.",
        access_level="abstract",
        section="abstract",
    )
    gaps = build_gap_findings([limitation], [], corpus_size=2)
    assert len(gaps) == 1
    gap = gaps[0]
    assert gap.gap_class == "explicit"
    assert gap.support_count == 1
    assert gap.evidence_strength == "limited"
    assert gap.evidence_coverage.supporting_papers_count == 1
    assert gap.evidence_coverage.supporting_paper_ratio == 0.5
    assert gap.evidence_coverage.coverage_label == "limited"
    assert "Limited confidence within the retrieved corpus" in gap.confidence_explanation


def test_ai_suggestions_classified_as_inferred_or_unverified_candidate() -> None:
    papers = {
        "p1": GapPaperRecord(
            id="p1", title="Paper One", source="OpenAlex", retrieved_at="t"
        ),
        "p2": GapPaperRecord(
            id="p2", title="Paper Two", source="Crossref", retrieved_at="t"
        ),
    }
    limitation_one = _evidence(
        "ev-1",
        "p1",
        "The study is limited to English-language papers and datasets.",
        doi="10.1000/one",
    )
    limitation_two = _evidence(
        "ev-2",
        "p2",
        "Evaluation is limited to English-language papers and datasets.",
        title="Paper Two",
        doi="10.1000/two",
        provider="crossref",
        access_level="abstract",
    )
    payload = {
        "gap_suggestions": [
            {
                "title": "English-language dataset limitation",
                "rationale": "Limited to English language papers and datasets in evaluation.",
                "paper_ids": ["p1", "p2"],
                "kind": "limitation",
            },
            {
                "title": "English dataset restriction",
                "rationale": "The paper reports English datasets limitation in evaluation.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            },
        ],
        "research_questions": [],
    }

    gaps, questions, rejected = validate_ai_suggestions(
        payload,
        papers,
        [limitation_one, limitation_two],
        [],
        corpus_size=5,
    )
    assert questions == []
    assert rejected == []
    assert len(gaps) == 2

    multi = next(gap for gap in gaps if gap.support_count == 2)
    single = next(gap for gap in gaps if gap.support_count == 1)

    assert multi.label == GAP_LABEL
    assert multi.gap_class == "inferred"
    assert multi.gap_class_label == "Inferred Gap"
    assert multi.gap_type == "empirical"
    assert multi.evidence_strength == "moderate"
    assert multi.evidence_coverage.corpus_size == 5
    assert multi.evidence_coverage.supporting_papers_count == 2
    assert multi.evidence_coverage.full_text_excerpts == 1
    assert multi.evidence_coverage.abstract_excerpts == 1
    assert "AI-assisted synthesis" in multi.confidence_explanation
    assert "Inferred Gap" in multi.confidence_explanation
    assert "not proof" in multi.confidence_explanation
    assert multi.confidence_is_proof is False
    assert {paper.paper_id for paper in multi.supporting_papers} == {"p1", "p2"}

    assert single.gap_class == "unverified_candidate"
    assert single.gap_class_label == "Unverified Candidate"
    assert single.evidence_strength == "limited"
    assert single.evidence_coverage.supporting_papers_count == 1
    assert "Unverified Candidate" in single.confidence_explanation
    assert "requires verification" in single.gap_class_note


def test_service_includes_gap_classification_in_result_notes_and_report() -> None:
    service = _service_with_evidence()
    result = asyncio.run(
        service.start_analysis(
            "user-classification",
            GapAnalysisRequest(
                topic="evidence grounded literature analysis", max_papers=3, use_ai=False
            ),
        )
    )
    assert result["gaps"]
    for gap in result["gaps"]:
        assert gap["label"] == GAP_LABEL
        assert gap["gap_class"] in {"explicit", "inferred", "unverified_candidate"}
        assert gap["gap_class_label"] in {
            "Explicit Gap",
            "Inferred Gap",
            "Unverified Candidate",
        }
        assert gap["gap_type"] in {
            "theoretical",
            "methodological",
            "empirical",
            "contextual",
            "technological",
        }
        assert gap["gap_type_label"]
        assert gap["supporting_papers"]
        assert gap["evidence_coverage"]["corpus_size"] == 3
        assert gap["confidence_explanation"]
        assert gap["confidence_is_proof"] is False
        assert gap["contradictory_evidence"] == []

    saved = asyncio.run(
        service.save_findings_to_notes(
            "user-classification", result["id"], SaveFindingsRequest()
        )
    )
    note_content = saved["note"]["content"]
    assert "Gap class: Explicit Gap" in note_content
    assert "Gap type:" in note_content
    assert "Confidence explanation:" in note_content
    assert "Confidence reflects support within the retrieved corpus only and is not proof" in note_content
    assert "Evidence coverage:" in note_content
    assert "Supporting papers:" in note_content
    assert "Contradictory evidence: none mapped in the retrieved corpus" in note_content

    report = asyncio.run(
        service.create_report_from_findings(
            "user-classification", result["id"], CreateReportRequest()
        )
    )
    section_text = "\n".join(section["content"] for section in report["report"]["sections"])
    assert "Gap class: Explicit Gap" in section_text
    assert "Gap type:" in section_text
    assert "Confidence explanation:" in section_text
    assert "Evidence coverage:" in section_text
    assert "Supporting papers:" in section_text
