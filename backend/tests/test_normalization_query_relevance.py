from __future__ import annotations

import pytest

from app.schemas.literature import ResearchInput
from app.services.normalization import (
    clean_text,
    normalize_arxiv_id,
    normalize_doi,
    normalize_orcid,
    parse_year,
    strip_markup,
)
from app.services.query_expansion import expand_query, parse_keywords, salient_tokens
from app.services.relevance import normalize_for_match, score_relevance


@pytest.mark.parametrize(("topic", "focused"), [
    ("Comment les arbres urbains réduisent-ils la chaleur ?", {"urban trees", "heat exposure"}),
    ("Rendimiento de grano de maíz bajo déficit hídrico", {"grain yield", "maize", "water deficit"}),
])
def test_multilingual_focused_query_preserves_topic_concepts(topic, focused):
    plan = expand_query(ResearchInput(topic=topic))
    assert plan.original_topic == topic
    query = next(query.text for query in plan.queries if query.source == "focused_topic")
    assert all(phrase in query for phrase in focused)
    assert not {"la", "de", "bajo", "comment"}.intersection(query.split())


# --- normalization ---------------------------------------------------------


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("10.1038/NATURE12373", "10.1038/nature12373"),
        ("https://doi.org/10.1038/nature12373", "10.1038/nature12373"),
        ("doi: 10.1038/nature12373.", "10.1038/nature12373"),
        ("http://dx.doi.org/10.1038/nature12373/", "10.1038/nature12373"),
        ("not-a-doi", None),
        ("", None),
        (None, None),
    ],
)
def test_normalize_doi(raw: str | None, expected: str | None) -> None:
    assert normalize_doi(raw) == expected


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("http://arxiv.org/abs/2401.01234v2", "2401.01234"),
        ("https://arxiv.org/pdf/2503.07673v1.pdf", "2503.07673"),
        ("arXiv:1304.1068v3", "1304.1068"),
        ("hep-th/9901001v2", "hep-th/9901001"),
        ("10.1038/nature12373", None),
    ],
)
def test_normalize_arxiv_id(raw: str | None, expected: str | None) -> None:
    assert normalize_arxiv_id(raw) == expected


def test_normalize_orcid_year_text_and_markup() -> None:
    assert normalize_orcid("https://orcid.org/0000-0002-1825-0097") == "0000-0002-1825-0097"
    assert normalize_orcid("not-an-orcid") is None
    assert parse_year("Published 2024-02-10") == 2024
    assert parse_year(1999) == 1999
    assert parse_year(True) is None
    assert parse_year(None) is None
    assert clean_text("  a\n b\t c  ") == "a b c"
    assert clean_text("   ") is None
    assert strip_markup("<jats:p>Hello &amp; <b>world</b></jats:p>") == "Hello & world"
    assert strip_markup(None) is None


# --- deterministic query expansion -----------------------------------------


def test_query_expansion_preserves_original_and_is_deterministic() -> None:
    research_input = ResearchInput(
        topic="Artificial intelligence in healthcare",
        domain="India",
        objective="Understand adoption barriers",
        keywords="diagnosis, telemedicine",
        context="rural clinics",
    )
    first = expand_query(research_input)
    second = expand_query(research_input)

    assert first.queries[0].text == "Artificial intelligence in healthcare"
    assert first.original_topic == research_input.topic
    assert [q.text for q in first.queries] == [q.text for q in second.queries]
    assert [q.source for q in first.queries] == [q.source for q in second.queries]
    assert len(first.queries) <= 6
    assert len({q.text.lower() for q in first.queries}) == len(first.queries)
    assert any(q.source == "topic_keywords_domain" for q in first.queries)
    assert all(q.reason for q in first.queries)
    assert "artificial intelligence" in {c.term for c in first.concepts}
    assert "healthcare" in {c.term for c in first.concepts}
    assert "diagnosis" in first.keywords
    assert first.synonyms.get("diagnosis")


def test_query_expansion_with_only_topic_does_not_invent_queries() -> None:
    plan = expand_query(ResearchInput(topic="Quantum computing"))
    assert [q.text for q in plan.queries] == ["Quantum computing"] or [
        q.text for q in plan.queries
    ][0] == "Quantum computing"
    assert all("budget" not in q.text.lower() for q in plan.queries)
    assert plan.queries[0].source == "topic"


