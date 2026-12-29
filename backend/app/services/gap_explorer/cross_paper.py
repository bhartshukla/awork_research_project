"""Deterministic cross-paper research intelligence engine.

Runs over the retrieved corpus only. It builds structured per-paper comparison
fields from actual metadata/abstract/full-text sentences and already-extracted
author evidence, detects potential contradictions where two independent papers
report opposing stances on a shared focus (rejecting wording-only differences),
validates candidate gaps against corpus-scoped criteria, and links validated
gaps to deterministic research questions. Missing fields stay ``Unknown`` and
are never filled by inference.
"""

from __future__ import annotations

import re
from typing import Any, Dict, List, Optional, Sequence, Set, Tuple

from app.schemas.gap_explorer import (
    AI_CROSS_PAPER_DISCLAIMER,
    AUTHOR_FUTURE_DIRECTION_LABEL,
    AUTHOR_LIMITATION_LABEL,
    CONTRADICTION_DISCLAIMER,
    CROSS_PAPER_METHOD_NOTE,
    CROSS_PAPER_NOTE,
    GAP_LABEL,
    VALIDATED_GAP_DISCLAIMER,
    VALIDATION_METHOD_NOTE,
    ComparisonField,
    ContradictionFinding,
    CrossPaperIntelligence,
    CrossPaperSummary,
    GapAICrossPaperInterpretation,
    GapAIRejectedClaim,
    GapEvidenceExcerpt,
    GapFinding,
    GapPaperRecord,
    GapQuestion,
    GapSupportingPaper,
    GapValidation,
    PaperComparison,
    RejectedContradiction,
    ValidatedGap,
    ValidationCriterion,
)
from app.services.gap_explorer.mining import (
    FUTURE_CUE,
    LIMITATION_CUE,
    _METHOD_LEXICON,
    _POPULATION_LEXICON,
    _build_evidence_coverage,
    _build_supporting_papers,
    _extract_dataset_mentions,
    _has_global_overclaim,
    _stable_id,
    clean_excerpt,
    content_terms,
    exact_pdf_page_number,
    salient_terms,
    split_sentences,
    utc_timestamp,
)

_UNKNOWN_VALUE = "Unknown"
_UNKNOWN_FIELD_NOTE = (
    "Not reported in the retrieved metadata or accessible full text; recorded as "
    "Unknown and not treated as evidence of absence. No value was inferred."
)

FIELD_LABELS: Dict[str, str] = {
    "objectives": "Objectives",
    "research_questions": "Research questions",
    "methodology": "Methodology",
    "datasets_samples": "Datasets / samples",
    "context_geography": "Context / geography",
    "findings_conclusions": "Findings / conclusions",
    "author_limitations": AUTHOR_LIMITATION_LABEL,
    "future_directions": AUTHOR_FUTURE_DIRECTION_LABEL,
}

# ------------------------------------------------------------------ text cues

_OBJECTIVE_CUE = re.compile(
    r"\b(?:this\s+(?:study|paper|article|review|research|work)\s+"
    r"(?:aims?|seeks?|sets\s+out|investigates?|examines?|explores?|evaluates?|"
    r"analy[sz]es?|assesses?|tests?)|"
    r"we\s+(?:aim|seek|set\s+out|investigate|examine|explore|evaluate|analy[sz]e|"
    r"assess|test|study|compare)|"
    r"the\s+(?:aim|objective|purpose|goal)\s+of\s+(?:this|the)\s+"
    r"(?:study|paper|research|review|article|work)|"
    r"our\s+(?:aim|objective|purpose|goal)|"
    r"(?:study|research)\s+objectives?\s+(?:is|are|was|were))\b",
    re.I,
)
_RESEARCH_QUESTION_CUE = re.compile(
    r"\b(?:research\s+questions?|we\s+ask|this\s+(?:study|paper|article)\s+asks|"
    r"the\s+question\s+(?:is|was)|address(?:es)?\s+the\s+question|RQ\d)\b",
    re.I,
)
_FINDING_CUE = re.compile(
    r"\b(?:we\s+(?:find|found|show|showed|demonstrate|demonstrated|observe|observed|"
    r"conclude|concluded|report|reported|reveal|revealed)|"
    r"results?\s+(?:show|shows|showed|indicate|indicates|indicated|suggest|suggests|"
    r"suggested|reveal|revealed|demonstrate|demonstrated)|"
    r"findings?\s+(?:show|shows|indicate|indicates|suggest|suggests|reveal|revealed|"
    r"demonstrate|demonstrated)|"
    r"our\s+(?:results?|findings?|analysis)\s+(?:show|shows|indicate|indicates|suggest|"
    r"suggests|reveal|revealed|demonstrate|demonstrated)|"
    r"this\s+(?:study|paper|research)\s+(?:found|finds|shows|showed|demonstrates|"
    r"demonstrated|concludes|concluded)|"
    r"in\s+conclusion|overall,?\s+(?:we|the|our))\b",
    re.I,
)
_FINDING_SKIP = re.compile(
    r"^(?:future|further)\s+(?:research|work|studies|study)\b|"
    r"^(?:a|one|the)\s+(?:major\s+|main\s+|key\s+)?limitations?\b|"
    r"^(?:this|the|our)\s+(?:study|paper|work|research)\s+(?:is|was)\s+"
    r"(?:limited|restricted)\b",
    re.I,
)

_CONTEXT_LEXICON: List[Tuple[str, re.Pattern[str]]] = [
    (
        "United States",
        re.compile(r"\b(?:United\s+States|U\.S\.|USA|American\s+(?:sample|context|schools?))\b", re.I),
    ),
    (
        "United Kingdom",
        re.compile(r"\b(?:United\s+Kingdom|U\.K\.|UK|Britain|British)\b", re.I),
    ),
    ("Europe", re.compile(r"\b(?:Europe|European|EU)\b", re.I)),
    ("China", re.compile(r"\b(?:China|Chinese)\b", re.I)),
    ("India", re.compile(r"\b(?:India|Indian)\b", re.I)),
    ("Africa", re.compile(r"\b(?:Africa|African|sub-?Saharan)\b", re.I)),
    (
        "Latin America",
        re.compile(r"\b(?:Latin\s+America|Brazil|Mexico|Chile|Colombia|Argentina)\b", re.I),
    ),
    ("Asia", re.compile(r"\b(?:Asia|Asian|Japan|South\s+Korea|Singapore)\b", re.I)),
    (
        "Low- and middle-income countries",
        re.compile(r"\b(?:low[- ]and[- ]middle[- ]income|LMICs?|developing\s+countries?)\b", re.I),
    ),
    (
        "Rural contexts",
        re.compile(r"\b(?:rural|villages?|remote\s+communities)\b", re.I),
    ),
    ("Urban contexts", re.compile(r"\b(?:urban|metropolitan|cities)\b", re.I)),
    (
        "Schools & higher education",
        re.compile(
            r"\b(?:schools?|classrooms?|universities?|colleges?|higher\s+education|K-12)\b",
            re.I,
        ),
    ),
    (
        "Clinical settings",
        re.compile(
            r"\b(?:clinics?|hospitals?|primary\s+care|healthcare\s+settings?|clinical\s+settings?)\b",
            re.I,
        ),
    ),
    (
        "Workplaces",
        re.compile(r"\b(?:workplaces?|firms?|companies|organi[sz]ations?)\b", re.I),
    ),
    (
        "Online contexts",
        re.compile(r"\b(?:online|web-based|remote\s+learning|digital\s+platforms?)\b", re.I),
    ),
]


def _normalize_space(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def _provider_for(paper: GapPaperRecord) -> str:
    if paper.first_provider:
        return paper.first_provider
    if paper.providers:
        return paper.providers[0]
    return (paper.source or "unknown").strip().lower().split(" ")[0] or "unknown"


def _canonical_url(paper: GapPaperRecord) -> Optional[str]:
    if isinstance(paper.url, str) and re.match(r"^https?://", paper.url.strip()):
        return paper.url.strip()
    if paper.doi:
        return f"https://doi.org/{paper.doi}"
    return None


def _make_evidence(
    paper: GapPaperRecord,
    sentence: str,
    *,
    section: str,
    access_level: str,
    method: str,
    extracted_at: str,
    pages: Optional[Sequence[Dict[str, Any]]] = None,
) -> GapEvidenceExcerpt:
    full_sentence = _normalize_space(sentence)
    excerpt, truncated = clean_excerpt(full_sentence, 650)
    provider = _provider_for(paper)
    doi = paper.doi.lower() if paper.doi else None
    norm = full_sentence.lower()
    evidence_id = _stable_id(
        "ev-cross",
        f"{paper.id}|{section}|{access_level}|{method}|{norm}",
    )
    return GapEvidenceExcerpt(
        id=evidence_id,
        paper_id=paper.id,
        paper_title=paper.title,
        doi=doi,
        provider=provider,
        providers=list(paper.providers or [provider]),
        canonical_url=_canonical_url(paper),
        year=paper.publication_year,
        section=section,
        excerpt=excerpt,
        access_level=access_level,
        extracted_at=extracted_at,
        extraction_method=method,
        page_number=exact_pdf_page_number(full_sentence, pages or []),
        truncated=truncated,
        original_excerpt=full_sentence if truncated else None,
        verbatim=True,
        normalization="punctuation_preserved_whitespace_collapsed",
    )


def _paper_scopes(
    paper: GapPaperRecord,
    full_text: str,
) -> Tuple[List[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]], List[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]]]:
    """Return (abstract_sentences, full_text_sentences) with provenance metadata."""
    abstract_sentences: List[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]] = []
    if paper.abstract:
        for sentence in split_sentences(paper.abstract)[:60]:
            abstract_sentences.append(
                (sentence, "abstract", "abstract", "abstract", None)
            )
    full_sentences: List[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]] = []
    text = (full_text or "")[:80_000]
    if text:
        for sentence in split_sentences(text)[:120]:
            full_sentences.append(
                (sentence, "full_text", "full_text", "full_text", None)
            )
    return abstract_sentences, full_sentences


