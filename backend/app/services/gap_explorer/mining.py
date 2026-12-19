"""Deterministic evidence extraction, theme derivation and gap clustering.

All outputs are derived strictly from retrieved metadata, abstracts and
accessible full text. Excerpts are verbatim (whitespace-normalised) and retain
full provenance; no page numbers, citations, findings or gaps are invented.
"""

from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from typing import Any, Dict, Iterable, List, Optional, Sequence, Set, Tuple

from app.schemas.gap_explorer import (
    AI_GAP_SUGGESTION_LABEL,
    EVIDENCE_DISCLAIMER,
    GAP_LABEL,
    GapAIRejectedClaim,
    GapEvidenceExcerpt,
    GapFinding,
    GapPaperRecord,
    GapQuestion,
    GapTheme,
)
from app.schemas.paper import NormalizedPaper

STOP_WORDS: Set[str] = {
    "the", "and", "for", "with", "that", "this", "these", "those", "from", "into",
    "onto", "over", "under", "about", "above", "below", "between", "through", "during",
    "before", "after", "while", "where", "when", "which", "what", "who", "whom", "whose",
    "why", "how", "are", "was", "were", "been", "being", "have", "has", "had", "does",
    "did", "doing", "will", "would", "could", "should", "may", "might", "must", "can",
    "not", "but", "also", "than", "then", "there", "their", "them", "they", "its", "our",
    "your", "his", "her", "she", "him", "use", "used", "using", "based", "more", "most",
    "some", "such", "only", "other", "very", "much", "many", "each", "both", "all", "any",
    "one", "two", "three", "within", "without", "however", "therefore", "thus", "although",
    "though", "because", "since", "upon", "among", "across", "toward", "towards", "per",
    "via", "yet", "still", "well", "make", "makes", "made", "given", "including", "include",
    "includes", "included", "show", "shows", "shown", "find", "finds", "found", "paper",
    "papers", "study", "studies", "research", "article", "work", "works", "approach",
    "approaches", "method", "methods", "methodology", "result", "results", "finding",
    "findings", "analysis", "data", "model", "models", "system", "systems", "propose",
    "proposed", "proposes", "present", "presents", "provide", "provides", "provided",
    "existing", "current", "new", "novel", "future", "further", "limitation", "limitations",
    "limited", "work", "future", "direction", "directions", "need", "needs", "needed",
    "address", "addressed", "addresses", "investigate", "investigated", "examine", "examined",
    "explore", "explored", "consider", "considered", "require", "requires", "required",
    "remain", "remains", "remain", "important", "significant", "recent", "various", "different",
}

LIMITATION_CUE = re.compile(
    r"\b("
    r"limitations?|threats?\s+to\s+validity|weakness(?:es)?|drawbacks?|shortcomings?|"
    r"limited\s+(?:to|by|in)|constrain(?:ed|ts?)|"
    r"(?:does|do|did)\s+not\s+(?:address|consider|account\s+for|include|capture|examine|explore)|"
    r"cannot\s+(?:capture|generalize|account\s+for|address|represent)|"
    r"not\s+(?:addressed|considered|explored|examined|captured)|"
    r"remains?\s+(?:unclear|unresolved|unknown|open|limited|untested)|"
    r"overlook(?:ed|s)?|fail(?:s|ed)?\s+to\s+(?:address|consider|capture|account)"
    r")\b",
    re.I,
)

FUTURE_CUE = re.compile(
    r"\b("
    r"future\s+(?:work|research|studies|study|directions?|investigations?|efforts?|extensions?)|"
    r"further\s+(?:research|work|studies|study|investigations?|exploration|analysis|examination)|"
    r"further\s+(?:should|need|must|can|could)\s+be|"
    r"remains?\s+(?:to\s+be\s+(?:seen|tested|explored|investigated|determined)|an?\s+open\s+(?:question|problem|challenge))|"
    r"open\s+(?:questions?|problems?|challenges?)|"
    r"should\s+be\s+(?:further\s+)?(?:explored|investigated|examined|addressed|evaluated|tested|studied|extended)|"
    r"call(?:s)?\s+for\s+(?:future|further)|"
    r"next\s+steps?"
    r")\b",
    re.I,
)

_ORGANIZATION_RE = re.compile(
    r"(?:paper|article|study|work)\s+is\s+(?:organized|structured|arranged)\s+as\s+follows"
    r"|(?:remaining|rest|rest\s+of\s+(?:this|the)\s+paper)\s+(?:is|are)\s+(?:organized|structured)",
    re.I,
)

