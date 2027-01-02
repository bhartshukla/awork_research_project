from __future__ import annotations

import re
from typing import Iterable
from app.services.research_intent import INTENT_FRAMING, research_facets

from app.schemas.literature import (
    ConceptTerm,
    GeneratedQuery,
    QueryPlan,
    ResearchInput,
    utc_now_iso,
)

_STOPWORDS = {
    "a",
    "about",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "been",
    "being",
    "between",
    "by",
    "can",
    "could",
    "do",
    "does",
    "for",
    "from",
    "has",
    "have",
    "how",
    "in",
    "into",
    "is",
    "it",
    "its",
    "may",
    "more",
    "most",
    "of",
    "on",
    "or",
    "our",
    "over",
    "should",
    "than",
    "that",
    "the",
    "their",
    "them",
    "there",
    "these",
    "they",
    "this",
    "those",
    "through",
    "to",
    "under",
    "understand",
    "understanding",
    "assess",
    "explore",
    "identify",
    "determine",
    "using",
    "via",
    "was",
    "we",
    "were",
    "what",
    "when",
    "where",
    "which",
    "who",
    "will",
    "with",
    "would",
    "your",
    "among", "affect", "affects", "influence", "influences", "links", "link",
    "dataset", "datasets", "indicators", "whether", "how",
    # Generic research wording that rarely distinguishes relevant papers.
    "analysis",
    "approach",
    "approaches",
    "applied",
    "application",
    "article",
    "evidence",
    "examine",
    "explore",
    "framework",
    "effect",
    "effects",
    "impact",
    "relationship",
    "future",
    "investigate",
    "literature",
    "method",
    "methodology",
    "paper",
    "papers",
    "potential",
    "reduce",
    "reduces",
    "reducing",
    "increase",
    "increases",
    "research",
    "review",
    "role",
    "studies",
    "study",
    "understanding",
    "use",
    "uses",
    "comment", "les", "des", "une", "dans", "sur", "pour", "est", "sont", "ils", "elles",
    "cómo", "como", "los", "las", "del", "sobre", "para", "qué", "que", "una", "por",
    "la", "le", "de", "en", "bajo", "sous", "influye", "influyen",
}

# Deterministic synonym groups. Each group expands every member to the others.
_SYNONYM_GROUPS: list[list[str]] = [
    ["ai", "artificial intelligence", "machine intelligence"],
    ["ml", "machine learning"],
    ["dl", "deep learning", "neural networks"],
    ["nlp", "natural language processing"],
    ["llm", "large language model", "large language models"],
    ["small language model", "small language models", "slm", "slms", "lightweight language model", "lightweight language models", "compact language model", "compact language models"],
    ["resource constrained device", "resource constrained devices", "edge device", "edge devices", "mobile device", "mobile devices", "on device inference", "edge deployment"],
    ["xai", "explainable ai", "explainable artificial intelligence"],
    ["healthcare", "health care", "health services"],
    ["india", "indian"],
    ["ehr", "electronic health record", "electronic health records"],
    ["emr", "electronic medical record", "electronic medical records"],
    ["covid-19", "covid 19", "sars-cov-2"],
    ["diabetes", "diabetic"],
    ["cancer", "oncology"],
    ["climate change", "global warming"],
    ["prediction", "predictions", "predict", "predicts", "predicting", "predictive modeling", "predictive modelling", "forecasting", "forecast"],
    ["diagnosis", "diagnostic"],
    ["telemedicine", "telehealth", "tele-health"],
    ["sustainability", "sustainable"],
    ["privacy", "data privacy"],
    ["algorithmic bias", "algorithmic fairness"],
    ["crop yield", "crop yields", "agricultural yield", "crop productivity"],
    ["urban trees", "urban tree canopy", "urban forest", "urban forestry", "street trees"],
    ["heat exposure", "thermal exposure", "heat stress"],
    ["school start times", "school start time", "school starting times", "school schedule"],
    ["student sleep", "adolescent sleep", "sleep duration", "sleep timing"],
    ["film reviews", "movie reviews", "movie review", "film review", "imdb reviews"],
    ["solar panel", "solar panels", "photovoltaic panel", "photovoltaic panels", "photovoltaic module", "photovoltaic modules", "pv modules"],
    ["recycling", "recycle", "recycled", "material recovery", "end of life"],
    ["retrieval augmented generation", "retrieval-augmented generation", "rag"],
    ["evaluation", "evaluating", "benchmarking", "assessment"],
    ["drought", "water stress", "water deficit", "sequía", "sequia", "sécheresse", "estrés hídrico", "déficit hídrico", "deficit hidrico"],
    ["maize", "corn", "maíz", "maiz"],
    ["yield", "grain yield", "rendimiento", "rendimiento de grano"],
    ["chaleur", "heat", "température", "temperature"],
    ["arbres urbains", "urban trees", "urban tree canopy", "street trees"],
    ["accessible online exams", "accessible online assessment", "accessible digital exams"],
    ["online exams", "online examinations", "online assessment", "digital exams", "remote assessment", "e assessment"],
    ["blind students", "students with visual impairments", "visually impaired students", "students with blindness"],
    ["income inequality", "income disparities", "socioeconomic inequality", "income distribution"],
    ["public library", "public libraries", "municipal library", "municipal libraries"],
    ["wheelchair users", "wheelchair user", "wheelchair accessibility", "wheelchair access"],
    ["public transit", "public transport", "public transportation", "mass transit"],
    ["flood mapping", "flood extent", "flood inundation mapping", "inundation extent"],
    ["satellite imagery", "satellite images", "satellite observations", "remote sensing imagery"],
    ["reading fluency", "oral reading fluency", "reading speed"],
]

