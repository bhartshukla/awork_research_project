import asyncio
import json

from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.gap_explorer import (
    AI_GAP_SUGGESTION_LABEL,
    AI_SUGGESTION_LABEL,
    GAP_LABEL,
    GapEvidenceExcerpt,
    GapPaperRecord,
)
from app.schemas.paper import NormalizedPaper
from app.services.gap_explorer.mining import (
    build_deterministic_questions,
    build_gap_findings,
    validate_ai_suggestions,
)
from app.services.research.ranking import (
    RANKING_METHOD_HYBRID,
    RANKING_METHOD_LEXICAL,
    normalize_query,
    paper_has_query_support,
    rank_papers,
    rank_papers_with_method,
    relevance_score,
)
from app.services.research.service import ResearchSearchService


def paper(
    title: str,
    abstract: str = "",
    *,
    paper_id: str | None = None,
    topics: list[str] | None = None,
    **overrides,
) -> NormalizedPaper:
    data = {
        "id": paper_id or title.lower().replace(" ", "-")[:80],
        "title": title,
        "abstract": abstract,
        "topics": topics or [],
        "source": "TestProvider",
    }
    data.update(overrides)
    return NormalizedPaper(**data)


class _StaticProvider(AcademicProvider):
    def __init__(
        self,
        papers: list[NormalizedPaper],
        *,
        name: str = "fake",
        delay: float = 0.0,
        error: Exception | None = None,
        response=None,
    ) -> None:
        self.name = name
        self.papers = list(papers)
        self.delay = delay
        self.error = error
        self.response = response
        self.calls: list[tuple[str, SearchFilters]] = []

    async def search(self, query, filters=None):
        self.calls.append((query, filters or SearchFilters()))
        if self.delay:
            await asyncio.sleep(self.delay)
        if self.error is not None:
            raise self.error
        if self.response is not None:
            return self.response
        start = ((filters.page if filters else 1) - 1) * (filters.page_size if filters else 10)
        size = filters.page_size if filters else 10
        return self.papers[start : start + size]

    async def get_paper(self, identifier):
        return None


def test_query_normalization_folds_case_punctuation_unicode_and_stems() -> None:
    plain = normalize_query("Explainable AI in medical diagnosis")
    noisy = normalize_query("  EXPLAINABLE   ai, in MEDICAL diagnosis?! ")
    assert noisy.tokens == plain.tokens
    assert noisy.primary_concepts == frozenset({"explainable_ai"})
    assert noisy.context_concepts == frozenset({"healthcare", "diagnosis"})

    accented = normalize_query("Résumé Café")
    unaccented = normalize_query("resume cafe")
    assert accented.tokens == unaccented.tokens
    assert all(token.isascii() for token in accented.tokens)

    rag = normalize_query("Reducing hallucinations in Retrieval-Augmented Generation.")
    assert "retriev" in rag.tokens
    assert "hallucination" in rag.tokens
    assert rag.primary_concepts == frozenset(
        {"retrieval_augmented_generation", "hallucination"}
    )

    intent = normalize_query("Impact of climate change on Indian agriculture.")
    assert intent.intent == "impact"
    assert intent.primary_concepts == frozenset({"climate_change"})
    assert {"india", "agriculture"} <= intent.context_concepts


def test_terminology_matching_uses_specific_concepts_not_broad_component_words() -> None:
    query = "Why has India not developed a frontier AI model?"
    generic = paper("AI-Driven Business Models and Startup Growth in India")
    relevant = paper(
        "Barriers to Building Frontier AI Models in India",
        "Compute, data, talent and policy constraints facing Indian frontier model developers.",
    )

    assert paper_has_query_support(query, generic) is False
    assert paper_has_query_support(query, relevant) is True
    assert relevance_score(query, relevant) > relevance_score(query, generic)

    medical = paper("XAI for Clinical Diagnostics", "Interpretability of disease screening models.")
    assert paper_has_query_support("Explainable AI in medical diagnosis.", medical) is True
    rag_only = paper("Retrieval-Augmented Generation for Finance")
    assert paper_has_query_support(
        "Reducing hallucinations in Retrieval-Augmented Generation.", rag_only
    ) is False
    rag_factual = paper("RAG", "Retrieval-augmented generation reduces factual errors.")
    assert paper_has_query_support(
        "Reducing hallucinations in Retrieval-Augmented Generation.", rag_factual
    ) is True