_GENERIC_TOPIC_LABELS = {
    "research", "science", "paper", "article", "study", "review", "method", "methods",
    "analysis", "data", "model", "models", "system", "systems", "approach", "approaches",
}


def utc_timestamp() -> str:
    from datetime import datetime, timezone

    return datetime.now(timezone.utc).isoformat()


def _stable_id(prefix: str, content: str) -> str:
    return f"{prefix}:{hashlib.sha1(content.encode('utf-8')).hexdigest()[:14]}"


def clean_excerpt(text: str, max_chars: int = 650) -> Tuple[str, bool]:
    cleaned = re.sub(r"\s+", " ", text or "").strip()
    if len(cleaned) <= max_chars:
        return cleaned, False
    cut = cleaned[: max_chars - 3]
    if " " in cut:
        cut = cut.rsplit(" ", 1)[0]
    return cut.rstrip(" ,;:-") + "...", True


def split_sentences(text: str, min_len: int = 25) -> List[str]:
    if not text:
        return []
    sentences: List[str] = []
    for raw_line in re.split(r"[\r\n]+", text):
        line = re.sub(r"^\s*(?:[\u2022\u25cf\u25aa*\-]+|\d+[.)])\s+", "", raw_line).strip()
        line = re.sub(r"\s+", " ", line)
        if not line:
            continue
        parts = re.split(r"(?<=[.!?])\s+(?=[A-Z0-9(\"'\[$])", line)
        for part in parts:
            part = part.strip()
            if len(part) >= min_len:
                sentences.append(part)
    return sentences


_NEGATED_LIMITATION_RE = re.compile(
    r"\b(?:no|without|not\s+any|few|absence\s+of|free\s+of)\s+"
    r"(?:\w+[\s-]+){0,4}(?:limitations?|weakness(?:es)?|drawbacks?|shortcomings?)\b",
    re.I,
)


def _has_limitation_cue(sentence: str) -> bool:
    if not LIMITATION_CUE.search(sentence):
        return False
    # Do not treat "no limitations" / "without limitations" as a limitation claim.
    if _NEGATED_LIMITATION_RE.search(sentence):
        # Only suppress when every limitation-cue hit is negated.
        scrubbed = _NEGATED_LIMITATION_RE.sub(" ", sentence)
        return bool(LIMITATION_CUE.search(scrubbed))
    return True


def _normalize_token(token: str) -> str:
    token = token.lower().strip("-_")
    if len(token) > 5 and token.endswith("ies"):
        return token[:-3] + "y"
    if len(token) > 4 and token.endswith("s") and not token.endswith("ss") and not token.endswith("us"):
        return token[:-1]
    return token


def tokenize(text: str) -> List[str]:
    return [t for t in re.findall(r"[a-z][a-z0-9]+", (text or "").lower()) if len(t) >= 3]


def salient_terms(text: str) -> Set[str]:
    terms: Set[str] = set()
    for raw in tokenize(text):
        token = _normalize_token(raw)
        if len(token) < 3 or token in STOP_WORDS:
            continue
        if token.isdigit():
            continue
        terms.add(token)
    return terms


def content_terms(text: str) -> Set[str]:
    """Broader term set used for grounding AI suggestions against evidence."""
    return {
        _normalize_token(t)
        for t in tokenize(text)
        if len(_normalize_token(t)) >= 3 and _normalize_token(t) not in STOP_WORDS
    }


def _provider_for_paper(paper: NormalizedPaper) -> str:
    if paper.providers:
        return paper.providers[0]
    meta_provider = (paper.metadata or {}).get("provider") if isinstance(paper.metadata, dict) else None
    if isinstance(meta_provider, str) and meta_provider:
        return meta_provider
    return re.sub(r"\s+", "_", (paper.source or "unknown").lower())


def _canonical_url(paper: NormalizedPaper) -> Optional[str]:
    candidates = [paper.url, f"https://doi.org/{paper.doi}" if paper.doi else None, paper.pdf_url]
    for candidate in candidates:
        if isinstance(candidate, str) and re.match(r"^https?://[^\s]+$", candidate.strip()):
            return candidate.strip()
    return None


