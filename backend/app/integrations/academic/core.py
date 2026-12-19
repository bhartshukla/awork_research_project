from typing import Any, Dict, List, Optional

from app.core.config import get_settings
from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.schemas.paper import NormalizedPaper


class CoreProvider(AcademicProvider):
    name = "core"
    display_name = "CORE"
    description = "Open-access aggregated repository metadata and full-text download links"
    docs_url = "https://core.ac.uk/services/api"
    requires_api_key = True
    api_key_env = "CORE_API_KEY"
    supports_full_text = True
    full_text_note = (
        "Requires CORE_API_KEY. Open-access downloadUrl links can expose full text "
        "subject to CORE and repository licensing; unavailable when no key is configured."
    )
    base_url = "https://api.core.ac.uk/v3"
    supports_fulltext = True

    @property
    def configured(self) -> bool:
        return bool((get_settings().CORE_API_KEY or "").strip())

    def _headers(self) -> Dict[str, str]:
        return {"Authorization": f"Bearer {get_settings().CORE_API_KEY.strip()}"}

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        raw_id = item.get("id")
        doi = normalize_doi(item.get("doi"))
        authors: List[str] = []
        for author in item.get("authors") or []:
            if isinstance(author, str):
                name = author.strip()
            elif isinstance(author, dict):
                name = str(
                    author.get("name")
                    or author.get("fullName")
                    or " ".join(
                        part for part in (author.get("firstName"), author.get("lastName")) if part
                    )
                    or ""
                ).strip()
            else:
                name = ""
            if name:
                authors.append(name)

        year: Optional[int] = None
        raw_year = item.get("yearPublished") or item.get("year")
        if raw_year is not None and str(raw_year)[:4].isdigit():
            year = int(str(raw_year)[:4])

        download_url = item.get("downloadUrl")
        pdf_url = download_url if isinstance(download_url, str) and download_url.strip() else None
        full_text_urls: List[str] = []
        for url in [pdf_url, *(item.get("sourceFulltextUrls") or [])]:
            if isinstance(url, str) and url.strip() and url.strip() not in full_text_urls:
                full_text_urls.append(url.strip())

        landing_url = None
        links = item.get("links")
        if isinstance(links, list):
            for link in links:
                if isinstance(link, str) and link.startswith("http"):
                    landing_url = link
                    break
                if isinstance(link, dict):
                    url = link.get("url") or link.get("href")
                    if isinstance(url, str) and url.startswith("http"):
                        landing_url = url
                        break
        if not landing_url and raw_id:
            landing_url = f"https://core.ac.uk/works/{raw_id}"

        topics: List[str] = []
        for key in ("fieldOfStudy", "topics", "subjects"):
            raw = item.get(key)
            if isinstance(raw, list):
                for t in raw:
                    if isinstance(t, str) and t.strip() and t.strip() not in topics:
                        topics.append(t.strip())
                    elif isinstance(t, dict) and isinstance(t.get("name"), str):
                        if t["name"].strip() not in topics:
                            topics.append(t["name"].strip())

        raw_title = item.get("title") or "Untitled Work"
        return NormalizedPaper(
            id=f"core:{raw_id}" if raw_id else f"core:{normalize_doi(doi) or raw_title[:24]}",
            title=str(raw_title).strip(),
            abstract=item.get("abstract") or item.get("description") or None,
            authors=authors,
            publication_year=year,
            doi=doi,
            source="CORE",
            journal=item.get("publisher") or item.get("journalName"),
            citation_count=item.get("citationCount"),
            url=landing_url or pdf_url,
            pdf_url=pdf_url,
            is_open_access=True,
            topics=topics[:8],
            external_ids={"core": str(raw_id)} if raw_id is not None else {},
            full_text_urls=full_text_urls[:4],
            references=[],
            providers=["core"],
            metadata={
                "download_url": download_url,
                "document_type": item.get("documentType"),
                "language": (item.get("language") or {}).get("code")
                if isinstance(item.get("language"), dict)
                else item.get("language"),
            },
        )

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        if not self.configured:
            return []
        offset = max(0, (filters.page - 1) * filters.page_size)
        body: Dict[str, Any] = {
            "q": query,
            "limit": min(filters.page_size, 25),
            "offset": offset,
        }
        data = await self._post_json(
            f"{self.base_url}/search/works", json_body=body, headers=self._headers()
        )
        items = data.get("results") or data.get("works") or []
        results = [self._normalize(item) for item in items if isinstance(item, dict)]
        if filters.year_from:
            results = [
                p for p in results
                if p.publication_year is None or p.publication_year >= filters.year_from
            ]
        if filters.year_to:
            results = [
                p for p in results
                if p.publication_year is None or p.publication_year <= filters.year_to
            ]
        if filters.sort == "year_desc":
            results.sort(key=lambda p: p.publication_year or 0, reverse=True)
        elif filters.sort == "citations_desc":
            results.sort(key=lambda p: p.citation_count or 0, reverse=True)
        return results

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        if not self.configured:
            return None
        clean = identifier.replace("core:", "").strip()
        if not clean:
            return None
        if clean.isdigit():
            response = await self._request(
                "GET",
                f"{self.base_url}/works/{clean}",
                headers=self._headers(),
            )
            if response.status_code == 404:
                return None
            try:
                data = response.json()
            except ValueError as exc:
                raise ProviderRequestError(
                    ProviderStates.REQUEST_FAILED, "CORE returned invalid JSON."
                ) from exc
            return self._normalize(data) if isinstance(data, dict) else None
        doi = normalize_doi(clean)
        if not doi:
            return None
        data = await self._post_json(
            f"{self.base_url}/search/works",
            json_body={"q": f'doi:"{doi}"', "limit": 1},
            headers=self._headers(),
        )
        items = data.get("results") or []
        return self._normalize(items[0]) if items and isinstance(items[0], dict) else None
