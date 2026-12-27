"""Deterministic first-stage relevance ranking for academic search results.

The default ranker is intentionally lexical and deterministic: query and
document text are normalised, light-stemmed and matched against field-aware
weights (title > indexed topics > abstract) plus a conservative academic
terminology lexicon and multi-word phrase matching. Light metadata/source
completeness and a logarithmically bounded citation signal are added only as
small tie-influencing bonuses, so incomplete records are never discarded for
missing metadata and citation counts cannot dominate relevance.

No machine-learning model is required or bundled. An optional semantic
reranker callable can be injected into :func:`rank_papers_with_method`; when
absent, or when it fails or returns invalid scores, the deterministic lexical
ranking is used and callers must report the ranking as lexical, not semantic.
"""
from __future__ import annotations

import math
import re
import unicodedata
from dataclasses import dataclass
from functools import lru_cache
from typing import (
    Callable,
    FrozenSet,
    List,
    Optional,
    Sequence,
    Set,
    Tuple,
)

from app.schemas.paper import NormalizedPaper

SEMANTIC_RERANKER_SCORE_WEIGHT = 0.25
LEXICAL_SCORE_WEIGHT = 0.75
RANKING_METHOD_LEXICAL = "deterministic_lexical"
RANKING_METHOD_HYBRID = "deterministic_lexical_plus_optional_reranker"

SemanticReranker = Callable[
    [str, Sequence[NormalizedPaper]], Optional[Sequence[float]]
]

# Conservative stop words: question/intent words and common function words are
# removed from lexical matching, while meaningful domain words remain.
_STOP_WORDS: Set[str] = {
    "a", "about", "above", "after", "again", "against", "all", "also", "am",
    "an", "and", "any", "are", "as", "at", "be", "because", "been", "before",
    "being", "below", "between", "both", "but", "by", "can", "could", "did",
    "do", "does", "doing", "during", "each", "few", "for", "from", "further",
    "had", "has", "have", "having", "how", "in", "into", "is", "it", "its",
    "just", "may", "me", "might", "more", "most", "must", "my", "no", "nor",
    "not", "now", "of", "off", "on", "once", "only", "or", "other", "our",
    "out", "over", "own", "same", "should", "so", "some", "such", "than",
    "that", "the", "their", "them", "then", "there", "these", "they", "this",
    "those", "through", "to", "too", "under", "until", "up", "very", "was",
    "we", "were", "what", "when", "where", "which", "while", "who", "whom",
    "whose", "why", "will", "with", "would", "you", "your",
    # Common generic academic glue that adds noise to short queries.
    "based", "relate", "related", "relates", "relating", "use", "used", "uses",
    "using", "via", "whether", "study", "studies", "paper", "papers", "work",
    "works", "article", "research",
}

# Each concept maps a canonical ID to surface variants. Multi-word variants are
# matched as contiguous normalised token sequences; single words are matched as
# tokens. Variants are deliberately conservative and never split broad
# adjective/noun bags (e.g. "large" or "language" alone must not match
# "frontier AI").
_CONCEPT_GROUPS: dict[str, Tuple[str, ...]] = {
    "large_language_model": (
        "large language model",
        "large language models",
        "foundation model",
        "foundation models",
        "frontier model",
        "frontier models",
        "frontier ai model",
        "frontier ai models",
        "frontier ai",
        "generative ai",
        "generative model",
        "generative models",
        "llm",
        "llms",
    ),
    "retrieval_augmented_generation": (
        "retrieval augmented generation",
        "retrieval-augmented generation",
        "retrieval augmentation",
        "retrieval augmented",
        "rag",
    ),
    "explainable_ai": (
        "explainable ai",
        "explainable artificial intelligence",
        "interpretable machine learning",
        "interpretable ai",
        "xai",
        "explainable",
        "explainability",
        "interpretability",
    ),
    "federated_learning": (
        "federated learning",
        "federated machine learning",
    ),
    "healthcare": (
        "healthcare",
        "health care",
        "medical",
        "clinical",
        "medicine",
        "biomedical",
        "health",
    ),
    "privacy": (
        "privacy",
        "privacy preserving",
        "privacy-preserving",
        "confidentiality",
        "data protection",
        "data privacy",
    ),
    "agriculture": (
        "agriculture",
        "agricultural",
        "farming",
        "farm",
        "crop",
        "crops",
        "agrarian",
    ),
    "climate_change": (
        "climate change",
        "climate variability",
        "global warming",
    ),
    "india": (
        "india",
        "indian",
        "bharat",
    ),
    "development": (
        "develop",
        "developed",
        "developing",
        "development",
        "emerging",
        "capacity building",
    ),
    "hallucination": (
        "hallucination",
        "hallucinations",
        "hallucinate",
        "hallucinated",
        "hallucinating",
        "factual inconsistency",
        "factual inaccuracies",
        "factual errors",
        "fabrication",
    ),
    "diagnosis": (
        "diagnosis",
        "diagnostic",
        "diagnostics",
        "disease detection",
    ),
    "model": (
        "model",
        "models",
        "modelling",
        "modeling",
    ),
    "artificial_intelligence": (
        "artificial intelligence",
        "ai",
    ),
    "mitigation": (
        "reduce",
        "reducing",
        "reduction",
        "mitigate",
        "mitigating",
        "mitigation",
        "alleviate",
        "decrease",
    ),
    "impact": (
        "impact",
        "impacts",
        "effect",
        "effects",
        "influence",
        "consequence",
        "consequences",
    ),
}

