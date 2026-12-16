import re
from typing import Any, Dict, List, Optional
import httpx
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.paper import NormalizedPaper


def _strip_jats_tags(text: Optional[str]) -> Optional[str]:
    if not text:
        return None
    cleaned = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", cleaned).strip() or None


class CrossrefProvider(AcademicProvider):
    name = "crossref"
    base_url = "https://api.crossref.org"

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        titles = item.get("title") or []
        title = titles[0] if titles else "Untitled Work"
        doi = item.get("DOI")

        authors: List[str] = []
        for author in item.get("author") or []:
            given = author.get("given", "")
            family = author.get("family", "")
            full = f"{given} {family}".strip()
            if full:
                authors.append(full)

        year: Optional[int] = None
        for key in ("published-print", "published-online", "created", "issued"):
            date_parts = ((item.get(key) or {}).get("date-parts") or [[]])[0]
            if date_parts and isinstance(date_parts[0], int):
                year = date_parts[0]
                break

        container = item.get("container-title") or []
        journal = container[0] if container else None
        pdf_url: Optional[str] = None
        for link in item.get("link") or []:
            if link.get("content-type") == "application/pdf" and link.get("URL"):
                pdf_url = link.get("URL")
                break

        return NormalizedPaper(
            id=f"crossref:{doi}" if doi else f"crossref:{title[:24]}",
            title=title,
            abstract=_strip_jats_tags(item.get("abstract")),
            authors=authors,
            publication_year=year,
            doi=doi,
            source="Crossref",
            journal=journal,
            citation_count=item.get("is-referenced-by-count"),
            url=item.get("URL") or (f"https://doi.org/{doi}" if doi else None),
            pdf_url=pdf_url,
            is_open_access=True if pdf_url else None,
            topics=[s for s in (item.get("subject") or [])[:5] if isinstance(s, str)],
        )

    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        filters = filters or SearchFilters()
        offset = max(0, (filters.page - 1) * filters.page_size)
        params: Dict[str, Any] = {
            "query": query,
            "rows": min(filters.page_size, 25),
            "offset": offset,
        }
        filter_parts: List[str] = []
        if filters.year_from:
            filter_parts.append(f"from-pub-date:{filters.year_from}-01-01")
        if filters.year_to:
            filter_parts.append(f"until-pub-date:{filters.year_to}-12-31")
        if filter_parts:
            params["filter"] = ",".join(filter_parts)

        if filters.sort == "year_desc":
            params["sort"] = "published"
            params["order"] = "desc"
        elif filters.sort == "citations_desc":
            params["sort"] = "is-referenced-by-count"
            params["order"] = "desc"

        headers = {"User-Agent": "AWORK.RE/1.0 (mailto:research@awork.re)"}
        async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
            resp = await client.get(f"{self.base_url}/works", params=params)
            resp.raise_for_status()
            data = resp.json()

        items = (data.get("message") or {}).get("items") or []
        return [self._normalize(item) for item in items]

    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_doi = identifier.replace("crossref:", "").replace("https://doi.org/", "").strip()
        headers = {"User-Agent": "AWORK.RE/1.0 (mailto:research@awork.re)"}
        async with httpx.AsyncClient(timeout=15.0, headers=headers) as client:
            resp = await client.get(f"{self.base_url}/works/{clean_doi}")
            if resp.status_code == 404:
                return None
            resp.raise_for_status()
            msg = resp.json().get("message")
            return self._normalize(msg) if msg else None

