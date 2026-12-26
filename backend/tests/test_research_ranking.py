from app.schemas.paper import NormalizedPaper
from app.services.research.ranking import rank_papers, relevance_score


def paper(title: str, abstract: str = "", topics: list[str] | None = None) -> NormalizedPaper:
    return NormalizedPaper(
        id=title.lower().replace(" ", "-"),
        title=title,
        abstract=abstract,
        topics=topics or [],
        source="test",
    )


def test_relevant_title_ranks_above_unrelated_paper():
    relevant = paper(
        "Barriers to Developing Frontier AI Models in India",
        "We examine compute infrastructure, datasets, talent and policy.",
    )
    unrelated = paper(
        "Crop Yield Prediction Using Remote Sensing",
        "A study of agricultural productivity and irrigation.",
    )

    ranked = rank_papers(
        "Why has India not developed a frontier AI model?",
        [unrelated, relevant],
    )

    assert ranked[0].id == relevant.id


def test_title_match_is_weighted_more_than_abstract_only_match():
    title_match = paper("Federated Learning for Healthcare Privacy")
    abstract_match = paper(
        "A General Distributed Computing Framework",
        "This paper studies federated learning for healthcare data privacy.",
    )

    assert relevance_score(
        "Federated learning for healthcare data privacy", title_match
    ) > relevance_score(
        "Federated learning for healthcare data privacy", abstract_match
    )


def test_ranking_is_stable_for_equal_scores():
    first = paper("A Study of Research Methods")
    second = paper("A Study of Research Methods")

    ranked = rank_papers("research methods", [first, second])

    assert ranked == [first, second]


def test_empty_query_preserves_input_order():
    first = paper("First paper")
    second = paper("Second paper")

    assert rank_papers("   ", [first, second]) == [first, second]