def _publication_title(title: str, limit: int = 80) -> str:
    clean = re.sub(r"\s+", " ", title or "Untitled Work").strip()
    if len(clean) <= limit:
        return clean
    return clean[: limit - 3].rstrip() + "..."


def mine_evidence(
    paper: NormalizedPaper,
    full_text: Dict[str, Any],
    extracted_at: str,
) -> Tuple[List[GapEvidenceExcerpt], List[GapEvidenceExcerpt]]:
    """Extract author-stated limitation and future-work excerpts with provenance."""
    provider = _provider_for_paper(paper)
    canonical_url = _canonical_url(paper)
    providers = list(paper.providers or [provider])
    doi = paper.doi.lower() if paper.doi else None

    limitations: List[GapEvidenceExcerpt] = []
    future_work: List[GapEvidenceExcerpt] = []
    seen_norm: Set[str] = set()

    def add(
        kind: str,
        sentence: str,
        section: str,
        access_level: str,
        method: str,
    ) -> None:
        if len(sentence.strip()) < 25:
            return
        norm = re.sub(r"\s+", " ", sentence).strip().lower()
        if not norm or norm in seen_norm:
            return
        excerpt, truncated = clean_excerpt(sentence)
        if not excerpt:
            return
        seen_norm.add(norm)
        evidence_id = _stable_id(
            "ev", f"{paper.id}|{kind}|{section}|{access_level}|{norm}"
        )
        record = GapEvidenceExcerpt(
            id=evidence_id,
            paper_id=paper.id,
            paper_title=paper.title,
            doi=doi,
            provider=provider,
            providers=providers,
            canonical_url=canonical_url,
            year=paper.publication_year,
            section=section,
            excerpt=excerpt,
            access_level=access_level,
            extracted_at=extracted_at,
            extraction_method=method,
            truncated=truncated,
        )
        if kind == "limitation":
            if len(limitations) < 10:
                limitations.append(record)
        else:
            if len(future_work) < 10:
                future_work.append(record)

    def add_by_cues(sentence: str, section: str, access_level: str, method_base: str) -> None:
        if _ORGANIZATION_RE.search(sentence):
            return
        norm = re.sub(r"\s+", " ", sentence).strip().lower()
        if norm in seen_norm:
            return
        is_future = bool(FUTURE_CUE.search(sentence))
        is_limitation = _has_limitation_cue(sentence)
        if is_future:
            add("future_work", sentence, section, access_level, f"{method_base}_cue_sentence")
        elif is_limitation:
            add("limitation", sentence, section, access_level, f"{method_base}_cue_sentence")

    full_retrieved = (
        full_text.get("status") == "retrieved" and bool(full_text.get("text"))
    )
    sections: Dict[str, str] = full_text.get("sections") or {}
    fmt = full_text.get("format") or "text"
    method_prefix = "jats_xml" if fmt == "jats_xml" else "pdf_text"

    if full_retrieved:
        # Section-heading based extraction: every sentence in an explicit
        # limitations or future-work section is author-stated evidence.
        for section_key, kind in (("limitations", "limitation"), ("future_scope", "future_work")):
            section_text = sections.get(section_key)
            if not section_text:
                continue
            for sentence in split_sentences(section_text):
                add(
                    kind,
                    sentence,
                    section_key,
                    "full_text",
                    f"{method_prefix}_section_heading",
                )

        # Cue-sentence extraction in discussion/conclusion (or whole body if
        # heading detection found none of the expected sections).
        cue_sections: List[Tuple[str, str]] = []
        preferred = [k for k in ("discussion", "conclusion") if sections.get(k)]
        if preferred:
            cue_sections = [(k, sections[k]) for k in preferred]
        elif not sections.get("limitations") and not sections.get("future_scope"):
            non_reference_keys = [k for k in sections.keys() if k != "references"]
            if non_reference_keys:
                cue_sections = [(k, sections[k]) for k in non_reference_keys]
            elif not sections:
                cue_sections = [("full_text", full_text.get("text") or "")]
        for section_key, section_text in cue_sections:
            if section_key in {"limitations", "future_scope", "references"}:
                continue
            for sentence in split_sentences(section_text):
                add_by_cues(sentence, section_key, "full_text", method_prefix)

    # Abstract evidence is always considered separately and labelled as abstract
    # level when it came from provider metadata.
    abstract_text: Optional[str] = paper.abstract
    abstract_access = "abstract"
    abstract_method_prefix = "abstract"
    if not abstract_text and full_retrieved and sections.get("abstract"):
        abstract_text = sections["abstract"]
        abstract_access = "full_text"
        abstract_method_prefix = f"{method_prefix}_abstract"
    if abstract_text:
        for sentence in split_sentences(abstract_text):
            norm = re.sub(r"\s+", " ", sentence).strip().lower()
            if norm in seen_norm:
                continue
            add_by_cues(sentence, "abstract", abstract_access, abstract_method_prefix)

    return limitations, future_work