def test_keyword_and_token_helpers() -> None:
    assert parse_keywords("a, b; c|d\ne") == ["a", "b", "c", "d", "e"]
    assert parse_keywords("") == []
    assert salient_tokens("Understanding the role of AI in healthcare") == [
        "ai",
        "healthcare",
    ]


# --- explainable relevance --------------------------------------------------


def _score(**overrides):
    plan = expand_query(
        ResearchInput(
            topic="Artificial intelligence in healthcare",
            domain="India",
            keywords="diagnosis",
        )
    )
    fields = dict(
        title="Artificial intelligence in healthcare in India",
        abstract="We evaluate AI diagnosis in Indian hospitals.",
        keywords=["Artificial intelligence", "Healthcare"],
        concepts=["Artificial Intelligence"],
        venue="Journal of Health Informatics",
        retrieval_queries=["Artificial intelligence in healthcare India"],
    )
    fields.update(overrides)
    return score_relevance(plan, **fields)


def test_relevance_categories_and_explanations() -> None:
    high = _score()
    assert high.category == "highly_relevant"
    assert high.label == "Highly Relevant"
    assert high.score >= 55
    assert "artificial intelligence" in high.matched_concepts
    assert high.matched_keywords == ["diagnosis"]
    assert high.retrieval_queries == ["Artificial intelligence in healthcare India"]
    assert "Citations and publication recency were not used" in high.explanation
    # Title covers 3+3+2 of 11 total concept weight: AI (3), healthcare (3),
    # India (domain weight 2), diagnosis (keyword weight 3).
    assert high.breakdown.title_coverage == pytest.approx(8 / 11, rel=1e-2)
    assert "Matched concepts:" in high.explanation

    unrelated = _score(
        title="Medieval pottery in the Aegean",
        abstract="Ceramic styles and trade routes.",
        keywords=[],
        concepts=[],
        venue="Archaeology",
    )
    assert unrelated.category == "weakly_relevant"
    assert unrelated.score < 16
    assert "No abstract was available" not in unrelated.explanation

    no_abstract = _score(abstract=None)
    assert "No abstract was available for scoring." in no_abstract.explanation
    assert no_abstract.breakdown.abstract_coverage == 0.0


def test_metrics_and_recency_fields_are_not_accepted_by_relevance() -> None:
    with pytest.raises(TypeError):
        score_relevance(  # type: ignore[call-arg]
            expand_query(ResearchInput(topic="AI in healthcare")),
            title="AI in healthcare",
            abstract=None,
            keywords=[],
            concepts=[],
            venue=None,
            retrieval_queries=[],
            cited_by_count=999999,
        )


def test_normalize_for_match() -> None:
    assert normalize_for_match("  Artificial-Intelligence:  Healthcare! ") == (
        "artificial intelligence healthcare"
    )
    assert normalize_for_match(None) == ""


def test_topic_gate_keeps_broader_records_out_of_the_primary_results() -> None:
    plan = expand_query(ResearchInput(topic="How do urban trees reduce heat exposure?"))

    def score(title, abstract, keywords=()):
        return score_relevance(plan, title=title, abstract=abstract, keywords=list(keywords),
                               concepts=[], venue="Urban Forestry and Heat Exposure", retrieval_queries=[])

    assert score("Urban tree canopy and heat exposure", "An outdoor study of heat exposure under street trees.").topic_match
    missing_outcome = score("Urban tree canopy mapping", "A study of tree planting and green space.")
    assert not missing_outcome.topic_match
    assert "heat exposure" in missing_outcome.missing_topic_terms
    assert not score("Mapping travel behavior", "A study of transit schedules.", ("urban trees", "heat exposure")).topic_match


def test_query_variant_keeps_the_other_topic_terms() -> None:
    plan = expand_query(ResearchInput(topic="How does crop yield prediction work?"))
    assert plan.queries[0].text == "How does crop yield prediction work?"
    assert any(query.source == "focused_topic" for query in plan.queries)
    alternate = next(query.text.lower() for query in plan.queries if query.source == "synonym_expansion")
    assert "prediction" in alternate or "crop yield" in alternate
    assert "crop yield prediction" not in alternate


