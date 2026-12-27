import asyncio
import json

from app.schemas.gap_explorer import (
    GAP_LABEL,
    GapAnalysisRequest,
    GapEvidenceExcerpt,
    GapFinding,
    GapPaperRecord,
    GapQuestion,
)
from app.services.gap_explorer.cross_paper import (
    _evidence_traceability,
    build_cross_paper_analysis,
    compare_paper,
    compare_papers,
    detect_potential_contradictions,
    validate_ai_cross_paper_interpretations,
    validate_gaps,
)
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService

from test_gap_explorer import (
    _FakeAI,
    _FakeFullText,
    _StaticProvider,
    _paper,
)

EXTRACTED_AT = "2026-12-27T10:00:00+00:00"


def _record(
    paper_id: str,
    title: str,
    *,
    abstract: str | None = None,
    doi: str | None = None,
    year: int | None = 2024,
    provider: str = "openalex",
    url: str | None = None,
    topics: list[str] | None = None,
) -> GapPaperRecord:
    return GapPaperRecord(
        id=paper_id,
        title=title,
        abstract=abstract,
        authors=["Ada Researcher"],
        publication_year=year,
        doi=doi,
        source=provider,
        journal="Journal of Evidence",
        citation_count=5,
        url=url or f"https://example.org/{paper_id}",
        pdf_url=None,
        is_open_access=True,
        topics=topics or [],
        providers=[provider],
        first_provider=provider,
        retrieved_at=EXTRACTED_AT,
        abstract_available=bool(abstract),
        analysis_level="abstract" if abstract else "metadata",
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
        extracted_at=EXTRACTED_AT,
        extraction_method=f"{access_level}_test_section",
    )


def _gap(
    gap_id: str,
    title: str,
    description: str,
    evidence: list[GapEvidenceExcerpt],
    *,
    terms: list[str] | None = None,
    kind: str = "limitation",
) -> GapFinding:
    paper_ids: list[str] = []
    for ev in evidence:
        if ev.paper_id not in paper_ids:
            paper_ids.append(ev.paper_id)
    return GapFinding(
        id=gap_id,
        title=title,
        description=description,
        kind=kind,
        terms=terms or [],
        paper_ids=paper_ids,
        support_count=len(paper_ids),
        evidence=evidence,
    )


def _contradiction_corpus() -> tuple[list[GapPaperRecord], list, list, list]:
    """Deterministic corpus with genuine, wording-only and weak-focus candidates."""
    papers = [
        _record(
            "openalex:A",
            "Full-Text Access and Evidence Coverage",
            abstract=(
                "Full-text access improves evidence coverage in systematic literature "
                "reviews across clinical settings. "
                "We conducted a survey of university students in the United States."
            ),
            doi="10.1000/a",
            year=2021,
        ),
        _record(
            "openalex:B",
            "Restricted Access and Evidence Coverage",
            abstract=(
                "Full-text access does not improve evidence coverage in systematic "
                "literature reviews across clinical settings. "
                "We conducted qualitative interviews with clinicians in clinical settings."
            ),
            doi="10.1000/b",
            year=2024,
        ),
        _record(
            "openalex:C",
            "Enhancing Evidence Coverage",
            abstract=(
                "Full-text access enhances evidence coverage in systematic literature "
                "reviews across clinical settings. "
                "We ran an experiment in urban schools."
            ),
            doi="10.1000/c",
            year=2022,
        ),
        _record(
            "openalex:D",
            "Reporting Study",
            abstract="Full access does not improve p-value reporting.",
            doi="10.1000/d",
            year=2023,
        ),
    ]
    comparisons = compare_papers(papers, {}, [], [], extracted_at=EXTRACTED_AT)
    findings, rejected = detect_potential_contradictions(
        papers,
        comparisons,
        {},
        extracted_at=EXTRACTED_AT,
    )
    return papers, comparisons, findings, rejected


# ------------------------------------------------------------------ comparison


