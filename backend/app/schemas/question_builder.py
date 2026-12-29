from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.gap_explorer import GAP_LABEL, EVIDENCE_DISCLAIMER, GapPaperRecord


class QuestionVariable(BaseModel):
    """A single variable or concept extracted from gap evidence."""

    name: str
    description: str = ""
    role: str = ""  # independent | dependent | control | outcome | exposure | context
    evidence: List[str] = Field(default_factory=list)  # excerpt snippets
    source_paper_ids: List[str] = Field(default_factory=list)
    status: str = "inferred"  # reported | inferred | unknown


class QuestionContext(BaseModel):
    """Research context for a generated question."""

    domain: str = "Unknown"
    population: str = "Unknown"
    geography: str = "Unknown"
    methodology: str = "Unknown"
    datasets_samples: str = "Unknown"
    publication_years: List[int] = Field(default_factory=list)
    notes: str = ""


class ResearchQuestion(BaseModel):
    """An evidence-backed research question linked to a validated research gap."""

    id: str
    question: str
    label: str = "Evidence-backed research question"
    rationale: str = ""
    why_it_matters: str = ""
    gap_id: str
    gap_title: str
    origin: str = "deterministic_evidence_analysis"  # deterministic_evidence_analysis | ai_improved | user_created
    ai_assisted: bool = False
    ai_disclaimer_shown: bool = False
    paper_ids: List[str] = Field(default_factory=list)
    evidence: List[Dict[str, Any]] = Field(default_factory=list)
    variables: List[QuestionVariable] = Field(default_factory=list)
    context: QuestionContext = Field(default_factory=QuestionContext)
    framework: str = "general"  # general | pico | pico_co | spider | mixed
    research_direction: str = ""
    known_limitations: List[str] = Field(default_factory=list)
    unanswered_details: List[str] = Field(default_factory=list)
    evaluation: Optional["QuestionEvaluation"] = None
    saved: bool = False
    saved_id: Optional[str] = None
    disclaimer: str = (
        "Suggestions for further investigation, not findings. Verify against the cited excerpts."
    )


class QuestionEvaluation(BaseModel):
    """Deterministic quality evaluation of a research question."""

    question_id: str
    clarity: str = "unknown"  # strong | moderate | weak | unknown
    specificity: str = "unknown"
    researchability: str = "unknown"
    scope: str = "unknown"  # appropriate | too_broad | too_narrow
    gap_alignment: str = "unknown"  # strong | moderate | weak
    evidence_coverage: str = "unknown"  # strong | moderate | weak | none
    feasibility_notes: str = ""
    score: int = 0  # 0-100
    passed: bool = False
    suggestions: List[str] = Field(default_factory=list)
    criteria: List[Dict[str, Any]] = Field(default_factory=list)


class RefinementType(str):
    IMPROVE = "improve"
    MAKE_SPECIFIC = "make_specific"
    NARROW_SCOPE = "narrow_scope"
    ALTERNATIVE = "alternative"
    EXPLAIN = "explain"


class QuestionRefinementRequest(BaseModel):
    question_id: str
    current_question: str
    gap_id: str
    gap_title: str
    refinement_type: str
    context: Optional[Dict[str, Any]] = None


class QuestionRefinementResponse(BaseModel):
    question_id: str
    original_question: str
    refined_question: str
    refinement_type: str
    rationale: str
    gap_id: str
    gap_title: str
    paper_ids: List[str] = Field(default_factory=list)
    ai_assisted: bool = False
    ai_disclaimer_shown: bool = False
    disclaimer: str = (
        "AI suggestion — not evidence. Verify against the cited excerpts before use."
    )


class QuestionBuilderRequest(BaseModel):
    validated_gap_id: str
    gap_title: str
    gap_description: str
    gap_kind: str = "limitation"
    gap_terms: List[str] = Field(default_factory=list)
    supporting_papers: List[GapPaperRecord] = Field(default_factory=list)
    supporting_excerpts: List[Dict[str, Any]] = Field(default_factory=list)
    comparisons: Optional[List[Dict[str, Any]]] = None
    contradictions: Optional[List[Dict[str, Any]]] = None
    max_questions: int = 5


class QuestionBuilderResponse(BaseModel):
    gap_id: str
    gap_title: str
    gap_kind: str
    questions: List[ResearchQuestion] = Field(default_factory=list)
    generated_count: int = 0
    note: str = ""
    disclaimer: str = EVIDENCE_DISCLAIMER


class SavedQuestionCreate(BaseModel):
    project_id: Optional[str] = None
    gap_id: str
    gap_title: str
    question: str
    rationale: str = ""
    why_it_matters: str = ""
    origin: str = "user_created"
    ai_assisted: bool = False
    paper_ids: List[str] = Field(default_factory=list)
    evidence_ids: List[str] = Field(default_factory=list)
    variables: List[QuestionVariable] = Field(default_factory=list)
    context: Optional[QuestionContext] = None
    framework: str = "general"
    research_direction: str = ""
    known_limitations: List[str] = Field(default_factory=list)
    unanswered_details: List[str] = Field(default_factory=list)
    evaluation: Optional[QuestionEvaluation] = None


class SavedQuestionResponse(SavedQuestionCreate):
    id: str
    saved_at: str
    updated_at: str


class QuestionSaveResponse(BaseModel):
    id: str
    saved: bool
    message: str = ""


class QuestionListResponse(BaseModel):
    questions: List[SavedQuestionResponse] = Field(default_factory=list)


__all__ = [
    "ResearchQuestion",
    "QuestionEvaluation",
    "QuestionVariable",
    "QuestionContext",
    "QuestionRefinementRequest",
    "QuestionRefinementResponse",
    "QuestionBuilderRequest",
    "QuestionBuilderResponse",
    "SavedQuestionCreate",
    "SavedQuestionResponse",
    "QuestionSaveResponse",
    "QuestionListResponse",
]