SYNONYMS: dict[str, list[str]] = {}
for _group in _SYNONYM_GROUPS:
    for _term in _group:
        SYNONYMS[_term] = list(dict.fromkeys([*SYNONYMS.get(_term, []), *(_other for _other in _group if _other != _term)]))

_MULTIWORD_SYNONYM_KEYS = sorted(
    (key for key in SYNONYMS if " " in key), key=lambda key: (-len(key.split()), key)
)
_TOKEN_RE = re.compile(r"[^\W_]+(?:-[^\W_]+)*", re.UNICODE)
_CANONICAL_NAMES = {
    alias: canonical
    for canonical in ("small language model", "resource constrained device")
    for alias in SYNONYMS[canonical]
}
_SEARCH_NAMES = {"small language model": "small language models", "resource constrained device": "edge devices"}


def normalize_tokens(text: str) -> list[str]:
    return _TOKEN_RE.findall(text.lower())


def salient_tokens(text: str, limit: int | None = None) -> list[str]:
    tokens: list[str] = []
    seen: set[str] = set()
    for token in normalize_tokens(text):
        if len(token) < 2 or token in _STOPWORDS or token.isdigit():
            continue
        if token in seen:
            continue
        seen.add(token)
        tokens.append(token)
        if limit is not None and len(tokens) >= limit:
            break
    return tokens


def parse_keywords(value: str) -> list[str]:
    if not value:
        return []
    parts = re.split(r"[,;|\n]+", value)
    keywords: list[str] = []
    seen: set[str] = set()
    for part in parts:
        cleaned = re.sub(r"\s+", " ", part).strip()[:80]
        key = cleaned.lower()
        if cleaned and key not in seen:
            seen.add(key)
            keywords.append(cleaned)
        if len(keywords) >= 12:
            break
    return keywords


def _add_concept(
    concepts: dict[str, ConceptTerm], term: str, weight: int, source: str
) -> None:
    cleaned = re.sub(r"\s+", " ", term).strip().lower()
    if len(cleaned) < 2 or cleaned in _STOPWORDS:
        return
    if not any(character.isalpha() for character in cleaned):
        return
    existing = concepts.get(cleaned)
    if existing is None or weight > existing.weight:
        concepts[cleaned] = ConceptTerm(term=cleaned, weight=weight, source=source)