def test_compare_paper_structures_all_fields_with_evidence_and_unknowns() -> None:
    abstract = (
        "This study aims to evaluate evidence extraction across languages. "
        "What explains variation in retrieval quality? "
        "We conducted a survey of 240 university students in the United States. "
        "We find that multilingual extraction improves evidence coverage."
    )
    paper = _record(
        "openalex:W1",
        "Multilingual Evidence Extraction",
        abstract=abstract,
        doi="10.1000/ABC",
        year=2023,
        url="https://example.org/w1",
        topics=["Evidence synthesis"],
    )
    limitation = _evidence(
        "ev-lim",
        paper.id,
        "The study is limited to English-language papers and datasets.",
        title=paper.title,
        doi="10.1000/abc",
        year=2023,
        section="limitations",
        access_level="full_text",
        url="https://example.org/w1/fulltext.xml",
    )
    future = _evidence(
        "ev-fut",
        paper.id,
        "Future research should evaluate longitudinal citation patterns.",
        title=paper.title,
        doi="10.1000/abc",
        year=2023,
        section="future_scope",
        access_level="full_text",
        url="https://example.org/w1/fulltext.xml",
    )

    comp = compare_paper(
        paper,
        "",
        [limitation],
        [future],
        extracted_at=EXTRACTED_AT,
    )

    assert comp.paper_id == "openalex:W1"
    assert comp.title == "Multilingual Evidence Extraction"
    assert comp.year == 2023
    assert comp.doi == "10.1000/abc"
    assert comp.access_level == "abstract"
    assert comp.canonical_url
    assert comp.unknown_fields == []
    field_evidence_ids = {
        ev.id
        for field in (
            comp.objectives,
            comp.research_questions,
            comp.methodology,
            comp.datasets_samples,
            comp.context_geography,
            comp.findings_conclusions,
            comp.author_limitations,
            comp.future_directions,
        )
        for ev in field.evidence
    }
    assert comp.evidence_excerpt_count == len(field_evidence_ids) >= 7

    assert comp.objectives.status == "reported"
    assert comp.objectives.basis == "abstract"
    assert comp.objectives.value == (
        "This study aims to evaluate evidence extraction across languages."
    )
    obj_ev = comp.objectives.evidence[0]
    assert obj_ev.excerpt == comp.objectives.value
    assert obj_ev.paper_id == "openalex:W1"
    assert obj_ev.provider == "openalex"
    assert obj_ev.section == "abstract"
    assert obj_ev.access_level == "abstract"
    assert obj_ev.extracted_at == EXTRACTED_AT
    assert obj_ev.extraction_method == "abstract_objective_cue_sentence"
    assert obj_ev.canonical_url

    assert comp.research_questions.status == "reported"
    assert "What explains variation in retrieval quality?" in comp.research_questions.value
    assert comp.research_questions.evidence[0].section == "abstract"

    assert comp.methodology.status == "reported"
    assert comp.methodology.value == "Surveys & questionnaires"
    assert "survey of 240 university students" in comp.methodology.evidence[0].excerpt

    assert comp.datasets_samples.status == "reported"
    assert "Students & learners" in comp.datasets_samples.value

    assert comp.context_geography.status == "reported"
    assert comp.context_geography.value == "United States"

    assert comp.findings_conclusions.status == "reported"
    assert "multilingual extraction improves evidence coverage" in (
        comp.findings_conclusions.value
    )
    assert comp.findings_conclusions.evidence[0].excerpt.endswith(
        "improves evidence coverage."
    )

    assert comp.author_limitations.status == "reported"
    assert comp.author_limitations.value == limitation.excerpt
    assert comp.author_limitations.basis == "full_text"
    assert comp.author_limitations.evidence == [limitation]

    assert comp.future_directions.status == "reported"
    assert comp.future_directions.value == future.excerpt
    assert comp.future_directions.basis == "full_text"
    assert comp.future_directions.evidence == [future]


def test_compare_paper_missing_metadata_stays_unknown_and_is_never_inferred() -> None:
    metadata_only = GapPaperRecord(
        id="metadata:1",
        title="Metadata Only Record",
        authors=["Ada Researcher"],
        publication_year=None,
        source="OpenAlex",
        providers=["openalex"],
        first_provider="openalex",
        retrieved_at=EXTRACTED_AT,
        abstract_available=False,
        analysis_level="metadata",
    )
    comp = compare_paper(metadata_only, "", [], [], extracted_at=EXTRACTED_AT)

    all_fields = [
        "objectives",
        "research_questions",
        "methodology",
        "datasets_samples",
        "context_geography",
        "findings_conclusions",
        "author_limitations",
        "future_directions",
    ]
    assert comp.access_level == "metadata"
    assert comp.evidence_excerpt_count == 0
    assert comp.unknown_fields == all_fields
    for key in all_fields:
        field = getattr(comp, key)
        assert field.value == "Unknown"
        assert field.status == "unknown"
        assert field.basis == "not_reported"
        assert field.evidence == []
        assert "not treated as evidence of absence" in field.note
    assert "not treated as evidence of absence" in comp.note

    # A title-only cue uses metadata provenance rather than an abstract claim.
    title_only = _record(
        "metadata:2",
        "University Students and Retrieval",
        abstract=None,
        doi="10.1000/meta2",
        year=2020,
    )
    title_comp = compare_paper(title_only, "", [], [], extracted_at=EXTRACTED_AT)
    assert title_comp.datasets_samples.status == "reported"
    assert title_comp.datasets_samples.basis == "metadata"
    assert title_comp.datasets_samples.evidence[0].section == "title"
    assert title_comp.datasets_samples.evidence[0].access_level == "metadata"
    assert "methodology" in title_comp.unknown_fields
    assert title_comp.methodology.value == "Unknown"
    assert title_comp.findings_conclusions.value == "Unknown"


def test_compare_papers_preserves_order_and_unknowns_for_each_record() -> None:
    papers = [
        _record(
            "openalex:1",
            "First",
            abstract="We conducted a survey of university students in the United States.",
            doi="10.1000/1",
        ),
        _record("openalex:2", "Second", abstract=None, doi="10.1000/2"),
    ]
    comparisons = compare_papers(papers, {}, [], [], extracted_at=EXTRACTED_AT)
    assert [c.paper_id for c in comparisons] == ["openalex:1", "openalex:2"]
    assert comparisons[0].methodology.value == "Surveys & questionnaires"
    assert comparisons[1].methodology.value == "Unknown"
    assert "methodology" in comparisons[1].unknown_fields


# ------------------------------------------------------------------ contradictions


