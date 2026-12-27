from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.note import NoteResponse
from app.schemas.report import ReportResponse

GAP_LABEL = "Potential gap in the retrieved literature"
AI_SUGGESTION_LABEL = "AI suggestion - not evidence"
AI_GAP_SUGGESTION_LABEL = (
    f"{GAP_LABEL} ({AI_SUGGESTION_LABEL}; AI-assisted synthesis; "
    "verify against cited evidence)"
)
EVIDENCE_DISCLAIMER = (
    "Coverage, themes and gaps reflect only the retrieved corpus for this analysis, "
    "not the global literature. A potential gap is not proof that research is absent."
)
COVERAGE_ANALYSIS_NOTE = (
    "Coverage facets are detected only from the retrieved corpus (metadata, abstracts "
    "and legally accessible full text). Under-represented or undetected facets describe "
    "this retrieved corpus only and are not proof that research is absent from the wider literature."
)
COVERAGE_METHOD_NOTE = (
    "Deterministic phrase/cue detection over titles, abstracts, indexed topics and accessible "
    "full text. Facets are non-exclusive, may reflect retrieval/metadata coverage, and require "
    "human verification. No missing record is treated as evidence of absence."
)
GAP_TYPE_LABELS = {
    "theoretical": "Theoretical gap",
    "methodological": "Methodological gap",
    "empirical": "Empirical gap",
    "contextual": "Contextual gap",
    "technological": "Technological gap",
}
GAP_CLASS_LABELS = {
    "explicit": "Explicit Gap",
    "inferred": "Inferred Gap",
    "unverified_candidate": "Unverified Candidate",
}
GAP_CLASS_NOTES = {
    "explicit": (
        "The cited excerpt(s) explicitly state an author limitation or future-work need; "
        "observed only in the retrieved corpus."
    ),
    "inferred": (
        "Synthesised across at least two retrieved papers or excerpts; the gap is inferred "
        "from the combined evidence, not necessarily stated as a gap by any single author."
    ),
    "unverified_candidate": (
        "Candidate supported by limited or single-paper evidence only; requires verification "
        "against the cited excerpt and wider literature."
    ),
}
GAP_CONFIDENCE_DISCLAIMER = (
    "Confidence reflects support within the retrieved corpus only and is not proof of a "
    "research gap or of global absence. AI/model confidence is not proof."
)
AUTHOR_LIMITATION_LABEL = "Author-reported limitation"
AUTHOR_FUTURE_DIRECTION_LABEL = "Author-reported future direction"
CROSS_PAPER_NOTE = (
    "Cross-paper comparison, contradiction signals and gap validation reflect only the "
    "retrieved corpus and accessible excerpts. Fields that are not reported are marked "
    "Unknown and are not treated as evidence of absence."
)
CROSS_PAPER_METHOD_NOTE = (
    "Deterministic sentence-cue extraction and lexical stance comparison over retrieved "
    "title/abstract metadata and accessible full text. Missing fields are marked Unknown; "
    "wording-only differences are rejected as contradictions. No claim is made about the "
    "global literature."
)
CONTRADICTION_DISCLAIMER = (
    "Potential contradiction detected within the retrieved corpus only; inspect the exact "
    "excerpts and any methodological or contextual differences before relying on it. It is "
    "not proof of global disagreement or consensus."
)
VALIDATED_GAP_DISCLAIMER = (
    "Potential gap in the retrieved literature validated against corpus-scoped evidence "
    "criteria; it is not proof that research is absent globally and must be verified "
    "against the cited excerpts and wider literature. AI suggestions are not evidence."
)
VALIDATION_METHOD_NOTE = (
    "Gap validation uses independent supporting-paper count, excerpt traceability and access "
    "level, repeated limitation/future-work signals, mapped contradictory evidence, reported "
    "year coverage, observed methodological/contextual diversity and corpus support ratio. "
    "Missing fields are recorded as Unknown and never filled by inference."
)
AI_THEME_DISCLAIMER = (
    "AI-assisted interpretation of an observed theme in the retrieved corpus only; verify "
    "against the cited papers. It is not a finding, not proof of a gap, and not evidence "
    "of global absence."
)
AI_FUTURE_WORK_DISCLAIMER = (
    "AI-assisted interpretation of author-stated future-work excerpts in the retrieved "
    "corpus only; verify against the cited excerpts. It is not an author claim, finding, "
    "or proof of global absence."
)
AI_CROSS_PAPER_DISCLAIMER = (
    "AI-assisted interpretation of cross-paper evidence in the retrieved corpus only; "
    "verify against the cited excerpts. It is not a finding, not evidence of a global "
    "gap or contradiction, and not proof of global absence."
)


