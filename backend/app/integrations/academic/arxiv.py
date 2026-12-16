import re
import xml.etree.ElementTree as ET
from typing import List, Optional
import httpx
from app.integrations.academic.base import AcademicProvider, SearchFilters
from app.schemas.paper import NormalizedPaper

_ATOM_NS = {"atom": "http://www.w3.org/2005/Atom", "arxiv": "http://arxiv.org/schemas/atom"}


class ArxivProvider(AcademicProvider):
    name = "arxiv"
    base_url = "https://export.arxiv.org/api/query"

    def _parse_entry(self, entry: ET.Element) -> NormalizedPaper:
        raw_id = entry.findtext("atom:id", default="", namespaces=_ATOM_NS)
        arxiv_id = raw_id.split("/abs/")[-1] if "/abs/" in raw_id else raw_id
        title_raw = entry.findtext("atom:title", default="Untitled Preprint", namespaces=_ATOM_NS)
        title = re.sub(r"\s+", " ", title_raw).strip()

        abstract_raw = entry.findtext("atom:summary", default="", namespaces=_ATOM_NS)
        abstract = re.sub(r"\s+", " ", abstract_raw).strip() or None

        authors = [
            a.findtext("atom:name", default="", namespaces=_ATOM_NS).strip()
            for a in entry.findall("atom:author", _ATOM_NS)
        ]
        authors = [a for a in authors if a]

        published = entry.findtext("atom:published", default="", namespaces=_ATOM_NS)
        year: Optional[int] = None
        if len(published) >= 4 and published[:4].isdigit():
            year = int(published[:4])

        doi_el = entry.find("arxiv:doi", _ATOM_NS)
        doi = doi_el.text.strip() if doi_el is not None and doi_el.text else None

        pdf_url: Optional[str] = None
        for link in entry.findall("atom:link", _ATOM_NS):
            if link.attrib.get("title") == "pdf":
                pdf_url = link.attrib.get("href")
                break
        if not pdf_url and arxiv_id:
            pdf_url = f"https://arxiv.org/pdf/{arxiv_id}"

        categories = [
            c.attrib.get("term", "")
            for c in entry.findall("atom:category", _ATOM_NS)
            if c.attrib.get("term")
        ]

        return NormalizedPaper(
            id=f"arxiv:{arxiv_id}",
            title=title,
            abstract=abstract,
            authors=authors,
            publication_year=year,
            doi=doi,
            source="arXiv",
            journal="arXiv Preprint",
            citation_count=None,
            url=raw_id or None,
            pdf_url=pdf_url,
            is_open_access=True,
            topics=categories[:5],
        )

    async def search(
        self, query: str, filters: Optional[SearchFilters] = None
    ) -> List[NormalizedPaper]:
        filters = filters or SearchFilters()
        start = max(0, (filters.page - 1) * filters.page_size)
        params = {
            "search_query": f"all:{query}",
            "start": start,
            "max_results": min(filters.page_size, 25),
            "sortBy": "submittedDate" if filters.sort == "year_desc" else "relevance",
            "sortOrder": "descending",
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(self.base_url, params=params)
            resp.raise_for_status()

        root = ET.fromstring(resp.text)
        entries = root.findall("atom:entry", _ATOM_NS)
        papers = [self._parse_entry(e) for e in entries]

        if filters.year_from:
            papers = [p for p in papers if p.publication_year and p.publication_year >= filters.year_from]
        if filters.year_to:
            papers = [p for p in papers if p.publication_year and p.publication_year <= filters.year_to]
        return papers

    async def get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_id = identifier.replace("arxiv:", "").strip()
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(self.base_url, params={"id_list": clean_id})
            resp.raise_for_status()
        root = ET.fromstring(resp.text)
        entry = root.find("atom:entry", _ATOM_NS)
        return self._parse_entry(entry) if entry is not None else None