def test_contradictions_detect_opposing_stances_and_reject_wording_only_and_weak_focus() -> None:
    papers, _comparisons, findings, rejected = _contradiction_corpus()

    # Genuine cross-paper opposing findings on a shared focus.
    pair = next(
        f
        for f in findings
        if set(f.paper_ids) == {"openalex:A", "openalex:B"}
    )
    assert pair.status == "potential_contradiction"
    assert "improves evidence coverage" in pair.finding_a
    assert "does not improve evidence coverage" in pair.finding_b
    assert set(pair.matched_terms) >= {
        "full",
        "access",
        "evidence",
        "coverage",
    }
    assert pair.confidence == "moderate"
    assert "not proof of a global" in pair.confidence_explanation
    assert "not proof of global disagreement" in pair.explanation
    assert pair.methodological_differences
    assert "Surveys" in pair.methodological_differences[0]
    assert "Qualitative" in pair.methodological_differences[0]
    assert pair.contextual_differences
    assert "United States" in pair.contextual_differences[0]
    assert "Clinical settings" in pair.contextual_differences[0]

    for ev, pid, snippet in (
        (pair.supporting_excerpts[0], "openalex:A", "improves evidence coverage"),
        (pair.opposing_excerpts[0], "openalex:B", "does not improve evidence coverage"),
    ):
        assert ev.paper_id == pid
        assert snippet in ev.excerpt
        assert ev.section == "abstract"
        assert ev.access_level == "abstract"
        assert ev.provider == "openalex"
        assert ev.canonical_url
        assert ev.extracted_at == EXTRACTED_AT
        assert ev.extraction_method == "abstract_contradiction_claim_sentence"
        assert ev.paper_title
    assert pair.evidence_coverage.supporting_papers_count == 2
    assert pair.evidence_coverage.supporting_excerpts_count == 2
    assert "not proof" in pair.disclaimer.lower()

    # Wording-only differences on the same stance are explicitly rejected.
    wording = [
        r
        for r in rejected
        if r.reason == "wording_only_same_stance"
        and set(r.paper_ids) == {"openalex:A", "openalex:C"}
    ]
    assert wording
    assert len(wording) == 1
    assert "improves evidence coverage" in wording[0].excerpt_a
    assert "enhances evidence coverage" in wording[0].excerpt_b
    assert "Same effect stance direction" in wording[0].detail
    assert "not classified as a contradiction" in wording[0].detail
    # The wording-only pair itself is never reported as a contradiction finding.
    assert not any(
        set(f.paper_ids) == {"openalex:A", "openalex:C"} for f in findings
    )

    # Opposing cues sharing too little focus are rejected rather than overstated.
    weak = [
        r
        for r in rejected
        if r.reason == "insufficient_shared_focus"
        and set(r.paper_ids) == {"openalex:A", "openalex:D"}
    ]
    assert weak
    assert "insufficient to establish a shared claim" in weak[0].detail

    # Each pair/family is deduplicated even when several opposing claims exist.
    assert sum(1 for f in findings if set(f.paper_ids) == {"openalex:A", "openalex:B"}) == 1
    assert all(
        f.disclaimer == pair.disclaimer and "not proof" in f.explanation.lower()
        for f in findings
    )


# ------------------------------------------------------------------ traceability/gap validation


def test_evidence_traceability_requires_provenance_and_access_level() -> None:
    traceable_full = _evidence("ev-1", "p1", "Evidence with complete provenance.")
    traceable_abstract = _evidence(
        "ev-2", "p2", "Abstract evidence with a DOI.", access_level="abstract", section="abstract"
    )
    assert _evidence_traceability([traceable_full]) == "partial"
    assert _evidence_traceability([traceable_abstract]) == "partial"
    assert _evidence_traceability([traceable_full, traceable_abstract]) == "strong"
    assert _evidence_traceability([traceable_abstract, traceable_abstract]) == "strong"

    no_locator = _evidence(
        "ev-3", "p1", "Evidence without a DOI or URL.", doi=None, url=None
    )
    assert _evidence_traceability([traceable_full, no_locator]) == "weak"
    assert _evidence_traceability([]) == "weak"


def test_validate_gaps_validates_corpus_criteria_and_links_questions() -> None:
    papers = [
        _record(
            "openalex:V1",
            "Multilingual Evaluation Survey",
            abstract=(
                "This study examines evidence extraction. "
                "We conducted a survey of university students in the United States."
            ),
            doi="10.1000/v1",
            year=2021,
        ),
        _record(
            "openalex:V2",
            "Clinical Interview Evaluation",
            abstract=(
                "This study examines evidence extraction. "
                "We conducted qualitative interviews with clinicians in clinical settings."
            ),
            doi="10.1000/v2",
            year=2024,
        ),
    ]
    comparisons = compare_papers(papers, {}, [], [], extracted_at=EXTRACTED_AT)
    e1 = _evidence(
        "ev-v1",
        "openalex:V1",
        "The study is limited to English-language papers.",
        title=papers[0].title,
        doi="10.1000/v1",
        year=2021,
        access_level="full_text",
        url="https://example.org/v1/fulltext.xml",
    )
    e2 = _evidence(
        "ev-v2",
        "openalex:V2",
        "Only English-language papers were evaluated.",
        title=papers[1].title,
        doi="10.1000/v2",
        year=2024,
        section="abstract",
        access_level="abstract",
        url="https://example.org/v2",
    )
    gap = _gap(
        "gap-valid-1",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated in the retrieved studies.",
        [e1, e2],
        terms=["english", "language", "paper"],
    )
    linked = GapQuestion(
        id="q-link-1",
        question="How can multilingual evaluation address the English-language paper limitation?",
        gap_id="gap-valid-1",
        paper_ids=["openalex:V1", "openalex:V2"],
        evidence=[e1, e2],
    )
    unrelated = GapQuestion(
        id="q-other",
        question="How do marine sensors improve taxonomy?",
        gap_id="gap-other",
        paper_ids=["openalex:V1"],
    )

    validations, validated_gaps = validate_gaps(
        [gap],
        [linked, unrelated],
        papers,
        comparisons,
        [],
        corpus_size=4,
    )

    assert len(validations) == 1
    validation = validations[0]
    assert validation.gap_id == "gap-valid-1"
    assert validation.validated is True
    assert validation.validation_status == "validated_in_corpus"
    assert validation.evidence_strength == "moderate"
    assert validation.independent_paper_count == 2
    assert validation.supporting_excerpt_count == 2
    assert validation.full_text_excerpt_count == 1
    assert validation.abstract_excerpt_count == 1
    assert validation.traceability == "strong"
    assert validation.year_span == "2021-2024"
    assert validation.distinct_years == [2021, 2024]
    assert validation.corpus_support_ratio == 0.5
    assert validation.contradiction_finding_count == 0
    assert validation.contradictory_evidence_count == 0
    assert validation.repeated_limitation is True
    assert any("Surveys & questionnaires" in m for m in validation.methods_observed)
    assert any("Qualitative" in m for m in validation.methods_observed)
    assert "United States" in validation.contexts_observed
    assert "Clinical settings" in validation.contexts_observed
    assert all(c.passed for c in validation.criteria)
    assert {c.key for c in validation.criteria} == {
        "independent_papers",
        "evidence_traceability",
        "repeated_signal",
        "contradiction_screen",
        "year_coverage",
        "method_context_diversity",
        "corpus_support",
    }
    assert "not proof" in validation.conclusion.lower()

    assert len(validated_gaps) == 1
    vg = validated_gaps[0]
    assert vg.id.startswith("validated-gap:")
    assert vg.gap_id == "gap-valid-1"
    assert vg.label == GAP_LABEL
    assert vg.title == gap.title
    assert vg.explanation == gap.description
    assert vg.supporting_excerpts == [e1, e2]
    assert {p.paper_id for p in vg.supporting_papers} == {"openalex:V1", "openalex:V2"}
    assert vg.contradictions == []
    assert [q.id for q in vg.linked_questions] == ["q-link-1"]
    assert vg.linked_question_ids == ["q-link-1"]
    assert "author-reported limitation" in vg.research_opportunity
    assert "not evidence" in vg.research_opportunity
    assert "English-language paper limitation" in vg.research_opportunity
    assert "retrieved corpus" in vg.why_it_matters
    assert "Unknown (not reported)" not in vg.methodological_context
    assert "Surveys & questionnaires" in vg.methodological_context
    assert "United States" in vg.methodological_context
    assert "not proof" in vg.evidence_strength_explanation.lower()
    assert "not proof" in vg.disclaimer.lower()
    assert vg.ai_assisted is False
    assert validation.evidence_strength_explanation.startswith(
        "Moderate evidence strength within the retrieved corpus"
    )