class GapAnalysisRequest(BaseModel):
    topic: str = Field(..., min_length=3, max_length=300)
    research_question: Optional[str] = Field(default=None, max_length=1000)
    keywords: List[str] = Field(default_factory=list, max_length=20)
    domain: Optional[str] = Field(default=None, max_length=120)
    year_from: Optional[int] = Field(default=None, ge=1800, le=2100)
    year_to: Optional[int] = Field(default=None, ge=1800, le=2100)
    max_papers: int = Field(default=12, ge=1, le=25)
    providers: Optional[List[str]] = Field(default=None, max_length=10)
    include_full_text: bool = True
    use_ai: bool = True
    # Optional corpus-level filters applied to retrieved records before analysis.
    author: Optional[str] = Field(default=None, max_length=150)
    publication_type: Optional[str] = Field(default=None, max_length=40)
    journal: Optional[str] = Field(default=None, max_length=150)
    open_access_only: bool = False
    evidence_availability: Optional[str] = Field(default=None, max_length=20)
    methodology: Optional[str] = Field(default=None, max_length=60)
    project_id: Optional[str] = None

    @field_validator("topic")
    @classmethod
    def _strip_topic(cls, value: str) -> str:
        cleaned = " ".join((value or "").split()).strip()
        if not cleaned:
            raise ValueError("topic must not be blank")
        return cleaned

    @field_validator("domain", "author", "journal", "publication_type", "evidence_availability", "methodology")
    @classmethod
    def _strip_domain(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.split()).strip()
        return cleaned or None

    @field_validator("research_question")
    @classmethod
    def _strip_question(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.split()).strip()
        return cleaned or None

    @field_validator("keywords")
    @classmethod
    def _clean_keywords(cls, value: List[str]) -> List[str]:
        cleaned: List[str] = []
        seen = set()
        for raw in value:
            if not isinstance(raw, str):
                continue
            item = " ".join(raw.split()).strip()[:120]
            key = item.lower()
            if item and key not in seen:
                seen.add(key)
                cleaned.append(item)
        return cleaned[:20]

    @field_validator("providers")
    @classmethod
    def _clean_providers(cls, value: Optional[List[str]]) -> Optional[List[str]]:
        if value is None:
            return None
        cleaned: List[str] = []
        for raw in value:
            if not isinstance(raw, str):
                continue
            item = raw.strip().lower()
            if item and item not in cleaned:
                cleaned.append(item)
        return cleaned or None

    @model_validator(mode="after")
    def _validate_year_range(self) -> "GapAnalysisRequest":
        if self.year_from and self.year_to and self.year_from > self.year_to:
            raise ValueError("year_from must be less than or equal to year_to")
        return self


class GapEvidenceExcerpt(BaseModel):
    """A verbatim excerpt with complete provenance. Page numbers are never inferred."""

    id: str
    paper_id: str
    paper_title: str
    doi: Optional[str] = None
    provider: str
    providers: List[str] = Field(default_factory=list)
    canonical_url: Optional[str] = None
    year: Optional[int] = None
    section: str
    excerpt: str
    access_level: str  # full_text | abstract | metadata
    extracted_at: str
    extraction_method: str
    page_number: Optional[int] = None  # only from exact PDF page text match; never inferred
    truncated: bool = False
    original_excerpt: Optional[str] = None  # full sentence when the displayed excerpt is truncated
    verbatim: bool = True
    normalization: str = "whitespace_collapsed"