def test_specific_paper_outranks_generic_component_overlap() -> None:
    query = "Why has India not developed a frontier AI model?"
    generic = paper("AI-Driven Business Models and Startup Growth in India")
    unrelated = paper("Crop Yield Prediction Using Remote Sensing")
    specific = paper(
        "Why India Lags in Frontier Large Language Model Development",
        "Barriers facing frontier AI models in India: compute, datasets and talent.",
    )
    ranked = rank_papers(query, [unrelated, generic, specific])
    assert ranked[0].id == specific.id
    assert ranked[-1].id == unrelated.id


def test_incomplete_metadata_paper_is_kept_and_citations_do_not_dominate() -> None:
    query = "Federated learning for healthcare data privacy."
    incomplete = paper(
        "Federated Learning for Healthcare Data Privacy",
        paper_id="incomplete",
        citation_count=None,
    )
    highly_cited_but_generic = paper(
        "Federated Learning for Finance Forecasting",
        "Financial time series models.",
        paper_id="cited",
        citation_count=5_000_000,
        doi="10.1234/cited",
        authors=["A. Author"],
        publication_year=2024,
        source="OpenAlex",
    )
    assert relevance_score(query, incomplete) > relevance_score(
        query, highly_cited_but_generic
    )
    ranked = rank_papers(query, [highly_cited_but_generic, incomplete])
    assert ranked[0].id == "incomplete"
    assert {p.id for p in ranked} == {"incomplete", "cited"}

    low = paper(
        "Federated Learning for Healthcare Data Privacy",
        "Federated learning protects patient privacy in clinical hospitals.",
        citation_count=1,
    )
    high = paper(
        "Federated Learning for Healthcare Data Privacy",
        "Federated learning protects patient privacy in clinical hospitals.",
        citation_count=5_000_000,
    )
    difference = relevance_score(query, high) - relevance_score(query, low)
    assert 0.0 < difference <= 0.25


def test_optional_semantic_reranker_reports_hybrid_and_falls_back_honestly() -> None:
    items = [
        paper("Federated Learning for Healthcare Privacy", paper_id="a"),
        paper("Federated Learning for Healthcare Privacy", paper_id="b"),
        paper("Federated Learning for Healthcare Privacy", paper_id="c"),
    ]

    def valid_reranker(_query, papers):
        return [0.0 if p.id == "a" else (5.0 if p.id == "b" else 1.0) for p in papers]

    ordered, method = rank_papers_with_method(
        "federated learning healthcare privacy",
        items,
        semantic_reranker=valid_reranker,
    )
    assert method == RANKING_METHOD_HYBRID
    assert [p.id for p in ordered] == ["b", "c", "a"]

    def broken_reranker(_query, _papers):
        raise RuntimeError("reranker unavailable")

    fallback, fallback_method = rank_papers_with_method(
        "federated learning healthcare privacy",
        items,
        semantic_reranker=broken_reranker,
    )
    assert fallback_method == RANKING_METHOD_LEXICAL
    assert [p.id for p in fallback] == ["a", "b", "c"]

    invalid, invalid_method = rank_papers_with_method(
        "federated learning healthcare privacy",
        items,
        semantic_reranker=lambda _query, _papers: [1.0],  # wrong length
    )
    assert invalid_method == RANKING_METHOD_LEXICAL
    assert [p.id for p in invalid] == ["a", "b", "c"]


