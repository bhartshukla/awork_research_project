import asyncio

from app.schemas.gap_explorer import (
    COVERAGE_ANALYSIS_NOTE,
    CreateReportRequest,
    GapAnalysisRequest,
    GapPaperRecord,
    SaveFindingsRequest,
)
from app.services.gap_explorer.mining import analyze_coverage
from app.services.gap_explorer.service import GapExplorerService
from app.services.research.service import ResearchSearchService

from test_gap_explorer import (
    _FakeAI,
    _FakeFullText,
    _StaticProvider,
    _full_text_result,
    _paper,
    _service_with_evidence,
)


def _record(
    pid: str,
    title: str,
    *,
    abstract: str | None = None,
    topics: list[str] | None = None,
    year: int | None = 2024,
) -> GapPaperRecord:
    return GapPaperRecord(
        id=pid,
        title=title,
        abstract=abstract,
        publication_year=year,
        source="OpenAlex",
        topics=topics or [],
        providers=["openalex"],
        retrieved_at="2026-12-21T00:00:00+00:00",
        abstract_available=bool(abstract),
    )


def test_analyze_coverage_extracts_methods_datasets_populations_trends_and_facets() -> None:
    papers = [
        _record(
            "p1",
            "Deep learning for clinical diagnosis",
            abstract=(
                "We use machine learning in a controlled trial on the SQuAD dataset "
                "with patients from two hospitals."
            ),
            topics=["Machine Learning", "Healthcare"],
            year=2023,
        ),
        _record(
            "p2",
            "Survey of student learning",
            abstract="A survey questionnaire of students measures self-reported study habits.",
            topics=["Education"],
            year=2024,
        ),
        _record(
            "p3",
            "Qualitative interviews with teachers",
            abstract=(
                "We conducted interviews and thematic analysis with teachers in rural schools."
            ),
            topics=["Education"],
            year=2024,
        ),
        _record(
            "p4",
            "Evaluation of language representations",
            abstract="We report benchmark accuracy across tasks.",
            topics=["Machine Learning"],
            year=2024,
        ),
    ]
    full_texts = {
        "p4": (
            "We evaluate on the GLUE benchmark and use ImageNet dataset samples. "
            "A regression analysis is reported for older adults."
        )
    }

    analysis = analyze_coverage(papers, full_texts)

    assert analysis.scope == "observed_retrieved_corpus_only"
    assert analysis.corpus_size == 4
    assert analysis.note == COVERAGE_ANALYSIS_NOTE
    assert "not proof that research is absent" in analysis.note
    assert "not evidence of absence" in analysis.method_note or "No missing record" in analysis.method_note

    # Topics are corpus-scoped with paper-level references.
    topic_labels = {facet.label: facet for facet in analysis.topics}
    assert "Machine Learning" in topic_labels
    assert topic_labels["Machine Learning"].paper_count == 2
    assert set(topic_labels["Machine Learning"].paper_ids) == {"p1", "p4"}

    # Methods combine title/abstract/full-text cues and retain paper IDs.
    methods = {facet.label: facet for facet in analysis.methods}
    assert "Machine learning & AI methods" in methods
    assert set(methods["Machine learning & AI methods"].paper_ids) == {"p1"}
    assert "Experiments & benchmarking" in methods
    assert set(methods["Experiments & benchmarking"].paper_ids) == {"p1", "p4"}
    assert "Surveys & questionnaires" in methods
    assert methods["Surveys & questionnaires"].paper_ids == ["p2"]
    assert "Qualitative methods & interviews" in methods
    assert methods["Qualitative methods & interviews"].paper_ids == ["p3"]
    assert "Statistical analysis" in methods
    assert methods["Statistical analysis"].paper_ids == ["p4"]
    assert methods["Statistical analysis"].basis == "full_text"

    # Explicitly named datasets are detected from abstracts and full text.
    datasets = {facet.label: facet for facet in analysis.datasets}
    assert datasets["SQuAD"].paper_ids == ["p1"]
    assert datasets["GLUE"].paper_ids == ["p4"]
    assert datasets["ImageNet"].paper_ids == ["p4"]

    # Populations are detected deterministically.
    populations = {facet.label: facet for facet in analysis.populations}
    assert populations["Patients & clinical populations"].paper_ids == ["p1"]
    assert populations["Students & learners"].paper_ids == ["p2"]
    assert populations["Educators & teachers"].paper_ids == ["p3"]
    assert populations["Older adults"].paper_ids == ["p4"]

    # Publication-year distribution and corpus-scoped trend note.
    trends = {item.year: item.paper_count for item in analysis.publication_trends}
    assert trends == {2023: 1, 2024: 3}
    assert "retrieved corpus" in analysis.publication_trend_note
    assert "not global publication trends" in analysis.publication_trend_note

    # Under-represented / undetected facets are explicitly corpus-scoped.
    assert analysis.underrepresented_areas
    for facet in analysis.underrepresented_areas:
        assert facet.facet_type == "underrepresented"
        assert "wider literature" in facet.explanation
        assert facet.label