class GapPaperRecord(BaseModel):
    id: str
    title: str
    abstract: Optional[str] = None
    authors: List[str] = Field(default_factory=list)
    publication_year: Optional[int] = None
    doi: Optional[str] = None
    source: str
    journal: Optional[str] = None
    citation_count: Optional[int] = None
    url: Optional[str] = None
    pdf_url: Optional[str] = None
    is_open_access: Optional[bool] = None
    topics: List[str] = Field(default_factory=list)
    providers: List[str] = Field(default_factory=list)
    external_ids: Dict[str, str] = Field(default_factory=dict)
    first_provider: str = ""
    retrieved_at: str
    abstract_available: bool = False
    full_text_attempted: bool = False
    full_text_status: str = "not_attempted"
    full_text_source: Optional[str] = None
    full_text_format: Optional[str] = None
    full_text_chars: int = 0
    full_text_error: Optional[str] = None
    analysis_level: str = "metadata"  # full_text | abstract | metadata
    evidence_count: int = 0
    limitation_count: int = 0
    future_work_count: int = 0
    reference_count: int = 0
    metadata: Dict[str, Any] = Field(default_factory=dict)


class GapTheme(BaseModel):
    id: str
    label: str
    paper_count: int
    paper_ids: List[str] = Field(default_factory=list)
    terms: List[str] = Field(default_factory=list)
    basis: str
    explanation: str = ""
    share: float = 0.0
    recurring: bool = True


class GapCoverage(BaseModel):
    scope: str = "observed_retrieved_corpus_only"
    note: str = EVIDENCE_DISCLAIMER
    corpus_size: int = 0
    papers_with_abstract: int = 0
    papers_full_text_retrieved: int = 0
    papers_abstract_only: int = 0
    papers_metadata_only: int = 0
    full_text_requested: bool = False
    full_text_attempted: int = 0
    full_text_failed: int = 0
    full_text_not_available: int = 0
    full_text_too_large: int = 0
    full_text_unsupported: int = 0
    open_access_papers: int = 0
    providers_requested: List[str] = Field(default_factory=list)
    providers_available: int = 0
    providers_failed: int = 0
    providers_not_configured: int = 0
    years_min: Optional[int] = None
    years_max: Optional[int] = None
    evidence_total: int = 0
    evidence_full_text: int = 0
    evidence_abstract: int = 0
    evidence_metadata: int = 0
    limitation_excerpts: int = 0
    future_work_excerpts: int = 0
    papers_with_limitations_or_future_work: int = 0
    gaps_supported: int = 0
    ai_assisted_gaps: int = 0
    questions_total: int = 0
    ai_assisted_questions: int = 0


class GapCoverageFacet(BaseModel):
    """A corpus-scoped facet (topic, method, dataset, population or under-represented area)."""

    id: str
    label: str
    facet_type: str = "topic"  # topic | method | dataset | population | underrepresented
    paper_count: int = 0
    paper_ids: List[str] = Field(default_factory=list)
    basis: str = "deterministic_text_cue"
    explanation: str = ""


class GapYearTrend(BaseModel):
    year: int
    paper_count: int


class GapCoverageAnalysis(BaseModel):
    scope: str = "observed_retrieved_corpus_only"
    note: str = COVERAGE_ANALYSIS_NOTE
    method_note: str = COVERAGE_METHOD_NOTE
    corpus_size: int = 0
    topics: List[GapCoverageFacet] = Field(default_factory=list)
    methods: List[GapCoverageFacet] = Field(default_factory=list)
    datasets: List[GapCoverageFacet] = Field(default_factory=list)
    populations: List[GapCoverageFacet] = Field(default_factory=list)
    publication_trends: List[GapYearTrend] = Field(default_factory=list)
    publication_trend_note: str = ""
    underrepresented_areas: List[GapCoverageFacet] = Field(default_factory=list)


class GapSupportingPaper(BaseModel):
    """Paper-level grouping of supporting evidence with provenance retained."""

    paper_id: str
    paper_title: str
    doi: Optional[str] = None
    providers: List[str] = Field(default_factory=list)
    canonical_url: Optional[str] = None
    year: Optional[int] = None
    evidence_ids: List[str] = Field(default_factory=list)
    sections: List[str] = Field(default_factory=list)
    access_levels: List[str] = Field(default_factory=list)
    extraction_methods: List[str] = Field(default_factory=list)


