from __future__ import annotations

import re
import unicodedata

from app.schemas.literature import (
    QueryPlan,
    RelevanceAssessment,
    RelevanceBreakdown,
    RelevanceCategory,
)
from app.services.research_intent import INTENT_FRAMING

_CATEGORY_LABELS: dict[RelevanceCategory, str] = {
    "highly_relevant": "Highly Relevant",
    "relevant": "Relevant",
    "partially_relevant": "Partially Relevant",
    "weakly_relevant": "Weakly Relevant",
}

_FIELD_WEIGHTS = {
    "title": 0.37,
    "abstract": 0.35,
    "keywords": 0.18,
    "concepts": 0.08,
    "venue": 0.02,
}
_INVESTIGATION = re.compile(
    r"\b(?:we (?:assess|compare|evaluate|examine|find|investigate|measure|report|study|test)|"
    r"this study|(?:the )?objective was|methods\s*:|results\s*:)\b",
    re.I,
)


def normalize_for_match(value: str | None) -> str:
    if not value:
        return ""
    normalized = unicodedata.normalize("NFKC", value).lower()
    normalized = re.sub(r"[^\w]+", " ", normalized, flags=re.UNICODE)
    normalized = normalized.replace("_", " ")
    return re.sub(r"\s+", " ", normalized).strip()


def _variants_for(term: str, plan: QueryPlan) -> list[str]:
    raw = [term] + list(plan.synonyms.get(term, []))
    variants: list[str] = []
    seen: set[str] = set()
    for value in raw:
        normalized = normalize_for_match(value)
        if not normalized or normalized in seen:
            continue
        seen.add(normalized)
        variants.append(normalized)
        prefix, _, word = normalized.rpartition(" ")
        inflected = ""
        if len(word) > 4 and word.endswith("ies"):
            inflected = word[:-3] + "y"
        elif len(word) > 4 and word.endswith("s") and not word.endswith(("ss", "is", "us", "es")):
            inflected = word[:-1]
        elif len(word) > 4 and word.endswith(("ches", "shes", "xes", "sses", "zzes")):
            inflected = word[:-2]
        elif not word.endswith("s"):
            if len(word) > 3 and word.endswith("y") and word[-2] not in "aeiou":
                inflected = word[:-1] + "ies"
            else:
                inflected = word + ("es" if word.endswith(("ch", "sh", "x", "z")) else "s")
        if inflected:
            alternative = f"{prefix} {inflected}".strip()
            if alternative not in seen:
                seen.add(alternative)
                variants.append(alternative)
    return variants


def _contains_phrase(normalized_field: str, phrase: str) -> bool:
    if not normalized_field or not phrase:
        return False
    return f" {phrase} " in f" {normalized_field} "


def _field_match(
    normalized_field: str, plan: QueryPlan, variant_map: dict[str, list[str]]
) -> tuple[float, list[str], list[str]]:
    matched_weight = 0.0
    matched_concepts: list[str] = []
    matched_variants: list[str] = []
    for concept in plan.concepts:
        variants = variant_map.get(concept.term, [])
        found: str | None = None
        for variant in variants:
            if _contains_phrase(normalized_field, variant):
                found = variant
                break
        if found is not None:
            matched_weight += concept.weight
            matched_concepts.append(concept.term)
            if found not in matched_variants:
                matched_variants.append(found)
    return matched_weight, matched_concepts, matched_variants


def _category_for(score: float, title_coverage: float, topic_match: bool) -> RelevanceCategory:
    if topic_match and score >= 65.0 and title_coverage >= 0.45:
        return "highly_relevant"
    if topic_match:
        return "relevant"
    if score >= 16.0:
        return "partially_relevant"
    return "weakly_relevant"