def test_analyze_coverage_handles_empty_corpus_without_claims() -> None:
    analysis = analyze_coverage([], {})
    assert analysis.corpus_size == 0
    assert analysis.topics == []
    assert analysis.methods == []
    assert analysis.datasets == []
    assert analysis.populations == []
    assert analysis.publication_trends == []
    assert analysis.underrepresented_areas == []
    assert "cannot be assessed" in analysis.publication_trend_note
    assert analysis.note == COVERAGE_ANALYSIS_NOTE


def test_service_persists_coverage_analysis_and_marks_full_text_cues() -> None:
    provider = _StaticProvider(
        "openalex",
        [
            _paper(
                "openalex:C1",
                "Deep learning review for clinical patients",
                abstract=(
                    "A limitation of this study is that only English papers were included. "
                    "Future research should test multilingual benchmarks."
                ),
                doi="10.1000/cov1",
                year=2024,
                topics=["Healthcare"],
                providers=["openalex"],
            )
        ],
    )
    retrieval = ResearchSearchService()
    retrieval.providers = {"openalex": provider}
    full_text = _FakeFullText(
        {
            "openalex:C1": _full_text_result(
                "Methods used a survey questionnaire of students on the SQuAD dataset.",
                {"methods": "Methods used a survey questionnaire of students on the SQuAD dataset."},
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
            "user-cov",
            GapAnalysisRequest(topic="coverage analysis", max_papers=3, use_ai=False),
        )
    )
    analysis = result["coverage_analysis"]
    assert analysis["corpus_size"] == 1
    method_labels = {facet["label"] for facet in analysis["methods"]}
    assert "Surveys & questionnaires" in method_labels
    assert any(facet["label"] == "SQuAD" for facet in analysis["datasets"])
    population_labels = {facet["label"] for facet in analysis["populations"]}
    assert "Students & learners" in population_labels
    assert analysis["publication_trends"] == [{"year": 2024, "paper_count": 1}]
    assert any(step["stage"] == "coverage_analyzed" for step in result["progress"]["timeline"])


def test_notes_and_report_include_coverage_analysis_section() -> None:
    service = _service_with_evidence()
    result = asyncio.run(
        service.start_analysis(
            "user-cov-report",
            GapAnalysisRequest(topic="evidence grounded literature analysis", max_papers=3, use_ai=False),
        )
    )
    analysis_id = result["id"]
    saved = asyncio.run(
        service.save_findings_to_notes(
            "user-cov-report", analysis_id, SaveFindingsRequest()
        )
    )
    assert "Observed Coverage Analysis (retrieved corpus only)" in saved["note"]["content"]
    assert "Under-represented within retrieved corpus" in saved["note"]["content"]
    report = asyncio.run(
        service.create_report_from_findings(
            "user-cov-report", analysis_id, CreateReportRequest()
        )
    )
    section_text = "\n".join(section["content"] for section in report["report"]["sections"])
    assert "Observed Coverage Analysis (retrieved corpus only)" in section_text
    assert "Publication-year distribution" in section_text