class GapContradictoryEvidence(BaseModel):
    """An excerpt that may contradict or complicate a potential gap finding."""

    evidence: GapEvidenceExcerpt
    reason: str
    matched_terms: List[str] = Field(default_factory=list)
    note: str = (
        "Lexically detected contrast only; inspect the cited excerpt and paper before "
        "treating it as disconfirming evidence."
    )


class GapFindingEvidenceCoverage(BaseModel):
    scope: str = "retrieved_corpus_only"
    corpus_size: int = 0
    supporting_papers_count: int = 0
    supporting_excerpts_count: int = 0
    full_text_excerpts: int = 0
    abstract_excerpts: int = 0
    metadata_excerpts: int = 0
    contradictory_evidence_count: int = 0
    supporting_paper_ratio: float = 0.0
    coverage_label: str = "limited"  # limited | partial | broad
    note: str = (
        "Counts describe only the retrieved corpus and accessible excerpts for this analysis; "
        "they are not global evidence coverage or proof of absence."
    )


class GapFinding(BaseModel):
    id: str
    title: str
    description: str
    label: str = GAP_LABEL
    ai_label: Optional[str] = None
    kind: str = "limitation"  # limitation | future_work | mixed | ai_synthesis
    gap_type: str = "empirical"  # theoretical | methodological | empirical | contextual | technological
    gap_type_label: str = GAP_TYPE_LABELS["empirical"]
    gap_class: str = "explicit"  # explicit | inferred | unverified_candidate
    gap_class_label: str = GAP_CLASS_LABELS["explicit"]
    gap_class_note: str = GAP_CLASS_NOTES["explicit"]
    origin: str = "deterministic_evidence_analysis"
    ai_assisted: bool = False
    support_count: int = 0
    evidence_strength: str = "limited"  # limited | moderate
    confidence_level: str = "limited"  # limited | moderate
    confidence_explanation: str = ""
    confidence_is_proof: bool = False
    terms: List[str] = Field(default_factory=list)
    paper_ids: List[str] = Field(default_factory=list)
    supporting_papers: List[GapSupportingPaper] = Field(default_factory=list)
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    contradictory_evidence: List[GapContradictoryEvidence] = Field(default_factory=list)
    evidence_coverage: GapFindingEvidenceCoverage = Field(
        default_factory=GapFindingEvidenceCoverage
    )
    disclaimer: str = EVIDENCE_DISCLAIMER


class GapQuestion(BaseModel):
    id: str
    question: str
    label: str = "Suggested research question (evidence-derived)"
    rationale: str = ""
    why_it_matters: str = ""
    origin: str = "deterministic_evidence_analysis"
    ai_assisted: bool = False
    gap_id: Optional[str] = None
    gap_title: str = ""
    research_direction: str = ""
    paper_ids: List[str] = Field(default_factory=list)
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    disclaimer: str = (
        "Suggestions for further investigation, not findings. Verify against the cited excerpts."
    )


class GapAIThemeInterpretation(BaseModel):
    """Validated AI interpretation of an existing deterministic corpus theme."""

    id: str
    theme_id: str
    theme_label: str
    interpretation: str
    paper_ids: List[str] = Field(default_factory=list)
    matched_terms: List[str] = Field(default_factory=list)
    origin: str = "ai_assisted_interpretation"
    ai_assisted: bool = True
    disclaimer: str = AI_THEME_DISCLAIMER


class GapAIFutureWorkInterpretation(BaseModel):
    """Validated AI interpretation of actual author-stated future-work excerpts."""

    id: str
    interpretation: str
    paper_ids: List[str] = Field(default_factory=list)
    matched_terms: List[str] = Field(default_factory=list)
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    origin: str = "ai_assisted_interpretation"
    ai_assisted: bool = True
    disclaimer: str = AI_FUTURE_WORK_DISCLAIMER


class GapAICrossPaperInterpretation(BaseModel):
    """Validated AI interpretation of deterministic cross-paper findings."""

    id: str
    target_type: str  # contradiction | validated_gap
    target_id: str
    interpretation: str
    paper_ids: List[str] = Field(default_factory=list)
    matched_terms: List[str] = Field(default_factory=list)
    origin: str = "ai_assisted_interpretation"
    ai_assisted: bool = True
    disclaimer: str = AI_CROSS_PAPER_DISCLAIMER