def test_deduplicate_uses_doi_external_ids_and_title_aliases_and_enriches_fields() -> None:
    service = ResearchSearchService()
    first = NormalizedPaper(
        id="openalex:W123",
        title="Federated Learning Across Hospitals",
        source="OpenAlex",
        external_ids={"OpenAlex": "W123"},
        providers=["openalex"],
    )
    second = NormalizedPaper(
        id="semantic:abc",
        title="Federated Learning Across Hospitals!",
        abstract="A federated learning study in clinical hospitals.",
        authors=["A. Author"],
        publication_year=2024,
        journal="Medical AI Journal",
        doi="https://doi.org/10.1234/ABC",
        source="Semantic Scholar",
        external_ids={"CorpusId": "999"},
        providers=["semantic_scholar"],
        is_open_access=True,
    )
    third = NormalizedPaper(
        id="core:zzz",
        title="Another Different Title",
        source="CORE",
        external_ids={"openalex": "w123"},
        providers=["core"],
    )
    fourth = NormalizedPaper(
        id="crossref:1",
        title="Completely Different Display Title",
        source="Crossref",
        doi="10.1234/abc",
        providers=["crossref"],
    )

    merged = service._deduplicate([first, second, third, fourth])
    assert len(merged) == 1
    record = merged[0]
    assert record.title == "Federated Learning Across Hospitals"
    assert record.abstract == "A federated learning study in clinical hospitals."
    assert record.authors == ["A. Author"]
    assert record.publication_year == 2024
    assert record.journal == "Medical AI Journal"
    assert record.doi == "10.1234/abc"
    assert record.is_open_access is True
    assert record.external_ids["OpenAlex"] == "W123"
    assert record.external_ids["CorpusId"] == "999"
    assert {"openalex", "semantic_scholar", "core", "crossref"} <= set(record.providers)


def test_unrelated_filter_is_opt_in_and_keeps_unmatched_all_when_nothing_matches() -> None:
    relevant = paper(
        "Barriers to Building Frontier AI Models in India",
        "Compute, datasets and talent policy for frontier model development.",
        paper_id="relevant",
    )
    generic = paper(
        "AI-Driven Business Models and Startup Growth in India",
        paper_id="generic",
    )
    unrelated = paper("Crop Yield Prediction Using Remote Sensing", paper_id="unrelated")
    service = ResearchSearchService()
    service.providers = {"fake": _StaticProvider([unrelated, relevant, generic])}
    query = "Why has India not developed a frontier AI model?"

    default = asyncio.run(
        service.search(query, provider_ids=["fake"], filters=SearchFilters(page_size=10), use_cache=False)
    )
    assert default.total == 3
    assert default.results[0].id == "relevant"
    assert default.unrelated_results_filtered == 0
    assert default.ranking_method == RANKING_METHOD_LEXICAL

    filtered = asyncio.run(
        service.search(
            query,
            provider_ids=["fake"],
            filters=SearchFilters(page_size=10),
            use_cache=False,
            filter_unrelated=True,
        )
    )
    assert [p.id for p in filtered.results] == ["relevant"]
    assert filtered.total == 1
    assert filtered.unrelated_results_filtered == 2
    assert filtered.ranking_method == RANKING_METHOD_LEXICAL

    service.providers = {
        "fake": _StaticProvider(
            [
                paper("Crop Yield Prediction Using Remote Sensing", paper_id="u1"),
                paper("Medieval Pottery in Europe", paper_id="u2"),
            ]
        )
    }
    none_supported = asyncio.run(
        service.search(
            query,
            provider_ids=["fake"],
            filters=SearchFilters(page_size=10),
            use_cache=False,
            filter_unrelated=True,
        )
    )
    assert {p.id for p in none_supported.results} == {"u1", "u2"}
    assert none_supported.unrelated_results_filtered == 0