# Concepts that denote a specific research area/method rather than a generic
# component word. Missing one of these is a strong relevance signal (for
# example, an "AI business model in India" paper does not match a query about
# a "frontier AI model" just because both contain "AI" and "model"). Context
# concepts below are application/domain facets (country, sector, privacy, etc.).
_PRIMARY_CONCEPTS: FrozenSet[str] = frozenset(
    {
        "large_language_model",
        "retrieval_augmented_generation",
        "explainable_ai",
        "federated_learning",
        "climate_change",
        "hallucination",
    }
)
_CONTEXT_CONCEPTS: FrozenSet[str] = frozenset(
    {
        "india",
        "healthcare",
        "privacy",
        "agriculture",
        "diagnosis",
    }
)

_INTENT_PATTERNS: Tuple[Tuple[str, re.Pattern[str]], ...] = (
    ("why", re.compile(r"\bwhy\b", re.IGNORECASE)),
    ("how", re.compile(r"\bhow\b", re.IGNORECASE)),
    ("impact", re.compile(r"\b(?:impact|effect|influence|consequence)s?\b", re.IGNORECASE)),
    ("compare", re.compile(r"\b(?:compare|comparison|versus|vs\.?|trade-?off)\b", re.IGNORECASE)),
    ("review", re.compile(r"\b(?:review|survey|overview|state of the art)\b", re.IGNORECASE)),
)

_INTENT_TERMS: dict[str, Tuple[str, ...]] = {
    "why": (
        "barrier", "challenge", "constraint", "limitation", "lack", "absence",
        "bottleneck", "gap", "policy", "infrastructure", "readiness", "adoption",
    ),
    "how": (
        "method", "approach", "framework", "mechanism", "strategy", "design",
        "implementation", "evaluation",
    ),
    "impact": (
        "impact", "effect", "influence", "outcome", "evaluation", "assessment",
        "performance",
    ),
    "compare": ("comparison", "compare", "benchmark", "evaluation"),
    "review": ("review", "survey", "overview", "literature"),
}

_NON_ASCII_APOSTROPHES = str.maketrans(
    {"\u2019": "'", "\u2018": "'", "\u201c": '"', "\u201d": '"'}
)


def _fold_text(value: str) -> str:
    text = (value or "").translate(_NON_ASCII_APOSTROPHES)
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in decomposed if not unicodedata.combining(ch)).casefold()


def _stem(word: str) -> str:
    """Light, deterministic English stemmer (no external NLP model)."""
    token = word
    if len(token) > 4 and token.endswith("ies"):
        token = token[:-3] + "y"
    elif len(token) > 4 and token.endswith("ses"):
        token = token[:-2]
    elif len(token) > 4 and token.endswith(("ches", "shes", "xes", "zes")):
        token = token[:-2]
    elif len(token) > 3 and token.endswith("s") and not token.endswith(("ss", "us", "is")):
        token = token[:-1]

    if len(token) > 5 and token.endswith("ing"):
        token = token[:-3]
        if len(token) > 3 and token[-1] == token[-2] and token[-1] not in "ls":
            token = token[:-1]
    elif len(token) > 4 and token.endswith("ed"):
        token = token[:-2]
        if len(token) > 3 and token[-1] == token[-2] and token[-1] not in "ls":
            token = token[:-1]

    if len(token) > 6 and token.endswith("ment"):
        token = token[:-4]
    elif len(token) > 5 and token.endswith("al"):
        token = token[:-2]

    if len(token) > 4 and token.endswith("y"):
        token = token[:-1] + "i"
    if len(token) > 4 and token.endswith("e"):
        token = token[:-1]
    if len(token) > 4 and token[-1] == token[-2] and token[-1] not in "ls":
        token = token[:-1]
    return token