def derive_themes(papers: Sequence[GapPaperRecord]) -> List[GapTheme]:
    topic_counts: Counter = Counter()
    topic_display: Dict[str, str] = {}
    topic_papers: Dict[str, List[str]] = {}

    for paper in papers:
        seen_for_paper: Set[str] = set()
        for raw_topic in paper.topics or []:
            if not isinstance(raw_topic, str):
                continue
            label = re.sub(r"\s+", " ", raw_topic).strip()
            if len(label) < 3:
                continue
            key = label.lower()
            if key in _GENERIC_TOPIC_LABELS or key in seen_for_paper:
                continue
            seen_for_paper.add(key)
            topic_display.setdefault(key, label[:80])
            topic_counts[key] += 1
            topic_papers.setdefault(key, []).append(paper.id)

    themes: List[GapTheme] = []
    if topic_counts:
        ranked = sorted(topic_counts.items(), key=lambda item: (-item[1], item[0]))[:8]
        for key, count in ranked:
            label = topic_display[key]
            themes.append(
                GapTheme(
                    id=_stable_id("theme", f"topic|{key}"),
                    label=label,
                    paper_count=count,
                    paper_ids=topic_papers.get(key, []),
                    terms=[label],
                    basis="indexed_topic",
                )
            )
        return themes

    # Fallback: recurring salient terms in titles (only when metadata topics are absent).
    term_counts: Counter = Counter()
    term_papers: Dict[str, List[str]] = {}
    for paper in papers:
        for term in salient_terms(paper.title):
            if len(term) < 4:
                continue
            term_counts[term] += 1
            term_papers.setdefault(term, []).append(paper.id)
    recurring = [
        (term, count)
        for term, count in term_counts.items()
        if count >= 2
    ]
    ranked_terms = sorted(recurring, key=lambda item: (-item[1], item[0]))[:8]
    for term, count in ranked_terms:
        themes.append(
            GapTheme(
                id=_stable_id("theme", f"title|{term}"),
                label=term,
                paper_count=count,
                paper_ids=term_papers.get(term, []),
                terms=[term],
                basis="title_term_frequency",
            )
        )
    return themes


def _cluster_evidence(
    items: Sequence[Tuple[str, GapEvidenceExcerpt]]
) -> List[Dict[str, Any]]:
    clusters: List[Dict[str, Any]] = []
    for kind, evidence in items:
        terms = salient_terms(evidence.excerpt)
        best_idx: Optional[int] = None
        best_score = 0
        for idx, cluster in enumerate(clusters):
            if any(existing.id == evidence.id for _, existing in cluster["items"]):
                continue
            shared = terms & cluster["terms"]
            strong = len(shared) >= 2 or any(len(term) >= 9 for term in shared)
            if not strong:
                continue
            score = len(shared)
            if score > best_score:
                best_score = score
                best_idx = idx
        if best_idx is None:
            clusters.append({"terms": set(terms), "items": [(kind, evidence)]})
        else:
            clusters[best_idx]["items"].append((kind, evidence))
            clusters[best_idx]["terms"].update(terms)
    return clusters


def _top_cluster_terms(items: Sequence[Tuple[str, GapEvidenceExcerpt]]) -> List[str]:
    counts: Counter = Counter()
    order: Dict[str, int] = {}
    for idx, (_, evidence) in enumerate(items):
        for term in sorted(salient_terms(evidence.excerpt)):
            counts[term] += 1
            order.setdefault(term, idx)
    shared = [term for term, count in counts.items() if count >= 2]
    if shared:
        ranked = sorted(shared, key=lambda term: (-counts[term], order.get(term, 0), term))
        return ranked[:5]
    if not items:
        return []
    # Single-excerpt cluster: return salient terms in order of appearance.
    seen: List[str] = []
    for raw in tokenize(items[0][1].excerpt):
        token = _normalize_token(raw)
        if token in STOP_WORDS or len(token) < 3 or token in seen:
            continue
        seen.append(token)
        if len(seen) >= 4:
            break
    return seen