def test_validate_gaps_flags_contested_weak_and_insufficient_candidates() -> None:
    papers = [
        _record(
            "openalex:X1",
            "English-Language Evidence Survey",
            abstract=(
                "English-language papers improve evidence coverage in literature reviews. "
                "We conducted a survey of university students in the United States."
            ),
            doi="10.1000/x1",
            year=2021,
        ),
        _record(
            "openalex:X2",
            "English-Language Evidence Interviews",
            abstract=(
                "English-language papers do not improve evidence coverage in literature reviews. "
                "We conducted qualitative interviews with clinicians in clinical settings."
            ),
            doi="10.1000/x2",
            year=2024,
        ),
    ]
    comparisons = compare_papers(papers, {}, [], [], extracted_at=EXTRACTED_AT)
    contradictions, _rejected = detect_potential_contradictions(
        papers, comparisons, {}, extracted_at=EXTRACTED_AT
    )
    assert len(contradictions) == 1
    assert set(contradictions[0].matched_terms) >= {"english", "language"}

    e1 = _evidence(
        "ev-x1",
        "openalex:X1",
        "A limitation of this study is that only English-language papers were evaluated.",
        title=papers[0].title,
        doi="10.1000/x1",
        year=2021,
    )
    e2 = _evidence(
        "ev-x2",
        "openalex:X2",
        "A limitation of this study is that only English-language papers were evaluated.",
        title=papers[1].title,
        doi="10.1000/x2",
        year=2024,
        access_level="abstract",
        section="abstract",
    )
    gap = _gap(
        "gap-contested",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated across the retrieved studies.",
        [e1, e2],
        terms=["english", "language", "paper"],
    )
    validations, validated_gaps = validate_gaps(
        [gap], [], papers, comparisons, contradictions, corpus_size=4
    )
    contested = validations[0]
    assert contested.validation_status == "contested"
    assert contested.validated is False
    assert contested.evidence_strength == "limited"
    assert contested.contradiction_finding_count == 1
    assert contested.contradictory_paper_count == 2
    screen = next(c for c in contested.criteria if c.key == "contradiction_screen")
    assert screen.passed is False
    assert "cross-paper contradiction finding(s)" in screen.detail
    assert "Contested" in contested.conclusion
    assert "contested" in contested.evidence_strength_explanation.lower()
    assert "opposing excerpts" in contested.evidence_strength_explanation.lower()
    assert validated_gaps == []

    # Missing provenance alone fails traceability even with two papers.
    missing_locator = _evidence(
        "ev-missing",
        "openalex:X1",
        "The study is limited to English-language papers.",
        title=papers[0].title,
        doi=None,
        url=None,
        year=None,
    )
    missing_locator_p2 = _evidence(
        "ev-missing-2",
        "openalex:X2",
        "Only English-language papers were evaluated.",
        title=papers[1].title,
        doi=None,
        url=None,
        year=None,
    )
    no_year_papers = [
        _record("openalex:Y1", "Unreported Year One", abstract=None, doi="10.1000/y1", year=None),
        _record("openalex:Y2", "Unreported Year Two", abstract=None, doi="10.1000/y2", year=None),
    ]
    y1 = _evidence(
        "ev-y1",
        "openalex:Y1",
        "The study is limited to English-language papers.",
        title="Unreported Year One",
        doi="10.1000/y1",
        year=None,
    )
    y2 = _evidence(
        "ev-y2",
        "openalex:Y2",
        "Only English-language papers were evaluated.",
        title="Unreported Year Two",
        doi="10.1000/y2",
        year=None,
    )
    weak_gap = _gap(
        "gap-weak",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated.",
        [y1, y2],
        terms=["english", "language", "paper"],
    )
    weak_validations, weak_validated = validate_gaps(
        [weak_gap],
        [],
        no_year_papers,
        compare_papers(no_year_papers, {}, [], [], extracted_at=EXTRACTED_AT),
        [],
        corpus_size=4,
    )
    weak = weak_validations[0]
    assert weak.validated is False
    assert weak.validation_status == "weak_evidence"
    assert weak.evidence_strength == "limited"
    assert weak.year_span == "not reported"
    assert weak.distinct_years == []
    failed = {c.key for c in weak.criteria if not c.passed}
    assert {"year_coverage", "method_context_diversity"} <= failed
    assert "years not reported" in weak.evidence_strength_explanation
    method_criterion = next(
        c for c in weak.criteria if c.key == "method_context_diversity"
    )
    assert method_criterion.passed is False
    assert "Unknown" in method_criterion.detail
    assert weak_validated == []

    # Untraceable evidence (no DOI/URL) is recorded as weak traceability.
    untraceable_gap = _gap(
        "gap-untraceable",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated.",
        [missing_locator, missing_locator_p2],
        terms=["english", "language", "paper"],
    )
    untraceable_validations, untraceable_validated = validate_gaps(
        [untraceable_gap], [], papers, comparisons, [], corpus_size=4
    )
    untraceable = untraceable_validations[0]
    assert untraceable.traceability == "weak"
    assert untraceable.validated is False
    assert untraceable.validation_status == "weak_evidence"
    trace_criterion = next(
        c for c in untraceable.criteria if c.key == "evidence_traceability"
    )
    assert trace_criterion.passed is False
    assert untraceable_validated == []

    # A single-paper concern cannot be cross-paper validated.
    single_gap = _gap(
        "gap-single",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated.",
        [y1],
        terms=["english", "language", "paper"],
    )
    single_validations, single_validated = validate_gaps(
        [single_gap], [], no_year_papers, [], [], corpus_size=4
    )
    assert single_validations[0].validation_status == "insufficient"
    assert single_validations[0].validated is False
    assert single_validated == []


