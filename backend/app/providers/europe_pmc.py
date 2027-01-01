from __future__ import annotations

from typing import Any

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import Author, ProviderRecord, utc_now_iso
from app.services.normalization import (
    clean_text,
    normalize_doi,
    normalize_orcid,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://www.ebi.ac.uk/europepmc/webservices/rest"


def _as_list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def _authors(item: dict[str, Any]) -> list[Author]:
    author_list = item.get("authorList")
    raw_authors = (
        author_list.get("author") if isinstance(author_list, dict) else None
    )
    authors: list[Author] = []
    for raw in _as_list(raw_authors):
        if not isinstance(raw, dict):
            continue
        first = clean_text(raw.get("firstName"))
        last = clean_text(raw.get("lastName"))
        full_name = clean_text(raw.get("fullName"))
        if first and last:
            name = f"{first} {last}"
        else:
            name = full_name or " ".join(part for part in (first, last) if part)
        if not name:
            continue
        orcid = None
        author_id = raw.get("authorId")
        if isinstance(author_id, dict) and (author_id.get("type") or "").upper() == "ORCID":
            orcid = normalize_orcid(author_id.get("value"))
        affiliations: list[str] = []
        details = raw.get("authorAffiliationDetailsList")
        raw_affiliations = (
            details.get("authorAffiliation") if isinstance(details, dict) else None
        )
        for affiliation in _as_list(raw_affiliations):
            if isinstance(affiliation, dict):
                text = clean_text(affiliation.get("affiliation"))
                if text and text not in affiliations:
                    affiliations.append(text)
        authors.append(Author(name=name, orcid=orcid, affiliations=affiliations[:5]))
    return authors


def _full_text_urls(item: dict[str, Any]) -> tuple[str | None, str | None]:
    container = item.get("fullTextUrlList")
    entries = (
        container.get("fullTextUrl") if isinstance(container, dict) else None
    )
    landing_options: list[tuple[int, str]] = []
    pdf_url: str | None = None
    for entry in _as_list(entries):
        if not isinstance(entry, dict):
            continue
        url = clean_text(entry.get("url"))
        if not url:
            continue
        style = str(entry.get("documentStyle") or "").lower()
        code = str(entry.get("availabilityCode") or "").upper()
        is_free = code in {"OA", "F", "FREE"}
        if style == "pdf" or url.lower().split("?")[0].endswith(".pdf"):
            if pdf_url is None and (is_free or style == "pdf"):
                pdf_url = url
            continue
        if style in {"html", "doi", "landingpage"} or not style:
            priority = 0 if is_free else 1
            if style == "doi":
                priority += 1
            landing_options.append((priority, url))
    landing_options.sort(key=lambda pair: pair[0])
    landing = landing_options[0][1] if landing_options else None
    return landing, pdf_url


class EuropePmcAdapter(ProviderAdapter):
    provider = "europe_pmc"
    label = "Europe PMC"
    role = "search"
    capabilities = ["search", "doi_lookup", "identifier_lookup"]
    docs_url = "https://europepmc.org/RestfulWebService"
    rate_limit_note = (
        "Public Europe PMC REST API with no API key. The adapter spaces requests "
        "and uses bounded retries for temporary failures."
    )
    config_requirements = []
    max_queries = 2

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers={"Accept": "application/json"},
            min_interval_seconds=0.25,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def reset_stats(self) -> None:
        self.http.reset_stats()
        super().reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def _search(self, query: str, limit: int) -> list[ProviderRecord]:
        payload = await self.http.get_json(
            "/search",
            params={
                "query": query,
                "format": "json",
                "pageSize": str(max(1, min(limit, 25))),
                "resultType": "core",
            },
        )
        result_list = payload.get("resultList") if isinstance(payload, dict) else None
        results = result_list.get("result") if isinstance(result_list, dict) else None
        if not isinstance(results, list):
            raise ProviderError("invalid_response", "Europe PMC returned an unreadable result list.")
        records: list[ProviderRecord] = []
        for item in _as_list(results):
            record = self._to_record(item, query=query)
            if record is not None:
                records.append(record)
        return records

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None
    ) -> list[ProviderRecord]:
        return await self._search(query, limit)

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        normalized = normalize_doi(doi)
        if not normalized:
            return None
        records = await self._search(f'DOI:"{normalized}"', 1)
        return records[0] if records else None

    async def lookup_identifier(
        self, identifier_type: str, value: str
    ) -> list[ProviderRecord]:
        cleaned = clean_text(value)
        if not cleaned:
            return []
        if identifier_type == "pmid":
            query = f"EXT_ID:{cleaned} AND SRC:MED"
        elif identifier_type == "pmcid":
            pmcid = cleaned if cleaned.upper().startswith("PMC") else f"PMC{cleaned}"
            query = f"PMCID:{pmcid}"
        elif identifier_type in {"europe_pmc", "epmc"}:
            query = f"EXT_ID:{cleaned}"
        else:
            return []
        return await self._search(query, 1)

    def _to_record(self, item: Any, *, query: str | None) -> ProviderRecord | None:
        if not isinstance(item, dict):
            return None
        title = strip_markup(item.get("title"))
        if not title:
            return None
        source = clean_text(item.get("source"))
        item_id = clean_text(item.get("id"))
        provider_id = f"{source}:{item_id}" if source and item_id else item_id
        doi = normalize_doi(item.get("doi"))
        pmid = clean_text(item.get("pmid"))
        pmcid = clean_text(item.get("pmcid"))
        if pmcid and not pmcid.upper().startswith("PMC"):
            pmcid = f"PMC{pmcid}"

        journal_info = item.get("journalInfo") if isinstance(item.get("journalInfo"), dict) else {}
        journal = journal_info.get("journal") if isinstance(journal_info.get("journal"), dict) else {}
        venue = clean_text(journal.get("title")) or clean_text(journal.get("medlineAbbreviation"))
        year = parse_year(item.get("pubYear")) or parse_year(journal_info.get("yearOfPublication"))
        publication_date = (
            clean_text(item.get("firstPublicationDate"))
            or clean_text(item.get("electronicPublicationDate"))
            or clean_text(journal_info.get("printPublicationDate"))
        )
        if publication_date and len(publication_date) < 10:
            publication_date = None
        if year is None:
            year = parse_year(publication_date)

        pub_type_list = item.get("pubTypeList") if isinstance(item.get("pubTypeList"), dict) else {}
        pub_types = [
            clean_text(value)
            for value in _as_list(pub_type_list.get("pubType"))
            if isinstance(value, str) and clean_text(value)
        ]
        publication_type = pub_types[0] if pub_types else None
        is_preprint = source == "PPR" or any(
            "preprint" in (value or "").lower() for value in pub_types
        )

        keyword_list = item.get("keywordList") if isinstance(item.get("keywordList"), dict) else {}
        keywords = [
            clean_text(value)
            for value in _as_list(keyword_list.get("keyword"))
            if isinstance(value, str) and clean_text(value)
        ][:12]
        concepts: list[str] = []
        mesh_list = (
            item.get("meshHeadingList")
            if isinstance(item.get("meshHeadingList"), dict)
            else {}
        )
        for heading in _as_list(mesh_list.get("meshHeading")):
            if isinstance(heading, dict):
                name = clean_text(heading.get("descriptorName"))
                if name and name not in concepts:
                    concepts.append(name)
        concepts = concepts[:12]

        abstract = strip_markup(item.get("abstractText"))
        if abstract:
            abstract = abstract[:8000]

        is_open_access = clean_text(item.get("isOpenAccess"))
        open_access: bool | None = None
        open_access_status = "unknown"
        evidence: str | None = None
        if is_open_access:
            value = is_open_access.upper()
            if value == "Y":
                open_access = True
                open_access_status = "open_access"
            elif value == "N":
                open_access = False
                open_access_status = "closed"
            if value in {"Y", "N"}:
                evidence = f"Europe PMC isOpenAccess={value}"

        landing_page_url, pdf_url = _full_text_urls(item)
        record_url = (
            f"https://europepmc.org/article/{source}/{item_id}"
            if source and item_id
            else landing_page_url
        )
        landing_page_url = (
            landing_page_url
            or (f"https://doi.org/{doi}" if doi else None)
            or record_url
        )
        cited_by = item.get("citedByCount")
        cited_by_count = cited_by if isinstance(cited_by, int) else None

        return ProviderRecord(
            provider="europe_pmc",
            provider_id=provider_id,
            record_url=record_url,
            title=title,
            authors=[author.name for author in _authors(item)],
            author_details=_authors(item),
            year=year,
            publication_date=publication_date,
            venue=venue,
            publisher=None,
            publication_type=publication_type,
            doi=doi,
            pmid=pmid,
            pmcid=pmcid,
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=keywords,
            concepts=concepts,
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=pdf_url,
            open_access=open_access,
            open_access_status=open_access_status,
            open_access_evidence=evidence,
            license=None,
            cited_by_count=cited_by_count,
            reference_count=None,
            volume=clean_text(str(journal_info.get("volume") or "")) or None,
            issue=clean_text(str(journal_info.get("issue") or "")) or None,
            pages=clean_text(item.get("pageInfo")),
            retrieved_at=utc_now_iso(),
            query=query,
        )