def test_search_cache_distinguishes_filter_flag_and_avoids_provider_recall() -> None:
    papers = [
        paper(
            "Barriers to Building Frontier AI Models in India",
            paper_id="relevant",
        ),
        paper("AI-Driven Business Models in India", paper_id="generic"),
    ]
    provider = _StaticProvider(papers)
    service = ResearchSearchService()
    service.providers = {"fake": provider}
    query = "Why has India not developed a frontier AI model?"

    first = asyncio.run(
        service.search(query, provider_ids=["fake"], filters=SearchFilters(page_size=10))
    )
    second = asyncio.run(
        service.search(query, provider_ids=["fake"], filters=SearchFilters(page_size=10))
    )
    assert len(provider.calls) == 1
    assert first is second or first.total == second.total

    filtered = asyncio.run(
        service.search(
            query,
            provider_ids=["fake"],
            filters=SearchFilters(page_size=10),
            filter_unrelated=True,
        )
    )
    assert len(provider.calls) == 2
    assert filtered.total == 1

    refreshed = asyncio.run(
        service.search(
            query,
            provider_ids=["fake"],
            filters=SearchFilters(page_size=10),
            use_cache=False,
        )
    )
    assert len(provider.calls) == 3
    assert refreshed.total == 2


def test_search_reports_provider_timeout_malformed_and_exception_without_failing() -> None:
    good_paper = paper(
        "Federated Learning for Healthcare Data Privacy",
        "Federated learning protects patient privacy in hospitals.",
        paper_id="good",
    )
    service = ResearchSearchService()
    service.provider_call_timeout = 0.03
    service.providers = {
        "good": _StaticProvider([good_paper], name="good"),
        "slow": _StaticProvider([], name="slow", delay=0.5),
        "malformed": _StaticProvider([], name="malformed", response={"not": "a list"}),
        "broken": _StaticProvider(
            [], name="broken", error=RuntimeError("provider unavailable")
        ),
    }
    response = asyncio.run(
        service.search(
            "Federated learning for healthcare data privacy.",
            provider_ids=["good", "slow", "malformed", "broken"],
            filters=SearchFilters(page_size=10),
            use_cache=False,
        )
    )
    assert [p.id for p in response.results] == ["good"]
    assert response.total == 1
    errors = {error.provider: error.message for error in response.provider_errors}
    assert set(errors) == {"slow", "malformed", "broken"}
    assert "timed out" in errors["slow"].lower()
    assert "unexpected response shape" in errors["malformed"].lower()
    assert "provider unavailable" in errors["broken"]


def _gap_evidence(
    ev_id: str,
    paper_id: str,
    excerpt: str,
    *,
    title: str = "Evidence Paper",
    section: str = "limitations",
) -> GapEvidenceExcerpt:
    return GapEvidenceExcerpt(
        id=ev_id,
        paper_id=paper_id,
        paper_title=title,
        doi="10.1000/x",
        provider="openalex",
        providers=["openalex"],
        canonical_url="https://example.org/paper",
        year=2024,
        section=section,
        excerpt=excerpt,
        access_level="full_text",
        extracted_at="2026-01-01T00:00:00+00:00",
        extraction_method="test",
    )


def _gap_paper(paper_id: str, title: str) -> GapPaperRecord:
    return GapPaperRecord(
        id=paper_id,
        title=title,
        source="OpenAlex",
        retrieved_at="2026-01-01T00:00:00+00:00",
    )


