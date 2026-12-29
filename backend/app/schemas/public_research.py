"""Schemas for the public, account-free Research Intelligence API.

Public responses never include a persistent user identity. Analysis output is
scoped to a temporary in-memory session and expires automatically.
"""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.ai import AIResponse
from app.schemas.gap_explorer import (
    CROSS_PAPER_METHOD_NOTE,
    CROSS_PAPER_NOTE,
    EVIDENCE_DISCLAIMER,
    ContradictionFinding,
    CrossPaperSummary,
    GapAICrossPaperInterpretation,
    GapAIStatus,
    GapAIFutureWorkInterpretation,
    GapAIThemeInterpretation,
    GapAnalysisRequest,
    GapCoverage,
    GapCoverageAnalysis,
    GapEvidenceExcerpt,
    GapFinding,
    GapPaperRecord,
    GapQuestion,
    GapTheme,
    GapValidation,
    PaperComparison,
    RejectedContradiction,
    ValidatedGap,
)


PUBLICATION_TYPE_VALUES = {
    "journal_article",
    "review",
    "conference_paper",
    "preprint",
    "book_chapter",
    "thesis",
    "other",
}
EVIDENCE_AVAILABILITY_VALUES = {"abstract", "full_text"}
METHODOLOGY_VALUES = {
    "machine_learning",
    "experiment_benchmark",
    "survey_questionnaire",
    "qualitative_interviews",
    "systematic_review_meta",
    "simulation_modeling",
    "statistical_analysis",
    "mixed_methods",
    "theoretical_conceptual",
}


class PublicResearchRequest(BaseModel):
    """Validated public analysis input. No account or project fields are accepted."""

    model_config = ConfigDict(extra="forbid")

    topic: str = Field(..., min_length=3, max_length=300)
    research_question: Optional[str] = Field(default=None, max_length=1000)
    keywords: List[str] = Field(default_factory=list, max_length=20)
    domain: Optional[str] = Field(default=None, max_length=120)
    year_from: Optional[int] = Field(default=None, ge=1800, le=2100)
    year_to: Optional[int] = Field(default=None, ge=1800, le=2100)
    max_papers: int = Field(default=12, ge=1, le=25)
    providers: Optional[List[str]] = Field(default=None, max_length=10)
    include_full_text: bool = True
    use_ai: bool = False
    # Optional filters applied to the retrieved corpus before analysis.
    author: Optional[str] = Field(default=None, max_length=150)
    publication_type: Optional[str] = Field(default=None, max_length=40)
    journal: Optional[str] = Field(default=None, max_length=150)
    open_access_only: bool = False
    evidence_availability: Optional[str] = Field(default=None, max_length=20)
    methodology: Optional[str] = Field(default=None, max_length=60)

    @field_validator("topic")
    @classmethod
    def _strip_topic(cls, value: str) -> str:
        cleaned = " ".join((value or "").split()).strip()
        if len(cleaned) < 3:
            raise ValueError("topic must contain at least 3 characters")
        return cleaned

    @field_validator(
        "domain",
        "research_question",
        "author",
        "publication_type",
        "journal",
        "evidence_availability",
        "methodology",
    )
    @classmethod
    def _strip_optional(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.split()).strip()
        return cleaned or None

    @field_validator("publication_type")
    @classmethod
    def _validate_publication_type(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in PUBLICATION_TYPE_VALUES:
            raise ValueError("publication_type is not a supported filter value")
        return value

    @field_validator("evidence_availability")
    @classmethod
    def _validate_evidence_availability(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in EVIDENCE_AVAILABILITY_VALUES:
            raise ValueError("evidence_availability must be 'abstract' or 'full_text'")
        return value

    @field_validator("methodology")
    @classmethod
    def _validate_methodology(cls, value: Optional[str]) -> Optional[str]:
        if value is not None and value not in METHODOLOGY_VALUES:
            raise ValueError("methodology is not a supported filter value")
        return value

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
    def _validate_year_range(self) -> "PublicResearchRequest":
        if self.year_from and self.year_to and self.year_from > self.year_to:
            raise ValueError("year_from must be less than or equal to year_to")
        return self

    def to_gap_request(self) -> GapAnalysisRequest:
        return GapAnalysisRequest(
            topic=self.topic,
            research_question=self.research_question,
            keywords=list(self.keywords),
            domain=self.domain,
            year_from=self.year_from,
            year_to=self.year_to,
            max_papers=self.max_papers,
            providers=list(self.providers) if self.providers else None,
            include_full_text=self.include_full_text,
            use_ai=self.use_ai,
            author=self.author,
            publication_type=self.publication_type,
            journal=self.journal,
            open_access_only=self.open_access_only,
            evidence_availability=self.evidence_availability,
            methodology=self.methodology,
        )



class PublicResearchRequestSummary(BaseModel):
    """Sanitized request echo for public results (no internal AI flags)."""

    model_config = ConfigDict(extra="ignore")

    topic: str
    research_question: Optional[str] = None
    keywords: List[str] = Field(default_factory=list)
    domain: Optional[str] = None
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    providers: Optional[List[str]] = None
    max_papers: int = 12
    include_full_text: bool = True
    author: Optional[str] = None
    publication_type: Optional[str] = None
    journal: Optional[str] = None
    open_access_only: bool = False
    evidence_availability: Optional[str] = None
    methodology: Optional[str] = None


class PublicResearchAssistanceStatus(BaseModel):
    enabled: bool = False
    model: str = ""


class PublicResearchAssistanceRequest(BaseModel):
    """Optional contextual AI assistance scoped to one retrieved analysis."""

    model_config = ConfigDict(extra="forbid")

    action: str = Field(..., pattern="^(explain_paper|explain_theme|challenge_gap|improve_question|compare_methodologies)$")
    target_id: Optional[str] = Field(default=None, max_length=200)
    instruction: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("target_id", "instruction")
    @classmethod
    def _strip_optional_text(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = " ".join(value.split()).strip()
        return cleaned or None


class PublicResearchAssistanceResponse(AIResponse):
    action: str
    target_id: Optional[str] = None


class ResearchStage(BaseModel):
    """A real pipeline stage reported by the analysis engine."""

    key: str
    label: str


class PublicResearchJobStart(BaseModel):
    analysis_id: str
    session_token: str
    status: str = "running"
    stages: List[ResearchStage] = Field(default_factory=list)
    poll_interval_ms: int = 1000


class PublicResearchAnalysis(BaseModel):
    """Account-free analysis result. Contains no userId or workspace fields."""

    model_config = ConfigDict(extra="ignore")

    id: str
    createdAt: str
    updatedAt: str
    request: PublicResearchRequestSummary
    status: str = "completed"  # completed | partial | no_results | failed
    gap_status: str = "insufficient_evidence"  # supported | insufficient_evidence
    evidence_status_message: str = ""
    overview: str = ""
    corpus_note: str = EVIDENCE_DISCLAIMER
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


class PublicResearchJobStatus(BaseModel):
    analysis_id: str
    status: str  # running | completed | failed
    stages: List[ResearchStage] = Field(default_factory=list)
    result: Optional[PublicResearchAnalysis] = None
    error: Optional[str] = None
    expires_in_seconds: int = 0