def _raw_tokens(text: str) -> List[str]:
    return [token for token in re.findall(r"[a-z0-9]+", _fold_text(text)) if token]


def _content_tokens(text: str) -> Tuple[str, ...]:
    result: List[str] = []
    for raw in _raw_tokens(text):
        if raw in _STOP_WORDS or len(raw) < 2:
            continue
        stemmed = _stem(raw)
        if stemmed and stemmed not in _STOP_WORDS:
            result.append(stemmed)
    return tuple(result)


@lru_cache(maxsize=256)
def _concept_phrases() -> Tuple[Tuple[str, Tuple[Tuple[str, ...], ...]], ...]:
    groups: List[Tuple[str, Tuple[Tuple[str, ...], ...]]] = []
    for concept, variants in _CONCEPT_GROUPS.items():
        normalized: List[Tuple[str, ...]] = []
        for variant in variants:
            tokens = _content_tokens(variant)
            if tokens and tokens not in normalized:
                normalized.append(tokens)
        groups.append((concept, tuple(normalized)))
    return tuple(groups)


def _contains_phrase(tokens: Sequence[str], phrase: Sequence[str]) -> bool:
    if not phrase or len(phrase) > len(tokens):
        return False
    if len(phrase) == 1:
        return phrase[0] in tokens
    width = len(phrase)
    first = phrase[0]
    for index in range(0, len(tokens) - width + 1):
        if tokens[index] == first and tuple(tokens[index : index + width]) == tuple(phrase):
            return True
    return False


def _matched_concepts(tokens: Sequence[str]) -> FrozenSet[str]:
    matched: Set[str] = set()
    for concept, phrases in _concept_phrases():
        if any(_contains_phrase(tokens, phrase) for phrase in phrases):
            matched.add(concept)
    return frozenset(matched)


def _bigrams(tokens: Sequence[str]) -> FrozenSet[Tuple[str, str]]:
    return frozenset(
        (tokens[index], tokens[index + 1]) for index in range(len(tokens) - 1)
    )


def _detect_intent(query: str) -> str:
    for intent, pattern in _INTENT_PATTERNS:
        if pattern.search(query or ""):
            return intent
    return "general"


@dataclass(frozen=True)
class QueryProfile:
    raw: str
    tokens: Tuple[str, ...]
    unique_tokens: FrozenSet[str]
    bigrams: FrozenSet[Tuple[str, str]]
    concepts: FrozenSet[str]
    intent: str
    intent_terms: FrozenSet[str]

    @property
    def has_content(self) -> bool:
        return bool(self.unique_tokens or self.concepts or self.intent_terms)

    @property
    def primary_concepts(self) -> FrozenSet[str]:
        return self.concepts & _PRIMARY_CONCEPTS

    @property
    def context_concepts(self) -> FrozenSet[str]:
        return self.concepts & _CONTEXT_CONCEPTS


@dataclass(frozen=True)
class PaperFeatures:
    title_tokens: Tuple[str, ...]
    title_terms: FrozenSet[str]
    topic_tokens: Tuple[str, ...]
    topic_terms: FrozenSet[str]
    abstract_tokens: Tuple[str, ...]
    abstract_terms: FrozenSet[str]
    all_terms: FrozenSet[str]
    concepts: FrozenSet[str]


def normalize_query(query: str) -> QueryProfile:
    raw = query or ""
    tokens = _content_tokens(raw)
    unique = frozenset(tokens)
    concepts = _matched_concepts(tokens)
    intent = _detect_intent(raw)
    intent_terms = frozenset(_content_tokens(" ".join(_INTENT_TERMS.get(intent, ()))))
    return QueryProfile(
        raw=raw,
        tokens=tokens,
        unique_tokens=unique,
        bigrams=_bigrams(tokens),
        concepts=concepts,
        intent=intent,
        intent_terms=intent_terms,
    )


def _paper_features(paper: NormalizedPaper) -> PaperFeatures:
    title_tokens = _content_tokens(paper.title or "")
    topic_tokens = _content_tokens(" ".join(paper.topics or []))
    abstract_tokens = _content_tokens(paper.abstract or "")
    combined = title_tokens + topic_tokens + abstract_tokens
    return PaperFeatures(
        title_tokens=title_tokens,
        title_terms=frozenset(title_tokens),
        topic_tokens=topic_tokens,
        topic_terms=frozenset(topic_tokens),
        abstract_tokens=abstract_tokens,
        abstract_terms=frozenset(abstract_tokens),
        all_terms=frozenset(combined),
        concepts=_matched_concepts(combined),
    )