def test_gap_labels_distinguish_author_limitations_future_directions_and_questions() -> None:
    limitation = _gap_evidence(
        "ev-limit",
        "p1",
        "The study is limited to English-language open-access papers.",
        section="limitations",
    )
    future = _gap_evidence(
        "ev-future",
        "p2",
        "Future work should evaluate multilingual retrieval across low-resource languages.",
        title="Future Directions Paper",
        section="future_work",
    )
    gaps = build_gap_findings([limitation], [future], corpus_size=2)
    assert len(gaps) == 2
    assert all(g.label == GAP_LABEL for g in gaps)
    assert all(g.ai_assisted is False and g.ai_label is None for g in gaps)
    titles = [g.title for g in gaps]
    assert any(t.startswith("Author-reported limitation:") for t in titles)
    assert any(t.startswith("Author-reported future direction:") for t in titles)

    questions = build_deterministic_questions(gaps)
    assert len(questions) == len(gaps)
    gap_by_id = {g.id: g for g in gaps}
    for question in questions:
        assert question.question.endswith("?")
        assert question.gap_id in gap_by_id
        assert question.gap_title == gap_by_id[question.gap_id].title
        assert question.paper_ids
        assert question.evidence
        assert question.ai_assisted is False
        assert question.why_it_matters
        assert "wider literature" in question.why_it_matters


def test_ai_suggestions_use_exact_label_and_require_a_traceable_gap_link() -> None:
    papers = {"p1": _gap_paper("p1", "English Corpus Study")}
    limitation = _gap_evidence(
        "ev1",
        "p1",
        "The study is limited to English-language papers and datasets.",
    )
    question_payload = {
        "question": "How can multilingual evaluation address the English-language limitation?",
        "rationale": "Grounded in the English-language papers and datasets limitation.",
        "paper_ids": ["p1"],
    }
    payload = {
        "gap_suggestions": [
            {
                "title": "English-language dataset limitation",
                "rationale": "The cited study is limited to English-language papers and datasets.",
                "paper_ids": ["p1"],
                "kind": "limitation",
            }
        ],
        "research_questions": [question_payload],
    }

    gaps, questions, rejected = validate_ai_suggestions(
        payload, papers, [limitation], [], corpus_size=1
    )
    assert rejected == []
    assert len(gaps) == 1 and len(questions) == 1
    ai_gap = gaps[0]
    assert ai_gap.label == GAP_LABEL
    assert ai_gap.ai_label == AI_SUGGESTION_LABEL == "AI suggestion - not evidence"
    assert AI_SUGGESTION_LABEL in ai_gap.description
    assert AI_SUGGESTION_LABEL in AI_GAP_SUGGESTION_LABEL
    assert "Potential gap in the retrieved literature" in AI_GAP_SUGGESTION_LABEL
    assert ai_gap.ai_assisted is True
    assert ai_gap.paper_ids == ["p1"]
    assert ai_gap.evidence

    question = questions[0]
    assert question.ai_assisted is True
    assert AI_SUGGESTION_LABEL in question.label
    assert AI_SUGGESTION_LABEL in question.rationale
    assert question.gap_id == ai_gap.id
    assert question.gap_title == ai_gap.title
    assert question.paper_ids == ["p1"]
    assert question.evidence
    assert question.why_it_matters
    assert "not evidence" in question.why_it_matters.lower()
    assert "human verification" in question.why_it_matters.lower()

    # A question with no linkable gap is rejected instead of being displayed
    # as an ungrounded suggestion.
    no_gap_payload = {"research_questions": [question_payload]}
    gaps2, questions2, rejected2 = validate_ai_suggestions(
        no_gap_payload, papers, [limitation], [], corpus_size=1
    )
    assert gaps2 == []
    assert questions2 == []
    assert any(item.reason == "no_linked_gap" for item in rejected2)

    # If a deterministic gap already exists for the cited evidence, an AI
    # question can link to it even when the AI omitted gap_suggestions.
    deterministic_gaps = build_gap_findings([limitation], [], corpus_size=1)
    gaps3, questions3, rejected3 = validate_ai_suggestions(
        no_gap_payload,
        papers,
        [limitation],
        [],
        corpus_size=1,
        existing_gaps=deterministic_gaps,
    )
    assert gaps3 == []
    assert rejected3 == []
    assert len(questions3) == 1
    assert questions3[0].gap_id == deterministic_gaps[0].id
    assert questions3[0].gap_title == deterministic_gaps[0].title
