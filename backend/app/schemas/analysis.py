from typing import List, Optional
from pydantic import BaseModel, Field


class PaperAnalysisResult(BaseModel):
    paper_id: Optional[str] = None
    title: str
    abstract: Optional[str] = None
    overview: Optional[str] = None
    research_problem: Optional[str] = None
    research_objectives: List[str] = Field(default_factory=list)
    research_questions: List[str] = Field(default_factory=list)
    methodology: Optional[str] = None
    dataset_and_tools: Optional[str] = None
    main_findings: List[str] = Field(default_factory=list)
    limitations: List[str] = Field(default_factory=list)
    future_scope: List[str] = Field(default_factory=list)
    keywords: List[str] = Field(default_factory=list)
    references: List[str] = Field(default_factory=list)
    unavailable_sections: List[str] = Field(default_factory=list)
    extraction_method: str = "heuristic+nlp"
    notes: str = ""
    project_id: Optional[str] = None


class PaperAnalysisResponse(PaperAnalysisResult):
    id: str
    userId: str
    createdAt: str
    updatedAt: str