def _field_tokens(field: str, features: PaperFeatures) -> Tuple[Tuple[str, ...], FrozenSet[str]]:
    if field == "title":
        return features.title_tokens, features.title_terms
    if field == "topics":
        return features.topic_tokens, features.topic_terms
    return features.abstract_tokens, features.abstract_terms


def _metadata_quality_bonus(paper: NormalizedPaper) -> float:
    """Small bounded tie-breaker; never a proxy for topical relevance."""
    bonus = 0.0
    if paper.doi:
        bonus += 0.12
    if paper.abstract and len(paper.abstract.strip()) >= 80:
        bonus += 0.12
    if paper.authors:
        bonus += 0.05
    if paper.publication_year:
        bonus += 0.05
    if paper.url or paper.pdf_url:
        bonus += 0.04
    citations = paper.citation_count or 0
    if citations > 0:
        # Bounded: ~0.2 max at very high citations, never dominates relevance.
        bonus += min(0.2, math.log10(citations + 1) / 25.0)
    source = (paper.source or "").lower()
    if any(
        name in source
        for name in (
            "openalex", "crossref", "pubmed", "europe", "arxiv",
            "semantic", "doaj", "core",
        )
    ):
        bonus += 0.03
    return min(bonus, 0.55)


def _score_profile(query: QueryProfile, features: PaperFeatures) -> float:
    q_terms = query.unique_tokens
    q_count = len(q_terms)
    if not query.has_content:
        return 0.0

    primary_concepts = query.primary_concepts
    context_concepts = query.context_concepts
    paper_primary = features.concepts & primary_concepts
    paper_context = features.concepts & context_concepts

    field_weights = (("title", 5.0), ("topics", 3.0), ("abstract", 1.2))
    score = 0.0
    lexical_support = False

    for field, weight in field_weights:
        tokens, terms = _field_tokens(field, features)
        if q_terms:
            hits = len(q_terms & terms)
            if hits:
                lexical_support = True
                score += weight * hits
                score += weight * 0.6 * (hits / q_count)
        if paper_primary:
            primary_field = paper_primary & features.concepts
            if primary_field:
                lexical_support = True
                score += weight * 1.6 * len(primary_field)
        if paper_context:
            lexical_support = True
            score += weight * 0.7 * len(paper_context)
        if query.bigrams:
            phrase_hits = len(query.bigrams & _bigrams(tokens))
            if phrase_hits:
                score += weight * 1.1 * (phrase_hits / len(query.bigrams))
        if len(query.tokens) >= 2 and _contains_phrase(tokens, query.tokens):
            score += weight * 0.9

    if q_terms:
        coverage = len(q_terms & features.all_terms) / q_count
        score += 4.0 * coverage + 2.0 * coverage * coverage
        if coverage >= 1.0:
            score += 1.5
    if primary_concepts:
        primary_coverage = len(primary_concepts & features.concepts) / len(primary_concepts)
        score += 14.0 * primary_coverage + 4.0 * primary_coverage * primary_coverage
    if context_concepts:
        context_coverage = len(context_concepts & features.concepts) / len(context_concepts)
        score += 4.0 * context_coverage

    if lexical_support and query.intent_terms:
        intent_hits = len(query.intent_terms & features.all_terms)
        if intent_hits:
            score += min(2.0, 0.45 * intent_hits)

    if not lexical_support:
        return 0.0
    return score


def relevance_score(query: str, paper: NormalizedPaper) -> float:
    """Score query alignment using title, topics, abstract and bounded metadata."""
    if not (query or "").strip():
        return 0.0
    profile = normalize_query(query)
    if not profile.has_content:
        return 0.0
    features = _paper_features(paper)
    base = _score_profile(profile, features)
    if base <= 0.0:
        return 0.0
    return base + _metadata_quality_bonus(paper)