def score_relevance(
    plan: QueryPlan,
    *,
    title: str,
    abstract: str | None,
    keywords: list[str],
    concepts: list[str],
    venue: str | None,
    retrieval_queries: list[str],
) -> RelevanceAssessment:
    total_weight = sum(concept.weight for concept in plan.concepts)
    if any(query.source == "doi" for query in plan.queries):
        return RelevanceAssessment(score=100, category="highly_relevant", label="Exact DOI match", evidence_level="identifier",
                                   topic_match=True, explanation="This paper matches the supplied DOI.")
    if total_weight <= 0:
        return RelevanceAssessment(
            score=0.0,
            category="weakly_relevant",
            label=_CATEGORY_LABELS["weakly_relevant"],
            topic_match=False,
            evidence_level="insufficient",
            retrieval_queries=list(dict.fromkeys(retrieval_queries)),
            explanation=(
                "No scorable concepts were extracted from the research input, so "
                "lexical concept coverage could not be measured."
            ),
        )

    variant_map = {
        concept.term: _variants_for(concept.term, plan) for concept in plan.concepts
    }
    fields = {
        "title": normalize_for_match(title),
        "abstract": normalize_for_match(abstract),
        "keywords": normalize_for_match(" ".join(keywords)),
        "concepts": normalize_for_match(" ".join(concepts)),
        "venue": normalize_for_match(venue),
    }

    coverages: dict[str, float] = {}
    matched_concepts_all: list[str] = []
    matched_variants_all: list[str] = []
    matched_fields: list[str] = []
    field_matches: dict[str, list[str]] = {}
    for field_name, normalized_field in fields.items():
        matched_weight, matched_concepts, matched_variants = _field_match(
            normalized_field, plan, variant_map
        )
        coverages[field_name] = min(1.0, matched_weight / total_weight)
        if matched_weight > 0:
            matched_fields.append(field_name)
        field_matches[field_name] = matched_concepts
        for concept_name in matched_concepts:
            if concept_name not in matched_concepts_all:
                matched_concepts_all.append(concept_name)
        for variant in matched_variants:
            if variant not in matched_variants_all:
                matched_variants_all.append(variant)

    core_terms = {concept.term for concept in plan.concepts if concept.source == "topic"}
    core_terms = core_terms or {concept.term for concept in plan.concepts}
    if sum(" " in term for term in core_terms) >= 2:
        core_terms = (core_terms - INTENT_FRAMING) or core_terms
    title_terms = core_terms.intersection(field_matches["title"])
    abstract_terms = core_terms.intersection(field_matches["abstract"])
    text_terms = title_terms | abstract_terms
    topic_coverage = len(text_terms) / len(core_terms)
    context_terms = {concept.term for concept in plan.concepts if concept.source == "domain"}
    text_matches = set(field_matches["title"]) | set(field_matches["abstract"])
    missing_context = context_terms - (text_matches | set(field_matches["keywords"]) | set(field_matches["concepts"]))
    topic_match = topic_coverage >= 0.8 and (bool(title_terms) or topic_coverage == 1) and not missing_context
    if len(core_terms) <= 4:
        topic_match = topic_match and core_terms <= text_terms
    metadata_score = sum(
        _FIELD_WEIGHTS[field_name] * coverages[field_name] for field_name in fields
    )
    score = 100.0 * (0.64 * topic_coverage + 0.36 * metadata_score)
    scoped_roles = {"population", "setting", "method", "data", "exposure", "outcome", "comparator"}
    scope = [facet for facet in plan.facets if facet.role in scoped_roles and facet.origin == "topic"]
    scoped_text = f" {fields['title']} {fields['abstract']} "
    aligned_scope = [facet for facet in scope if _contains_phrase(scoped_text, normalize_for_match(facet.text))]
    investigation_text = [normalize_for_match(sentence) for sentence in
                          re.split(r"(?<=[.!?])\s+|\n+", abstract or "") if _INVESTIGATION.search(sentence)]
    direct_investigation = any(
        sum(any(_contains_phrase(sentence, variant) for variant in variant_map[term]) for term in core_terms)
        >= min(2, len(core_terms))
        for sentence in investigation_text
    )
    direct_title = len(title_terms) / len(core_terms) >= 0.65
    evidence_level = "direct_text" if topic_match and (direct_title or direct_investigation) else (
        "context_only" if text_terms else "insufficient"
    )
    if topic_match:
        # Phrase co-location helps separate direct investigation from a mention in background.
        directness = len(title_terms) / len(core_terms)
        score = 0.92 * score + 8 * directness
        if scope:
            score = 0.94 * score + 6 * len(aligned_scope) / len(scope)
        if evidence_level == "context_only":
            score = min(score, 62.0)
    if not topic_match:
        score = min(score, 54.0)
    score = round(min(100.0, max(0.0, score)), 1)
    title_coverage = round(coverages["title"], 3)
    category = _category_for(score, title_coverage, topic_match)

    combined_text = " ".join(
        fields[name] for name in ("title", "abstract", "keywords", "concepts", "venue")
    )
    matched_keywords: list[str] = []
    for keyword in plan.keywords:
        keyword_terms = [keyword] + plan.synonyms.get(keyword.lower(), [])
        if any(
            _contains_phrase(combined_text, normalize_for_match(variant))
            for variant in keyword_terms
            if normalize_for_match(variant)
        ):
            matched_keywords.append(keyword)

    breakdown = RelevanceBreakdown(
        title_coverage=round(coverages["title"], 3),
        abstract_coverage=round(coverages["abstract"], 3),
        keyword_coverage=round(coverages["keywords"], 3),
        concept_coverage=round(coverages["concepts"], 3),
        venue_coverage=round(coverages["venue"], 3),
    )

    unique_queries = list(dict.fromkeys(retrieval_queries))
    concept_preview = ", ".join(matched_concepts_all[:10]) or "none"
    explanation_parts = [
        f"Relevance {score:.1f}/100 ({_CATEGORY_LABELS[category]}).",
        (
            "Weighted concept coverage: "
            f"title {breakdown.title_coverage:.0%}, "
            f"abstract {breakdown.abstract_coverage:.0%}, "
            f"keywords {breakdown.keyword_coverage:.0%}, "
            f"provider concepts {breakdown.concept_coverage:.0%}, "
            f"venue {breakdown.venue_coverage:.0%}."
        ),
        f"Matched concepts: {concept_preview}.",
    ]
    if aligned_scope:
        explanation_parts.append("Explicit study context found: " + "; ".join(facet.text for facet in aligned_scope) + ".")
    if len(aligned_scope) < len(scope):
        explanation_parts.append("Some stated research constraints were not located in the available title or abstract. Check the original source.")
    if evidence_level == "context_only":
        explanation_parts.append("The available wording shows topical context. Direct investigation was not established by these signals.")
    if not abstract:
        explanation_parts.append("No abstract was available for scoring.")
    if unique_queries:
        explanation_parts.append(
            "Retrieved by query: " + " | ".join(f"'{query}'" for query in unique_queries[:3]) + "."
        )
    else:
        explanation_parts.append("Retrieved by direct identifier lookup (no search query).")
    explanation_parts.append("Citations and publication recency were not used in scoring.")

    return RelevanceAssessment(
        score=score,
        category=category,
        label=_CATEGORY_LABELS[category],
        topic_match=topic_match,
        evidence_level=evidence_level,
        missing_topic_terms=sorted((core_terms - text_terms) | missing_context),
        matched_concepts=matched_concepts_all[:30],
        matched_keywords=matched_keywords[:12],
        matched_fields=matched_fields,
        matched_terms=matched_variants_all[:20],
        retrieval_queries=unique_queries,
        breakdown=breakdown,
        explanation=" ".join(explanation_parts),
    )