def build_gap_findings(
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
) -> List[GapFinding]:
    items: List[Tuple[str, GapEvidenceExcerpt]] = [
        ("limitation", ev) for ev in limitations
    ] + [("future_work", ev) for ev in future_work]
    if not items:
        return []

    clusters = _cluster_evidence(items)
    findings: List[GapFinding] = []
    for cluster in clusters:
        cluster_items: List[Tuple[str, GapEvidenceExcerpt]] = cluster["items"]
        cluster_items.sort(key=lambda pair: (pair[1].extracted_at, pair[1].id))
        evidence_list: List[GapEvidenceExcerpt] = []
        seen_ids: Set[str] = set()
        for _, ev in cluster_items:
            if ev.id not in seen_ids:
                seen_ids.add(ev.id)
                evidence_list.append(ev)
        evidence_list = evidence_list[:8]
        if not evidence_list:
            continue

        paper_ids: List[str] = []
        for ev in evidence_list:
            if ev.paper_id not in paper_ids:
                paper_ids.append(ev.paper_id)
        support_count = len(paper_ids)
        kinds = {kind for kind, _ in cluster_items}
        if kinds == {"limitation"}:
            kind = "limitation"
        elif kinds == {"future_work"}:
            kind = "future_work"
        else:
            kind = "mixed"

        terms = _top_cluster_terms(cluster_items)
        terms_phrase = ", ".join(terms[:4]) if terms else "the reported concern"
        kind_phrase = {
            "limitation": "author-stated limitation",
            "future_work": "author-stated future-work need",
            "mixed": "author-stated limitation or future-work need",
        }[kind]

        if support_count >= 2:
            title = (
                f"Recurring {kind_phrase.replace('author-stated ', '')} across "
                f"{support_count} retrieved papers: {terms_phrase}"
            )
            description = (
                f"{GAP_LABEL}: {support_count} retrieved papers explicitly state "
                f"{kind_phrase.replace('author-stated ', 'author-stated ')} related to "
                f"{terms_phrase}. Observed only in the retrieved corpus; this is not a "
                "claim that the topic is absent from the wider literature."
            )
            strength = "moderate"
        else:
            first = evidence_list[0]
            short_title = _publication_title(first.paper_title, 70)
            label_word = {
                "limitation": "Author-stated limitation",
                "future_work": "Author-stated future-work need",
                "mixed": "Author-stated limitation / future-work need",
            }[kind]
            title = f"{label_word} in \"{short_title}\""
            description = (
                f"{GAP_LABEL}: 1 retrieved paper explicitly states a {kind_phrase} "
                f"in its {first.section.replace('_', ' ')} "
                f"({first.access_level.replace('_', ' ')} evidence): \"{first.excerpt}\" "
                "Observed only in the retrieved corpus; not a claim of global absence."
            )
            strength = "limited"

        finding_id = _stable_id(
            "gap",
            f"{kind}|{','.join(sorted(ev.id for ev in evidence_list))}|{terms_phrase}",
        )
        findings.append(
            GapFinding(
                id=finding_id,
                title=title,
                description=description,
                label=GAP_LABEL,
                kind=kind,
                origin="deterministic_evidence_analysis",
                ai_assisted=False,
                support_count=support_count,
                evidence_strength=strength,
                terms=terms,
                paper_ids=paper_ids,
                evidence=evidence_list,
                disclaimer=EVIDENCE_DISCLAIMER,
            )
        )

    findings.sort(
        key=lambda gap: (-gap.support_count, -len(gap.evidence), gap.id)
    )
    return findings[:12]