def test_small_language_model_topic_requires_both_model_family_and_device_setting() -> None:
    plan = expand_query(ResearchInput(topic=(
        "Small Language Models (SLMs): Evaluating the performance and efficiency "
        "of lightweight AI models on resource-constrained devices."
    )))
    compact = next(query.text for query in plan.queries if query.source == "focused_topic")
    assert "small language models" in compact and "edge devices" in compact

    def score(title: str, abstract: str | None = None):
        return score_relevance(plan, title=title, abstract=abstract, keywords=[],
                               concepts=[], venue=None, retrieval_queries=[])

    assert score("Benchmarking compact language models on edge devices").topic_match
    assert not score("Evaluating small language models for summarization").topic_match
    assert not score("Towards comprehensive benchmarking of medical vision language models",
                     "We measure the performance and efficiency of lightweight AI models on mobile devices.").topic_match
    on_device = "We measure energy and latency for small language models on edge devices."
    direct = score("Latency of small language models on edge devices", on_device)
    background = score("Inference frameworks on edge devices", on_device)
    assert background.topic_match
    assert direct.score > background.score


def test_unfamiliar_question_keeps_explicit_constraints_and_flags_short_ambiguous_topics():
    question = "Can indoor oyster mushroom growers reduce condensation among part-time workers in Manitoba using hygrometers?"
    intent = expand_query(ResearchInput(topic=question))
    assert intent.queries[0].text == question
    facts = {(facet.role, facet.text) for facet in intent.facets}
    assert {("population", "part-time workers"), ("setting", "Manitoba"), ("method", "hygrometers")} <= facts
    short = expand_query(ResearchInput(topic="Mica"))
    assert short.queries[0].text == "Mica"
    assert short.interpretation_notes


@pytest.mark.parametrize(("topic", "expected", "ambiguous"), [
    ("How does seasonal road salting affect freshwater mussel recruitment in southern Ontario from 2014 to 2021?",
     {("exposure", "seasonal road salting"), ("outcome", "freshwater mussel recruitment"),
      ("setting", "southern Ontario"), ("period", "from 2014 to 2021")}, False),
    ("Compare hemp-lime insulation with sheep-wool batts in coastal homes",
     {("subject", "hemp-lime insulation"), ("comparator", "sheep-wool batts")}, False),
    ("Effects of compressed workweeks on staff turnover among part-time nurses in Bristol",
     {("exposure", "compressed workweeks"), ("outcome", "staff turnover"),
      ("population", "part-time nurses"), ("setting", "Bristol")}, False),
    ("Estimating cave cricket abundance using acoustic surveys and thermal imaging across limestone caverns",
     {("method", "acoustic surveys and thermal imaging"), ("setting", "limestone caverns")}, False),
    ("Oral history interviews among retired dockworkers in Glasgow and among ferry operators in Belfast",
     {("population", "retired dockworkers"), ("population", "ferry operators"),
      ("setting", "Glasgow"), ("setting", "Belfast")}, False),
    ("Open data on ceramic kiln temperatures in rural workshops", {("data", "ceramic kiln temperatures")}, False),
    ("Groundwater chemistry after 2016 in the Upper Awash Basin",
     {("period", "after 2016"), ("setting", "the Upper Awash Basin")}, False),
    ("Pyrite", set(), True),
    ("Gloss loss or cracking in alkyd coatings", set(), True),
    ("Plankton migration excluding artificial light treatments", {("exclusion", "artificial light treatments")}, False),
    ("Hand hygiene among nurses with eczema in Melbourne", {("population", "nurses with eczema")}, False),
])
def test_topic_intent_preserves_explicit_facets_without_inventing_a_discipline(topic, expected, ambiguous):
    plan = expand_query(ResearchInput(topic=topic))
    assert plan.original_topic == plan.queries[0].text == topic
    stated = {(facet.role, facet.text) for facet in plan.facets if facet.origin == "topic"}
    assert expected <= stated
    assert all(text in topic for _, text in stated)
    assert all(facet.role != "discipline" for facet in plan.facets)
    assert bool(plan.interpretation_notes) is ambiguous
    assert len(plan.facets) == len({(f.role, f.text.casefold()) for f in plan.facets})


def test_topic_intent_keeps_user_context_and_original_spacing_distinct():
    text = "Lichen diversity\n  in Oslo"
    context = "Recorded after road resurfacing. " * 8 + "Survey only protected hedgerows."
    plan = expand_query(ResearchInput(topic=text, domain="Urban ecology", objective="Estimate diversity", context=context))
    assert plan.original_topic == plan.queries[0].text == text
    assert ("context", context) in {(facet.role, facet.text) for facet in plan.facets if facet.origin == "user_context"}
    assert ("setting", "Oslo") in {(facet.role, facet.text) for facet in plan.facets if facet.origin == "topic"}
