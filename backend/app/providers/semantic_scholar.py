from __future__ import annotations

from typing import Any
from urllib.parse import quote

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import (
    Author,
    OpenAccessStatus,
    ProviderRecord,
    ProviderRunStatus,
    utc_now_iso,
)
from app.services.normalization import (
    clean_text,
    normalize_arxiv_id,
    normalize_doi,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://api.semanticscholar.org/graph/v1"
_FIELDS = ",".join(
    [
        "paperId",
        "title",
        "year",
        "venue",
        "externalIds",
        "authors",
        "abstract",
        "citationCount",
        "referenceCount",
        "fieldsOfStudy",
        "openAccessPdf",
        "publicationTypes",
        "url",
        "publicationDate",
        "journal",
    ]
)


class SemanticScholarAdapter(ProviderAdapter):
    provider = "semantic_scholar"
    label = "Semantic Scholar"
    role = "search"
    capabilities = ["search", "doi_lookup", "identifier_lookup"]
    docs_url = "https://api.semanticscholar.org/api-docs/"
    rate_limit_note = (
        "Unauthenticated requests share a heavily rate-limited public pool and "
        "often return HTTP 429. Set SEMANTIC_SCHOLAR_API_KEY (sent as x-api-key "
        "by the backend only) for higher limits. DOI/identifier lookups and the "
        "exact-title match fallback can still succeed when search is limited."
    )
    config_requirements = [
        "SEMANTIC_SCHOLAR_API_KEY (optional; strongly recommended for search)",
    ]
    max_queries = 1

    def __init__(self, settings: Settings, *, transport: Any = None) -> None:
        super().__init__(settings, transport=transport)
        headers = {"Accept": "application/json"}
        if settings.semantic_scholar_api_key:
            headers["x-api-key"] = settings.semantic_scholar_api_key
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers=headers,
            min_interval_seconds=0.25 if settings.semantic_scholar_api_key else 1.1,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def configuration_message(self) -> str | None:
        if self.settings.semantic_scholar_api_key:
            return None
        return "No SEMANTIC_SCHOLAR_API_KEY configured; the shared public search pool is often rate-limited."

    def reset_stats(self) -> None:
        self.http.reset_stats()
        super().reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None
    ) -> list[ProviderRecord]:
        try:
            payload = await self.http.get_json(
                "/paper/search",
                params={
                    "query": query,
                    "limit": str(max(1, min(limit, 25))),
                    "fields": _FIELDS,
                },
            )
        except ProviderError as error:
            if error.code != "upstream_unavailable":
                raise
            try:
                fallback = await self.http.get_json(
                    "/paper/search/match",
                    params={"query": query, "fields": _FIELDS},
                )
            except ProviderError as fallback_error:
                if fallback_error.status_code == 404:
                    # Keep the original rate-limit/unavailable classification.
                    raise error from fallback_error
                raise
            self._fallback.set(
                "Semantic Scholar search was unavailable; used the exact-title "
                "match endpoint as a bounded fallback."
            )
            return self._records_from_payload(fallback, query=query, limit=limit)

        return self._records_from_payload(payload, query=query, limit=limit)

    def _records_from_payload(
        self, payload: Any, *, query: str | None, limit: int
    ) -> list[ProviderRecord]:
        if not isinstance(payload, dict):
            raise ProviderError("invalid_response", "Semantic Scholar returned an unreadable result list.")
        data = payload.get("data")
        items: list[Any]
        if isinstance(data, list):
            items = data
        elif isinstance(data, dict):
            items = [data]
        elif isinstance(payload, dict) and (
            payload.get("title") or payload.get("paperId")
        ):
            # The /paper/search/match endpoint returns a single paper object
            # at the top level instead of wrapping it in a "data" list.
            items = [payload]
        elif payload.get("total") == 0:
            items = []
        else:
            raise ProviderError("invalid_response", "Semantic Scholar returned an unreadable result list.")
        records: list[ProviderRecord] = []
        for item in items[:limit]:
            record = self._to_record(item, query=query)
            if record is not None:
                records.append(record)
        return records

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        normalized = normalize_doi(doi)
        if not normalized:
            return None
        payload = await self.http.get_json(
            f"/paper/DOI:{quote(normalized, safe='/')}", params={"fields": _FIELDS}
        )
        return self._to_record(payload, query=None) if isinstance(payload, dict) else None

    async def lookup_identifier(
        self, identifier_type: str, value: str
    ) -> list[ProviderRecord]:
        if identifier_type not in {"semantic_scholar", "s2", "paper_id"}:
            return []
        payload = await self.http.get_json(
            f"/paper/{quote(value, safe='')}", params={"fields": _FIELDS}
        )
        record = self._to_record(payload, query=None) if isinstance(payload, dict) else None
        return [record] if record is not None else []

    def overridden_status(
        self, default_status: ProviderRunStatus
    ) -> tuple[ProviderRunStatus, str | None] | None:
        if self.fallback_note and default_status == "ok":
            return "partial", self.fallback_note
        return None

    def _to_record(self, item: Any, *, query: str | None) -> ProviderRecord | None:
        if not isinstance(item, dict):
            return None
        title = strip_markup(item.get("title"))
        if not title:
            return None
        external_ids = (
            item.get("externalIds") if isinstance(item.get("externalIds"), dict) else {}
        )
        doi = normalize_doi(external_ids.get("DOI"))
        pmid_raw = external_ids.get("PubMed")
        pmcid_raw = external_ids.get("PubMedCentral")
        pmid = str(pmid_raw) if pmid_raw else None
        pmcid = f"PMC{pmcid_raw}" if pmcid_raw else None
        arxiv_id = normalize_arxiv_id(
            f"arXiv:{external_ids.get('ArXiv')}" if external_ids.get("ArXiv") else None
        )

        authors: list[Author] = []
        raw_authors = item.get("authors")
        if isinstance(raw_authors, list):
            for raw_author in raw_authors:
                if isinstance(raw_author, dict):
                    name = clean_text(raw_author.get("name"))
                    if name:
                        authors.append(Author(name=name))

        journal = item.get("journal") if isinstance(item.get("journal"), dict) else {}
        venue = clean_text(item.get("venue")) or clean_text(journal.get("name"))
        publication_types = item.get("publicationTypes")
        publication_type = None
        if isinstance(publication_types, list):
            for value in publication_types:
                if isinstance(value, str) and clean_text(value):
                    publication_type = clean_text(value)
                    break
        fields_of_study = item.get("fieldsOfStudy")
        concepts = [
            clean_text(value)
            for value in fields_of_study
            if isinstance(value, str) and clean_text(value)
        ][:12] if isinstance(fields_of_study, list) else []

        open_access_pdf = (
            item.get("openAccessPdf")
            if isinstance(item.get("openAccessPdf"), dict)
            else None
        )
        pdf_url = clean_text(open_access_pdf.get("url")) if open_access_pdf else None
        oa_status_raw = (
            str(open_access_pdf.get("status") or "").strip().upper()
            if open_access_pdf
            else ""
        )
        open_access: bool | None = None
        open_access_status: OpenAccessStatus = "unknown"
        evidence: str | None = None
        if oa_status_raw:
            if oa_status_raw in {"CLOSED"}:
                open_access = False
                open_access_status = "closed"
            else:
                open_access = True
                open_access_status = "open_access"
            evidence = f"Semantic Scholar openAccessPdf.status={oa_status_raw}"

        related_url = clean_text(item.get("url"))
        record_url = related_url or (
            f"https://www.semanticscholar.org/paper/{item.get('paperId')}"
            if item.get("paperId")
            else None
        )
        landing_page_url = related_url or (
            f"https://doi.org/{doi}" if doi else None
        )
        cited_by = item.get("citationCount")
        cited_by_count = cited_by if isinstance(cited_by, int) else None
        references = item.get("referenceCount")
        reference_count = references if isinstance(references, int) else None
        publication_date = clean_text(item.get("publicationDate"))
        year = parse_year(item.get("year")) or parse_year(publication_date)
        abstract = strip_markup(item.get("abstract"))
        if abstract:
            abstract = abstract[:8000]
        is_preprint = (publication_type or "").lower() == "preprint" or (
            venue is not None
            and any(token in venue.lower() for token in ("arxiv", "biorxiv", "medrxiv", "ssrn"))
        )

        return ProviderRecord(
            provider="semantic_scholar",
            provider_id=clean_text(item.get("paperId")),
            record_url=record_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=year,
            publication_date=publication_date,
            venue=venue,
            publisher=None,
            publication_type=publication_type,
            doi=doi,
            pmid=pmid,
            pmcid=pmcid,
            arxiv_id=arxiv_id,
            semantic_scholar_id=clean_text(item.get("paperId")),
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=[],
            concepts=concepts,
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=pdf_url,
            open_access=open_access,
            open_access_status=open_access_status,
            open_access_evidence=evidence,
            license=None,
            cited_by_count=cited_by_count,
            reference_count=reference_count,
            volume=clean_text(journal.get("volume")),
            issue=None,
            pages=clean_text(journal.get("pages")),
            retrieved_at=utc_now_iso(),
            query=query,
        )