def _add_text_concepts(
    concepts: dict[str, ConceptTerm], text: str, weight: int, source: str, limit: int
) -> None:
    tokens = normalize_tokens(text.replace("-", " "))
    if not tokens:
        return
    consumed: set[int] = set()
    phrase_added = 0
    for phrase in _MULTIWORD_SYNONYM_KEYS:
        phrase_tokens = phrase.split()
        length = len(phrase_tokens)
        for start in range(0, len(tokens) - length + 1):
            if any(index in consumed for index in range(start, start + length)):
                continue
            if tokens[start : start + length] == phrase_tokens:
                _add_concept(concepts, phrase, weight, source)
                for index in range(start, start + length):
                    consumed.add(index)
                phrase_added += 1
                break
        if phrase_added >= limit:
            break
    added_terms = 0
    for index, token in enumerate(tokens):
        if index in consumed:
            continue
        if len(token) < 2 or token in _STOPWORDS or token.isdigit():
            continue
        _add_concept(concepts, token, weight, source)
        added_terms += 1
        if added_terms >= limit:
            break


def _dedupe_queries(candidates: Iterable[tuple[str, str, str]]) -> list[GeneratedQuery]:
    queries: list[GeneratedQuery] = []
    seen: set[str] = set()
    for text, source, reason in candidates:
        cleaned = re.sub(r"\s+", " ", text).strip()
        if not cleaned:
            continue
        key = cleaned.lower()
        if key in seen:
            continue
        seen.add(key)
        queries.append(
            GeneratedQuery(
                id=f"q{len(queries) + 1}",
                text=text if source == "topic" else cleaned,
                source=source,
                reason=reason,
            )
        )
        if len(queries) >= 6:
            break
    return queries