# ------------------------------------------------------------------ AI validation


def _ai_targets():
    papers = [
        _record(
            "openalex:T1",
            "English-Language Evidence Survey",
            abstract=(
                "Full-text access improves evidence coverage in systematic literature "
                "reviews across clinical settings. "
                "We conducted a survey of university students in the United States."
            ),
            doi="10.1000/t1",
            year=2021,
        ),
        _record(
            "openalex:T2",
            "Restricted Access and Evidence Interviews",
            abstract=(
                "Full-text access does not improve evidence coverage in systematic "
                "literature reviews across clinical settings. "
                "We conducted qualitative interviews with clinicians in clinical settings."
            ),
            doi="10.1000/t2",
            year=2024,
        ),
        _record(
            "openalex:T3",
            "Single Local Corpus Study",
            abstract=(
                "This study examines retrieval. "
                "A limitation of this study is that only one local corpus was analysed."
            ),
            doi="10.1000/t3",
            year=2022,
        ),
    ]
    papers_by_id = {p.id: p for p in papers}
    ev1 = _evidence(
        "ev-t1",
        "openalex:T1",
        "The study is limited to English-language papers.",
        title=papers[0].title,
        doi="10.1000/t1",
        year=2021,
    )
    ev2 = _evidence(
        "ev-t2",
        "openalex:T2",
        "Only English-language papers were evaluated.",
        title=papers[1].title,
        doi="10.1000/t2",
        year=2024,
        access_level="abstract",
        section="abstract",
    )
    ev3 = _evidence(
        "ev-t3",
        "openalex:T3",
        "A limitation of this study is that only one local corpus was analysed.",
        title=papers[2].title,
        doi="10.1000/t3",
        year=2022,
    )
    validated_gap = _gap(
        "gap-t-valid",
        "Author-reported limitation: Only English-language papers were evaluated",
        "Only English-language papers were evaluated across the retrieved corpus.",
        [ev1, ev2],
        terms=["english", "language", "paper"],
    )
    weak_gap = _gap(
        "gap-t-weak",
        "Author-reported limitation: Only one local corpus was analysed",
        "Only one local corpus was analysed.",
        [ev3],
        terms=["local", "corpus"],
    )
    cross_paper = build_cross_paper_analysis(
        papers,
        {},
        [ev1, ev2, ev3],
        [],
        [validated_gap, weak_gap],
        [],
        extracted_at=EXTRACTED_AT,
        corpus_size=5,
    )
    assert len(cross_paper.contradictions) == 1
    assert len(cross_paper.validated_gaps) == 1
    return papers_by_id, cross_paper, weak_gap