def paper_has_query_support(query: str, paper: NormalizedPaper) -> bool:
    """True when a paper addresses the query's specific core concepts.

    For queries that name specific research areas/methods (e.g. federated
    learning, RAG, explainable AI, climate change, frontier/LLM concepts), all
    such primary concepts must be present; when the query also names an
    application/context facet (e.g. India, healthcare, agriculture), at least
    one context concept must be present. This rejects generic component-word
    coincidences such as "AI business models in India" for a frontier-AI query.
    For other queries, conservative lexical coverage (at least half of the
    content terms) is required. Records with incomplete metadata are judged
    only on whatever title/topics/abstract they actually provide.
    """
    if not (query or "").strip():
        return False
    profile = normalize_query(query)
    if not profile.has_content:
        return False
    features = _paper_features(paper)
    paper_concepts = features.concepts

    primary = profile.primary_concepts
    if primary:
        if not primary.issubset(paper_concepts):
            return False
        context = profile.context_concepts
        if context and not (context & paper_concepts):
            return False
        return True

    context = profile.context_concepts
    q_terms = profile.unique_tokens
    if context:
        if not (context & paper_concepts):
            return False
        if not q_terms:
            return True
        overlap = len(q_terms & features.all_terms)
        required = 1 if len(q_terms) == 1 else math.ceil(len(q_terms) * 0.5)
        return overlap >= required

    if not q_terms:
        return False
    overlap = len(q_terms & features.all_terms)
    required = 1 if len(q_terms) == 1 else max(2, math.ceil(len(q_terms) * 0.5))
    return overlap >= required


def _valid_semantic_scores(
    raw: object, expected: int
) -> Optional[List[float]]:
    if not isinstance(raw, Sequence) or isinstance(raw, (str, bytes)):
        return None
    if len(raw) != expected:
        return None
    values: List[float] = []
    for value in raw:
        if (
            isinstance(value, bool)
            or not isinstance(value, (int, float))
            or not math.isfinite(float(value))
        ):
            return None
        values.append(float(value))
    return values


def _minmax(values: Sequence[float]) -> List[float]:
    if not values:
        return []
    low = min(values)
    high = max(values)
    if high <= low:
        return [0.0 for _ in values]
    return [(value - low) / (high - low) for value in values]


def _rank_with_scores(
    items: List[NormalizedPaper],
    lexical_scores: List[float],
    semantic_reranker: Optional[SemanticReranker],
    query: str,
) -> Tuple[List[NormalizedPaper], str]:
    scores: List[float] = list(lexical_scores)
    method = RANKING_METHOD_LEXICAL
    if callable(semantic_reranker):
        try:
            semantic_raw = semantic_reranker(query, items)
        except Exception:
            semantic_raw = None
        semantic_values = _valid_semantic_scores(semantic_raw, len(items))
        if semantic_values is not None:
            lexical_norm = _minmax(lexical_scores)
            semantic_norm = _minmax(semantic_values)
            scores = [
                LEXICAL_SCORE_WEIGHT * lexical_norm[index]
                + SEMANTIC_RERANKER_SCORE_WEIGHT * semantic_norm[index]
                for index in range(len(items))
            ]
            method = RANKING_METHOD_HYBRID
    ordered = [
        paper
        for _, paper in sorted(
            enumerate(items),
            key=lambda item: (-scores[item[0]], item[0]),
        )
    ]
    return ordered, method


def rank_papers(
    query: str,
    papers: Sequence[NormalizedPaper],
    *,
    semantic_reranker: Optional[SemanticReranker] = None,
) -> List[NormalizedPaper]:
    """Stable-sort by relevance; retain input order for equal scores.

    ``semantic_reranker`` is an optional hook. It must return one finite number
    per input paper; invalid output or exceptions fall back silently to the
    deterministic lexical order. No semantic model is bundled or enabled by
    default, and callers must not label lexical-only ranking as semantic.
    """
    ordered, _ = rank_papers_with_method(
        query, papers, semantic_reranker=semantic_reranker
    )
    return ordered


def rank_papers_with_method(
    query: str,
    papers: Sequence[NormalizedPaper],
    *,
    semantic_reranker: Optional[SemanticReranker] = None,
) -> Tuple[List[NormalizedPaper], str]:
    """Like :func:`rank_papers` but also reports which ranking signal was used."""
    items = list(papers)
    if not items:
        return [], RANKING_METHOD_LEXICAL
    profile = normalize_query(query)
    if not profile.has_content:
        return items, RANKING_METHOD_LEXICAL
    lexical_scores: List[float] = []
    for paper in items:
        base = _score_profile(profile, _paper_features(paper))
        lexical_scores.append(
            base + _metadata_quality_bonus(paper) if base > 0.0 else 0.0
        )
    return _rank_with_scores(items, lexical_scores, semantic_reranker, query)