def build_deterministic_questions(gaps: Sequence[GapFinding]) -> List[GapQuestion]:
    questions: List[GapQuestion] = []
    for gap in gaps[:6]:
        if not gap.evidence:
            continue
        kind_label = {
            "limitation": "limitation",
            "future_work": "future-work direction",
            "mixed": "limitation or future-work need",
            "ai_synthesis": "synthesised concern",
        }.get(gap.kind, "limitation or future-work need")
        terms_phrase = ", ".join(gap.terms[:3]) if gap.terms else "the reported concern"
        if gap.support_count >= 2:
            question = (
                f"What evidence could address the {kind_label} related to "
                f"{terms_phrase} reported across {gap.support_count} retrieved papers?"
            )
        else:
            first = gap.evidence[0]
            question = (
                f"How could the {kind_label} described in \""
                f"{_publication_title(first.paper_title, 70)}\" be addressed or "
                "tested in future research?"
            )
        question_id = _stable_id("question", f"{gap.id}|{question}")
        questions.append(
            GapQuestion(
                id=question_id,
                question=question,
                label="Suggested research question (evidence-derived)",
                rationale=(
                    f"Derived from {len(gap.evidence)} retrieved excerpt(s) across "
                    f"{gap.support_count} paper(s). Grounded only in the attached evidence."
                ),
                origin="deterministic_evidence_analysis",
                ai_assisted=False,
                paper_ids=list(gap.paper_ids),
                evidence=list(gap.evidence[:3]),
            )
        )
    return questions


def _evidence_by_paper(
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
) -> Dict[str, List[GapEvidenceExcerpt]]:
    mapping: Dict[str, List[GapEvidenceExcerpt]] = {}
    for evidence in list(limitations) + list(future_work):
        mapping.setdefault(evidence.paper_id, []).append(evidence)
    return mapping


def parse_ai_json(raw: str) -> Dict[str, Any]:
    if not isinstance(raw, str) or not raw.strip():
        raise ValueError("empty_response")
    text = raw.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.I)
        text = re.sub(r"\s*```$", "", text)
    start = text.find("{")
    end = text.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("no_json_object")
    parsed = json.loads(text[start : end + 1])
    if not isinstance(parsed, dict):
        raise ValueError("json_not_object")
    return parsed


