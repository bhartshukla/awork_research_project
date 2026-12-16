from typing import List, Optional
from pydantic import BaseModel, Field


class NoteCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    content: str = ""
    tags: List[str] = Field(default_factory=list)
    project_id: Optional[str] = None
    paper_id: Optional[str] = None


class NoteUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    content: Optional[str] = None
    tags: Optional[List[str]] = None
    project_id: Optional[str] = None
    paper_id: Optional[str] = None


class NoteResponse(NoteCreate):
    id: str
    userId: str
    createdAt: str
    updatedAt: str

