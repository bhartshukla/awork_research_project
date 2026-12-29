from app.schemas.methodology import MethodologyRequest, SampleSizeRequest
from app.services.methodology.service import get_engine


def test_recommend_methodologies():
    engine = get_engine()
    response = engine.build(
        question_id="q1",
        question_text="How does the small rural sample affect AI outcomes in students?",
        gap_id="g1",
        gap_title="Limited rural sample sizes",
        gap_kind="limitation",
        gap_terms=["rural", "sample", "AI"],
        domain="education",
        population="students",
        variables=["AI outcomes", "sample size"],
        paper_ids=["p1"],
        evidence_excerpts=["A limitation is that the sample was small and rural."],
        researcher_constraints=None,
    )
    assert len(response.methodologies) == 3
    names = [m.name for m in response.methodologies]
    assert "Qualitative research" in names
    assert "Quantitative research" in names
    assert "Mixed-methods research" in names
    assert len(response.study_designs) >= 1
    assert len(response.sampling_strategies) >= 1
    assert len(response.data_collection_methods) >= 1
    assert len(response.data_analysis_methods) >= 1
    assert len(response.ethics_checklist) >= 1
    assert response.protocol.research_question == response.question_text
    assert response.protocol.disclaimer


def test_missing_metadata_unknown():
    engine = get_engine()
    response = engine.build(
        question_id="q2",
        question_text="How can this be addressed?",
        gap_id=None,
        gap_title=None,
        gap_kind="limitation",
        gap_terms=[],
        domain="",
        population="",
        variables=[],
        paper_ids=[],
        evidence_excerpts=[],
        researcher_constraints=None,
    )
    assert response.methodologies[0].fit  # non-empty
    assert response.protocol.population_setting == "Unknown"


def test_sample_size_quantitative_missing_inputs():
    engine = get_engine()
    response = engine.compute_sample_size(SampleSizeRequest(study_type="quantitative"))
    assert response.sample_size is None
    assert "effect_size" in response.missing_inputs
    assert "alpha" in response.missing_inputs
    assert "power" in response.missing_inputs


def test_sample_size_quantitative_valid():
    engine = get_engine()
    response = engine.compute_sample_size(
        SampleSizeRequest(study_type="quantitative", effect_size=0.5, alpha=0.05, power=0.8)
    )
    assert response.sample_size is not None and response.sample_size > 0
    assert "Cohen" in response.formula


def test_sample_size_qualitative():
    engine = get_engine()
    response = engine.compute_sample_size(
        SampleSizeRequest(study_type="qualitative", saturation_target=12)
    )
    assert response.sample_size == 12
    assert response.study_type == "qualitative"


def test_ethics_checklist_pending():
    engine = get_engine()
    response = engine.build(
        question_id="q3",
        question_text="A question",
        gap_id="g1",
        gap_title="gap",
        gap_kind="limitation",
        gap_terms=[],
        domain="",
        population="",
        variables=[],
        paper_ids=[],
        evidence_excerpts=[],
        researcher_constraints=None,
    )
    assert all(item.status == "pending" for item in response.ethics_checklist)
    assert any("Informed consent" in item.item for item in response.ethics_checklist)


def test_protocol_has_evidence_references():
    engine = get_engine()
    response = engine.build(
        question_id="q4",
        question_text="A question",
        gap_id="g1",
        gap_title="gap",
        gap_kind="limitation",
        gap_terms=[],
        domain="",
        population="",
        variables=[],
        paper_ids=["p1"],
        evidence_excerpts=["An excerpt with sufficient length for reference."],
        researcher_constraints=None,
    )
    assert len(response.protocol.evidence_references) > 0
    assert "AI suggestion" not in response.protocol.disclaimer