def test_validate_ai_cross_paper_interpretations_accepts_grounded_and_rejects_unsupported() -> None:
    papers_by_id, cross_paper, weak_gap = _ai_targets()
    contradiction = cross_paper.contradictions[0]
    validated_gap = cross_paper.validated_gaps[0]

    valid_contradiction = {
        "target_type": "contradiction",
        "target_id": contradiction.id,
        "interpretation": (
            "The retrieved papers report opposing findings on full-text access and "
            "evidence coverage, which may reflect survey versus interview methods."
        ),
        "paper_ids": list(contradiction.paper_ids),
    }
    valid_gap = {
        "target_type": "validated_gap",
        "target_id": validated_gap.id,
        "interpretation": (
            "English-language paper limitations were evaluated in both retrieved papers "
            "and point to a corpus-scoped research opportunity."
        ),
        "paper_ids": ["openalex:T1", "openalex:T2"],
    }
    unsupported_text = "Quantum photosynthesis folding crystallography thermodynamics."
    payload = {
        "cross_paper_interpretations": [
            valid_contradiction,
            valid_gap,
            {
                "target_type": "theme",
                "target_id": "theme:1",
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": ["openalex:T1"],
            },
            {
                "target_type": "contradiction",
                "target_id": "",
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": ["openalex:T1"],
            },
            {
                "target_type": "validated_gap",
                "target_id": weak_gap.id,
                "interpretation": "Only one local corpus was analysed in the papers.",
                "paper_ids": ["openalex:T3"],
            },
            {
                "target_type": "validated_gap",
                "target_id": "validated-gap:does-not-exist",
                "interpretation": "English-language paper limitations were evaluated.",
                "paper_ids": ["openalex:T1"],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": (
                    "The retrieved excerpts prove a contradiction about full-text access "
                    "and evidence coverage."
                ),
                "paper_ids": ["openalex:T1", "openalex:T2"],
            },
            {
                "target_type": "validated_gap",
                "target_id": validated_gap.id,
                "interpretation": (
                    "No prior research has studied full-text access and evidence coverage."
                ),
                "paper_ids": ["openalex:T1", "openalex:T2"],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": [],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": [123],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": ["does-not-exist:1"],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": "English-language papers improve evidence coverage.",
                "paper_ids": ["openalex:T3"],
            },
            {
                "target_type": "contradiction",
                "target_id": contradiction.id,
                "interpretation": unsupported_text,
                "paper_ids": ["openalex:T1", "openalex:T2"],
            },
            "not an object",
        ]
    }

    accepted, rejected = validate_ai_cross_paper_interpretations(
        payload, papers_by_id, cross_paper
    )

    assert len(accepted) == 2
    reasons = [r.reason for r in rejected]
    assert {
        "invalid_target_type",
        "missing_target_id",
        "gap_not_validated_in_corpus",
        "unknown_target_id",
        "global_absence_or_novelty_overclaim",
        "missing_paper_ids",
        "invalid_paper_id",
        "unknown_paper_id",
        "paper_not_in_target",
        "unsupported_or_conflicting_with_cited_evidence",
        "invalid_item",
    } <= set(reasons)
    assert reasons.count("global_absence_or_novelty_overclaim") == 2

    contra = next(a for a in accepted if a.target_type == "contradiction")
    assert contra.target_id == contradiction.id
    assert contra.paper_ids == ["openalex:T1", "openalex:T2"]
    assert contra.origin == "ai_assisted_interpretation"
    assert contra.ai_assisted is True
    assert contra.disclaimer
    assert {"access", "evidence", "coverage", "full"} <= set(contra.matched_terms)

    gap_interp = next(a for a in accepted if a.target_type == "validated_gap")
    assert gap_interp.target_id == validated_gap.id
    assert gap_interp.paper_ids == ["openalex:T1", "openalex:T2"]
    assert {"english", "language", "evaluated"} <= set(gap_interp.matched_terms)

    bad_payload_accepted, bad_payload_rejected = validate_ai_cross_paper_interpretations(
        {"cross_paper_interpretations": "not a list"},
        papers_by_id,
        cross_paper,
    )
    assert bad_payload_accepted == []
    assert [r.reason for r in bad_payload_rejected] == [
        "invalid_cross_paper_interpretations_type"
    ]


# ------------------------------------------------------------------ service integration


def _integration_papers():
    return [
        _paper(
            "openalex:CP1",
            "Full-Text Access and Evidence Coverage",
            abstract=(
                "This study examines full-text access in literature reviews. "
                "Full-text access improves evidence coverage in literature reviews. "
                "A limitation of this study is that only English-language papers were evaluated. "
                "We conducted a survey of university students in the United States."
            ),
            doi="10.1000/cp1",
            year=2021,
            source="OpenAlex",
            providers=["openalex"],
            topics=["Evidence synthesis", "Full-text access"],
        ),
        _paper(
            "openalex:CP2",
            "Restricted Access and Evidence Coverage",
            abstract=(
                "This study examines full-text access in literature reviews. "
                "Full-text access does not improve evidence coverage in literature reviews. "
                "A limitation of this study is that only English-language papers were evaluated in the analysis. "
                "We conducted interviews in rural clinics."
            ),
            doi="10.1000/cp2",
            year=2024,
            source="OpenAlex",
            providers=["openalex"],
            topics=["Evidence synthesis", "Full-text access"],
        ),
        _paper(
            "openalex:CP3",
            "Enhancing Evidence Coverage",
            abstract=(
                "This study examines full-text access in literature reviews. "
                "Full-text access enhances evidence coverage in literature reviews. "
                "A limitation of this study is that only English-language papers were evaluated. "
                "We ran an experiment in urban schools."
            ),
            doi="10.1000/cp3",
            year=2022,
            source="OpenAlex",
            providers=["openalex"],
            topics=["Evidence synthesis", "Full-text access"],
        ),
        _paper(
            "openalex:CP4",
            "Metadata Only Record on Retrieval",
            abstract=None,
            doi="10.1000/cp4",
            year=2023,
            source="OpenAlex",
            providers=["openalex"],
            topics=[],
        ),
        _paper(
            "openalex:CP5",
            "Single Journal Limitation Study",
            abstract=(
                "This study examines full-text access in literature reviews. "
                "A limitation of this study is that the sample was restricted to a single journal issue."
            ),
            doi="10.1000/cp5",
            year=2020,
            source="OpenAlex",
            providers=["openalex"],
            topics=["Evidence synthesis"],
        ),
    ]


_FIELD_KEYS = (
    "objectives",
    "research_questions",
    "methodology",
    "datasets_samples",
    "context_geography",
    "findings_conclusions",
    "author_limitations",
    "future_directions",
)


