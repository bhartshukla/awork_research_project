from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class ProjectStatus(str, Enum):
    PLANNING = "Planning"
    LITERATURE_REVIEW = "Literature Review"
    IN_PROGRESS = "Research in Progress"
    ANALYSIS = "Analysis"
    COMPLETED = "Completed"
    ARCHIVED = "Archived"


class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    description: str = ""
    research_domain: str = ""
    objectives: List[str] = Field(default_factory=list)
    research_questions: List[str] = Field(default_factory=list)
    keywords: List[str] = Field(default_factory=list)
    status: ProjectStatus = ProjectStatus.PLANNING
    progress: int = Field(default=0, ge=0, le=100)
    # Additive research-project metadata. Defaults preserve existing clients.
    research_objective: str = ""
    academic_discipline: str = ""
    year_from: Optional[int] = Field(default=None, ge=1800, le=2100)
    year_to: Optional[int] = Field(default=None, ge=1800, le=2100)
    research_stage: str = "Topic selection"


class ProjectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    description: Optional[str] = None
    research_domain: Optional[str] = None
    objectives: Optional[List[str]] = None
    research_questions: Optional[List[str]] = None
    keywords: Optional[List[str]] = None
    status: Optional[ProjectStatus] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    research_objective: Optional[str] = None
    academic_discipline: Optional[str] = None
    year_from: Optional[int] = Field(default=None, ge=1800, le=2100)
    year_to: Optional[int] = Field(default=None, ge=1800, le=2100)
    research_stage: Optional[str] = None


class ProjectResponse(ProjectCreate):
    id: str
    userId: str
    createdAt: str
    updatedAt: str

