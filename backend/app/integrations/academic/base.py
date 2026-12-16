from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List, Optional
from app.schemas.paper import NormalizedPaper


@dataclass
class SearchFilters:
    year_from: Optional[int] = None
    year_to: Optional[int] = None
    author: Optional[str] = None
    topic: Optional[str] = None
    open_access_only: bool = False
    sort: str = "relevance"  # relevance | year_desc | citations_desc
    page: int = 1
    page_size: int = 10


class AcademicProvider(ABC):
    """Unified interface for all academic research API providers."""

    name: str = "base"

    @abstractmethod
    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        raise NotImplementedError

    @abstractmethod
    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        raise NotImplementedError