class GapAIRejectedClaim(BaseModel):
    claim: str
    reason: str


class GapAIStatus(BaseModel):
    requested: bool = False
    checked: bool = False
    available: Optional[bool] = None
    used: bool = False
    model: str = ""
    status: str = "not_requested"  # not_requested | unavailable | skipped_no_evidence | used | no_valid_suggestions | invalid_response | request_failed
    details: str = ""
    error: Optional[str] = None
    suggestion_count: int = 0
    question_count: int = 0
    theme_interpretation_count: int = 0
    future_work_interpretation_count: int = 0
    cross_paper_interpretation_count: int = 0
    rejected_claims: List[GapAIRejectedClaim] = Field(default_factory=list)


class GapTimelineStep(BaseModel):
    stage: str
    label: str
    timestamp: str
    percent: int = 0


class GapProgress(BaseModel):
    stage: str = "pending"
    percent: int = 0
    message: str = ""
    timeline: List[GapTimelineStep] = Field(default_factory=list)


class ValidationCriterion(BaseModel):
    key: str
    label: str
    passed: bool = False
    detail: str = ""


class ComparisonField(BaseModel):
    """One structured cross-paper dimension. Unreported dimensions stay Unknown."""

    key: str
    label: str
    value: str = "Unknown"
    status: str = "unknown"  # reported | unknown
    basis: str = "not_reported"  # title_abstract | full_text | metadata | not_reported
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    note: str = ""


class PaperComparison(BaseModel):
    paper_id: str
    title: str
    year: Optional[int] = None
    authors: List[str] = Field(default_factory=list)
    doi: Optional[str] = None
    journal: Optional[str] = None
    source: str = ""
    providers: List[str] = Field(default_factory=list)
    canonical_url: Optional[str] = None
    access_level: str = "metadata"  # full_text | abstract | metadata
    evidence_excerpt_count: int = 0
    objectives: ComparisonField
    research_questions: ComparisonField
    methodology: ComparisonField
    datasets_samples: ComparisonField
    context_geography: ComparisonField
    findings_conclusions: ComparisonField
    author_limitations: ComparisonField
    future_directions: ComparisonField
    unknown_fields: List[str] = Field(default_factory=list)
    note: str = CROSS_PAPER_NOTE


class RejectedContradiction(BaseModel):
    paper_ids: List[str] = Field(default_factory=list)
    reason: str  # wording_only_same_stance | insufficient_shared_focus | ...
    detail: str = ""
    excerpt_a: str = ""
    excerpt_b: str = ""


class ContradictionFinding(BaseModel):
    id: str
    claim: str
    summary: str
    finding_a: str = ""  # exact positive/confirming excerpt
    finding_b: str = ""  # exact null/opposing excerpt
    involved_papers: List[GapSupportingPaper] = Field(default_factory=list)
    supporting_excerpts: List[GapEvidenceExcerpt] = Field(default_factory=list)
    opposing_excerpts: List[GapEvidenceExcerpt] = Field(default_factory=list)
    paper_ids: List[str] = Field(default_factory=list)
    matched_terms: List[str] = Field(default_factory=list)
    methodological_differences: List[str] = Field(default_factory=list)
    contextual_differences: List[str] = Field(default_factory=list)
    explanation: str = ""
    confidence: str = "limited"  # limited | moderate
    confidence_explanation: str = ""
    evidence_coverage: GapFindingEvidenceCoverage = Field(
        default_factory=GapFindingEvidenceCoverage
    )
    status: str = "potential_contradiction"
    disclaimer: str = CONTRADICTION_DISCLAIMER


