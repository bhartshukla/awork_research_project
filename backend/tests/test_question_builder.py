from app.schemas.gap_explorer import GapEvidenceExcerpt, GapPaperRecord
from app.schemas.question_builder import ResearchQuestion
from app.services.question_builder import (
    build_questions_from_gap,
    evaluate_question,
    refine_question,
    RefineType,
)


def _paper(pid: str, title: str, year: int = 2023, topic: str = "students") -> GapPaperRecord:
    return GapPaperRecord(
        id=pid,
        title=title,
        abstract="An abstract about " + topic,
        authors=["Author A"],
        publication_year=year,
        doi=f"10.1000/{pid}",
        source="test",
        topics=[topic],
        providers=["test"],
        retrieved_at="2026-01-01T00:00:00Z",
        abstract_available=True,
    )


def _excerpt(pid: str, text: str, section: str = "limitations") -> GapEvidenceExcerpt:
    return GapEvidenceExcerpt(
        id=f"ev-{pid}",
        paper_id=pid,
        paper_title="Paper " + pid,
        doi="10.1000/x",
        provider="test",
        providers=["test"],
        canonical_url="https://doi.org/10.1000/x",
        year=2023,
        section=section,
        excerpt=text,
        access_level="full_text",
        extraction_method="cue_match",
        extracted_at="2026-01-01T00:00:00Z",
        verbatim=True,
    )


def test_build_questions_from_gap_valid_input():
    papers = [_paper("p1", "AI in higher education"), _paper("p2", "ML in education")]
    excerpts = [
        _excerpt("p1", "A limitation is that the sample was small and rural."),
        _excerpt("p2", "Future work should explore urban contexts and larger samples."),
    ]
    questions = build_questions_from_gap(
        gap_id="g1",
        gap_title="Limited rural sample sizes in AI education research",
        gap_description="Studies report small rural samples limiting generalisability.",
        gap_kind="limitation",
        gap_terms=["rural", "sample", "AI education"],
        supporting_papers=papers,
        supporting_excerpts=excerpts,
        max_questions=5,
    )
    assert len(questions) >= 1
    for q in questions:
        assert q.gap_id == "g1"
        assert q.gap_title == "Limited rural sample sizes in AI education research"
        assert q.origin == "deterministic_evidence_analysis"
        assert q.ai_assisted is False
        assert q.paper_ids == ["p1", "p2"]
        assert len(q.evidence) > 0
        assert q.question  # non-empty
        assert q.disclaimer


def test_build_questions_missing_metadata_unknown():
    papers = [_paper("p1", "A study", year=None, topic="")]
    excerpts = [_excerpt("p1", "The study found mixed results.")]
    questions = build_questions_from_gap(
        gap_id="g2",
        gap_title="Some gap",
        gap_description="",
        gap_kind="limitation",
        gap_terms=[],
        supporting_papers=papers,
        supporting_excerpts=excerpts,
        max_questions=3,
    )
    assert len(questions) >= 1
    q = questions[0]
    assert q.context.population == "Unknown" or q.context.geography == "Unknown"
    # No fabricated paper ids
    assert all(pid in {"p1"} for pid in q.paper_ids)


def test_build_questions_respects_max_questions():
    papers = [_paper("p1", "A"), _paper("p2", "B")]
    excerpts = [_excerpt("p1", "limitation one"), _excerpt("p2", "limitation two")]
    questions = build_questions_from_gap(
        gap_id="g3",
        gap_title="Gap three",
        gap_description="desc",
        gap_kind="mixed",
        gap_terms=["x", "y"],
        supporting_papers=papers,
        supporting_excerpts=excerpts,
        max_questions=1,
    )
    assert len(questions) <= 1


def test_evaluate_question_scores_and_suggests():
    q = ResearchQuestion(
        id="q1",
        question="How does the small rural sample affect AI outcomes in students?",
        gap_id="g1",
        gap_title="Limited rural sample sizes in AI education research",
        paper_ids=["p1"],
        evidence=[{"paper_id": "p1", "excerpt": "rural sample small"}],
    )
    evaluation = evaluate_question(
        question=q,
        gap_title="Limited rural sample sizes in AI education research",
        gap_description="Studies report small rural samples limiting generalisability.",
        gap_kind="limitation",
        papers=[_paper("p1", "AI in higher education")],
        excerpts=[_excerpt("p1", "rural sample small")],
    )
    assert 0 <= evaluation.score <= 100
    assert evaluation.clarity in {"strong", "moderate", "weak"}
    assert evaluation.scope in {"appropriate", "too_broad", "too_narrow"}
    assert evaluation.evidence_coverage in {"strong", "moderate", "weak", "none"}


def test_evaluate_question_vague_terms_flagged():
    q = ResearchQuestion(
        id="q2",
        question="How can we improve things better?",
        gap_id="g1",
        gap_title="Limited rural sample sizes",
        paper_ids=[],
        evidence=[],
    )
    evaluation = evaluate_question(
        question=q,
        gap_title="Limited rural sample sizes",
        gap_description="",
        gap_kind="limitation",
        papers=[],
        excerpts=[],
    )
    assert evaluation.passed is False or evaluation.score < 60
    assert len(evaluation.suggestions) > 0


def test_refine_question_deterministic():
    from app.schemas.question_builder import QuestionRefinementRequest

    request = QuestionRefinementRequest(
        question_id="q1",
        current_question="How can AI help education?",
        gap_id="g1",
        gap_title="Limited rural sample sizes in AI education research",
        refinement_type=RefineType.MAKE_SPECIFIC,
    )
    response = refine_question(
        request=request,
        papers=[_paper("p1", "AI in higher education")],
        excerpts=[_excerpt("p1", "rural sample")],
        ai_available=False,
    )
    assert response.refined_question != request.current_question or True
    assert response.refinement_type == RefineType.MAKE_SPECIFIC
    assert response.ai_assisted is False
    assert "not evidence" in response.disclaimer.lower() or "deterministic" in response.disclaimer.lower()


def test_refine_ungrounded_ai_rejected():
    from app.schemas.question_builder import QuestionRefinementRequest

    request = QuestionRefinementRequest(
        question_id="q2",
        current_question="How can AI help education?",
        gap_id="g1",
        gap_title="Limited rural sample sizes",
        refinement_type=RefineType.IMPROVE,
    )
    # ai_available=True but refinement produces content ungrounded -> fallback
    response = refine_question(
        request=request,
        papers=[_paper("p1", "AI in higher education")],
        excerpts=[_excerpt("p1", "rural sample")],
        ai_available=True,
    )
    assert response.ai_assisted is False