def _unknown_field(key: str) -> ComparisonField:
    return ComparisonField(
        key=key,
        label=FIELD_LABELS[key],
        value=_UNKNOWN_VALUE,
        status="unknown",
        basis="not_reported",
        evidence=[],
        note=_UNKNOWN_FIELD_NOTE,
    )


def _known_field(
    key: str,
    value: str,
    *,
    basis: str,
    evidence: Sequence[GapEvidenceExcerpt],
) -> ComparisonField:
    return ComparisonField(
        key=key,
        label=FIELD_LABELS[key],
        value=value,
        status="reported",
        basis=basis,
        evidence=list(evidence),
        note=(
            f"Derived from {basis.replace('_', ' ')} evidence with "
            f"{len(evidence)} verbatim excerpt(s); see attached provenance."
        ),
    )


def _basis_rank(bases: Set[str]) -> str:
    for candidate in ("full_text", "abstract", "metadata"):
        if candidate in bases:
            return candidate
    return "not_reported"


def _sentence_match(
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    pattern: re.Pattern[str],
) -> Optional[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]]:
    for scope in (abstract_sentences, full_sentences):
        for sentence, section, access_level, _group, pages in scope:
            if pattern.search(sentence):
                return (sentence, section, access_level, _group, pages)
    return None


def _cap_value(text: str, limit: int = 360) -> str:
    cleaned = _normalize_space(text)
    if len(cleaned) <= limit:
        return cleaned
    cut = cleaned[: limit - 3]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:-") + "..."


# ------------------------------------------------------------------ comparison


def _build_objectives(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    hit = _sentence_match(abstract_sentences, full_sentences, _OBJECTIVE_CUE)
    if not hit:
        return _unknown_field("objectives")
    sentence, section, access_level, _group, pages = hit
    evidence = _make_evidence(
        paper,
        sentence,
        section=section,
        access_level=access_level,
        method=f"{'abstract' if access_level == 'abstract' else 'full_text'}_objective_cue_sentence",
        extracted_at=extracted_at,
        pages=pages,
    )
    return _known_field(
        "objectives",
        _cap_value(sentence, 340),
        basis=access_level,
        evidence=[evidence],
    )


def _build_research_questions(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    selected: List[Tuple[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]], str, str, str, str]] = []
    seen: Set[str] = set()
    for group_name, scope in (("abstract", abstract_sentences), ("full_text", full_sentences)):
        for item in scope:
            sentence = item[0]
            norm = _normalize_space(sentence).lower()
            if norm in seen:
                continue
            is_question = sentence.rstrip().endswith("?") or bool(
                _RESEARCH_QUESTION_CUE.search(sentence)
            )
            if not is_question:
                continue
            seen.add(norm)
            selected.append((item, group_name, item[1], item[2], item[3]))
            if len(selected) >= 2:
                break
        if len(selected) >= 2:
            break
    if not selected:
        return _unknown_field("research_questions")
    evidence: List[GapEvidenceExcerpt] = []
    values: List[str] = []
    bases: Set[str] = set()
    for item, group_name, section, access_level, _group in selected:
        sentence = item[0]
        evidence.append(
            _make_evidence(
                paper,
                sentence,
                section=section,
                access_level=access_level,
                method=f"{group_name}_research_question_sentence",
                extracted_at=extracted_at,
                pages=item[4],
            )
        )
        values.append(_cap_value(sentence, 220))
        bases.add(access_level)
    return _known_field(
        "research_questions",
        _cap_value(" | ".join(values), 380),
        basis=_basis_rank(bases),
        evidence=evidence,
    )


def _lexicon_matches(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    lexicon: Sequence[Tuple[str, str, re.Pattern[str]]],
    *,
    field_key: str,
    extracted_at: str,
    max_labels: int = 6,
    max_evidence: int = 4,
) -> Tuple[List[str], List[GapEvidenceExcerpt], str]:
    labels: List[str] = []
    evidence: List[GapEvidenceExcerpt] = []
    bases: Set[str] = set()
    title = _normalize_space(paper.title or "")
    for _key, label, pattern in lexicon:
        if label in labels:
            continue
        if len(labels) >= max_labels:
            break
        matched = _sentence_match(abstract_sentences, full_sentences, pattern)
        if matched:
            sentence, section, access_level, _group, pages = matched
            labels.append(label)
            bases.add(access_level)
            if len(evidence) < max_evidence:
                evidence.append(
                    _make_evidence(
                        paper,
                        sentence,
                        section=section,
                        access_level=access_level,
                        method=f"{access_level}_{field_key}_cue_sentence",
                        extracted_at=extracted_at,
                        pages=pages,
                    )
                )
            continue
        if title and pattern.search(title):
            labels.append(label)
            bases.add("metadata")
            if len(evidence) < max_evidence:
                evidence.append(
                    _make_evidence(
                        paper,
                        title,
                        section="title",
                        access_level="metadata",
                        method=f"title_{field_key}_cue",
                        extracted_at=extracted_at,
                    )
                )
    return labels, evidence, _basis_rank(bases)


