from enum import Enum
from typing import List, Optional
from pydantic import BaseModel, Field


class CitationStyle(str, Enum):
    APA7 = "APA7"
    MLA9 = "MLA9"
    IEEE = "IEEE"
    CHICAGO = "CHICAGO"


class CitationInput(BaseModel):
    title: Optional[str] = None
    authors: List[str] = Field(default_factory=list)
    publication_year: Optional[int] = None
    journal: Optional[str] = None
    doi: Optional[str] = None
    url: Optional[str] = None


class CitationGenerateRequest(BaseModel):
    paper: CitationInput
    styles: List[CitationStyle] = Field(
        default_factory=lambda: [
            CitationStyle.APA7,
            CitationStyle.MLA9,
            CitationStyle.IEEE,
            CitationStyle.CHICAGO,
        ]
    )


class CitationEntry(BaseModel):
    style: CitationStyle
    formatted: str
    is_complete: bool
    missing_fields: List[str] = Field(default_factory=list)


class CitationResponse(BaseModel):
    citations: List[CitationEntry]
    missing_fields: List[str] = Field(default_factory=list)


class CitationLookupRequest(BaseModel):
    doi: str = Field(..., min_length=3, max_length=300)

