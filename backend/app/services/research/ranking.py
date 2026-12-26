"""Deterministic first-stage relevance ranking for academic search results."""
from __future__ import annotations

import re
from typing import Iterable

from app.schemas.paper import NormalizedPaper

_STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but",
    "by", "can", "could", "did", "do", "does", "for", "from", "had",
    "has", "have", "how", "in", "into", "is", "it", "its", "may",
    "might", "not", "of", "on", "or", "our", "should", "that", "the",
    "their", "there", "these", "this", "those", "through", "to", "under",
    "was", "were", "what", "when", "where", "which", "who", "why",
    "will", "with", "would",
}

# Conservative academic vocabulary equivalences. These improve lexical recall
# but are not a substitute for embeddings or a cross-encoder reranker.
_ALIASES = (
    {"india", "indian"},
    {"ai", "artificial", "intelligence"},
    {"frontier", "foundation", "large", "language", "llm", "llms"},
    {"model", "models"},
    {"develop", "developed", "developing", "development"},
    {"healthcare", "health", "medical"},
)


def _tokens(value: str) -> set[str]:
    words = re.findall(r"[a-z][a-z0-9]+", (value or "").casefold())
    result: set[str] = set()
    for word in words:
        if word in _STOP_WORDS or len(word) < 2:
            continue
        if len(word) > 5 and word.endswith("ies"):
            word = word[:-3] + "y"
        elif len(word) > 5 and word.endswith("ing"):
            word = word[:-3]
        elif len(word) > 4 and word.endswith("ed"):
            word = word[:-2]
        elif len(word) > 4 and word.endswith("s") and not word.endswith("ss"):
            word = word[:-1]
        result.add(word)
    return result


def _expand(tokens: Iterable[str]) -> set[str]:
    expanded = set(tokens)
    for group in _ALIASES:
        normalized = set().union(*(_tokens(term) for term in group))
        if expanded.intersection(normalized):
            expanded.update(normalized)
    return expanded


def relevance_score(query: str, paper: NormalizedPaper) -> float:
    """Score query alignment using title, provider topics and abstract."""
    query_terms = _expand(_tokens(query))
    if not query_terms:
        return 0.0

    title_terms = _expand(_tokens(paper.title or ""))
    topic_terms = _expand(_tokens(" ".join(paper.topics or [])))
    abstract_terms = _expand(_tokens(paper.abstract or ""))

    title_hits = len(query_terms & title_terms)
    topic_hits = len(query_terms & topic_terms)
    abstract_hits = len(query_terms & abstract_terms)
    coverage = len(query_terms & (title_terms | topic_terms | abstract_terms))

    score = (
        6.0 * title_hits
        + 3.5 * topic_hits
        + abstract_hits
        + 4.0 * coverage / len(query_terms)
    )
    query_phrase = " ".join(_tokens(query))
    title_phrase = " ".join(_tokens(paper.title or ""))
    if query_phrase and query_phrase in title_phrase:
        score += 5.0
    return score


def rank_papers(query: str, papers: list[NormalizedPaper]) -> list[NormalizedPaper]:
    """Stable-sort by relevance; retain original order for equal scores."""
    return [
        paper
        for _, paper in sorted(
            enumerate(papers),
            key=lambda item: (-relevance_score(query, item[1]), item[0]),
        )
    ]
