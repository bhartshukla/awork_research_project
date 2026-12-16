from typing import List, Optional
from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant|system)$")
    content: str = Field(..., min_length=1, max_length=16000)


class AIChatRequest(BaseModel):
    messages: List[ChatMessage] = Field(..., min_length=1)
    context_text: Optional[str] = Field(default=None, max_length=24000)
    paper_title: Optional[str] = None
    task_type: str = "general"


class AISummarizeRequest(BaseModel):
    title: str = ""
    text: str = Field(..., min_length=20, max_length=32000)


class AIAnalyzePaperRequest(BaseModel):
    paper_id: Optional[str] = None
    title: str = ""
    abstract: Optional[str] = None
    text: str = Field(..., min_length=20, max_length=32000)


class PaperComparisonItem(BaseModel):
    id: Optional[str] = None
    title: str
    authors: List[str] = Field(default_factory=list)
    publication_year: Optional[int] = None
    abstract: Optional[str] = None
    methodology: Optional[str] = None
    dataset: Optional[str] = None
    findings: Optional[str] = None
    limitations: Optional[str] = None


class AIComparePapersRequest(BaseModel):
    papers: List[PaperComparisonItem] = Field(..., min_length=2, max_length=5)


class AIResearchQuestionsRequest(BaseModel):
    topic: str = Field(..., min_length=3, max_length=500)
    context: Optional[str] = Field(default=None, max_length=8000)
    count: int = Field(default=5, ge=1, le=10)


class AILiteratureReviewRequest(BaseModel):
    topic: str = Field(..., min_length=3, max_length=500)
    papers: List[PaperComparisonItem] = Field(..., min_length=1, max_length=10)


class AIResponse(BaseModel):
    available: bool
    model: str
    content: str
    source_distinction: str = (
        "AI-generated interpretation based on provided source text. Verify all claims against original sources."
    )
    error: Optional[str] = None

