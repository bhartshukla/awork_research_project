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
    AI_FUTURE_WORK_DISCLAIMER,
    AI_GAP_SUGGESTION_LABEL,
    AI_THEME_DISCLAIMER,
    COVERAGE_ANALYSIS_NOTE,
    COVERAGE_METHOD_NOTE,
    EVIDENCE_DISCLAIMER,
    GAP_CLASS_LABELS,
    GAP_CLASS_NOTES,
    GAP_CONFIDENCE_DISCLAIMER,
    GAP_LABEL,
    GAP_TYPE_LABELS,
    GapAIFutureWorkInterpretation,
    GapAIRejectedClaim,
    GapAIThemeInterpretation,
    GapContradictoryEvidence,
    GapCoverageAnalysis,
    GapCoverageFacet,
    GapEvidenceExcerpt,
    GapFinding,
    GapFindingEvidenceCoverage,
    GapPaperRecord,
    GapQuestion,
    GapSupportingPaper,
    GapTheme,
    GapYearTrend,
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


def _normalize_for_page_match(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip().casefold()


def exact_pdf_page_number(
    sentence: str, pages: Sequence[Dict[str, Any]]
) -> Optional[int]:
    """Return the PDF page number only when the sentence matches exactly one page.

    Matching is whitespace-normalized, case-insensitive exact substring matching
    against per-page PDF text. If the sentence is absent or appears on multiple
    pages, no page number is returned. Page numbers are never inferred.
    """
    needle = _normalize_for_page_match(sentence)
    if len(needle) < 25 or not pages:
        return None
    matched: List[int] = []
    for page in pages:
        if not isinstance(page, dict):
            continue
        number = page.get("page")
        text = page.get("text")
        if not isinstance(number, int) or not isinstance(text, str) or not text:
            continue
        if needle in _normalize_for_page_match(text) and number not in matched:
            matched.append(number)
    if len(matched) == 1:
        return matched[0]
    return None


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
    pdf_pages: List[Dict[str, Any]] = [
        page
        for page in (full_text.get("pages") or [])
        if isinstance(page, dict) and full_text.get("format") == "pdf"
    ]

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
            page_number=exact_pdf_page_number(sentence, pdf_pages),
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


_METHOD_LEXICON: List[Tuple[str, str, re.Pattern[str]]] = [
    (
        "machine_learning",
        "Machine learning & AI methods",
        re.compile(
            r"\b(?:machine\s+learning|deep\s+learning|neural\s+networks?|transformers?|"
            r"large\s+language\s+models?|llms?|supervised\s+learning|unsupervised\s+learning|"
            r"reinforcement\s+learning|classifiers?|random\s+forests?|support\s+vector\s+machines?|"
            r"bert|gpt|fine[- ]tuning)\b",
            re.I,
        ),
    ),
    (
        "experiment_benchmark",
        "Experiments & benchmarking",
        re.compile(
            r"\b(?:experiments?|experimental|benchmarks?|ablation|controlled\s+trials?|"
            r"randomi[sz]ed\s+controlled|a/b\s+tests?|evaluation\s+setup)\b",
            re.I,
        ),
    ),
    (
        "survey_questionnaire",
        "Surveys & questionnaires",
        re.compile(
            r"\b(?:surveys?|questionnaires?|likert|self[- ]reported|respondents?)\b",
            re.I,
        ),
    ),
    (
        "qualitative_interviews",
        "Qualitative methods & interviews",
        re.compile(
            r"\b(?:interviews?|focus\s+groups?|thematic\s+analysis|ethnograph(?:y|ic)|"
            r"qualitative|case\s+stud(?:y|ies))\b",
            re.I,
        ),
    ),
    (
        "systematic_review_meta",
        "Reviews & meta-analyses",
        re.compile(
            r"\b(?:systematic\s+reviews?|meta[- ]analys[ie]s|scoping\s+reviews?|"
            r"literature\s+reviews?|bibliometric\s+analysis)\b",
            re.I,
        ),
    ),
    (
        "simulation_modeling",
        "Simulation & computational modelling",
        re.compile(
            r"\b(?:simulations?|simulated|mathematical\s+models?|computational\s+models?|"
            r"agent[- ]based|monte\s+carlo)\b",
            re.I,
        ),
    ),
    (
        "statistical_analysis",
        "Statistical analysis",
        re.compile(
            r"\b(?:regression|statistical\s+analysis|anova|chi[- ]square|"
            r"correlation\s+analysis|structural\s+equation|bayesian)\b",
            re.I,
        ),
    ),
    (
        "mixed_methods",
        "Mixed methods",
        re.compile(r"\b(?:mixed[- ]methods?|triangulation)\b", re.I),
    ),
    (
        "theoretical_conceptual",
        "Theoretical & conceptual analysis",
        re.compile(
            r"\b(?:theoretical\s+framework|conceptual\s+framework|conceptual\s+model|"
            r"theoretical\s+analysis|formal\s+proof|axiomatic)\b",
            re.I,
        ),
    ),
]

_POPULATION_LEXICON: List[Tuple[str, str, re.Pattern[str]]] = [
    (
        "children_adolescents",
        "Children & adolescents",
        re.compile(r"\b(?:children|child|adolescents?|youths?|pediatric|paediatric|teenagers?)\b", re.I),
    ),
    (
        "students_learners",
        "Students & learners",
        re.compile(r"\b(?:students?|learners?|undergraduates?|graduates?|pupils?|trainees?)\b", re.I),
    ),
    (
        "educators_teachers",
        "Educators & teachers",
        re.compile(r"\b(?:teachers?|educators?|instructors?|faculty|tutors?)\b", re.I),
    ),
    (
        "patients_clinical",
        "Patients & clinical populations",
        re.compile(r"\b(?:patients?|clinical\s+populations?|hospitali[sz]ed|outpatients?|inpatients?)\b", re.I),
    ),
    (
        "older_adults",
        "Older adults",
        re.compile(r"\b(?:older\s+adults?|elderly|seniors?|ageing|aging\s+population)\b", re.I),
    ),
    (
        "workers_professionals",
        "Workers & professionals",
        re.compile(r"\b(?:workers?|employees?|workforce|professionals?|practitioners?)\b", re.I),
    ),
    (
        "general_public",
        "General public & communities",
        re.compile(r"\b(?:general\s+public|community\s+sample|citizens?|general\s+population)\b", re.I),
    ),
    (
        "animals_preclinical",
        "Animals & preclinical models",
        re.compile(r"\b(?:mice|rats?|rodents?|animals?|livestock|zebrafish)\b", re.I),
    ),
    (
        "underserved_groups",
        "Rural, low-income or underserved groups",
        re.compile(
            r"\b(?:low[- ]income|rural|marginali[sz]ed|underserved|refugees?|indigenous|"
            r"disabilit(?:y|ies)|minorit(?:y|ies))\b",
            re.I,
        ),
    ),
]

_GENERIC_DATASET_NAMES = {
    "the", "this", "these", "those", "our", "their", "its", "a", "an", "in", "for",
    "we", "it", "study", "paper", "research", "data", "dataset", "datasets", "corpus",
    "benchmark", "table", "figure", "section", "results", "analysis", "model", "models",
    "method", "methods", "approach", "task", "tasks", "english", "multiple", "several",
    "proposed", "new", "same", "real", "synthetic", "public", "open", "large", "small",
    "existing", "standard", "single", "combined", "training", "test", "validation",
}

_DATASET_LIST_PATTERN = re.compile(
    r"(?i:\b(?:datasets?|corpora|corpus|benchmarks?)\b)\s*"
    r"(?:such\s+as|including|like|:)\s*"
    r"([A-Z][A-Za-z0-9+._-]{1,}(?:\s*(?:,|and|&)\s*[A-Z][A-Za-z0-9+._-]{1,})*)"
)
_DATASET_CALLED_PATTERN = re.compile(
    r"(?i:\b(?:datasets?|corpora|corpus|benchmarks?)\b)\s+"
    r"(?i:called|named|termed)\s+[\"'“”]?"
    r"([A-Z][A-Za-z0-9+._-]{1,}(?:\s+[A-Z][A-Za-z0-9+._-]{1,}){0,2})"
)
_DATASET_USAGE_PATTERN = re.compile(
    r"(?i:\b(?:using|uses|use|used|evaluat(?:e|ed|es|ing)|trained|tested|validated)\b)\s+"
    r"(?:(?i:on|with|using)\s+)?(?:(?i:the)\s+)?[\"'“”]?"
    r"([A-Z][A-Za-z0-9+._-]{1,}(?:\s+[A-Z][A-Za-z0-9+._-]{1,}){0,2})\s+"
    r"(?i:\b(?:datasets?|corpora|corpus|benchmarks?)\b)"
)
_DATASET_PREP_PATTERN = re.compile(
    r"(?i:\b(?:on|using|with|from)\b)\s+(?:(?i:the)\s+)?[\"'“”]?"
    r"([A-Z][A-Za-z0-9+._-]{1,}(?:\s+[A-Z][A-Za-z0-9+._-]{1,}){0,2})\s+"
    r"(?i:\b(?:datasets?|corpora|corpus|benchmarks?)\b)"
)


def _clean_dataset_name(raw: str) -> Optional[str]:
    name = re.sub(r"\s+", " ", raw or "").strip(" .,;:()[]'\"“”")
    if not name or len(name) < 2 or len(name) > 70:
        return None
    first = re.split(r"[\s-]", name.lower())[0]
    if first in _GENERIC_DATASET_NAMES or name.lower() in _GENERIC_DATASET_NAMES:
        return None
    if not re.match(r"^[A-Za-z]", name):
        return None
    return name


def _extract_dataset_mentions(text: str) -> List[str]:
    names: List[str] = []
    if not text:
        return names
    for match in _DATASET_LIST_PATTERN.finditer(text):
        for part in re.split(r"\s*(?:,|and|&)\s*", match.group(1)):
            cleaned = _clean_dataset_name(part)
            if cleaned and cleaned not in names:
                names.append(cleaned)
    for pattern in (
        _DATASET_CALLED_PATTERN,
        _DATASET_USAGE_PATTERN,
        _DATASET_PREP_PATTERN,
    ):
        for match in pattern.finditer(text):
            cleaned = _clean_dataset_name(match.group(1))
            if cleaned and cleaned not in names:
                names.append(cleaned)
    return names


def _facet_explanation(label_kind: str, count: int, corpus_size: int) -> str:
    return (
        f"Detected in {count} of {corpus_size} retrieved paper(s) using deterministic "
        f"{label_kind} cues. This is an observed corpus facet, not a global literature claim."
    )


def _match_lexicon_facets(
    papers: Sequence[GapPaperRecord],
    full_texts: Dict[str, str],
    lexicon: List[Tuple[str, str, re.Pattern[str]]],
    *,
    facet_type: str,
) -> List[GapCoverageFacet]:
    entries: Dict[str, Dict[str, Any]] = {}
    for paper in papers:
        short_text = f"{paper.title} {paper.abstract or ''}"
        full_text = (full_texts.get(paper.id) or "")[:60_000]
        for key, label, pattern in lexicon:
            location = (
                "title_abstract"
                if pattern.search(short_text)
                else "full_text"
                if full_text and pattern.search(full_text)
                else None
            )
            if location is None:
                continue
            entry = entries.setdefault(key, {"label": label, "paper_ids": [], "bases": set()})
            if paper.id not in entry["paper_ids"]:
                entry["paper_ids"].append(paper.id)
                entry["bases"].add(location)
    facets: List[GapCoverageFacet] = []
    for key, entry in entries.items():
        bases = entry["bases"]
        if bases == {"title_abstract", "full_text"}:
            basis = "title_abstract_and_full_text"
        elif bases == {"full_text"}:
            basis = "full_text"
        else:
            basis = "title_abstract"
        count = len(entry["paper_ids"])
        facets.append(
            GapCoverageFacet(
                id=_stable_id(f"coverage-{facet_type}", key),
                label=entry["label"],
                facet_type=facet_type,
                paper_count=count,
                paper_ids=entry["paper_ids"],
                basis=basis,
                explanation=_facet_explanation(facet_type, count, len(papers)),
            )
        )
    facets.sort(key=lambda item: (-item.paper_count, item.label))
    return facets


def _coverage_topics(papers: Sequence[GapPaperRecord]) -> List[GapCoverageFacet]:
    themes = derive_themes(papers)
    return [
        GapCoverageFacet(
            id=theme.id,
            label=theme.label,
            facet_type="topic",
            paper_count=theme.paper_count,
            paper_ids=list(theme.paper_ids),
            basis=theme.basis,
            explanation=_facet_explanation("topic", theme.paper_count, len(papers)),
        )
        for theme in themes
    ]


def _coverage_datasets(
    papers: Sequence[GapPaperRecord], full_texts: Dict[str, str]
) -> List[GapCoverageFacet]:
    entries: Dict[str, Dict[str, Any]] = {}
    for paper in papers:
        short_text = f"{paper.title} {paper.abstract or ''}"
        short_names = _extract_dataset_mentions(short_text)
        full_names = _extract_dataset_mentions((full_texts.get(paper.id) or "")[:60_000])
        for name in short_names + [n for n in full_names if n not in short_names]:
            key = name.lower()
            entry = entries.setdefault(key, {"label": name, "paper_ids": [], "bases": set()})
            if paper.id not in entry["paper_ids"]:
                entry["paper_ids"].append(paper.id)
                entry["bases"].add("title_abstract" if name in short_names else "full_text")
    facets: List[GapCoverageFacet] = []
    for key, entry in entries.items():
        bases = entry["bases"]
        basis = (
            "title_abstract_and_full_text"
            if bases == {"title_abstract", "full_text"}
            else "full_text"
            if bases == {"full_text"}
            else "title_abstract"
        )
        count = len(entry["paper_ids"])
        facets.append(
            GapCoverageFacet(
                id=_stable_id("coverage-dataset", key),
                label=entry["label"],
                facet_type="dataset",
                paper_count=count,
                paper_ids=entry["paper_ids"],
                basis=basis,
                explanation=_facet_explanation("explicitly named dataset", count, len(papers)),
            )
        )
    facets.sort(key=lambda item: (-item.paper_count, item.label))
    return facets[:10]


def _coverage_underrepresented(
    papers: Sequence[GapPaperRecord],
    topics: Sequence[GapCoverageFacet],
    methods: Sequence[GapCoverageFacet],
    datasets: Sequence[GapCoverageFacet],
    populations: Sequence[GapCoverageFacet],
) -> List[GapCoverageFacet]:
    corpus_size = len(papers)
    if corpus_size == 0:
        return []
    detected: List[Tuple[str, GapCoverageFacet]] = []
    for facet_type, facets in (
        ("method", methods),
        ("population", populations),
        ("dataset", datasets),
        ("topic", topics),
    ):
        for facet in facets:
            detected.append((facet_type, facet))

    underrepresented: List[GapCoverageFacet] = []
    for facet_type, facet in detected:
        if corpus_size < 3:
            continue
        if facet.paper_count >= corpus_size:
            continue
        threshold = max(1, int(corpus_size * 0.2))
        if facet.paper_count > threshold:
            continue
        underrepresented.append(
            GapCoverageFacet(
                id=_stable_id("coverage-under", f"{facet_type}|{facet.label}"),
                label=f"{facet_type.replace('_', ' ').title()}: {facet.label}",
                facet_type="underrepresented",
                paper_count=facet.paper_count,
                paper_ids=list(facet.paper_ids),
                basis="low_support_in_retrieved_corpus",
                explanation=(
                    f"Observed in only {facet.paper_count} of {corpus_size} retrieved paper(s); "
                    "under-represented within this retrieved corpus only, not proof of absence "
                    "in the wider literature."
                ),
            )
        )
    underrepresented.sort(key=lambda item: (item.paper_count, item.label))
    underrepresented = underrepresented[:6]

    detected_methods = {facet.label for facet in methods}
    detected_populations = {facet.label for facet in populations}
    undetected: List[GapCoverageFacet] = []
    for key, label, _ in _METHOD_LEXICON:
        if label in detected_methods:
            continue
        undetected.append(
            GapCoverageFacet(
                id=_stable_id("coverage-undetected-method", key),
                label=f"Method: {label}",
                facet_type="underrepresented",
                paper_count=0,
                paper_ids=[],
                basis="not_detected_in_retrieved_corpus",
                explanation=(
                    f"No explicit cue for this method was detected across {corpus_size} retrieved "
                    "paper(s). This may reflect search scope, metadata or full-text availability "
                    "and is not evidence of absence in the wider literature."
                ),
            )
        )
    for key, label, _ in _POPULATION_LEXICON:
        if label in detected_populations:
            continue
        undetected.append(
            GapCoverageFacet(
                id=_stable_id("coverage-undetected-population", key),
                label=f"Population: {label}",
                facet_type="underrepresented",
                paper_count=0,
                paper_ids=[],
                basis="not_detected_in_retrieved_corpus",
                explanation=(
                    f"No explicit cue for this population was detected across {corpus_size} retrieved "
                    "paper(s). This may reflect search scope, metadata or full-text availability "
                    "and is not evidence of absence in the wider literature."
                ),
            )
        )
    undetected.sort(key=lambda item: item.label)
    combined = underrepresented + undetected[:max(0, 10 - len(underrepresented))]
    return combined[:10]


def analyze_coverage(
    papers: Sequence[GapPaperRecord],
    full_texts: Optional[Dict[str, str]] = None,
) -> GapCoverageAnalysis:
    """Deterministic corpus-scoped coverage analysis (Feature D).

    Topics, methods, datasets, populations and publication-year distributions are
    derived only from retrieved records and accessible full text. Under-represented
    facets explicitly describe the retrieved corpus only.
    """
    texts = {k: v for k, v in (full_texts or {}).items() if isinstance(v, str) and v}
    corpus_size = len(papers)
    topics = _coverage_topics(papers) if papers else []
    methods = _match_lexicon_facets(
        papers, texts, _METHOD_LEXICON, facet_type="method"
    )
    populations = _match_lexicon_facets(
        papers, texts, _POPULATION_LEXICON, facet_type="population"
    )
    datasets = _coverage_datasets(papers, texts)

    year_counts: Counter = Counter(
        int(p.publication_year)
        for p in papers
        if isinstance(p.publication_year, int) and p.publication_year > 0
    )
    publication_trends = [
        GapYearTrend(year=year, paper_count=count)
        for year, count in sorted(year_counts.items())
    ]
    if publication_trends:
        dated = sum(item.paper_count for item in publication_trends)
        peak_year, peak_count = max(
            publication_trends, key=lambda item: (item.paper_count, -item.year)
        ).year, max(item.paper_count for item in publication_trends)
        trend_note = (
            f"Observed publication years span {publication_trends[0].year}-"
            f"{publication_trends[-1].year} across {dated} dated paper(s); the most frequent "
            f"retrieved year is {peak_year} ({peak_count} paper(s)). This distribution reflects "
            "only the retrieved corpus; missing years or small counts may reflect retrieval and "
            "search limits, not global publication trends or absence of research."
        )
    else:
        trend_note = (
            "No publication years were available in the retrieved metadata. Publication trends "
            "cannot be assessed for this corpus."
        )

    underrepresented = _coverage_underrepresented(
        papers, topics, methods, datasets, populations
    )
    return GapCoverageAnalysis(
        scope="observed_retrieved_corpus_only",
        note=COVERAGE_ANALYSIS_NOTE,
        method_note=COVERAGE_METHOD_NOTE,
        corpus_size=corpus_size,
        topics=topics,
        methods=methods,
        datasets=datasets,
        populations=populations,
        publication_trends=publication_trends,
        publication_trend_note=trend_note,
        underrepresented_areas=underrepresented,
    )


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


_GAP_TYPE_PATTERNS: List[Tuple[str, re.Pattern[str]]] = [
    (
        "theoretical",
        re.compile(
            r"\b(?:theor(?:y|ies|etical|etically)|conceptual(?:isation|ization|ly)?|"
            r"framework|constructs?|definitions?|taxonom(?:y|ies)|principles?|"
            r"hypothes(?:is|es)|mechanisms?|propositions?|axioms?|ontolog(?:y|ies)|"
            r"epistemolog(?:y|ies)|paradigms?)\b",
            re.I,
        ),
    ),
    (
        "methodological",
        re.compile(
            r"\b(?:method(?:s|ology|ologies|ological|ologically)?|measurement|measures?|"
            r"instruments?|validat(?:e|ed|es|ing|ion|ity)|reliab(?:le|ility)|"
            r"reproducib(?:le|ility)|replicab(?:le|ility)|sampling|sample\s+size|"
            r"protocols?|operationali[sz](?:e|ed|es|ing|ation)|coding|calibrat(?:e|ed|ion)|"
            r"experimental\s+design|research\s+design|statistical\s+method)\b",
            re.I,
        ),
    ),
    (
        "empirical",
        re.compile(
            r"\b(?:empirical(?:ly)?|evidence|data(?:set|sets)?|experiments?|"
            r"replicat(?:e|ed|es|ing|ion)|generaliz(?:e|ed|able|ability|ation)|"
            r"participants?|samples?|observations?|field\s+stud(?:y|ies)|longitudinal|"
            r"prevalence|correlations?|causal(?:ity|ly)?|evaluat(?:e|ed|es|ing|ion)|"
            r"trials?|surveys?|measurements?|benchmarks?)\b",
            re.I,
        ),
    ),
    (
        "contextual",
        re.compile(
            r"\b(?:context(?:s|ual|ualised|ualized)?|settings?|environments?|"
            r"cultural(?:ly)?|cultures?|regions?|regional|countr(?:y|ies)|"
            r"geograph(?:y|ic|ical)|institutional|organi[sz]ations?|polic(?:y|ies)|"
            r"populations?|communit(?:y|ies)|socio[- ]?economic|local(?:ly)?|"
            r"national(?:ly)?|domains?|languages?|linguistic|legal|ethical|"
            r"regulatory|jurisdictions?)\b",
            re.I,
        ),
    ),
    (
        "technological",
        re.compile(
            r"\b(?:technolog(?:y|ies|ical)|tools?|software|platforms?|architectures?|"
            r"infrastructure|hardware|devices?|algorithms?|computational|scalab(?:le|ility)|"
            r"implementation|automation|automat(?:ed|ic)|digiti[sz](?:e|ed|ation)|"
            r"artificial\s+intelligence|machine\s+learning|large\s+language\s+models?|"
            r"llms?|interfaces?|interoperability|sensors?|prototypes?|pipelines?)\b",
            re.I,
        ),
    ),
]
_GAP_TYPE_PRIORITY = ["theoretical", "methodological", "empirical", "contextual", "technological"]


def _gap_type_scores(text: str, terms: Sequence[str] = ()) -> Dict[str, int]:
    haystack = " ".join([text or "", " ".join(terms or [])])
    return {
        gap_type: len(pattern.findall(haystack))
        for gap_type, pattern in _GAP_TYPE_PATTERNS
    }


def classify_gap_type(text: str, terms: Sequence[str] = ()) -> str:
    """Classify a potential gap into one of five deterministic cue-based types.

    When no type-specific cue is detected the conservative fallback is
    ``empirical`` (more empirical evidence is required) and the confidence
    explanation notes that the classification is a default pending review.
    """
    scores = _gap_type_scores(text, terms)
    best_score = max(scores.values()) if scores else 0
    if best_score <= 0:
        return "empirical"
    for gap_type in _GAP_TYPE_PRIORITY:
        if scores.get(gap_type, 0) == best_score:
            return gap_type
    return "empirical"


def classify_gap_class(
    *,
    ai_assisted: bool,
    supporting_papers: int,
    directly_stated: bool,
) -> str:
    """Classify finding basis as explicit, inferred or unverified candidate.

    Explicit Gap: directly stated author limitation/future-work excerpt.
    Inferred Gap: synthesis across at least two papers (AI-assisted).
    Unverified Candidate: single-paper AI candidate needing verification.
    """
    if not ai_assisted and directly_stated:
        return "explicit"
    if ai_assisted and supporting_papers >= 2:
        return "inferred"
    return "unverified_candidate"


def _build_supporting_papers(
    evidence_list: Sequence[GapEvidenceExcerpt],
) -> List[GapSupportingPaper]:
    grouped: Dict[str, Dict[str, Any]] = {}
    for ev in evidence_list:
        entry = grouped.setdefault(
            ev.paper_id,
            {
                "paper_title": ev.paper_title,
                "doi": None,
                "providers": [],
                "canonical_url": None,
                "year": None,
                "evidence_ids": [],
                "sections": [],
                "access_levels": [],
                "extraction_methods": [],
            },
        )
        if not entry["doi"] and ev.doi:
            entry["doi"] = ev.doi
        for provider in [ev.provider, *(ev.providers or [])]:
            if provider and provider not in entry["providers"]:
                entry["providers"].append(provider)
        if not entry["canonical_url"] and ev.canonical_url:
            entry["canonical_url"] = ev.canonical_url
        if entry["year"] is None and ev.year is not None:
            entry["year"] = ev.year
        if ev.id not in entry["evidence_ids"]:
            entry["evidence_ids"].append(ev.id)
        if ev.section and ev.section not in entry["sections"]:
            entry["sections"].append(ev.section)
        if ev.access_level and ev.access_level not in entry["access_levels"]:
            entry["access_levels"].append(ev.access_level)
        if ev.extraction_method and ev.extraction_method not in entry["extraction_methods"]:
            entry["extraction_methods"].append(ev.extraction_method)
    return [
        GapSupportingPaper(paper_id=paper_id, **entry)
        for paper_id, entry in grouped.items()
    ]


def _build_evidence_coverage(
    evidence_list: Sequence[GapEvidenceExcerpt],
    *,
    corpus_size: Optional[int],
    contradictory_count: int = 0,
) -> GapFindingEvidenceCoverage:
    support_ids = {ev.paper_id for ev in evidence_list}
    full_text = sum(1 for ev in evidence_list if ev.access_level == "full_text")
    abstract = sum(1 for ev in evidence_list if ev.access_level == "abstract")
    metadata = sum(1 for ev in evidence_list if ev.access_level == "metadata")
    effective_corpus = corpus_size if isinstance(corpus_size, int) and corpus_size > 0 else len(support_ids)
    ratio = round(len(support_ids) / effective_corpus, 3) if effective_corpus else 0.0
    if len(support_ids) >= 3 and ratio >= 0.5:
        coverage_label = "broad"
    elif len(support_ids) >= 2:
        coverage_label = "partial"
    else:
        coverage_label = "limited"
    return GapFindingEvidenceCoverage(
        corpus_size=effective_corpus,
        supporting_papers_count=len(support_ids),
        supporting_excerpts_count=len(evidence_list),
        full_text_excerpts=full_text,
        abstract_excerpts=abstract,
        metadata_excerpts=metadata,
        contradictory_evidence_count=contradictory_count,
        supporting_paper_ratio=ratio,
        coverage_label=coverage_label,
    )


def _confidence_explanation(
    *,
    strength: str,
    support_count: int,
    corpus_size: int,
    evidence_list: Sequence[GapEvidenceExcerpt],
    contradictory_count: int,
    gap_class: str,
    gap_type: str,
    type_cue_found: bool,
    ai_assisted: bool,
) -> str:
    levels = {
        "full-text": sum(1 for ev in evidence_list if ev.access_level == "full_text"),
        "abstract-level": sum(1 for ev in evidence_list if ev.access_level == "abstract"),
        "metadata-level": sum(1 for ev in evidence_list if ev.access_level == "metadata"),
    }
    level_text = ", ".join(f"{count} {label}" for label, count in levels.items() if count)
    origin_text = "AI-assisted synthesis" if ai_assisted else "deterministic evidence analysis"
    type_text = GAP_TYPE_LABELS.get(gap_type, gap_type)
    if not type_cue_found:
        type_text += " (no strong type cue detected; default classification)"
    return (
        f"{strength.capitalize()} confidence within the retrieved corpus: {origin_text} "
        f"finding classed as {GAP_CLASS_LABELS.get(gap_class, gap_class)} and {type_text}, "
        f"supported by {support_count} of {corpus_size or support_count} retrieved paper(s) "
        f"and {len(evidence_list)} excerpt(s) ({level_text or 'no excerpt levels recorded'}); "
        f"{contradictory_count} contradictory excerpt(s) mapped in this corpus. "
        f"{GAP_CONFIDENCE_DISCLAIMER}"
    )


_CONTRAST_CUE = re.compile(
    r"\b(?:however|in\s+contrast|by\s+contrast|unlike|contrary\s+to|whereas|although|"
    r"though|despite|conversely|on\s+the\s+other\s+hand|nevertheless|nonetheless|instead|"
    r"but|yet)\b",
    re.I,
)
_NULL_OR_OPPOSING_CUE = re.compile(
    r"\b(?:finds?\s+no\s+evidence|found\s+no\s+evidence|no\s+(?:significant\s+)?"
    r"(?:association|difference|effect|relationship)|failed\s+to|does\s+not|did\s+not|"
    r"do\s+not|cannot|refut(?:e|es|ed|ing))\b",
    re.I,
)
_MITIGATING_OR_RESOLVING_CUE = re.compile(
    r"\b(?:address(?:es|ed|ing)?|overcom(?:e|es|ed|ing)|mitigat(?:e|es|ed|ing|ion)|"
    r"resolv(?:e|es|ed|ing)|remed(?:y|ies|ied)|challeng(?:e|es|ed|ing)|"
    r"extend(?:s|ed|ing)?\s+beyond|going\s+beyond|beyond\s+prior|unlike\s+prior)\b",
    re.I,
)
_COUNTER_CUE = re.compile(
    "|".join(
        [
            _CONTRAST_CUE.pattern,
            _NULL_OR_OPPOSING_CUE.pattern,
            _MITIGATING_OR_RESOLVING_CUE.pattern,
        ]
    ),
    re.I,
)


def _record_provider(paper: GapPaperRecord) -> str:
    if paper.first_provider:
        return paper.first_provider
    if paper.providers:
        return paper.providers[0]
    return (paper.source or "unknown").strip().lower().split(" ")[0] or "unknown"


def _build_contradiction_candidates(
    papers_by_id: Dict[str, GapPaperRecord],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    full_texts: Dict[str, str],
    *,
    extracted_at: str,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
    max_sentences_per_paper: int = 400,
    full_text_char_limit: int = 120_000,
) -> List[Tuple[GapEvidenceExcerpt, Set[str]]]:
    """Build bounded lexical candidate excerpts that signal contrast or resolution.

    Detection is intentionally conservative: only sentences containing a
    contrast/resolution/null-result cue are considered, and a candidate must
    share salient terms with a finding before it can be mapped as contradictory.
    """
    candidates: List[Tuple[GapEvidenceExcerpt, Set[str]]] = []
    seen: Set[Tuple[str, str]] = set()

    def add_evidence(ev: GapEvidenceExcerpt) -> None:
        norm = re.sub(r"\s+", " ", ev.excerpt).strip().lower()
        if not norm or (ev.paper_id, norm) in seen:
            return
        if not _COUNTER_CUE.search(ev.excerpt):
            return
        terms = salient_terms(ev.excerpt)
        if not terms:
            return
        seen.add((ev.paper_id, norm))
        candidates.append((ev, terms))

    # Existing limitation/future-work excerpts retain their exact provenance.
    for ev in list(limitations) + list(future_work):
        add_evidence(ev)

    for paper_id, paper in papers_by_id.items():
        if not paper.abstract and not full_texts.get(paper_id):
            continue
        provider = _record_provider(paper)
        providers = list(paper.providers or [provider])
        canonical_url = paper.url or (
            f"https://doi.org/{paper.doi}" if paper.doi else None
        )
        doi = paper.doi.lower() if paper.doi else None

        def add_sentence(
            sentence: str,
            section: str,
            access_level: str,
            method: str,
            pages: Optional[Sequence[Dict[str, Any]]] = None,
        ) -> None:
            if len(sentence.strip()) < 25:
                return
            if not _COUNTER_CUE.search(sentence):
                return
            excerpt, truncated = clean_excerpt(sentence)
            if not excerpt:
                return
            norm = re.sub(r"\s+", " ", excerpt).strip().lower()
            if not norm or (paper_id, norm) in seen:
                return
            terms = salient_terms(excerpt)
            if not terms:
                return
            seen.add((paper_id, norm))
            candidates.append(
                (
                    GapEvidenceExcerpt(
                        id=_stable_id(
                            "ev-contradiction",
                            f"{paper_id}|{section}|{access_level}|{method}|{norm}",
                        ),
                        paper_id=paper_id,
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
                        page_number=exact_pdf_page_number(
                            sentence, pages or []
                        ),
                        truncated=truncated,
                    ),
                    terms,
                )
            )

        if paper.abstract:
            for sentence in split_sentences(paper.abstract)[:max_sentences_per_paper]:
                add_sentence(
                    sentence,
                    "abstract",
                    "abstract",
                    "abstract_contradiction_cue_sentence",
                )

        full_text = (full_texts.get(paper_id) or "")[:full_text_char_limit]
        if full_text:
            pages = (full_text_pages or {}).get(paper_id) or []
            for sentence in split_sentences(full_text)[:max_sentences_per_paper]:
                add_sentence(
                    sentence,
                    "full_text",
                    "full_text",
                    "full_text_contradiction_cue_sentence",
                    pages,
                )
    return candidates


def detect_contradictions_for_gap(
    gap: GapFinding,
    candidates: Sequence[Tuple[GapEvidenceExcerpt, Set[str]]],
    *,
    max_per_finding: int = 2,
) -> List[GapContradictoryEvidence]:
    support_paper_ids = set(gap.paper_ids)
    support_evidence_ids = {ev.id for ev in gap.evidence}
    finding_terms: Set[str] = set(gap.terms or [])
    for ev in gap.evidence:
        finding_terms |= salient_terms(ev.excerpt)
    if not finding_terms:
        return []

    contradictions: List[GapContradictoryEvidence] = []
    seen_ids: Set[str] = set()
    for candidate, candidate_terms in candidates:
        if candidate.paper_id in support_paper_ids:
            continue
        if candidate.id in support_evidence_ids or candidate.id in seen_ids:
            continue
        shared = candidate_terms & finding_terms
        if not shared:
            continue
        if len(shared) < 2 and not any(len(term) >= 9 for term in shared):
            continue
        if _CONTRAST_CUE.search(candidate.excerpt):
            reason = "contrastive_cue"
        elif _NULL_OR_OPPOSING_CUE.search(candidate.excerpt):
            reason = "null_or_opposing_result"
        elif _MITIGATING_OR_RESOLVING_CUE.search(candidate.excerpt):
            reason = "mitigating_or_resolving_claim"
        else:
            continue
        seen_ids.add(candidate.id)
        contradictions.append(
            GapContradictoryEvidence(
                evidence=candidate,
                reason=reason,
                matched_terms=sorted(shared)[:8],
                note=(
                    "Lexically detected contrast only; inspect the cited excerpt and paper "
                    "before treating it as disconfirming evidence. Mapped within the "
                    "retrieved corpus only, not global evidence."
                ),
            )
        )
        if len(contradictions) >= max_per_finding:
            break
    return contradictions


def attach_contradictions_to_findings(
    gaps: Sequence[GapFinding],
    papers_by_id: Dict[str, GapPaperRecord],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    full_texts: Optional[Dict[str, str]] = None,
    *,
    extracted_at: str,
    full_text_pages: Optional[Dict[str, Sequence[Dict[str, Any]]]] = None,
    max_per_finding: int = 2,
) -> List[GapFinding]:
    """Map cross-paper contradicting/complicating excerpts onto findings.

    Contradictory items are lexical candidates with full provenance; they never
    overwrite deterministic evidence or remove a finding, and the confidence
    explanation is regenerated to mention the mapped contradictions.
    """
    candidates = _build_contradiction_candidates(
        papers_by_id,
        limitations,
        future_work,
        full_texts or {},
        extracted_at=extracted_at,
        full_text_pages=full_text_pages,
    )
    if not candidates:
        return list(gaps)

    updated: List[GapFinding] = []
    for gap in gaps:
        contradictions = detect_contradictions_for_gap(
            gap, candidates, max_per_finding=max_per_finding
        )
        if not contradictions:
            updated.append(gap)
            continue
        coverage = gap.evidence_coverage.model_copy(
            update={"contradictory_evidence_count": len(contradictions)}
        )
        classification_text = " ".join(
            [gap.title, *(ev.excerpt for ev in gap.evidence)]
        )
        type_scores = _gap_type_scores(classification_text, gap.terms)
        type_cue_found = bool(type_scores) and max(type_scores.values()) > 0
        confidence_explanation = _confidence_explanation(
            strength=gap.evidence_strength,
            support_count=gap.support_count,
            corpus_size=coverage.corpus_size,
            evidence_list=gap.evidence,
            contradictory_count=len(contradictions),
            gap_class=gap.gap_class,
            gap_type=gap.gap_type,
            type_cue_found=type_cue_found,
            ai_assisted=gap.ai_assisted,
        )
        updated.append(
            gap.model_copy(
                update={
                    "contradictory_evidence": contradictions,
                    "evidence_coverage": coverage,
                    "confidence_explanation": confidence_explanation,
                }
            )
        )
    return updated


def build_gap_findings(
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    *,
    corpus_size: Optional[int] = None,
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
        classification_text = " ".join(ev.excerpt for ev in evidence_list)
        type_scores = _gap_type_scores(classification_text, terms)
        type_cue_found = bool(type_scores) and max(type_scores.values()) > 0
        gap_type = classify_gap_type(classification_text, terms)
        gap_class = classify_gap_class(
            ai_assisted=False,
            supporting_papers=support_count,
            directly_stated=True,
        )
        supporting_papers = _build_supporting_papers(evidence_list)
        evidence_coverage = _build_evidence_coverage(
            evidence_list, corpus_size=corpus_size
        )
        confidence_explanation = _confidence_explanation(
            strength=strength,
            support_count=support_count,
            corpus_size=evidence_coverage.corpus_size,
            evidence_list=evidence_list,
            contradictory_count=0,
            gap_class=gap_class,
            gap_type=gap_type,
            type_cue_found=type_cue_found,
            ai_assisted=False,
        )
        findings.append(
            GapFinding(
                id=finding_id,
                title=title,
                description=description,
                label=GAP_LABEL,
                kind=kind,
                gap_type=gap_type,
                gap_type_label=GAP_TYPE_LABELS[gap_type],
                gap_class=gap_class,
                gap_class_label=GAP_CLASS_LABELS[gap_class],
                gap_class_note=GAP_CLASS_NOTES[gap_class],
                origin="deterministic_evidence_analysis",
                ai_assisted=False,
                support_count=support_count,
                evidence_strength=strength,
                confidence_level=strength,
                confidence_explanation=confidence_explanation,
                confidence_is_proof=False,
                terms=terms,
                paper_ids=paper_ids,
                supporting_papers=supporting_papers,
                evidence=evidence_list,
                contradictory_evidence=[],
                evidence_coverage=evidence_coverage,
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


_OVERCLAIM_PATTERNS: List[re.Pattern[str]] = [
    re.compile(
        r"\b(?:no|none|zero|not\s+any)\s+(?:prior|existing|previous|published|current)?\s*"
        r"(?:research|studies|study|works?|papers?|literature|evidence)\b",
        re.I,
    ),
    re.compile(
        r"\b(?:never|not)\s+(?:been\s+|yet\s+)?"
        r"(?:studied|investigated|examined|explored|addressed|reported)\b",
        re.I,
    ),
    re.compile(r"\b(?:the\s+)?(?:first|only)\s+(?:study|paper|work|research)\b", re.I),
    re.compile(
        r"\b(?:globally|entirely|completely|universally)\s+"
        r"(?:absent|missing|unexplored|unstudied|novel)\b",
        re.I,
    ),
    re.compile(
        r"\bthere\s+(?:is|are)\s+no\s+(?:research|studies|papers?|literature|evidence)\b",
        re.I,
    ),
    re.compile(
        r"\b(?:confirmed|definitive|proven|proves?|proved|establishes?|established)\s+"
        r"(?:research\s+|global\s+)?gap\b",
        re.I,
    ),
    re.compile(r"\b(?:global|universal)\s+(?:research\s+)?gap\b", re.I),
    re.compile(
        r"\bnovel(?:ty)?\s+(?:is\s+|was\s+)?(?:confirmed|proven|guaranteed|established)\b",
        re.I,
    ),
    re.compile(r"\bno\s+(?:one|researchers?|scholars?)\s+has\b", re.I),
    re.compile(r"\bfills?\s+(?:a|the|this)\s+(?:research\s+|global\s+)?gap\b", re.I),
]


def _has_global_overclaim(*texts: str) -> bool:
    haystack = " ".join(text or "" for text in texts)
    return any(pattern.search(haystack) for pattern in _OVERCLAIM_PATTERNS)


def validate_ai_suggestions(
    payload: Dict[str, Any],
    papers_by_id: Dict[str, GapPaperRecord],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    *,
    corpus_size: Optional[int] = None,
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
        if _has_global_overclaim(title, rationale):
            reject(title, "global_absence_or_novelty_overclaim")
            continue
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
        strength = "moderate" if len(paper_ids) >= 2 else "limited"
        gap_class = classify_gap_class(
            ai_assisted=True,
            supporting_papers=len(paper_ids),
            directly_stated=False,
        )
        classification_text = " ".join(
            [title, rationale, *(ev.excerpt for ev in evidence_list)]
        )
        type_scores = _gap_type_scores(classification_text, sorted(overlap)[:5])
        type_cue_found = bool(type_scores) and max(type_scores.values()) > 0
        gap_type = classify_gap_type(classification_text, sorted(overlap)[:5])
        supporting_papers = _build_supporting_papers(evidence_list)
        evidence_coverage = _build_evidence_coverage(
            evidence_list, corpus_size=corpus_size
        )
        confidence_explanation = _confidence_explanation(
            strength=strength,
            support_count=len(paper_ids),
            corpus_size=evidence_coverage.corpus_size,
            evidence_list=evidence_list,
            contradictory_count=0,
            gap_class=gap_class,
            gap_type=gap_type,
            type_cue_found=type_cue_found,
            ai_assisted=True,
        )
        accepted_gaps.append(
            GapFinding(
                id=gap_id,
                title=title,
                description=description,
                label=GAP_LABEL,
                kind=kind,
                gap_type=gap_type,
                gap_type_label=GAP_TYPE_LABELS[gap_type],
                gap_class=gap_class,
                gap_class_label=GAP_CLASS_LABELS[gap_class],
                gap_class_note=GAP_CLASS_NOTES[gap_class],
                origin="ai_assisted_suggestion",
                ai_assisted=True,
                support_count=len(paper_ids),
                evidence_strength=strength,
                confidence_level=strength,
                confidence_explanation=confidence_explanation,
                confidence_is_proof=False,
                terms=sorted(overlap)[:5],
                paper_ids=paper_ids,
                supporting_papers=supporting_papers,
                evidence=evidence_list,
                contradictory_evidence=[],
                evidence_coverage=evidence_coverage,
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
        if _has_global_overclaim(question, rationale):
            reject(question, "global_absence_or_novelty_overclaim")
            continue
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


def validate_ai_interpretations(
    payload: Dict[str, Any],
    papers_by_id: Dict[str, GapPaperRecord],
    limitations: Sequence[GapEvidenceExcerpt],
    future_work: Sequence[GapEvidenceExcerpt],
    themes: Sequence[GapTheme],
) -> Tuple[
    List[GapAIThemeInterpretation],
    List[GapAIFutureWorkInterpretation],
    List[GapAIRejectedClaim],
]:
    """Validate optional AI theme and future-work interpretations against evidence.

    Theme interpretations may only refer to an existing deterministic theme and
    to paper IDs belonging to that theme. Future-work interpretations may only
    cite papers that actually contributed author-stated future-work excerpts.
    Every interpretation must be lexically grounded in the corresponding papers
    or excerpts and must not contain global-absence/novelty overclaims.
    Deterministic themes and verbatim excerpts are never modified.
    """
    themes_by_id = {theme.id: theme for theme in themes}
    evidence_for_paper = _evidence_by_paper(limitations, future_work)
    future_by_paper: Dict[str, List[GapEvidenceExcerpt]] = {}
    for ev in future_work:
        future_by_paper.setdefault(ev.paper_id, []).append(ev)

    rejected: List[GapAIRejectedClaim] = []
    accepted_themes: List[GapAIThemeInterpretation] = []
    accepted_future: List[GapAIFutureWorkInterpretation] = []

    def reject(claim: str, reason: str) -> None:
        snippet, _ = clean_excerpt(claim or "(empty claim)", 220)
        rejected.append(GapAIRejectedClaim(claim=snippet, reason=reason))

    def _paper_ids(
        raw_ids: Any,
    ) -> Tuple[List[str], Optional[str]]:
        if not isinstance(raw_ids, list) or not raw_ids:
            return [], "missing_paper_ids"
        ids: List[str] = []
        for raw in raw_ids:
            if not isinstance(raw, str) or not raw.strip():
                return [], "invalid_paper_id"
            pid = raw.strip()
            if pid not in papers_by_id:
                return [], "unknown_paper_id"
            if pid not in ids:
                ids.append(pid)
        return ids, None

    raw_themes = payload.get("theme_interpretations")
    if raw_themes is None:
        raw_themes = []
    if not isinstance(raw_themes, list):
        reject("theme_interpretations", "invalid_theme_interpretations_type")
        raw_themes = []

    seen_theme_ids: Set[str] = set()
    for index, raw_item in enumerate(raw_themes):
        if not isinstance(raw_item, dict):
            reject(f"theme interpretation #{index + 1}", "invalid_item")
            continue
        if len(accepted_themes) >= 5:
            reject(str(raw_item.get("interpretation") or f"theme interpretation #{index + 1}"), "exceeds_limit")
            continue
        raw_theme_id = raw_item.get("theme_id")
        interpretation = raw_item.get("interpretation")
        if not isinstance(raw_theme_id, str) or not raw_theme_id.strip():
            reject(str(interpretation or f"theme interpretation #{index + 1}"), "missing_theme_id")
            continue
        theme_id = raw_theme_id.strip()
        if theme_id not in themes_by_id:
            reject(str(interpretation or theme_id), "unknown_theme_id")
            continue
        theme = themes_by_id[theme_id]
        if theme_id in seen_theme_ids:
            reject(str(interpretation or theme_id), "duplicate_theme_interpretation")
            continue
        if not isinstance(interpretation, str) or not interpretation.strip():
            reject(theme_id, "missing_interpretation")
            continue
        interpretation = re.sub(r"\s+", " ", interpretation).strip()[:600]
        if _has_global_overclaim(theme.label, interpretation):
            reject(interpretation, "global_absence_or_novelty_overclaim")
            continue
        paper_ids, id_error = _paper_ids(raw_item.get("paper_ids"))
        if id_error:
            reject(interpretation, id_error)
            continue
        if not set(paper_ids) <= set(theme.paper_ids):
            reject(interpretation, "paper_id_not_in_theme")
            continue

        theme_terms = content_terms(" ".join([theme.label, *theme.terms]))
        paper_terms: Set[str] = set()
        for pid in paper_ids:
            paper = papers_by_id[pid]
            paper_terms |= content_terms(
                " ".join([paper.title or "", paper.abstract or "", " ".join(paper.topics or [])])
            )
        excerpt_terms: Set[str] = set()
        for pid in paper_ids:
            for ev in evidence_for_paper.get(pid, []):
                excerpt_terms |= content_terms(ev.excerpt)
        if not paper_terms and not excerpt_terms:
            reject(interpretation, "unsupported_or_conflicting_with_cited_evidence")
            continue
        claim_terms = content_terms(interpretation)
        overlap = claim_terms & (theme_terms | paper_terms | excerpt_terms)
        cited_overlap = claim_terms & (paper_terms | excerpt_terms)
        if len(overlap) < 2 or not cited_overlap:
            reject(interpretation, "unsupported_or_conflicting_with_cited_evidence")
            continue

        seen_theme_ids.add(theme_id)
        accepted_themes.append(
            GapAIThemeInterpretation(
                id=_stable_id(
                    "theme-ai",
                    f"{theme_id}|{','.join(paper_ids)}|{interpretation}",
                ),
                theme_id=theme.id,
                theme_label=theme.label,
                interpretation=interpretation,
                paper_ids=paper_ids,
                matched_terms=sorted(overlap)[:5],
                origin="ai_assisted_interpretation",
                ai_assisted=True,
                disclaimer=AI_THEME_DISCLAIMER,
            )
        )

    raw_future = payload.get("future_work_interpretations")
    if raw_future is None:
        raw_future = []
    if not isinstance(raw_future, list):
        reject("future_work_interpretations", "invalid_future_work_interpretations_type")
        raw_future = []

    for index, raw_item in enumerate(raw_future):
        if not isinstance(raw_item, dict):
            reject(f"future-work interpretation #{index + 1}", "invalid_item")
            continue
        if len(accepted_future) >= 5:
            reject(
                str(raw_item.get("interpretation") or f"future-work interpretation #{index + 1}"),
                "exceeds_limit",
            )
            continue
        interpretation = raw_item.get("interpretation")
        if not isinstance(interpretation, str) or not interpretation.strip():
            reject(f"future-work interpretation #{index + 1}", "missing_interpretation")
            continue
        interpretation = re.sub(r"\s+", " ", interpretation).strip()[:700]
        if _has_global_overclaim(interpretation):
            reject(interpretation, "global_absence_or_novelty_overclaim")
            continue
        paper_ids, id_error = _paper_ids(raw_item.get("paper_ids"))
        if id_error:
            reject(interpretation, id_error)
            continue
        if any(not future_by_paper.get(pid) for pid in paper_ids):
            reject(interpretation, "cited_paper_has_no_future_work_evidence")
            continue

        evidence_list: List[GapEvidenceExcerpt] = []
        seen_evidence: Set[str] = set()
        for pid in paper_ids:
            for ev in future_by_paper.get(pid, []):
                if ev.id not in seen_evidence:
                    seen_evidence.add(ev.id)
                    evidence_list.append(ev)
                if len(evidence_list) >= 6:
                    break
            if len(evidence_list) >= 6:
                break
        evidence_terms: Set[str] = set()
        for ev in evidence_list:
            evidence_terms |= content_terms(ev.excerpt)
        claim_terms = content_terms(interpretation)
        overlap = claim_terms & evidence_terms
        if len(overlap) < 2:
            reject(interpretation, "unsupported_or_conflicting_with_cited_evidence")
            continue

        accepted_future.append(
            GapAIFutureWorkInterpretation(
                id=_stable_id(
                    "future-ai",
                    f"{','.join(paper_ids)}|{interpretation}",
                ),
                interpretation=interpretation,
                paper_ids=paper_ids,
                matched_terms=sorted(overlap)[:5],
                evidence=evidence_list,
                origin="ai_assisted_interpretation",
                ai_assisted=True,
                disclaimer=AI_FUTURE_WORK_DISCLAIMER,
            )
        )

    return accepted_themes, accepted_future, rejected


__all__ = [
    "AI_GAP_SUGGESTION_LABEL",
    "GAP_LABEL",
    "analyze_coverage",
    "attach_contradictions_to_findings",
    "build_deterministic_questions",
    "build_gap_findings",
    "classify_gap_class",
    "classify_gap_type",
    "content_terms",
    "derive_themes",
    "detect_contradictions_for_gap",
    "exact_pdf_page_number",
    "mine_evidence",
    "parse_ai_json",
    "salient_terms",
    "split_sentences",
    "validate_ai_interpretations",
    "validate_ai_suggestions",
]