def expand_query(research_input: ResearchInput) -> QueryPlan:
    topic = research_input.topic.strip()
    domain = research_input.domain.strip()
    objective = research_input.objective.strip()
    context = research_input.context.strip()
    keywords = parse_keywords(research_input.keywords)

    concepts: dict[str, ConceptTerm] = {}
    # French inverted pronouns and common Romance-language question phrasing
    # add no searchable subject. Keep the submitted wording in the public plan.
    topic_for_concepts = re.sub(r"-(?:il|ils|elle|elles)\b", "", topic, flags=re.I)
    topic_for_concepts = re.sub(r"\b(?:réduisent|diminuent|efectos|efecto)\b", "", topic_for_concepts, flags=re.I)
    multilingual_topic = re.search(r"\b(?:comment|arbres urbains|rendimiento|ma[ií]z|sequ[ií]a|h[ií]drico)\b", topic, re.I)
    if multilingual_topic:
        topic_for_concepts = re.sub(r"\b(?:la|le|bajo|sous|au|aux|en)\b", "", topic_for_concepts, flags=re.I)
    _add_text_concepts(concepts, topic_for_concepts, 3, "topic", limit=12)
    if multilingual_topic:
        concepts.pop("de", None)
    for term in list(concepts):
        if canonical := _CANONICAL_NAMES.get(term):
            concepts.pop(term)
            _add_concept(concepts, canonical, 3, "topic")
    for keyword in keywords:
        key = keyword.lower()
        if key in SYNONYMS and " " in key:
            _add_concept(concepts, key, 3, "keywords")
        elif " " in key and key in _MULTIWORD_SYNONYM_KEYS:
            _add_concept(concepts, key, 3, "keywords")
        else:
            for token in normalize_tokens(keyword):
                _add_concept(concepts, token, 3, "keywords")
    if domain:
        _add_text_concepts(concepts, domain, 2, "domain", limit=8)
    if objective:
        _add_text_concepts(concepts, objective, 1, "objective", limit=8)
    if context:
        _add_text_concepts(concepts, context, 1, "context", limit=6)

    # Keep the plan bounded and stable: highest-weight concepts first, then insertion order.
    ordered_concepts = sorted(
        enumerate(concepts.values()), key=lambda pair: (-pair[1].weight, pair[0])
    )
    concept_list = [concept for _, concept in ordered_concepts[:40]]

    synonyms_used: dict[str, list[str]] = {}
    for concept in concept_list:
        variants = SYNONYMS.get(concept.term.lower())
        if variants:
            synonyms_used[concept.term] = list(variants)

    keyword_phrase = " ".join(keywords)
    domain_token = domain
    objective_terms = " ".join(salient_tokens(objective, limit=6))
    context_terms = " ".join(salient_tokens(context, limit=5))

    enriched_parts = [topic]
    if keyword_phrase:
        enriched_parts.append(keyword_phrase)
    if domain and domain.lower() not in topic.lower():
        enriched_parts.append(domain)
    enriched = " ".join(enriched_parts)
    if enriched.lower() == topic.lower():
        enriched = ""
        if objective_terms:
            enriched = f"{topic} {objective_terms}"
        elif context_terms:
            enriched = f"{topic} {context_terms}"

    candidates: list[tuple[str, str, str]] = [
        (
            research_input.topic,
            "topic",
            "Original research topic preserved verbatim.",
        )
    ]
    translated = {
        "arbres urbains": "urban trees", "chaleur": "heat exposure",
        "sécheresse": "drought", "sequía": "drought", "sequia": "drought",
        "déficit hídrico": "water deficit", "deficit hidrico": "water deficit", "estrés hídrico": "water stress",
        "rendimiento": "yield", "rendimiento de grano": "grain yield", "maíz": "maize", "maiz": "maize",
    }
    topic_terms = [concept.term for concept in concept_list if concept.source == "topic"]
    facets, notes = research_facets(research_input, topic_terms)
    if any(term in translated for term in topic_terms):
        candidates.append((
            " ".join(translated.get(term, term) for term in topic_terms),
            "focused_topic",
            "Searches for the same concepts in English-language indexes.",
        ))
    if enriched:
        sources: list[str] = ["topic"]
        if keyword_phrase:
            sources.append("keywords")
        if domain and domain.lower() not in topic.lower():
            sources.append("domain")
        if not keyword_phrase and not domain:
            if objective_terms:
                sources.append("objective")
            elif context_terms:
                sources.append("context")
            else:
                sources.append("synonyms")
        candidates.append(
            (
                enriched,
                "_".join(dict.fromkeys(sources)),
                "Topic combined with optional research intent fields for recall.",
            )
        )

    named_terms = [term for term in topic_terms if " " in term]
    compact_terms = topic_terms
    if len(named_terms) >= 2:
        compact_terms = [term for term in topic_terms if term not in INTENT_FRAMING]
    compact = " ".join(_SEARCH_NAMES.get(term, term) for term in compact_terms)
    if compact and compact.casefold() != " ".join(normalize_tokens(topic)):
        candidates.append((
            compact,
            "focused_topic",
            "Searches the topic concepts without question phrasing and generic research terms.",
        ))

    if domain and domain.lower() not in topic.lower():
        candidates.append(
            (
                f"{topic} {domain}",
                "topic_domain",
                "Adds the user-provided research domain.",
            )
        )

    if synonyms_used:
        for concept in concept_list:
            if concept.source != "topic" or concept.term not in synonyms_used:
                continue
            parts = re.split(r"[-\s]+", concept.term)
            pattern = r"(?<!\w)" + r"[-\s]+".join(map(re.escape, parts)) + r"(?!\w)"
            variant = next((value for value in synonyms_used[concept.term]
                            if re.search(r"\w+[\s-]+\w+", value)), synonyms_used[concept.term][0])
            rewritten, count = re.subn(pattern, lambda _match: variant, topic, count=1, flags=re.I)
            if not count:
                continue
            candidates.append(
                (
                    rewritten,
                    "synonym_expansion",
                    "Uses an alternate name for a topic concept while keeping the other constraints.",
                )
            )
            break

    if objective_terms:
        candidates.append(
            (
                f"{topic} {objective_terms}",
                "topic_objective",
                "Adds salient terms from the research objective.",
            )
        )

    if context_terms:
        candidates.append(
            (
                f"{topic} {context_terms}",
                "topic_context",
                "Adds salient terms from the research context.",
            )
        )

    if keyword_phrase and domain and domain_token.lower() not in keyword_phrase.lower():
        candidates.append(
            (
                f"{keyword_phrase} {domain_token}",
                "keywords_domain",
                "Combines user-provided keywords with the research domain.",
            )
        )

    queries = _dedupe_queries(candidates)

    return QueryPlan(
        original_topic=research_input.topic,
        normalized_input=ResearchInput(
            topic=topic,
            domain=domain,
            objective=objective,
            keywords=", ".join(keywords),
            context=context,
        ),
        keywords=keywords,
        concepts=concept_list,
        synonyms=synonyms_used,
        queries=queries,
        facets=facets,
        interpretation_notes=notes,
        generated_at=utc_now_iso(),
    )