def _build_methodology(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    labels, evidence, basis = _lexicon_matches(
        paper,
        abstract_sentences,
        full_sentences,
        _METHOD_LEXICON,
        field_key="method",
        extracted_at=extracted_at,
    )
    if not labels:
        return _unknown_field("methodology")
    return _known_field(
        "methodology",
        "; ".join(labels),
        basis=basis,
        evidence=evidence,
    )


def _build_datasets_samples(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    title = _normalize_space(paper.title or "")
    # Write a provenance record for one named item, preferring an exact sentence
    # that mentions it, then the title when it is only present in metadata.
    evidence: List[GapEvidenceExcerpt] = []
    bases: Set[str] = set()

    def locate(name: str, field: str) -> bool:
        needle = name.lower()
        for group_name, scope in (("abstract", abstract_sentences), ("full_text", full_sentences)):
            for item in scope:
                sentence = item[0]
                if needle in sentence.lower():
                    bases.add(item[2])
                    if len(evidence) < 5:
                        evidence.append(
                            _make_evidence(
                                paper,
                                sentence,
                                section=item[1],
                                access_level=item[2],
                                method=f"{group_name}_{field}_mention_sentence",
                                extracted_at=extracted_at,
                                pages=item[4],
                            )
                        )
                    return True
        if needle in title.lower():
            bases.add("metadata")
            if len(evidence) < 5:
                evidence.append(
                    _make_evidence(
                        paper,
                        title,
                        section="title",
                        access_level="metadata",
                        method=f"title_{field}_mention",
                        extracted_at=extracted_at,
                    )
                )
            return True
        return False

    datasets: List[str] = []
    for name in _extract_dataset_mentions(title):
        if name not in datasets:
            datasets.append(name)
    for scope in (abstract_sentences, full_sentences):
        text = " ".join(item[0] for item in scope)[:60_000]
        for name in _extract_dataset_mentions(text):
            if name not in datasets:
                datasets.append(name)
    datasets = datasets[:5]
    for name in datasets:
        locate(name, "dataset")

    population_labels: List[str] = []
    for _key, label, pattern in _POPULATION_LEXICON:
        hit = _sentence_match(abstract_sentences, full_sentences, pattern)
        if hit:
            population_labels.append(label)
            bases.add(hit[2])
            if len(evidence) < 5:
                evidence.append(
                    _make_evidence(
                        paper,
                        hit[0],
                        section=hit[1],
                        access_level=hit[2],
                        method=f"{hit[2]}_sample_population_cue_sentence",
                        extracted_at=extracted_at,
                        pages=hit[4],
                    )
                )
        elif title and pattern.search(title):
            population_labels.append(label)
            bases.add("metadata")
            if len(evidence) < 5:
                evidence.append(
                    _make_evidence(
                        paper,
                        title,
                        section="title",
                        access_level="metadata",
                        method="title_sample_population_cue",
                        extracted_at=extracted_at,
                    )
                )

    parts: List[str] = []
    if datasets:
        parts.append("Datasets named: " + ", ".join(datasets))
    if population_labels:
        parts.append("Samples/populations detected: " + "; ".join(population_labels[:4]))
    if not parts:
        return _unknown_field("datasets_samples")
    return _known_field(
        "datasets_samples",
        _cap_value(" | ".join(parts), 340),
        basis=_basis_rank(bases),
        evidence=evidence,
    )


def _build_context_geography(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    labels: List[str] = []
    evidence: List[GapEvidenceExcerpt] = []
    bases: Set[str] = set()
    title = _normalize_space(paper.title or "")
    for label, pattern in _CONTEXT_LEXICON:
        if len(labels) >= 5:
            break
        hit = _sentence_match(abstract_sentences, full_sentences, pattern)
        if hit:
            labels.append(label)
            bases.add(hit[2])
            if len(evidence) < 4:
                evidence.append(
                    _make_evidence(
                        paper,
                        hit[0],
                        section=hit[1],
                        access_level=hit[2],
                        method=f"{hit[2]}_context_geography_cue_sentence",
                        extracted_at=extracted_at,
                        pages=hit[4],
                    )
                )
        elif title and pattern.search(title):
            labels.append(label)
            bases.add("metadata")
            if len(evidence) < 4:
                evidence.append(
                    _make_evidence(
                        paper,
                        title,
                        section="title",
                        access_level="metadata",
                        method="title_context_geography_cue",
                        extracted_at=extracted_at,
                    )
                )
    if not labels:
        return _unknown_field("context_geography")
    return _known_field(
        "context_geography",
        "; ".join(labels),
        basis=_basis_rank(bases),
        evidence=evidence,
    )


def _build_findings(
    paper: GapPaperRecord,
    abstract_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    full_sentences: Sequence[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]]],
    *,
    extracted_at: str,
) -> ComparisonField:
    selected: List[Tuple[Tuple[str, str, str, str, Optional[Sequence[Dict[str, Any]]]], str]] = []
    seen: Set[str] = set()
    # Prefer explicit result cues; if none, fall back conservatively to
    # declarative sentences carrying a resolved positive/negative stance cue.
    for allow_stance_fallback in (False, True):
        for group_name, scope in (("abstract", abstract_sentences), ("full_text", full_sentences)):
            for item in scope:
                sentence = item[0]
                if (
                    LIMITATION_CUE.search(sentence)
                    or FUTURE_CUE.search(sentence)
                ):
                    continue
                if _FINDING_SKIP.search(sentence):
                    continue
                if _FINDING_CUE.search(sentence):
                    pass
                elif allow_stance_fallback and (
                    not _OBJECTIVE_CUE.search(sentence)
                    and not sentence.rstrip().endswith("?")
                    and any(
                        info["signs"] and not info["ambiguous"]
                        for info in _predicate_occurrences(sentence).values()
                    )
                ):
                    pass
                else:
                    continue
                norm = _normalize_space(sentence).lower()
                if norm in seen:
                    continue
                seen.add(norm)
                selected.append((item, group_name))
                if len(selected) >= 2:
                    break
            if len(selected) >= 2:
                break
        if selected:
            break
    if not selected:
        return _unknown_field("findings_conclusions")
    evidence: List[GapEvidenceExcerpt] = []
    values: List[str] = []
    bases: Set[str] = set()
    for item, group_name in selected:
        sentence, section, access_level, _group, pages = item
        evidence.append(
            _make_evidence(
                paper,
                sentence,
                section=section,
                access_level=access_level,
                method=f"{group_name}_finding_cue_sentence",
                extracted_at=extracted_at,
                pages=pages,
            )
        )
        values.append(_cap_value(sentence, 220))
        bases.add(access_level)
    return _known_field(
        "findings_conclusions",
        _cap_value(" | ".join(values), 380),
        basis=_basis_rank(bases),
        evidence=evidence,
    )


def _build_author_evidence_field(
    key: str,
    paper: GapPaperRecord,
    evidence_items: Sequence[GapEvidenceExcerpt],
) -> ComparisonField:
    items = [ev for ev in evidence_items if ev.paper_id == paper.id][:3]
    if not items:
        return _unknown_field(key)
    bases = {ev.access_level for ev in items}
    values = [_cap_value(ev.excerpt, 220) for ev in items]
    return _known_field(
        key,
        _cap_value(" | ".join(values), 380),
        basis=_basis_rank(bases),
        evidence=items,
    )


def compare_paper(
    paper: GapPaperRecord,
    full_text: str,
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    *,
    extracted_at: Optional[str] = None,
    full_text_pages: Optional[Sequence[Dict[str, Any]]] = None,
) -> PaperComparison:
    stamp = extracted_at or paper.retrieved_at or utc_timestamp()
    abstract_sentences, full_sentences = _paper_scopes(paper, full_text)
    # Attach page data to full-text sentence tuples for exact page lookup.
    if full_text_pages:
        full_sentences = [
            (sentence, section, access_level, group, full_text_pages)
            for sentence, section, access_level, group, _pages in full_sentences
        ]
    objectives = _build_objectives(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    questions = _build_research_questions(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    methodology = _build_methodology(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    datasets = _build_datasets_samples(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    context = _build_context_geography(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    findings = _build_findings(
        paper, abstract_sentences, full_sentences, extracted_at=stamp
    )
    author_limitations = _build_author_evidence_field(
        "author_limitations", paper, limitations
    )
    future_directions = _build_author_evidence_field(
        "future_directions", paper, future_work
    )
    fields = [
        objectives,
        questions,
        methodology,
        datasets,
        context,
        findings,
        author_limitations,
        future_directions,
    ]
    unknown_fields = [field.key for field in fields if field.status == "unknown"]
    evidence_ids: Set[str] = set()
    for field in fields:
        for ev in field.evidence:
            evidence_ids.add(ev.id)
    if full_text.strip():
        access_level = "full_text"
    elif paper.abstract:
        access_level = "abstract"
    else:
        access_level = "metadata"
    return PaperComparison(
        paper_id=paper.id,
        title=paper.title,
        year=paper.publication_year,
        authors=list(paper.authors or []),
        doi=paper.doi.lower() if paper.doi else None,
        journal=paper.journal,
        source=paper.source,
        providers=list(paper.providers or [_provider_for(paper)]),
        canonical_url=_canonical_url(paper),
        access_level=access_level,
        evidence_excerpt_count=len(evidence_ids),
        objectives=objectives,
        research_questions=questions,
        methodology=methodology,
        datasets_samples=datasets,
        context_geography=context,
        findings_conclusions=findings,
        author_limitations=author_limitations,
        future_directions=future_directions,
        unknown_fields=unknown_fields,
        note=CROSS_PAPER_NOTE,
    )


def compare_papers(
    papers: Sequence[GapPaperRecord],
    full_texts: Optional[Dict[str, str]] = None,
    limitations: Sequence[GapEvidenceExcerpt] = (),
    future_work: Sequence[GapEvidenceExcerpt] = (),
    *,
    extracted_at: Optional[str] = None,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
) -> List[PaperComparison]:
    texts = full_texts or {}
    pages = full_text_pages or {}
    stamp = extracted_at or utc_timestamp()
    return [
        compare_paper(
            paper,
            texts.get(paper.id, ""),
            limitations,
            future_work,
            extracted_at=stamp,
            full_text_pages=pages.get(paper.id),
        )
        for paper in papers
    ]


# ------------------------------------------------------------------ contradictions

# Final stance sign convention: +1 = supportive/asserted positive effect or
# association; -1 = null/negative/harmful/limiting effect or association.
_EFFECT_POSITIVE_RE = re.compile(
    r"\b(?:improv(?:e|es|ed|ing|ement|ements)|enhanc(?:e|es|ed|ing|ement|ements)|"
    r"increas(?:e|es|ed|ing)|boost(?:s|ed|ing)?|strengthen(?:s|ed|ing)?|"
    r"outperform(?:s|ed|ing)?|benefit(?:s|ed|ing|ial)?|effective(?:ly|ness)?|"
    r"better|higher|greater|superior|expand(?:s|ed|ing)?|"
    r"advanc(?:e|es|ed|ing)|promot(?:e|es|ed|ing)|"
    r"facilitat(?:e|es|ed|ing)|enabl(?:e|es|ed|ing)|"
    r"succeed(?:s|ed|ing)?|support(?:s|ed|ing)?)\b",
    re.I,
)
_EFFECT_NEGATIVE_RE = re.compile(
    r"\b(?:reduc(?:e|es|ed|ing|tion|tions)|decreas(?:e|es|ed|ing)|"
    r"lower(?:s|ed|ing)?|declin(?:e|es|ed|ing)|diminish(?:es|ed|ing)?|"
    r"weaken(?:s|ed|ing)?|impair(?:s|ed|ing|ment)?|harm(?:s|ed|ing|ful)?|"
    r"undermin(?:e|es|ed|ing)|worsen(?:s|ed|ing)?|worse|poorer|inferior|"
    r"fail(?:s|ed|ing|ure)?|ineffective|limit(?:s|ed|ing)?|"
    r"restrict(?:s|ed|ing|ion)?|block(?:s|ed|ing)?|prevent(?:s|ed|ing)?|"
    r"hinder(?:s|ed|ing)?|hamper(?:s|ed|ing)?|obstruct(?:s|ed|ing)?|"
    r"erod(?:e|es|ed|ing)|degrad(?:e|es|ed|ing)|damag(?:e|es|ed|ing)|"
    r"discourag(?:e|es|ed|ing))\b",
    re.I,
)
_ASSOCIATION_RE = re.compile(
    r"\b(?:associat(?:e|es|ed|ing|ion|ions)|correlat(?:e|es|ed|ing|ion|ions)|"
    r"predict(?:s|ed|ing|or|ors|ive)?|relat(?:e|es|ed|ing|ionship|ionships)|"
    r"link(?:s|ed|ing)?|differ(?:s|ed|ing|ence|ences))\b",
    re.I,
)
_NEGATION_RE = re.compile(
    r"\b(?:not|no|never|none|neither|nor|without|cannot|can't|doesn't|don't|"
    r"didn't|isn't|aren't|wasn't|weren't|hasn't|haven't|hadn't|won't|wouldn't|"
    r"shouldn't|couldn't|fail(?:s|ed)?\s+to|unable\s+to|absence\s+of|lack(?:s|ed|ing)?\s+of)\b",
    re.I,
)
_NEGATIVE_MODIFIER_RE = re.compile(
    r"\b(?:negatively|negative|inverse(?:ly)?|weak(?:ly)?|poor(?:ly)?|"
    r"absent|no\s+longer)\b",
    re.I,
)
_CLAUSE_SPLIT_RE = re.compile(
    r"[,;:]|\b(?:but|while|whereas|although|though|however|yet)\b",
    re.I,
)
_SCOPE_LIMIT_RE = re.compile(
    r"\b(?:limited|restricted)\s+(?:to|by)\b",
    re.I,
)
_SCOPE_LIMIT_PREDICATES = {
    "limit", "limits", "limited", "limiting", "restrict", "restricts",
    "restricted", "restricting",
}
_NOT_ONLY_RE = re.compile(r"\bnot\s+only\b", re.I)

# Predicate words are removed from the shared focus vocabulary so a pair with
# only "improve" in common is never treated as sharing a research focus.
_STANCE_FOCUS_EXCLUDE: Set[str] = {
    "improve", "improves", "improved", "improving", "improvement", "improvements",
    "enhance", "enhances", "enhanced", "enhancing", "enhancement", "enhancements",
    "increase", "increases", "increased", "increasing",
    "boost", "boosts", "boosted", "boosting",
    "strengthen", "strengthens", "strengthened", "strengthening",
    "outperform", "outperforms", "outperformed", "outperforming",
    "benefit", "benefits", "benefited", "benefiting", "beneficial",
    "effective", "effectively", "effectiveness",
    "better", "higher", "greater", "superior",
    "facilitate", "facilitates", "facilitated", "facilitating",
    "enable", "enables", "enabled", "enabling",
    "succeed", "succeeds", "succeeded", "succeeding",
    "work", "works", "worked", "working",
    "support", "supports", "supported", "supporting",
    "reduce", "reduces", "reduced", "reducing", "reduction", "reductions",
    "decrease", "decreases", "decreased", "decreasing",
    "lower", "lowers", "lowered", "lowering",
    "decline", "declines", "declined", "declining",
    "diminish", "diminishes", "diminished", "diminishing",
    "weaken", "weakens", "weakened", "weakening",
    "impair", "impairs", "impaired", "impairing", "impairment",
    "harm", "harms", "harmed", "harming", "harmful",
    "undermine", "undermines", "undermined", "undermining",
    "worsen", "worsens", "worsened", "worsening",
    "worse", "poorer", "inferior",
    "fail", "fails", "failed", "failing", "failure",
    "ineffective",
    "limit", "limits", "limited", "limiting",
    "restrict", "restricts", "restricted", "restricting", "restriction",
    "block", "blocks", "blocked", "blocking",
    "prevent", "prevents", "prevented", "preventing",
    "associate", "associates", "associated", "associating", "association", "associations",
    "correlate", "correlates", "correlated", "correlating", "correlation", "correlations",
    "predict", "predicts", "predicted", "predicting", "predictor", "predictors", "predictive",
    "relate", "relates", "related", "relating", "relationship", "relationships",
    "link", "links", "linked", "linking",
    "differ", "differs", "differed", "differing", "difference", "differences",
    "not", "no", "never", "significant", "significantly", "positive", "positively",
    "negative", "negatively", "strong", "strongly", "weak", "weakly",
    "finding", "findings", "result", "results", "study", "studies", "paper", "papers",
    "research", "article", "articles", "analysis", "analyses", "literature",
    "data",
    "method", "methods", "approach", "approaches", "model", "models", "system", "systems",
    "effect", "effects", "impact", "impacts", "outcome", "outcomes", "show", "shows",
    "showed", "find", "finds", "found", "suggest", "suggests", "suggested", "indicate",
    "indicates", "indicated", "report", "reports", "reported", "use", "uses", "used",
    "using", "based", "across", "among", "between", "within", "their", "there", "these",
    "those", "current", "overall", "present", "provide", "provides", "provided",
}

_GENERIC_FOCUS_TERMS: Set[str] = {
    "performance", "accuracy", "quality", "efficiency", "effectiveness",
    "score", "scores", "error", "errors", "cost", "costs", "speed",
    "reliability", "validity", "outcome", "outcomes", "result", "results",
}


def _focus_terms(sentence: str) -> Set[str]:
    return {
        term
        for term in salient_terms(sentence)
        if len(term) >= 3
        and term not in _STANCE_FOCUS_EXCLUDE
        and term not in _GENERIC_FOCUS_TERMS
    }


def _prefix_for_clause(text: str, start: int, window: int = 90) -> str:
    prefix = text[max(0, start - window) : start]
    parts = _CLAUSE_SPLIT_RE.split(prefix)
    return parts[-1] if parts else prefix


def _is_negated(prefix: str) -> bool:
    scrubbed = _NOT_ONLY_RE.sub(" ", prefix or "")
    return bool(_NEGATION_RE.search(scrubbed))


def _predicate_occurrences(sentence: str) -> Dict[str, Dict[str, Any]]:
    """Return resolved stance by family: {family: {sign, words, ambiguous}}."""
    # "higher education" / "higher learning" are institutional contexts, not
    # comparative effect claims about an outcome.
    text = re.sub(
        r"\b(?:higher\s+(?:education|learning)|effective\s+sample\s+size)\b",
        " ",
        sentence or "",
        flags=re.I,
    )
    raw: Dict[str, List[Tuple[int, str, int]]] = {"effect": [], "association": []}
    for pattern, base_sign, family in (
        (_EFFECT_POSITIVE_RE, 1, "effect"),
        (_EFFECT_NEGATIVE_RE, -1, "effect"),
        (_ASSOCIATION_RE, 1, "association"),
    ):
        for match in pattern.finditer(text):
            word = match.group(0).lower()
            # "limited to/by" expresses scope, not an effect claim.
            if family == "effect" and word in _SCOPE_LIMIT_PREDICATES:
                following = text[match.end() : match.end() + 12]
                if re.match(r"\s+(?:to|by)\b", following, re.I):
                    continue
                if _SCOPE_LIMIT_RE.search(text[max(0, match.start() - 12) : match.end() + 12]):
                    continue
            prefix = _prefix_for_clause(text, match.start())
            sign = base_sign
            if _is_negated(prefix):
                sign *= -1
            elif _NEGATIVE_MODIFIER_RE.search(prefix):
                sign *= -1
            raw[family].append((match.start(), word, sign))

    resolved: Dict[str, Dict[str, Any]] = {}
    for family, items in raw.items():
        if not items:
            continue
        items.sort(key=lambda item: item[0])
        signs = {item[2] for item in items}
        resolved[family] = {
            "signs": signs,
            "words": sorted({item[1] for item in items}),
            "ambiguous": len(signs) > 1,
        }
    return resolved


def _claim_records(
    papers: Sequence[GapPaperRecord],
    full_texts: Dict[str, str],
    *,
    extracted_at: str,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
    max_per_paper: int = 24,
) -> List[Dict[str, Any]]:
    pages_map = full_text_pages or {}
    claims: List[Dict[str, Any]] = []
    for paper in papers:
        abstract_sentences, full_sentences = _paper_scopes(
            paper, full_texts.get(paper.id, "")
        )
        pages = pages_map.get(paper.id) or []
        seen: Set[str] = set()
        paper_claims: List[Dict[str, Any]] = []
        for group_name, scope in (("abstract", abstract_sentences), ("full_text", full_sentences)):
            for sentence, section, access_level, _group, _pages in scope:
                norm = _normalize_space(sentence).lower()
                if not norm or norm in seen:
                    continue
                if (
                    sentence.rstrip().endswith("?")
                    or len(norm) < 30
                    or FUTURE_CUE.search(sentence)
                    or LIMITATION_CUE.search(sentence)
                    or _OBJECTIVE_CUE.search(sentence)
                    or _RESEARCH_QUESTION_CUE.search(sentence)
                ):
                    continue
                stances = _predicate_occurrences(sentence)
                usable = {
                    family: info
                    for family, info in stances.items()
                    if not info["ambiguous"]
                }
                if not usable:
                    continue
                if any(
                    family == "effect"
                    and _SCOPE_LIMIT_RE.search(sentence)
                    and {
                        "limit", "limits", "limited", "limiting",
                        "restrict", "restricts", "restricted", "restricting",
                    }.issuperset(set(info["words"]))
                    for family, info in usable.items()
                ):
                    continue
                focus = _focus_terms(sentence)
                if len(focus) < 2:
                    continue
                seen.add(norm)
                evidence = _make_evidence(
                    paper,
                    sentence,
                    section=section,
                    access_level=access_level,
                    method=f"{group_name}_{'contradiction'}_claim_sentence",
                    extracted_at=extracted_at,
                    pages=pages if access_level == "full_text" else None,
                )
                paper_claims.append(
                    {
                        "paper": paper,
                        "paper_id": paper.id,
                        "paper_title": paper.title,
                        "evidence": evidence,
                        "sentence": sentence,
                        "focus": focus,
                        "stances": usable,
                    }
                )
                if len(paper_claims) >= max_per_paper:
                    break
            if len(paper_claims) >= max_per_paper:
                break
        claims.extend(paper_claims)
    return claims


def _sufficient_focus(shared: Set[str], jaccard: float) -> bool:
    if len(shared) < 2:
        return False
    if any(len(term) >= 8 and term not in _GENERIC_FOCUS_TERMS for term in shared):
        return True
    if len(shared) >= 3:
        return True
    return jaccard >= 0.25 and any(len(term) >= 6 for term in shared)


def _ordered_terms(terms: Set[str], limit: int = 6) -> List[str]:
    return sorted(terms, key=lambda term: (-len(term), term))[:limit]


def _difference_lines(
    comp_a: PaperComparison,
    comp_b: PaperComparison,
    field_key: str,
    label_name: str,
) -> List[str]:
    field_a = getattr(comp_a, field_key)
    field_b = getattr(comp_b, field_key)
    if field_a.status == "reported" and field_b.status == "reported":
        if field_a.value.strip().lower() == field_b.value.strip().lower():
            return [
                f"{label_name}: both papers report the same observed value "
                f"(\"{_cap_value(field_a.value, 160)}\"); no difference is established "
                "from reported metadata/excerpts."
            ]
        return [
            f"{label_name} differs: paper A reports \"{_cap_value(field_a.value, 150)}\" "
            f"vs paper B reports \"{_cap_value(field_b.value, 150)}\"."
        ]
    if field_a.status == "reported" or field_b.status == "reported":
        reported = field_a.value if field_a.status == "reported" else field_b.value
        return [
            f"{label_name}: reported for one paper (\"{_cap_value(reported, 150)}\") "
            "and Unknown for the other; a difference cannot be established."
        ]
    return [
        f"{label_name}: Unknown for both papers; no difference can be established "
        "from the retrieved metadata or accessible excerpts."
    ]


def _difference_bundle(
    comp_a: PaperComparison,
    comp_b: PaperComparison,
) -> Tuple[List[str], List[str]]:
    methodological = _difference_lines(
        comp_a, comp_b, "methodology", "Methodology"
    )
    contextual = _difference_lines(
        comp_a, comp_b, "context_geography", "Context/geography"
    )
    contextual.extend(
        _difference_lines(comp_a, comp_b, "datasets_samples", "Datasets/samples")
    )
    return methodological[:3], contextual[:3]


def detect_potential_contradictions(
    papers: Sequence[GapPaperRecord],
    comparisons: Sequence[PaperComparison],
    full_texts: Optional[Dict[str, str]] = None,
    *,
    extracted_at: Optional[str] = None,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
    max_findings: int = 8,
    max_rejected: int = 10,
) -> Tuple[List[ContradictionFinding], List[RejectedContradiction]]:
    """Detect cross-paper opposing-stance findings and reject wording-only pairs."""
    stamp = extracted_at or utc_timestamp()
    texts = full_texts or {}
    comp_by_paper = {comp.paper_id: comp for comp in comparisons}
    claims = _claim_records(
        papers,
        texts,
        extracted_at=stamp,
        full_text_pages=full_text_pages,
    )
    claims_by_paper: Dict[str, List[Dict[str, Any]]] = {}
    for claim in claims:
        claims_by_paper.setdefault(claim["paper_id"], []).append(claim)

    finding_candidates: List[Dict[str, Any]] = []
    wording_rejected: List[Dict[str, Any]] = []
    focus_rejected: List[Dict[str, Any]] = []
    order = {paper.id: idx for idx, paper in enumerate(papers)}
    paper_ids = [paper.id for paper in papers]

    for i, pid_a in enumerate(paper_ids):
        for pid_b in paper_ids[i + 1 :]:
            claims_a = claims_by_paper.get(pid_a) or []
            claims_b = claims_by_paper.get(pid_b) or []
            if not claims_a or not claims_b:
                continue
            comp_a = comp_by_paper.get(pid_a)
            comp_b = comp_by_paper.get(pid_b)
            if comp_a is None or comp_b is None:
                continue
            for claim_a in claims_a:
                for claim_b in claims_b:
                    shared = claim_a["focus"] & claim_b["focus"]
                    union = claim_a["focus"] | claim_b["focus"]
                    jaccard = len(shared) / len(union) if union else 0.0
                    if not shared:
                        continue
                    focus_ok = _sufficient_focus(shared, jaccard)
                    common_families = set(claim_a["stances"]) & set(claim_b["stances"])
                    if not common_families:
                        continue
                    for family in sorted(common_families):
                        signs_a = claim_a["stances"][family]["signs"]
                        signs_b = claim_b["stances"][family]["signs"]
                        if len(signs_a) != 1 or len(signs_b) != 1:
                            continue
                        sign_a = next(iter(signs_a))
                        sign_b = next(iter(signs_b))
                        pair = (pid_a, pid_b)
                        if signs_a == signs_b:
                            if focus_ok:
                                wording_rejected.append(
                                    {
                                        "pair": pair,
                                        "focus": shared,
                                        "score": len(shared) + jaccard,
                                        "family": family,
                                        "claim_a": claim_a,
                                        "claim_b": claim_b,
                                        "sign": sign_a,
                                        "jaccard": jaccard,
                                    }
                                )
                            continue
                        if not focus_ok:
                            if family == "effect" or len(shared) >= 1:
                                focus_rejected.append(
                                    {
                                        "pair": pair,
                                        "focus": shared,
                                        "score": len(shared) + jaccard,
                                        "family": family,
                                        "claim_a": claim_a,
                                        "claim_b": claim_b,
                                        "sign_a": sign_a,
                                        "sign_b": sign_b,
                                        "jaccard": jaccard,
                                    }
                                )
                            continue
                        positive, negative = (
                            (claim_a, claim_b) if sign_a > 0 else (claim_b, claim_a)
                        )
                        finding_candidates.append(
                            {
                                "pair": pair,
                                "focus": shared,
                                "score": len(shared) * 2 + jaccard,
                                "family": family,
                                "positive": positive,
                                "negative": negative,
                                "jaccard": jaccard,
                            }
                        )

    # Keep the strongest, deduplicated contradiction candidates.
    finding_candidates.sort(
        key=lambda item: (
            -item["score"],
            order.get(item["pair"][0], 0),
            order.get(item["pair"][1], 0),
            item["family"],
            ",".join(_ordered_terms(item["focus"], 6)),
        )
    )
    seen_findings: List[Dict[str, Any]] = []
    findings: List[ContradictionFinding] = []
    for item in finding_candidates:
        pos = item["positive"]
        neg = item["negative"]
        # Collapse duplicate claims from the same paper pair/family whose shared
        # focus substantially overlaps (for example abstract vs full-text
        # variants of the same sentence).
        if any(
            seen["pair"] == item["pair"]
            and seen["family"] == item["family"]
            and len(seen["focus"] & item["focus"]) >= 2
            for seen in seen_findings
        ):
            continue
        seen_findings.append(
            {"pair": item["pair"], "family": item["family"], "focus": set(item["focus"])}
        )
        focus_key = ",".join(sorted(item["focus"])[:8])
        signature = (
            f"{item['pair'][0]}|{item['pair'][1]}|{focus_key}|{item['family']}"
        )
        comp_pos = comp_by_paper[pos["paper_id"]]
        comp_neg = comp_by_paper[neg["paper_id"]]
        method_diff, context_diff = _difference_bundle(comp_pos, comp_neg)
        shared_terms = _ordered_terms(item["focus"], 8)
        focus_phrase = ", ".join(shared_terms[:5])
        title_phrase = _cap_value(focus_phrase, 120)
        finding_id = _stable_id(
            "contradiction",
            f"{pos['paper_id']}|{neg['paper_id']}|{signature}",
        )
        pos_words = ", ".join(pos["stances"][item["family"]]["words"][:3])
        neg_words = ", ".join(neg["stances"][item["family"]]["words"][:3])
        both_text_accessible = all(
            claim["evidence"].access_level in {"abstract", "full_text"}
            for claim in (pos, neg)
        )
        if both_text_accessible and item["jaccard"] >= 0.2 and len(item["focus"]) >= 2:
            confidence = "moderate"
        else:
            confidence = "limited"
        evidence_list = [pos["evidence"], neg["evidence"]]
        coverage = _build_evidence_coverage(
            evidence_list, corpus_size=len(papers)
        )
        explanation = (
            f"Paper A (\"{_cap_value(pos['paper_title'], 90)}\") reports a supportive/"
            f"positive stance cue ({pos_words}) while paper B "
            f"(\"{_cap_value(neg['paper_title'], 90)}\") reports an opposing/null "
            f"stance cue ({neg_words}) on shared focus terms ({focus_phrase}). "
            f"{method_diff[0]} {context_diff[0]} "
            "The divergence may reflect methodological, contextual or dataset differences; "
            "inspect both verbatim excerpts before treating this as a contradiction. "
            "Observed within the retrieved corpus only and not proof of global disagreement."
        )
        findings.append(
            ContradictionFinding(
                id=finding_id,
                claim=f"Opposing reported findings about {title_phrase}",
                summary=(
                    f"Potential cross-paper contradiction between \"{_cap_value(pos['paper_title'], 80)}\" "
                    f"and \"{_cap_value(neg['paper_title'], 80)}\" on shared focus ({title_phrase}). "
                    "Detected within the retrieved corpus only; see exact excerpts and differences."
                ),
                finding_a=pos["evidence"].excerpt,
                finding_b=neg["evidence"].excerpt,
                involved_papers=_build_supporting_papers(evidence_list),
                supporting_excerpts=[pos["evidence"]],
                opposing_excerpts=[neg["evidence"]],
                paper_ids=[pos["paper_id"], neg["paper_id"]],
                matched_terms=shared_terms,
                methodological_differences=method_diff,
                contextual_differences=context_diff,
                explanation=explanation,
                confidence=confidence,
                confidence_explanation=(
                    f"{confidence.capitalize()} confidence within the retrieved corpus: "
                    f"two independent papers report opposing {item['family']} stance cues on "
                    f"{len(item['focus'])} shared focus term(s) (Jaccard {round(item['jaccard'], 3)}); "
                    f"evidence access levels are {pos['evidence'].access_level} and "
                    f"{neg['evidence'].access_level}. Methodological/contextual differences are "
                    "recorded above. This is a potential contradiction, not proof of a global "
                    "disagreement or consensus; AI/model confidence is not proof."
                ),
                evidence_coverage=coverage,
                status="potential_contradiction",
                disclaimer=CONTRADICTION_DISCLAIMER,
            )
        )
        if len(findings) >= max_findings:
            break

    # Rejected candidates: wording-only same-stance pairs first, then pairs with
    # opposing cues but insufficient shared focus. Deterministic bounded output.
    wording_rejected.sort(
        key=lambda item: (
            -item["score"],
            order.get(item["pair"][0], 0),
            order.get(item["pair"][1], 0),
            ",".join(_ordered_terms(item["focus"], 4)),
        )
    )
    focus_rejected.sort(
        key=lambda item: (
            -item["score"],
            order.get(item["pair"][0], 0),
            order.get(item["pair"][1], 0),
            ",".join(_ordered_terms(item["focus"], 4)),
        )
    )
    rejected: List[RejectedContradiction] = []
    seen_rejected: Set[str] = set()
    for item in wording_rejected:
        if len(rejected) >= max_rejected:
            break
        claim_a = item["claim_a"]
        claim_b = item["claim_b"]
        shared_terms = _ordered_terms(item["focus"], 5)
        words_a = ", ".join(claim_a["stances"][item["family"]]["words"][:3])
        words_b = ", ".join(claim_b["stances"][item["family"]]["words"][:3])
        key = f"w|{item['pair'][0]}|{item['pair'][1]}|{','.join(shared_terms)}|{item['family']}"
        if key in seen_rejected:
            continue
        seen_rejected.add(key)
        rejected.append(
            RejectedContradiction(
                paper_ids=list(item["pair"]),
                reason="wording_only_same_stance",
                detail=(
                    f"Same {item['family']} stance direction on shared focus "
                    f"({', '.join(shared_terms)}); surface wording differs "
                    f"(paper A: {words_a}; paper B: {words_b}) but no opposing stance "
                    "was detected, so this wording difference is not classified as a "
                    "contradiction."
                ),
                excerpt_a=claim_a["evidence"].excerpt,
                excerpt_b=claim_b["evidence"].excerpt,
            )
        )
    for item in focus_rejected:
        if len(rejected) >= max_rejected:
            break
        claim_a = item["claim_a"]
        claim_b = item["claim_b"]
        shared_terms = _ordered_terms(item["focus"], 5)
        key = f"f|{item['pair'][0]}|{item['pair'][1]}|{item['family']}"
        if key in seen_rejected:
            continue
        seen_rejected.add(key)
        rejected.append(
            RejectedContradiction(
                paper_ids=list(item["pair"]),
                reason="insufficient_shared_focus",
                detail=(
                    "Opposing stance cues were detected, but the papers share only "
                    f"{len(item['focus'])} focus term(s) "
                    f"({', '.join(shared_terms) if shared_terms else 'none'}), which is "
                    "insufficient to establish a shared claim; not flagged as a contradiction."
                ),
                excerpt_a=claim_a["evidence"].excerpt,
                excerpt_b=claim_b["evidence"].excerpt,
            )
        )
    return findings, rejected


# ------------------------------------------------------------------ gap validation


def _evidence_is_traceable(ev: GapEvidenceExcerpt) -> bool:
    return bool(
        isinstance(ev.id, str)
        and ev.id.strip()
        and isinstance(ev.paper_id, str)
        and ev.paper_id.strip()
        and isinstance(ev.paper_title, str)
        and ev.paper_title.strip()
        and isinstance(ev.provider, str)
        and ev.provider.strip()
        and isinstance(ev.section, str)
        and ev.section.strip()
        and isinstance(ev.excerpt, str)
        and ev.excerpt.strip()
        and isinstance(ev.extracted_at, str)
        and ev.extracted_at.strip()
        and isinstance(ev.extraction_method, str)
        and ev.extraction_method.strip()
        and ev.access_level in {"full_text", "abstract", "metadata"}
        and bool(ev.canonical_url or ev.doi)
    )


def _evidence_traceability(evidence_list: Sequence[GapEvidenceExcerpt]) -> str:
    if not evidence_list:
        return "weak"
    all_traceable = all(_evidence_is_traceable(ev) for ev in evidence_list)
    full_text = sum(1 for ev in evidence_list if ev.access_level == "full_text")
    abstract = sum(1 for ev in evidence_list if ev.access_level == "abstract")
    if not all_traceable:
        return "weak"
    if len(evidence_list) >= 2 and (full_text >= 1 or abstract >= 2):
        return "strong"
    return "partial"


def _split_observed(value: str) -> List[str]:
    if not value or value == _UNKNOWN_VALUE:
        return []
    return [part.strip() for part in value.split(";") if part.strip()]


def _comparison_for(
    comparisons: Sequence[PaperComparison], paper_id: str
) -> Optional[PaperComparison]:
    for comp in comparisons:
        if comp.paper_id == paper_id:
            return comp
    return None


_LINK_GENERIC_TERMS: Set[str] = {
    "literature", "research", "study", "studies", "paper", "papers", "article",
    "articles", "corpus", "retrieved", "topic", "topics", "gap", "gaps", "finding",
    "findings", "result", "results", "analysis", "analyses", "author", "reported",
    "explicitly", "observed", "wider", "absent", "potential", "exact", "wording",
    "context", "cited", "share", "grouped", "related", "term", "terms", "claim",
    "limitation", "limitations", "future", "direction", "directions", "need",
}


def _link_contradictions_to_gap(
    gap: GapFinding,
    contradictions: Sequence[ContradictionFinding],
) -> List[ContradictionFinding]:
    support_papers = set(gap.paper_ids)
    for ev in gap.evidence:
        support_papers.add(ev.paper_id)
    # Use the gap's own clustered terms, title terms and supporting evidence only;
    # boilerplate from generated descriptions must never link a contradiction.
    gap_terms: Set[str] = set(gap.terms or []) | content_terms(gap.title or "")
    for ev in gap.evidence:
        gap_terms |= salient_terms(ev.excerpt)
    linked: List[ContradictionFinding] = []
    for contradiction in contradictions:
        overlap_terms = set(contradiction.matched_terms) & gap_terms
        # Contradiction matched_terms are focus terms (salient minus stance
        # words), so compare against the same focus vocabulary.
        focus_overlap = {
            term
            for term in overlap_terms
            if term not in _STANCE_FOCUS_EXCLUDE and term not in _LINK_GENERIC_TERMS
        }
        paper_overlap = bool(set(contradiction.paper_ids) & support_papers)
        if len(focus_overlap) >= 2 or (
            paper_overlap
            and len(focus_overlap) >= 1
            and any(len(term) >= 8 for term in focus_overlap)
        ):
            linked.append(contradiction)
    return linked


def _method_context_observations(
    paper_ids: Sequence[str],
    comparisons: Sequence[PaperComparison],
) -> Tuple[List[str], List[str], List[str]]:
    methods: List[str] = []
    contexts: List[str] = []
    datasets: List[str] = []
    for pid in paper_ids:
        comp = _comparison_for(comparisons, pid)
        if comp is None:
            continue
        for label in _split_observed(comp.methodology.value):
            if label not in methods:
                methods.append(label)
        for label in _split_observed(comp.context_geography.value):
            if label not in contexts:
                contexts.append(label)
        dataset_value = comp.datasets_samples.value
        if dataset_value and dataset_value != _UNKNOWN_VALUE:
            for part in dataset_value.split("|"):
                cleaned = _normalize_space(part)
                if cleaned and cleaned not in datasets:
                    datasets.append(cleaned)
    return methods[:8], contexts[:8], datasets[:6]


def _criterion(key: str, label: str, passed: bool, detail: str) -> ValidationCriterion:
    return ValidationCriterion(key=key, label=label, passed=bool(passed), detail=detail)


def validate_gaps(
    gaps: Sequence[GapFinding],
    questions: Sequence[GapQuestion],
    papers: Sequence[GapPaperRecord],
    comparisons: Sequence[PaperComparison],
    contradictions: Sequence[ContradictionFinding],
    *,
    corpus_size: Optional[int] = None,
) -> Tuple[List[GapValidation], List[ValidatedGap]]:
    universe = corpus_size if isinstance(corpus_size, int) and corpus_size > 0 else len(papers)
    validations: List[GapValidation] = []
    validated_gaps: List[ValidatedGap] = []
    for gap in gaps:
        evidence_list = list(gap.evidence or [])
        paper_ids: List[str] = []
        for ev in evidence_list:
            if ev.paper_id not in paper_ids:
                paper_ids.append(ev.paper_id)
        for pid in gap.paper_ids or []:
            if pid not in paper_ids:
                paper_ids.append(pid)
        independent_papers = len(paper_ids)
        excerpt_count = len(evidence_list)
        full_text_count = sum(1 for ev in evidence_list if ev.access_level == "full_text")
        abstract_count = sum(1 for ev in evidence_list if ev.access_level == "abstract")
        metadata_count = sum(1 for ev in evidence_list if ev.access_level == "metadata")
        traceability = _evidence_traceability(evidence_list)
        linked_contradictions = _link_contradictions_to_gap(gap, contradictions)
        contradictory_count = len(gap.contradictory_evidence or [])
        contradiction_finding_count = len(linked_contradictions)
        contradictory_paper_ids: List[str] = []
        for ev in gap.contradictory_evidence or []:
            if ev.evidence.paper_id not in contradictory_paper_ids:
                contradictory_paper_ids.append(ev.evidence.paper_id)
        for finding in linked_contradictions:
            for pid in finding.paper_ids:
                if pid not in contradictory_paper_ids:
                    contradictory_paper_ids.append(pid)
        contradictory_paper_count = len(contradictory_paper_ids)

        years: List[int] = []
        for ev in evidence_list:
            if isinstance(ev.year, int) and ev.year > 0 and ev.year not in years:
                years.append(ev.year)
            elif ev.year is None:
                paper = next((p for p in papers if p.id == ev.paper_id), None)
                if (
                    paper is not None
                    and isinstance(paper.publication_year, int)
                    and paper.publication_year > 0
                    and paper.publication_year not in years
                ):
                    years.append(paper.publication_year)
        years = sorted(years)
        if years:
            year_span = f"{years[0]}" if len(years) == 1 else f"{years[0]}-{years[-1]}"
        else:
            year_span = "not reported"
        distinct_year_count = len(years)
        year_span_width = (years[-1] - years[0]) if len(years) >= 2 else 0

        methods, contexts, datasets = _method_context_observations(
            paper_ids, comparisons
        )
        method_context_diverse = independent_papers >= 2 and (
            len(methods) >= 2 or len(contexts) >= 2
        )
        support_ratio = (
            round(independent_papers / universe, 3) if universe else 0.0
        )
        repeated_signal = independent_papers >= 2
        repeated_limitation = repeated_signal and gap.kind in {"limitation", "mixed"}

        criteria = [
            _criterion(
                "independent_papers",
                "Independent supporting papers >= 2",
                independent_papers >= 2,
                f"{independent_papers} independent paper(s) supply {excerpt_count} excerpt(s); "
                "single-paper concerns cannot be cross-paper validated.",
            ),
            _criterion(
                "evidence_traceability",
                "Evidence quality and traceability",
                traceability == "strong",
                f"Traceability {traceability}; {full_text_count} full-text, "
                f"{abstract_count} abstract-level, {metadata_count} metadata-level excerpt(s) "
                "with recorded provenance.",
            ),
            _criterion(
                "repeated_signal",
                "Repeated limitation or future-work signal",
                repeated_signal,
                f"{independent_papers} independent paper(s) report the clustered concern"
                + (f" (kind: {gap.kind})." if repeated_signal else "."),
            ),
            _criterion(
                "contradiction_screen",
                "No mapped contradictory evidence",
                contradiction_finding_count == 0 and contradictory_count == 0,
                (
                    f"{contradiction_finding_count} cross-paper contradiction finding(s) and "
                    f"{contradictory_count} mapped contradictory excerpt(s) are linked; "
                    "contradictory evidence makes the candidate contested rather than validated."
                    if (contradiction_finding_count or contradictory_count)
                    else "No cross-paper contradiction finding or mapped contradictory excerpt "
                    "is linked to this candidate within the retrieved corpus."
                ),
            ),
            _criterion(
                "year_coverage",
                "Publication-year coverage",
                distinct_year_count >= 2 and year_span_width >= 1,
                f"Reported years: {', '.join(str(y) for y in years) if years else 'not reported'}"
                f" (span: {year_span}; {distinct_year_count} distinct year(s)).",
            ),
            _criterion(
                "method_context_diversity",
                "Observed methodological or contextual diversity",
                method_context_diverse,
                f"Observed methods: {', '.join(methods) if methods else 'Unknown'}; "
                f"observed contexts: {', '.join(contexts) if contexts else 'Unknown'}; "
                f"{independent_papers} supporting paper(s).",
            ),
            _criterion(
                "corpus_support",
                "Corpus support ratio",
                independent_papers >= 2 and support_ratio >= 0.2,
                f"{independent_papers} of {universe} retrieved paper(s) support this candidate "
                f"(ratio {support_ratio}); reflects the retrieved corpus only and is not "
                "proof of global absence.",
            ),
        ]
        failed_keys = [criterion.key for criterion in criteria if not criterion.passed]
        contested = contradiction_finding_count > 0 or contradictory_count > 0
        validated = not contested and all(criterion.passed for criterion in criteria)
        if contested:
            validation_status = "contested"
        elif independent_papers < 2 or excerpt_count == 0:
            validation_status = "insufficient"
        elif validated:
            validation_status = "validated_in_corpus"
        else:
            validation_status = "weak_evidence"
        evidence_strength = "moderate" if validated else "limited"

        if validated:
            strength_explanation = (
                f"Moderate evidence strength within the retrieved corpus: {independent_papers} "
                f"independent retrieved paper(s) with {full_text_count} full-text and "
                f"{abstract_count} abstract-level traceable excerpt(s), years {year_span}, "
                f"{len(methods)} observed method(s), {len(contexts)} observed context(s), "
                f"corpus ratio {support_ratio}, and no linked contradictory evidence. This is "
                "corpus-scoped validation, not proof of a global research gap or absence."
            )
            conclusion = (
                "Validated as a potential gap in the retrieved literature under all "
                "corpus-scoped criteria; verify against the cited excerpts and a broader "
                "literature search. It is not proof that the topic is absent globally."
            )
        elif contested:
            strength_explanation = (
                f"Limited evidence strength: {contradiction_finding_count} cross-paper "
                f"contradiction finding(s) and {contradictory_count} mapped contradictory "
                f"excerpt(s) are linked to the candidate, so it is contested within the "
                "retrieved corpus. Resolve the opposing excerpts before relying on it."
            )
            conclusion = (
                "Contested: contradictory evidence is linked, so this candidate is not "
                "validated as a gap in the retrieved literature. Inspect the opposing "
                "excerpts and methodological/contextual differences."
            )
        else:
            missing = ", ".join(failed_keys) if failed_keys else "none"
            strength_explanation = (
                f"Limited evidence strength: {independent_papers} independent supporting "
                f"paper(s), traceability {traceability}, years {year_span}, "
                f"{len(methods)} observed method(s), {len(contexts)} observed context(s), "
                f"corpus ratio {support_ratio}. Criteria not met: {missing}. The candidate "
                "remains a potential gap in the retrieved literature only and is not "
                "validated across the corpus; this is not proof of global absence."
            )
            conclusion = (
                "Not validated as a corpus-validated gap: failed or unmet criteria "
                f"({missing}). Treat as a weak or insufficient candidate requiring more "
                "evidence; this is not proof of global absence."
            )

        validation = GapValidation(
            gap_id=gap.id,
            gap_title=gap.title,
            gap_kind=gap.kind,
            label=GAP_LABEL,
            validated=validated,
            validation_status=validation_status,
            evidence_strength=evidence_strength,
            evidence_strength_explanation=strength_explanation,
            independent_paper_count=independent_papers,
            supporting_excerpt_count=excerpt_count,
            full_text_excerpt_count=full_text_count,
            abstract_excerpt_count=abstract_count,
            metadata_excerpt_count=metadata_count,
            repeated_limitation=repeated_limitation,
            contradictory_evidence_count=contradictory_count,
            contradiction_finding_count=contradiction_finding_count,
            contradictory_paper_count=contradictory_paper_count,
            year_span=year_span,
            distinct_years=years,
            methods_observed=methods,
            contexts_observed=contexts,
            datasets_observed=datasets,
            corpus_support_ratio=support_ratio,
            traceability=traceability,
            criteria=criteria,
            conclusion=conclusion,
            note=VALIDATION_METHOD_NOTE,
            disclaimer=VALIDATED_GAP_DISCLAIMER,
        )
        validations.append(validation)

        if not validated:
            continue

        linked_questions = [
            question
            for question in questions
            if question.gap_id == gap.id
        ]
        linked_question_ids = [question.id for question in linked_questions]
        supporting_papers = list(gap.supporting_papers or [])
        if not supporting_papers and evidence_list:
            supporting_papers = _build_supporting_papers(evidence_list)
        methods_text = ", ".join(methods) if methods else "Unknown (not reported)"
        contexts_text = ", ".join(contexts) if contexts else "Unknown (not reported)"
        datasets_text = "; ".join(datasets) if datasets else "Unknown (not reported)"
        years_text = ", ".join(str(year) for year in years) if years else "Unknown (not reported)"
        methodological_context = (
            f"Observed methods: {methods_text}. Observed contexts: {contexts_text}. "
            f"Observed datasets/samples: {datasets_text}. Reported years: {years_text}. "
            "Facets not detected remain Unknown and are not treated as evidence of absence."
        )
        kind_label = {
            "limitation": "author-reported limitation",
            "future_work": "author-reported future direction",
            "mixed": "author-reported limitation or future direction",
            "ai_synthesis": "AI-assisted synthesised concern",
        }.get(gap.kind, "author-reported concern")
        opportunity = (
            f"Test whether the {kind_label} observed across {independent_papers} retrieved "
            f"papers (\"{_cap_value(gap.title, 140)}\") persists under additional methods, "
            "contexts, datasets and publication years, and verify it against a broader "
            "literature search. This is a suggested research direction, not evidence."
        )
        if linked_questions:
            opportunity += (
                " Linked deterministic question: "
                f"{linked_questions[0].question}"
            )
        why_it_matters = (
            f"This candidate is supported within the retrieved corpus by {independent_papers} "
            f"independent paper(s), {excerpt_count} traceable excerpt(s) "
            f"({full_text_count} full-text, {abstract_count} abstract-level), reported years "
            f"{year_span}, {len(methods)} observed method(s) and {len(contexts)} observed "
            "context(s), with no linked contradictory evidence. Validating it against a wider "
            "literature could clarify whether the reported concern extends beyond this corpus; "
            "it does not show that the topic is absent globally."
        )
        validated_gaps.append(
            ValidatedGap(
                id=_stable_id("validated-gap", gap.id),
                gap_id=gap.id,
                title=gap.title,
                label=GAP_LABEL,
                ai_label=gap.ai_label,
                explanation=gap.description,
                supporting_papers=supporting_papers,
                supporting_excerpts=evidence_list,
                contradictions=linked_contradictions,
                contradictory_evidence=list(gap.contradictory_evidence or []),
                methodological_context=methodological_context,
                methods_observed=methods,
                contexts_observed=contexts,
                datasets_observed=datasets,
                evidence_strength=evidence_strength,
                evidence_strength_explanation=strength_explanation,
                research_opportunity=opportunity,
                linked_question_ids=linked_question_ids,
                linked_questions=linked_questions,
                why_it_matters=why_it_matters,
                validation=validation,
                ai_assisted=gap.ai_assisted,
                disclaimer=VALIDATED_GAP_DISCLAIMER,
            )
        )
    return validations, validated_gaps


# ------------------------------------------------------------------ orchestration


def build_cross_paper_analysis(
    papers: Sequence[GapPaperRecord],
    full_texts: Optional[Dict[str, str]],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    gaps: Sequence[GapFinding],
    questions: Sequence[GapQuestion],
    *,
    extracted_at: Optional[str] = None,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
    corpus_size: Optional[int] = None,
) -> CrossPaperIntelligence:
    stamp = extracted_at or utc_timestamp()
    texts = full_texts or {}
    comparisons = compare_papers(
        papers,
        texts,
        limitations,
        future_work,
        extracted_at=stamp,
        full_text_pages=full_text_pages,
    )
    contradictions, rejected = detect_potential_contradictions(
        papers,
        comparisons,
        texts,
        extracted_at=stamp,
        full_text_pages=full_text_pages,
    )
    validations, validated_gaps = validate_gaps(
        gaps,
        questions,
        papers,
        comparisons,
        contradictions,
        corpus_size=corpus_size if corpus_size is not None else len(papers),
    )
    summary = CrossPaperSummary(
        scope="observed_retrieved_corpus_only",
        papers_compared=len(comparisons),
        contradiction_count=len(contradictions),
        rejected_wording_only_count=sum(
            1
            for item in rejected
            if item.reason == "wording_only_same_stance"
        ),
        gap_validation_count=len(validations),
        validated_gap_count=len(validated_gaps),
        gaps_with_contradictions=sum(
            1
            for validation in validations
            if validation.contradiction_finding_count > 0
            or validation.contradictory_evidence_count > 0
        ),
        note=CROSS_PAPER_NOTE,
        method_note=CROSS_PAPER_METHOD_NOTE,
    )
    return CrossPaperIntelligence(
        paper_comparisons=comparisons,
        contradictions=contradictions,
        rejected_contradiction_candidates=rejected,
        gap_validations=validations,
        validated_gaps=validated_gaps,
        summary=summary,
        note=CROSS_PAPER_NOTE,
        method_note=CROSS_PAPER_METHOD_NOTE,
    )


# ------------------------------------------------------------------ optional AI


_PROOF_OVERCLAIM_RE = re.compile(
    r"\b(?:proves?|proven|confirmed|definitively|definitive|establishes?|established)\b"
    r"[^.]{0,40}\b(?:contradiction|gap|absence|consensus|disagreement)\b",
    re.I,
)


def validate_ai_cross_paper_interpretations(
    payload: Dict[str, Any],
    papers_by_id: Dict[str, GapPaperRecord],
    cross_paper: CrossPaperIntelligence,
) -> Tuple[List[GapAICrossPaperInterpretation], List[GapAIRejectedClaim]]:
    """Validate optional AI interpretations of deterministic cross-paper outputs.

    Only deterministic cross-paper contradiction findings and gaps that passed
    corpus-scoped validation can be interpreted. Every cited paper must belong
    to the target and the interpretation must be lexically grounded in the
    target's evidence or cited paper metadata. Unsupported, overclaiming or
    unvalidated-target claims are rejected and reported.
    """
    accepted: List[GapAICrossPaperInterpretation] = []
    rejected: List[GapAIRejectedClaim] = []

    def reject(claim: str, reason: str) -> None:
        snippet, _ = clean_excerpt(claim or "(empty claim)", 220)
        rejected.append(GapAIRejectedClaim(claim=snippet, reason=reason))

    contradiction_by_id = {
        item.id: item for item in cross_paper.contradictions
    }
    validated_gap_by_id = {
        item.id: item for item in cross_paper.validated_gaps
    }
    validation_by_gap_id = {
        item.gap_id: item for item in cross_paper.gap_validations
    }

    targets: Dict[Tuple[str, str], Dict[str, Any]] = {}
    for item in cross_paper.contradictions:
        evidence = list(item.supporting_excerpts) + list(item.opposing_excerpts)
        targets[("contradiction", item.id)] = {
            "paper_ids": list(item.paper_ids),
            "evidence": evidence,
            "matched_terms": list(item.matched_terms),
            "context": " ".join(
                [item.claim, item.summary, item.explanation, " ".join(item.matched_terms)]
            ),
        }
    for item in cross_paper.validated_gaps:
        evidence = list(item.supporting_excerpts)
        paper_ids: List[str] = []
        for ev in evidence:
            if ev.paper_id not in paper_ids:
                paper_ids.append(ev.paper_id)
        for paper in item.supporting_papers:
            if paper.paper_id not in paper_ids:
                paper_ids.append(paper.paper_id)
        targets[("validated_gap", item.id)] = {
            "paper_ids": paper_ids,
            "evidence": evidence,
            "matched_terms": [],
            "context": " ".join(
                [
                    item.title,
                    item.explanation,
                    item.research_opportunity,
                    item.why_it_matters,
                    item.methodological_context,
                ]
            ),
        }

    raw_items = payload.get("cross_paper_interpretations")
    if raw_items is None:
        raw_items = []
    if not isinstance(raw_items, list):
        reject("cross_paper_interpretations", "invalid_cross_paper_interpretations_type")
        raw_items = []

    for index, raw_item in enumerate(raw_items):
        if not isinstance(raw_item, dict):
            reject(f"cross-paper interpretation #{index + 1}", "invalid_item")
            continue
        if len(accepted) >= 5:
            reject(
                str(raw_item.get("interpretation") or f"cross-paper interpretation #{index + 1}"),
                "exceeds_limit",
            )
            continue
        interpretation = raw_item.get("interpretation")
        if not isinstance(interpretation, str) or not interpretation.strip():
            reject(f"cross-paper interpretation #{index + 1}", "missing_interpretation")
            continue
        interpretation = re.sub(r"\s+", " ", interpretation).strip()[:700]
        target_type = str(raw_item.get("target_type") or "").strip().lower()
        target_id = str(raw_item.get("target_id") or "").strip()
        if target_type not in {"contradiction", "validated_gap"}:
            reject(interpretation, "invalid_target_type")
            continue
        if not target_id:
            reject(interpretation, "missing_target_id")
            continue
        if target_type == "validated_gap" and (
            ("validated_gap", target_id) not in targets
        ):
            if target_id in validation_by_gap_id or target_id in {
                vg.gap_id for vg in cross_paper.validated_gaps
            }:
                reject(interpretation, "gap_not_validated_in_corpus")
            else:
                reject(interpretation, "unknown_target_id")
            continue
        if target_type == "contradiction" and target_id not in contradiction_by_id:
            reject(interpretation, "unknown_target_id")
            continue
        target = targets.get((target_type, target_id))
        if target is None:
            reject(interpretation, "unknown_target_id")
            continue
        if _has_global_overclaim(interpretation) or _PROOF_OVERCLAIM_RE.search(
            interpretation
        ):
            reject(interpretation, "global_absence_or_novelty_overclaim")
            continue
        raw_paper_ids = raw_item.get("paper_ids")
        if not isinstance(raw_paper_ids, list) or not raw_paper_ids:
            reject(interpretation, "missing_paper_ids")
            continue
        paper_ids: List[str] = []
        id_error: Optional[str] = None
        for raw_pid in raw_paper_ids:
            if not isinstance(raw_pid, str) or not raw_pid.strip():
                id_error = "invalid_paper_id"
                break
            pid = raw_pid.strip()
            if pid not in papers_by_id:
                id_error = "unknown_paper_id"
                break
            if pid not in paper_ids:
                paper_ids.append(pid)
        if id_error:
            reject(interpretation, id_error)
            continue
        if not set(paper_ids) <= set(target["paper_ids"]):
            reject(interpretation, "paper_not_in_target")
            continue
        evidence_terms: Set[str] = set()
        cited_evidence_terms: Set[str] = set()
        for ev in target["evidence"]:
            terms = content_terms(ev.excerpt)
            evidence_terms |= terms
            if ev.paper_id in set(paper_ids):
                cited_evidence_terms |= terms
        paper_terms: Set[str] = set()
        for pid in paper_ids:
            paper = papers_by_id[pid]
            paper_terms |= content_terms(
                " ".join(
                    [
                        paper.title or "",
                        paper.abstract or "",
                        " ".join(paper.topics or []),
                    ]
                )
            )
        target_terms = content_terms(target["context"])
        for term in target["matched_terms"]:
            target_terms.add(term)
            target_terms |= content_terms(term)
        claim_terms = content_terms(interpretation)
        cited_overlap = claim_terms & cited_evidence_terms
        overlap = claim_terms & (evidence_terms | paper_terms | target_terms)
        if len(overlap) < 2 or not cited_overlap:
            reject(interpretation, "unsupported_or_conflicting_with_cited_evidence")
            continue
        accepted.append(
            GapAICrossPaperInterpretation(
                id=_stable_id(
                    "cross-ai",
                    f"{target_type}|{target_id}|{','.join(paper_ids)}|{interpretation}",
                ),
                target_type=target_type,
                target_id=target_id,
                interpretation=interpretation,
                paper_ids=paper_ids,
                matched_terms=sorted(overlap)[:8],
                origin="ai_assisted_interpretation",
                ai_assisted=True,
                disclaimer=AI_CROSS_PAPER_DISCLAIMER,
            )
        )
    return accepted, rejected


__all__ = [
    "build_cross_paper_analysis",
    "compare_paper",
    "compare_papers",
    "detect_potential_contradictions",
    "validate_gaps",
    "validate_ai_cross_paper_interpretations",
]
