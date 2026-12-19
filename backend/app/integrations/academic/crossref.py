import re
from typing import Any, Dict, List, Optional

from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
    normalize_title_key,
)
from app.schemas.paper import NormalizedPaper


def _strip_jats_tags(text: Optional[str]) -> Optional[str]:
    if not text:
        return None
    cleaned = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", cleaned).strip() or None


class CrossrefProvider(AcademicProvider):
    name = "crossref"
    display_name = "Crossref"
    description = "DOI registry with publisher metadata, references and open links where exposed"
    docs_url = "https://www.crossref.org/documentation/retrieve-metadata/rest-api/"
    supports_full_text = True
    full_text_note = (
        "Provides publisher metadata and links. Only explicitly exposed PDF links are "
        "considered; paywalled publisher pages are never bypassed."
    )
    base_url = "https://api.crossref.org"

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        titles = item.get("title") or []
        title = titles[0] if isinstance(titles, list) and titles else (titles or "Untitled Work")
        doi = normalize_doi(item.get("DOI"))

        authors: List[str] = []
        for author in item.get("author") or []:
            given = author.get("given", "")
            family = author.get("family", "")
            full = f"{given} {family}".strip() or author.get("name", "")
            if full:
                authors.append(full)

        year: Optional[int] = None
        for key in ("published-print", "published-online", "created", "issued"):
            date_parts = ((item.get(key) or {}).get("date-parts") or [[]])[0]
            if date_parts and isinstance(date_parts[0], int):
                year = date_parts[0]
                break

        container = item.get("container-title") or []
        journal = container[0] if isinstance(container, list) and container else None
        pdf_url: Optional[str] = None
        for link in item.get("link") or []:
            if link.get("content-type") == "application/pdf" and link.get("URL"):
                pdf_url = link.get("URL")
                break

        references: List[str] = []
        for ref in (item.get("reference") or [])[:50]:
            if not isinstance(ref, dict):
                continue
            ref_doi = normalize_doi(ref.get("DOI"))
            text = ref.get("unstructured") or ref.get("article-title") or ref.get("volume-title")
            if ref_doi:
                references.append(ref_doi)
            elif text:
                references.append(str(text)[:300])

        license_urls = [
            lic.get("URL") for lic in (item.get("license") or [])
            if isinstance(lic, dict) and lic.get("URL")
        ]
        is_oa = True if pdf_url else None
        url = item.get("URL") or (f"https://doi.org/{doi}" if doi else None)

        return NormalizedPaper(
            id=f"crossref:{doi}" if doi else f"crossref:{normalize_title_key(title)[:24]}",
            title=title,
            abstract=_strip_jats_tags(item.get("abstract")),
            authors=authors,
            publication_year=year,
            doi=doi,
            source="Crossref",
            journal=journal,
            citation_count=item.get("is-referenced-by-count"),
            url=url,
            pdf_url=pdf_url,
            is_open_access=is_oa,
            topics=[s for s in (item.get("subject") or [])[:5] if isinstance(s, str)],
            external_ids={"doi": doi} if doi else {},
            full_text_urls=[pdf_url] if pdf_url else [],
            references=references,
            providers=["crossref"],
            metadata={
                "publisher": item.get("publisher"),
                "type": item.get("type"),
                "license_urls": license_urls[:3],
                "reference_count": item.get("reference-count"),
            },
        )

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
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

        data = await self._get_json(f"{self.base_url}/works", params=params)
        items = (data.get("message") or {}).get("items") or []
        return [self._normalize(item) for item in items if isinstance(item, dict)]

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean_doi = normalize_doi(identifier.replace("crossref:", "").strip())
        if not clean_doi:
            return None
        response = await self._request("GET", f"{self.base_url}/works/{clean_doi}")
        if response.status_code == 404:
            return None
        try:
            msg = response.json().get("message")
        except ValueError as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "Crossref returned invalid JSON."
            ) from exc
        return self._normalize(msg) if isinstance(msg, dict) else None