class GapValidation(BaseModel):
    gap_id: str
    gap_title: str
    gap_kind: str = "limitation"
    label: str = GAP_LABEL
    validated: bool = False
    validation_status: str = "weak_evidence"  # validated_in_corpus | weak_evidence | contested | insufficient
    evidence_strength: str = "limited"  # limited | moderate
    evidence_strength_explanation: str = ""
    independent_paper_count: int = 0
    supporting_excerpt_count: int = 0
    full_text_excerpt_count: int = 0
    abstract_excerpt_count: int = 0
    metadata_excerpt_count: int = 0
    repeated_limitation: bool = False
    contradictory_evidence_count: int = 0
    contradiction_finding_count: int = 0
    contradictory_paper_count: int = 0
    year_span: str = "not reported"
    distinct_years: List[int] = Field(default_factory=list)
    methods_observed: List[str] = Field(default_factory=list)
    contexts_observed: List[str] = Field(default_factory=list)
    datasets_observed: List[str] = Field(default_factory=list)
    corpus_support_ratio: float = 0.0
    traceability: str = "weak"  # strong | partial | weak
    criteria: List[ValidationCriterion] = Field(default_factory=list)
    conclusion: str = ""
    note: str = VALIDATION_METHOD_NOTE
    disclaimer: str = VALIDATED_GAP_DISCLAIMER


class ValidatedGap(BaseModel):
    id: str
    gap_id: str
    title: str
    label: str = GAP_LABEL
    ai_label: Optional[str] = None
    explanation: str = ""
    supporting_papers: List[GapSupportingPaper] = Field(default_factory=list)
    supporting_excerpts: List[GapEvidenceExcerpt] = Field(default_factory=list)
    contradictions: List[ContradictionFinding] = Field(default_factory=list)
    contradictory_evidence: List[GapContradictoryEvidence] = Field(default_factory=list)
    methodological_context: str = ""
    methods_observed: List[str] = Field(default_factory=list)
    contexts_observed: List[str] = Field(default_factory=list)
    datasets_observed: List[str] = Field(default_factory=list)
    evidence_strength: str = "limited"
    evidence_strength_explanation: str = ""
    research_opportunity: str = ""
    linked_question_ids: List[str] = Field(default_factory=list)
    linked_questions: List[GapQuestion] = Field(default_factory=list)
    why_it_matters: str = ""
    validation: GapValidation
    ai_assisted: bool = False
    disclaimer: str = VALIDATED_GAP_DISCLAIMER


class CrossPaperSummary(BaseModel):
    scope: str = "observed_retrieved_corpus_only"
    papers_compared: int = 0
    contradiction_count: int = 0
    rejected_wording_only_count: int = 0
    gap_validation_count: int = 0
    validated_gap_count: int = 0
    gaps_with_contradictions: int = 0
    note: str = CROSS_PAPER_NOTE
    method_note: str = CROSS_PAPER_METHOD_NOTE


class CrossPaperIntelligence(BaseModel):
    paper_comparisons: List[PaperComparison] = Field(default_factory=list)
    contradictions: List[ContradictionFinding] = Field(default_factory=list)
    rejected_contradiction_candidates: List[RejectedContradiction] = Field(
        default_factory=list
    )
    gap_validations: List[GapValidation] = Field(default_factory=list)
    validated_gaps: List[ValidatedGap] = Field(default_factory=list)
    summary: CrossPaperSummary = Field(default_factory=CrossPaperSummary)
    note: str = CROSS_PAPER_NOTE
    method_note: str = CROSS_PAPER_METHOD_NOTE


class GapAnalysisResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str
    userId: str
    createdAt: str
    updatedAt: str
    request: GapAnalysisRequest
    status: str = "completed"  # completed | partial | no_results | failed
    gap_status: str = "insufficient_evidence"  # supported | insufficient_evidence
    evidence_status_message: str = ""
    overview: str = ""
    corpus_note: str = EVIDENCE_DISCLAIMER
    progress: GapProgress = Field(default_factory=GapProgress)
    analysis_version: int = 1
    retrieved_at: Optional[str] = None
    completed_at: Optional[str] = None
    providers_requested: List[str] = Field(default_factory=list)
    provider_statuses: List[Dict[str, Any]] = Field(default_factory=list)
    provider_errors: List[Dict[str, str]] = Field(default_factory=list)
    papers: List[GapPaperRecord] = Field(default_factory=list)
    themes: List[GapTheme] = Field(default_factory=list)
    coverage: GapCoverage = Field(default_factory=GapCoverage)
    coverage_analysis: GapCoverageAnalysis = Field(default_factory=GapCoverageAnalysis)
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    limitations: List[GapEvidenceExcerpt] = Field(default_factory=list)
    future_work: List[GapEvidenceExcerpt] = Field(default_factory=list)
    gaps: List[GapFinding] = Field(default_factory=list)
    questions: List[GapQuestion] = Field(default_factory=list)
    paper_comparisons: List[PaperComparison] = Field(default_factory=list)
    contradictions: List[ContradictionFinding] = Field(default_factory=list)
    rejected_contradiction_candidates: List[RejectedContradiction] = Field(
        default_factory=list
    )
    gap_validations: List[GapValidation] = Field(default_factory=list)
    validated_gaps: List[ValidatedGap] = Field(default_factory=list)
    cross_paper_summary: CrossPaperSummary = Field(default_factory=CrossPaperSummary)
    cross_paper_note: str = CROSS_PAPER_NOTE
    cross_paper_method_note: str = CROSS_PAPER_METHOD_NOTE
    ai_theme_interpretations: List[GapAIThemeInterpretation] = Field(default_factory=list)
    ai_future_work_interpretations: List[GapAIFutureWorkInterpretation] = Field(
        default_factory=list
    )
    ai_cross_paper_interpretations: List[GapAICrossPaperInterpretation] = Field(
        default_factory=list
    )
    ai: GapAIStatus = Field(default_factory=GapAIStatus)
    saved_note_ids: List[str] = Field(default_factory=list)
    created_report_ids: List[str] = Field(default_factory=list)
    refresh_count: int = 0


class GapAnalysisSummary(BaseModel):
    id: str
    topic: str
    research_question: Optional[str] = None
    status: str
    gap_status: str
    papers_count: int = 0
    gaps_count: int = 0
    questions_count: int = 0
    evidence_count: int = 0
    analysis_version: int = 1
    retrieved_at: Optional[str] = None
    createdAt: str
    updatedAt: str
    ai_status: str = "not_requested"


class GapAnalysisStatusResponse(BaseModel):
    id: str
    status: str
    gap_status: str
    progress: GapProgress
    stage: str
    percent: int
    message: str
    analysis_version: int = 1
    retrieved_at: Optional[str] = None
    completed_at: Optional[str] = None
    updated_at: str
    papers_count: int = 0
    evidence_count: int = 0
    gaps_count: int = 0
    questions_count: int = 0
    providers_requested: List[str] = Field(default_factory=list)
    provider_statuses: List[Dict[str, Any]] = Field(default_factory=list)
    provider_errors: List[Dict[str, str]] = Field(default_factory=list)
    ai: GapAIStatus
    evidence_status_message: str = ""


class SupportingEvidenceResponse(BaseModel):
    analysis_id: str
    topic: str
    retrieved_at: Optional[str] = None
    coverage: GapCoverage
    coverage_analysis: GapCoverageAnalysis = Field(default_factory=GapCoverageAnalysis)
    evidence: List[GapEvidenceExcerpt] = Field(default_factory=list)
    limitations: List[GapEvidenceExcerpt] = Field(default_factory=list)
    future_work: List[GapEvidenceExcerpt] = Field(default_factory=list)
    papers: List[GapPaperRecord] = Field(default_factory=list)
    disclaimer: str = EVIDENCE_DISCLAIMER


class SaveFindingsRequest(BaseModel):
    finding_ids: Optional[List[str]] = None
    include_questions: bool = True
    title: Optional[str] = Field(default=None, max_length=300)
    project_id: Optional[str] = None


class SaveFindingsResponse(BaseModel):
    analysis_id: str
    note: NoteResponse
    saved_finding_ids: List[str] = Field(default_factory=list)
    saved_question_count: int = 0


class CreateReportRequest(BaseModel):
    finding_ids: Optional[List[str]] = None
    include_questions: bool = True
    title: Optional[str] = Field(default=None, max_length=400)
    project_id: Optional[str] = None


class CreateReportResponse(BaseModel):
    analysis_id: str
    report: ReportResponse
    cited_paper_ids: List[str] = Field(default_factory=list)
    supported_finding_ids: List[str] = Field(default_factory=list)
