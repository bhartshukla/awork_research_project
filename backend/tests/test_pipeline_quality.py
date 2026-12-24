from app.schemas.gap_explorer import GapEvidenceExcerpt, GapPaperRecord
from app.schemas.paper import NormalizedPaper
from app.services.gap_explorer.mining import (
    build_deterministic_questions,
    build_gap_findings,
    derive_themes,
    mine_evidence,
    split_sentences,
)


def _paper(pid: str, title: str, *, topics=None, abstract=None) -> GapPaperRecord:
    return GapPaperRecord(
        id=pid,
        title=title,
        abstract=abstract,
        topics=topics or [],
        source="OpenAlex",
        retrieved_at="2026-01-01T00:00:00+00:00",
    )


def _evidence(
    ev_id: str,
    paper_id: str,
    excerpt: str,
    *,
    title: str = "Evidence Paper",
    section: str = "limitations",
    extracted_at: str = "2026-01-01T00:00:00+00:00",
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
        extracted_at=extracted_at,
        extraction_method="test",
    )


def test_split_sentences_rejects_headings_captions_and_references() -> None:
    text = "\n".join(
        [
            "Limitations",
            "Table 1. Participant demographics and outcomes by study group.",
            "[12] Smith, J. (2020). A study of retrieval systems. Nature.",
            "The study is limited to English-language papers, e.g. those indexed in Scopus.",
            "Using data from Smith et al. (2020), the study is limited to open-access papers.",
            "Future work should evaluate multilingual retrieval across clinical settings.",
        ]
    )
    sentences = split_sentences(text)
    assert len(sentences) == 3
    assert any("English-language papers" in s for s in sentences)
    assert any("Smith et al. (2020)" in s for s in sentences)
    assert any("multilingual retrieval" in s for s in sentences)
    assert not any(s.startswith("Table 1") for s in sentences)
    assert not any(s.startswith("[12]") for s in sentences)


def test_long_excerpt_keeps_original_sentence_and_truncation_provenance() -> None:
    long_tail = " ".join(["evaluation context"] * 70)
    abstract = (
        "A limitation of this study is that the sample covers only English-language "
        f"open-access papers in {long_tail}."
    )
    paper = NormalizedPaper(
        id="openalex:W1",
        title="Long Excerpt Study",
        abstract=abstract,
        authors=["Ada Researcher"],
        publication_year=2024,
        source="OpenAlex",
        providers=["openalex"],
    )
    limitations, future = mine_evidence(
        paper,
        {"status": "not_claimed", "text": "", "sections": {}, "pages": [], "format": None},
        "2026-01-01T00:00:00+00:00",
    )
    assert limitations and not future
    ev = limitations[0]
    assert ev.truncated is True
    assert ev.excerpt.endswith("...")
    assert ev.original_excerpt is not None
    assert ev.original_excerpt.rstrip(".") == abstract.rstrip(".")
    assert len(ev.original_excerpt) > len(ev.excerpt)
    assert ev.verbatim is True
    assert ev.normalization == "punctuation_preserved_whitespace_collapsed"


def test_themes_rank_recurring_topics_first_and_explain_corpus_scope() -> None:
    papers = [
        _paper("p1", "A", topics=["Provenance", "Single Record Topic"]),
        _paper("p2", "B", topics=["Provenance",
                                  "Another Solo Topic"]),
    ]
    themes = derive_themes(papers)
    assert themes[0].label == "Provenance"
    assert themes[0].recurring is True
    assert themes[0].paper_count == 2
    assert themes[0].share == 1.0
    assert "2 of 2 retrieved paper(s)" in themes[0].explanation
    assert "not a claim about the wider literature" in themes[0].explanation
    solo = [theme for theme in themes if theme.label == "Single Record Topic"]
    assert solo
    assert solo[0].recurring is False
    assert "not a recurring pattern" in solo[0].explanation


def test_gap_titles_are_specific_and_questions_link_to_gap() -> None:
    limitations = [
        _evidence(
            "ev-1",
            "p1",
            "The study is limited to English-language open-access papers.",
            title="First Paper",
            extracted_at="2026-01-01T00:00:00+00:00",
        ),
        _evidence(
            "ev-2",
            "p2",
            "Evaluation is limited to English-language open-access papers.",
            title="Second Paper",
            extracted_at="2026-01-02T00:00:00+00:00",
        ),
    ]
    gaps = build_gap_findings(limitations, [], corpus_size=4)
    assert len(gaps) == 1
    gap = gaps[0]
    assert gap.title == "Author-reported limitation: English-language open-access papers"
    assert "Recurring" not in gap.title
    assert gap.label == "Potential gap in the retrieved literature"
    assert "not a claim that the topic is absent" in gap.description
    assert "4" in gap.confidence_explanation or "4 of" in gap.confidence_explanation

    questions = build_deterministic_questions(gaps)
    assert len(questions) == 1
    assert questions[0].gap_id == gap.id
    assert questions[0].gap_title == gap.title
    assert questions[0].research_direction
    assert questions[0].evidence
    assert questions[0].question.endswith("?")


def test_single_paper_gap_and_question_use_specific_focus() -> None:
    limitations = [
        _evidence(
            "ev-1",
            "p1",
            "A limitation of this study is that only English-language papers were evaluated.",
            title="English-Only Evaluation",
            section="abstract",
        )
    ]
    gaps = build_gap_findings(limitations, [], corpus_size=2)
    assert gaps[0].title == "Author-reported limitation: Only English-language papers were evaluated"
    assert "1 retrieved paper explicitly states a limitation" in gaps[0].description
    questions = build_deterministic_questions(gaps)
    assert questions[0].gap_title == gaps[0].title
    assert "English-Only Evaluation" in questions[0].question