def _analysis_projection(result) -> dict:
    """Compare analysis content while ignoring run-specific timestamps and evidence IDs."""
    evidence_key = lambda e: (
        e["paper_id"],
        e["section"],
        e["access_level"],
        e["excerpt"],
        e.get("canonical_url"),
        e.get("doi"),
    )
    return {
        "comparisons": [
            (
                c["paper_id"],
                c["title"],
                c["year"],
                c["access_level"],
                tuple(c["unknown_fields"]),
                tuple(
                    (
                        key,
                        c[key]["value"],
                        c[key]["status"],
                        c[key]["basis"],
                        tuple(evidence_key(e) for e in c[key]["evidence"]),
                    )
                    for key in _FIELD_KEYS
                ),
            )
            for c in result["paper_comparisons"]
        ],
        "contradictions": [
            (
                c["claim"],
                tuple(c["paper_ids"]),
                tuple(c["matched_terms"]),
                c["finding_a"],
                c["finding_b"],
                c["confidence"],
                tuple(c["methodological_differences"]),
                tuple(c["contextual_differences"]),
                c["explanation"],
                tuple(evidence_key(e) for e in c["supporting_excerpts"]),
                tuple(evidence_key(e) for e in c["opposing_excerpts"]),
            )
            for c in result["contradictions"]
        ],
        "rejected": [
            (tuple(r["paper_ids"]), r["reason"], r["detail"], r["excerpt_a"], r["excerpt_b"])
            for r in result["rejected_contradiction_candidates"]
        ],
        "validated_gaps": [
            (
                g["gap_id"],
                g["title"],
                g["label"],
                g["explanation"],
                g["evidence_strength"],
                g["research_opportunity"],
                g["why_it_matters"],
                tuple(g["linked_question_ids"]),
                tuple(evidence_key(e) for e in g["supporting_excerpts"]),
                g["methodological_context"],
                tuple(g["methods_observed"]),
                tuple(g["contexts_observed"]),
                g["validation"]["validation_status"],
                g["validation"]["validated"],
                tuple(c["key"] for c in g["validation"]["criteria"] if c["passed"]),
            )
            for g in result["validated_gaps"]
        ],
        "gaps": [
            (
                g["id"],
                g["title"],
                g["description"],
                g["kind"],
                g["ai_assisted"],
                tuple(g["paper_ids"]),
                tuple(evidence_key(e) for e in g["evidence"]),
            )
            for g in result["gaps"]
        ],
        "questions": [
            (q["id"], q["question"], q["gap_id"], q["ai_assisted"], tuple(q["paper_ids"]))
            for q in result["questions"]
        ],
    }


def _integration_service(ai: _FakeAI, papers) -> GapExplorerService:
    retrieval = ResearchSearchService()
    retrieval.providers = {"openalex": _StaticProvider("openalex", papers)}
    return GapExplorerService(
        retrieval_service=retrieval,
        full_text_service=_FakeFullText(),
        ai_synthesizer=ai,
    )


