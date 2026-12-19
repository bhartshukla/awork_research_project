from typing import Any, Dict, List, Optional

from app.integrations.academic.base import (
    AcademicProvider,
    ProviderRequestError,
    ProviderStates,
    SearchFilters,
    normalize_doi,
)
from app.schemas.paper import NormalizedPaper


class EuropePMCProvider(AcademicProvider):
    name = "europe_pmc"
    display_name = "Europe PMC"
    description = "Life-science literature, abstracts, open-access full text and citation metadata"
    docs_url = "https://europepmc.org/RestfulWebService"
    supports_full_text = True
    full_text_note = (
        "Open-access records in the Europe PMC OA subset can expose JATS XML full text; "
        "other records are analyzed at abstract/metadata level."
    )
    base_url = "https://www.ebi.ac.uk/europepmc/webservices/rest"

    def _normalize(self, item: Dict[str, Any]) -> NormalizedPaper:
        source = str(item.get("source") or "MED")
        ext_id = str(item.get("id") or "")
        pmid = str(item.get("pmid") or "").strip() or None
        pmcid = str(item.get("pmcid") or "").strip() or None
        doi = normalize_doi(item.get("doi"))

        authors: List[str] = []
        author_list = ((item.get("authorList") or {}).get("author") or [])
        for author in author_list:
            if not isinstance(author, dict):
                continue
            name = author.get("fullName") or author.get("collectiveName") or ""
            if not name and (author.get("lastName") or author.get("firstName")):
                name = f"{author.get('firstName', '')} {author.get('lastName', '')}".strip()
            if name:
                authors.append(name)
        if not authors and item.get("authorString"):
            authors = [
                part.strip().rstrip(".")
                for part in str(item["authorString"]).split(",")
                if part.strip()
            ]

        year: Optional[int] = None
        raw_year = item.get("pubYear")
        if raw_year and str(raw_year)[:4].isdigit():
            year = int(str(raw_year)[:4])

        is_oa = str(item.get("isOpenAccess") or "").upper() == "Y"
        in_epmc = str(item.get("inEPMC") or "").upper() == "Y"
        has_pdf = str(item.get("hasPDF") or "").upper() == "Y"

        pdf_candidates: List[str] = []
        for link in ((item.get("fullTextUrlList") or {}).get("fullTextUrl") or []):
            if not isinstance(link, dict):
                continue
            url = link.get("url")
            if (
                isinstance(url, str)
                and url
                and str(link.get("documentStyle") or "").lower() == "pdf"
            ):
                pdf_candidates.append(url)
        if pmcid and (has_pdf or (is_oa and in_epmc)):
            pdf_candidates.append(f"https://europepmc.org/articles/{pmcid}?pdf=render")

        full_text_urls: List[str] = []
        if is_oa and in_epmc and pmcid:
            full_text_urls.append(
                f"{self.base_url}/{pmcid}/fullTextXML"
            )
        for url in pdf_candidates:
            if url not in full_text_urls:
                full_text_urls.append(url)

        topics: List[str] = []
        for kw in ((item.get("keywordList") or {}).get("keyword") or []):
            if isinstance(kw, str) and kw.strip() and kw.strip() not in topics:
                topics.append(kw.strip())
        for mesh in ((item.get("meshHeadingList") or {}).get("meshHeading") or []):
            if isinstance(mesh, dict):
                desc = mesh.get("descriptorName")
                if isinstance(desc, str) and desc.strip() and desc.strip() not in topics:
                    topics.append(desc.strip())
            if len(topics) >= 8:
                break

        references: List[str] = []
        for ref in ((item.get("referenceList") or {}).get("reference") or [])[:50]:
            if not isinstance(ref, dict):
                continue
            ref_doi = normalize_doi(ref.get("doi"))
            raw = ref.get("title") or ref.get("id")
            if ref_doi:
                references.append(ref_doi)
            elif isinstance(raw, str) and raw.strip():
                references.append(raw.strip()[:300])

        external_ids: Dict[str, str] = {"europe_pmc_source": source}
        if ext_id:
            external_ids["europe_pmc"] = ext_id
        if pmid:
            external_ids["pmid"] = pmid
        if pmcid:
            external_ids["pmcid"] = pmcid
        if doi:
            external_ids["doi"] = doi

        landing_url = (
            f"https://europepmc.org/article/{source}/{ext_id}" if ext_id else None
        )
        canonical_url = f"https://doi.org/{doi}" if doi else landing_url
        raw_title = item.get("title") or "Untitled Work"

        return NormalizedPaper(
            id=f"europe_pmc:{source}:{ext_id}",
            title=str(raw_title).strip(),
            abstract=item.get("abstractText") or None,
            authors=authors,
            publication_year=year,
            doi=doi,
            source="Europe PMC",
            journal=item.get("journalInfo", {}).get("journal", {}).get("title")
            if isinstance(item.get("journalInfo"), dict)
            else item.get("journalTitle"),
            citation_count=item.get("citedByCount"),
            url=canonical_url or landing_url,
            pdf_url=pdf_candidates[0] if pdf_candidates else None,
            is_open_access=is_oa,
            topics=topics[:8],
            external_ids=external_ids,
            full_text_urls=full_text_urls,
            references=references,
            providers=["europe_pmc"],
            metadata={
                "license": item.get("license"),
                "pub_type": ((item.get("pubTypeList") or {}).get("pubType") or []),
                "has_pdf": has_pdf,
                "in_epmc": in_epmc,
            },
        )

    def _query_with_year_filter(self, query: str, filters: SearchFilters) -> str:
        clauses: List[str] = []
        if filters.year_from and filters.year_to:
            clauses.append(f"PUB_YEAR:[{filters.year_from} TO {filters.year_to}]")
        elif filters.year_from:
            clauses.append(f"PUB_YEAR:[{filters.year_from} TO 3000]")
        elif filters.year_to:
            clauses.append(f"PUB_YEAR:[1800 TO {filters.year_to}]")
        if clauses:
            return f"({query}) AND ({' AND '.join(clauses)})"
        return query

    async def _search(self, query: str, filters: SearchFilters) -> List[NormalizedPaper]:
        page_size = min(filters.page_size, 25)
        cursor = "*"
        page_results: List[Dict[str, Any]] = []
        for page_no in range(1, filters.page + 1):
            params: Dict[str, Any] = {
                "query": self._query_with_year_filter(query, filters),
                "format": "json",
                "pageSize": page_size,
                "resultType": "core",
                "cursorMark": cursor,
            }
            if filters.sort == "year_desc":
                params["sort"] = "P_PDATE_D desc"
            elif filters.sort == "citations_desc":
                params["sort"] = "CITED desc"
            data = await self._get_json(f"{self.base_url}/search", params=params)
            items = (data.get("resultList") or {}).get("result") or []
            if page_no == filters.page:
                page_results = items
            next_cursor = data.get("nextCursorMark")
            if not items or not next_cursor or next_cursor == cursor:
                break
            cursor = next_cursor

        results = [
            self._normalize(item) for item in page_results if isinstance(item, dict)
        ]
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
        return results

    async def _get_paper(self, identifier: str) -> Optional[NormalizedPaper]:
        clean = identifier.replace("europe_pmc:", "").strip()
        if not clean:
            return None
        if ":" in clean:
            source, ext_id = clean.split(":", 1)
            query = f"SRC:{source} AND EXT_ID:{ext_id}"
        elif clean.isdigit():
            query = f"EXT_ID:{clean}"
        else:
            doi = normalize_doi(clean)
            if not doi:
                return None
            query = f"DOI:\"{doi}\""
        params = {
            "query": query,
            "format": "json",
            "pageSize": 1,
            "resultType": "core",
        }
        data = await self._get_json(f"{self.base_url}/search", params=params)
        items = (data.get("resultList") or {}).get("result") or []
        if not items:
            return None
        try:
            return self._normalize(items[0])
        except Exception as exc:
            raise ProviderRequestError(
                ProviderStates.REQUEST_FAILED, "Europe PMC record could not be normalized."
            ) from exc
