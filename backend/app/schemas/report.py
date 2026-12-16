from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class ReportSection(BaseModel):
    key: str
    title: str
    content: str = ""
    is_ai_draft: bool = False


class ReportCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=400)
    project_id: Optional[str] = None
    paper_ids: List[str] = Field(default_factory=list)
    selected_sections: List[str] = Field(default_factory=list)
    sections: List[ReportSection] = Field(default_factory=list)
    references: List[str] = Field(default_factory=list)


class ReportUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=400)
    project_id: Optional[str] = None
    paper_ids: Optional[List[str]] = None
    selected_sections: Optional[List[str]] = None
    sections: Optional[List[ReportSection]] = None
    references: Optional[List[str]] = None


class ReportResponse(ReportCreate):
    id: str
    userId: str
    createdAt: str
    updatedAt: str


class ReportDraftRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=400)
    project_id: Optional[str] = None
    paper_ids: List[str] = Field(default_factory=list)
    selected_sections: List[str] = Field(default_factory=list)
    use_ai: bool = False