def test_service_wires_cross_paper_analysis_and_validates_ai_interpretations() -> None:
    papers = _integration_papers()
    request = GapAnalysisRequest(
        topic="full-text access evidence coverage",
        max_papers=10,
        use_ai=False,
    )
    baseline_service = _integration_service(_FakeAI(available=False), papers)
    baseline = asyncio.run(baseline_service.start_analysis("user-cross", request))

    assert baseline["status"] == "completed"
    assert baseline["cross_paper_summary"]["papers_compared"] == 5
    assert baseline["cross_paper_summary"]["contradiction_count"] >= 1
    assert baseline["cross_paper_summary"]["rejected_wording_only_count"] >= 1
    assert baseline["cross_paper_summary"]["validated_gap_count"] == 1
    assert baseline["cross_paper_summary"]["scope"] == "observed_retrieved_corpus_only"
    assert "no claim is made" in baseline["cross_paper_method_note"].lower()
    assert "not treated as evidence of absence" in baseline["cross_paper_note"].lower()
    assert len(baseline["paper_comparisons"]) == 5

    metadata_only = next(
        c for c in baseline["paper_comparisons"] if c["paper_id"] == "openalex:CP4"
    )
    assert metadata_only["access_level"] == "metadata"
    assert metadata_only["objectives"]["value"] == "Unknown"
    assert metadata_only["methodology"]["value"] == "Unknown"
    assert metadata_only["findings_conclusions"]["value"] == "Unknown"
    assert "objectives" in metadata_only["unknown_fields"]
    assert metadata_only["objectives"]["evidence"] == []

    comparison = next(
        c for c in baseline["paper_comparisons"] if c["paper_id"] == "openalex:CP1"
    )
    assert comparison["objectives"]["value"].startswith("This study examines full-text")
    assert comparison["author_limitations"]["value"].startswith("A limitation")
    assert comparison["methodology"]["value"]
    assert comparison["context_geography"]["value"] == "United States"

    contradictions = baseline["contradictions"]
    assert contradictions
    contra = next(
        item
        for item in contradictions
        if set(item["paper_ids"]) == {"openalex:CP1", "openalex:CP2"}
    )
    assert "not proof" in contra["disclaimer"].lower()
    assert contra["methodological_differences"]
    assert contra["contextual_differences"]
    assert "improves evidence coverage" in contra["finding_a"]
    assert "does not improve evidence coverage" in contra["finding_b"]
    assert contra["supporting_excerpts"][0]["paper_id"] == "openalex:CP1"
    assert contra["opposing_excerpts"][0]["paper_id"] == "openalex:CP2"
    assert contra["supporting_excerpts"][0]["canonical_url"]
    rejected = baseline["rejected_contradiction_candidates"]
    wording = [r for r in rejected if r["reason"] == "wording_only_same_stance"]
    assert wording
    assert {"openalex:CP1", "openalex:CP3"} in [set(r["paper_ids"]) for r in wording]

    validated_gaps = baseline["validated_gaps"]
    assert len(validated_gaps) == 1
    gap = validated_gaps[0]
    assert gap["label"] == GAP_LABEL
    assert gap["title"].startswith("Author-reported limitation:")
    assert gap["validation"]["validated"] is True
    assert gap["validation"]["validation_status"] == "validated_in_corpus"
    assert gap["validation"]["independent_paper_count"] == 3
    assert gap["validation"]["year_span"] == "2021-2024"
    assert gap["supporting_excerpts"]
    assert gap["research_opportunity"]
    assert "not evidence" in gap["research_opportunity"]
    assert gap["why_it_matters"]
    assert "retrieved corpus" in gap["why_it_matters"]
    assert gap["linked_questions"]
    question_ids = [q["id"] for q in gap["linked_questions"]]
    assert gap["linked_question_ids"] == question_ids
    assert all(q["gap_id"] == gap["gap_id"] for q in gap["linked_questions"])
    assert gap["linked_questions"][0]["question"].endswith("?")
    assert all(
        item["gap_id"] != gap["gap_id"]
        or item["id"] in question_ids
        for item in baseline["questions"]
    )
    weak = [
        v
        for v in baseline["gap_validations"]
        if v["validation_status"] != "validated_in_corpus"
    ]
    assert weak
    assert all(v["validated"] is False for v in weak)
    assert "not proof" in gap["disclaimer"].lower()
    assert baseline["ai"]["status"] == "not_requested"
    assert baseline["ai_cross_paper_interpretations"] == []

    # Optional AI interpretations are checked against the deterministic findings.
    ai_payload = {
        "theme_interpretations": [],
        "future_work_interpretations": [],
        "gap_suggestions": [],
        "research_questions": [],
        "cross_paper_interpretations": [
            {
                "target_type": "contradiction",
                "target_id": contra["id"],
                "interpretation": (
                    "The retrieved papers report opposing findings on full-text access "
                    "and evidence coverage, possibly reflecting their different methods."
                ),
                "paper_ids": ["openalex:CP1", "openalex:CP2"],
            },
            {
                "target_type": "validated_gap",
                "target_id": gap["id"],
                "interpretation": (
                    "English-language paper limitations were evaluated across the "
                    "retrieved papers and support a corpus-scoped research opportunity."
                ),
                "paper_ids": ["openalex:CP1", "openalex:CP2"],
            },
            {
                "target_type": "validated_gap",
                "target_id": weak[0]["gap_id"],
                "interpretation": "The sample was restricted to a single journal issue.",
                "paper_ids": ["openalex:CP5"],
            },
            {
                "target_type": "contradiction",
                "target_id": contra["id"],
                "interpretation": (
                    "The retrieved papers prove a contradiction about full-text access "
                    "and evidence coverage."
                ),
                "paper_ids": ["openalex:CP1", "openalex:CP2"],
            },
            {
                "target_type": "contradiction",
                "target_id": contra["id"],
                "interpretation": "Quantum photosynthesis folding crystallography.",
                "paper_ids": ["openalex:CP1", "openalex:CP2"],
            },
        ],
    }
    fake_ai = _FakeAI(available=True, response=json.dumps(ai_payload))
    service = _integration_service(fake_ai, papers)
    result = asyncio.run(
        service.start_analysis(
            "user-cross",
            GapAnalysisRequest(
                topic="full-text access evidence coverage",
                max_papers=10,
                use_ai=True,
            ),
        )
    )

    sent = fake_ai.payloads[0]
    assert [c["target_id"] for c in sent["cross_paper_contradictions"]] == [
        c["id"] for c in contradictions
    ]
    assert [g["target_id"] for g in sent["cross_paper_validated_gaps"]] == [
        g["id"] for g in validated_gaps
    ]

    assert result["ai"]["status"] == "used"
    assert result["ai"]["used"] is True
    assert result["ai"]["cross_paper_interpretation_count"] == 2
    assert result["ai"]["suggestion_count"] == 0
    assert result["ai"]["question_count"] == 0
    rejected_reasons = {r["reason"] for r in result["ai"]["rejected_claims"]}
    assert {
        "gap_not_validated_in_corpus",
        "global_absence_or_novelty_overclaim",
        "unsupported_or_conflicting_with_cited_evidence",
    } <= rejected_reasons

    interpretations = result["ai_cross_paper_interpretations"]
    assert len(interpretations) == 2
    assert {i["target_type"] for i in interpretations} == {
        "contradiction",
        "validated_gap",
    }
    assert all(i["ai_assisted"] is True for i in interpretations)
    assert all(i["origin"] == "ai_assisted_interpretation" for i in interpretations)
    assert all(i["disclaimer"] for i in interpretations)

    # Deterministic comparison, contradiction and validated-gap outputs are stable
    # whether or not the optional AI runs.
    assert _analysis_projection(result) == _analysis_projection(baseline)

    # Public output never exposes AI cross-paper interpretation artifacts.
    public_service = _integration_service(
        _FakeAI(available=True, response=json.dumps(ai_payload)), papers
    )
    public = asyncio.run(
        public_service.run_public_analysis(
            GapAnalysisRequest(
                topic="full-text access evidence coverage",
                max_papers=10,
                use_ai=False,
            )
        )
    )
    assert public["ai_cross_paper_interpretations"] == []
    assert public["ai"]["used"] is False
    assert _analysis_projection(public)["validated_gaps"] == _analysis_projection(baseline)[
        "validated_gaps"
    ]