def validate_ai_suggestions(
    payload: Dict[str, Any],
    papers_by_id: Dict[str, GapPaperRecord],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
) -> Tuple[List[GapFinding], List[GapQuestion], List[GapAIRejectedClaim]]:
    """Validate AI suggestions against actual retrieved evidence and provenance.

    Suggestions citing unknown papers, papers without limitation/future-work
    evidence, or claims whose content is not grounded in the cited excerpts are
    rejected and reported instead of being displayed as findings.
    """
    evidence_for_paper = _evidence_by_paper(limitations, future_work)
    rejected: List[GapAIRejectedClaim] = []
    accepted_gaps: List[GapFinding] = []
    accepted_questions: List[GapQuestion] = []

    def reject(claim: str, reason: str) -> None:
        snippet, _ = clean_excerpt(claim or "(empty claim)", 220)
        rejected.append(GapAIRejectedClaim(claim=snippet, reason=reason))

    def collect_evidence(paper_ids: Sequence[str]) -> List[GapEvidenceExcerpt]:
        collected: List[GapEvidenceExcerpt] = []
        seen: Set[str] = set()
        for pid in paper_ids:
            for ev in evidence_for_paper.get(pid, []):
                if ev.id not in seen:
                    seen.add(ev.id)
                    collected.append(ev)
                if len(collected) >= 6:
                    return collected
        return collected

    def validate_paper_ids(item: Dict[str, Any]) -> Tuple[List[str], Optional[str]]:
        raw_ids = item.get("paper_ids")
        if not isinstance(raw_ids, list) or not raw_ids:
            return [], "missing_paper_ids"
        paper_ids: List[str] = []
        for raw in raw_ids:
            if not isinstance(raw, str) or not raw.strip():
                return [], "invalid_paper_id"
            pid = raw.strip()
            if pid not in papers_by_id:
                return [], "unknown_paper_id"
            if pid not in paper_ids:
                paper_ids.append(pid)
        if not any(evidence_for_paper.get(pid) for pid in paper_ids):
            return [], "cited_paper_has_no_limitations_or_future_work_evidence"
        return paper_ids, None

    raw_gaps = payload.get("gap_suggestions")
    if raw_gaps is None:
        raw_gaps = []
    if not isinstance(raw_gaps, list):
        reject("gap_suggestions", "invalid_gap_suggestions_type")
        raw_gaps = []

    for index, raw_item in enumerate(raw_gaps):
        if not isinstance(raw_item, dict):
            reject(f"gap suggestion #{index + 1}", "invalid_item")
            continue
        if len(accepted_gaps) >= 5:
            reject(str(raw_item.get("title") or f"gap suggestion #{index + 1}"), "exceeds_limit")
            continue
        title = raw_item.get("title")
        rationale = raw_item.get("rationale", "")
        if not isinstance(title, str) or not title.strip():
            reject(str(rationale or f"gap suggestion #{index + 1}"), "missing_title")
            continue
        if not isinstance(rationale, str):
            rationale = ""
        title = re.sub(r"\s+", " ", title).strip()[:220]
        rationale = re.sub(r"\s+", " ", rationale).strip()[:900]
        paper_ids, error = validate_paper_ids(raw_item)
        if error:
            reject(title, error)
            continue
        evidence_list = collect_evidence(paper_ids)
        cited_terms: Set[str] = set()
        for ev in evidence_list:
            cited_terms |= content_terms(ev.excerpt)
        claim_terms = content_terms(f"{title} {rationale}")
        overlap = claim_terms & cited_terms
        if len(overlap) < 2:
            reject(title, "unsupported_or_conflicting_with_cited_evidence")
            continue
        raw_kind = str(raw_item.get("kind") or "ai_synthesis").strip().lower()
        kind = raw_kind if raw_kind in {"limitation", "future_work", "mixed", "ai_synthesis"} else "ai_synthesis"
        description = (
            "AI-assisted synthesis grounded in cited evidence; verify against the excerpts. "
            f"{rationale or title}. This is a potential gap in the retrieved literature only, "
            "not a claim of global absence."
        )
        gap_id = _stable_id("gap-ai", f"{title}|{','.join(paper_ids)}|{rationale}")
        accepted_gaps.append(
            GapFinding(
                id=gap_id,
                title=title,
                description=description,
                label=GAP_LABEL,
                kind=kind,
                origin="ai_assisted_suggestion",
                ai_assisted=True,
                support_count=len(paper_ids),
                evidence_strength="limited",
                terms=sorted(overlap)[:5],
                paper_ids=paper_ids,
                evidence=evidence_list,
                disclaimer=EVIDENCE_DISCLAIMER,
            )
        )

    raw_questions = payload.get("research_questions")
    if raw_questions is None:
        raw_questions = []
    if not isinstance(raw_questions, list):
        reject("research_questions", "invalid_research_questions_type")
        raw_questions = []

    for index, raw_item in enumerate(raw_questions):
        if not isinstance(raw_item, dict):
            reject(f"research question #{index + 1}", "invalid_item")
            continue
        if len(accepted_questions) >= 5:
            reject(str(raw_item.get("question") or f"research question #{index + 1}"), "exceeds_limit")
            continue
        question = raw_item.get("question")
        rationale = raw_item.get("rationale", "")
        if not isinstance(question, str) or not question.strip():
            reject(str(rationale or f"research question #{index + 1}"), "missing_question")
            continue
        if not isinstance(rationale, str):
            rationale = ""
        question = re.sub(r"\s+", " ", question).strip()[:500]
        if not question.endswith("?"):
            question += "?"
        rationale = re.sub(r"\s+", " ", rationale).strip()[:700]
        paper_ids, error = validate_paper_ids(raw_item)
        if error:
            reject(question, error)
            continue
        evidence_list = collect_evidence(paper_ids)
        cited_terms: Set[str] = set()
        for ev in evidence_list:
            cited_terms |= content_terms(ev.excerpt)
        claim_terms = content_terms(f"{question} {rationale}")
        overlap = claim_terms & cited_terms
        if len(overlap) < 2:
            reject(question, "unsupported_or_conflicting_with_cited_evidence")
            continue
        qid = _stable_id("question-ai", f"{question}|{','.join(paper_ids)}|{rationale}")
        accepted_questions.append(
            GapQuestion(
                id=qid,
                question=question,
                label="AI-assisted suggestion (research question; verify against cited evidence)",
                rationale=(
                    ("AI-assisted suggestion: " + rationale)
                    if rationale
                    else "AI-assisted suggestion grounded in the cited evidence excerpts."
                ),
                origin="ai_assisted_suggestion",
                ai_assisted=True,
                paper_ids=paper_ids,
                evidence=evidence_list,
            )
        )

    return accepted_gaps, accepted_questions, rejected


__all__ = [
    "AI_GAP_SUGGESTION_LABEL",
    "GAP_LABEL",
    "build_deterministic_questions",
    "build_gap_findings",
    "content_terms",
    "derive_themes",
    "mine_evidence",
    "parse_ai_json",
    "salient_terms",
    "split_sentences",
    "validate_ai_suggestions",
]
