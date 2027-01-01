from __future__ import annotations

from typing import Any
from urllib.parse import quote

from app.core.config import Settings
from app.providers.base import ProviderAdapter, ProviderError, ProviderHttpClient
from app.schemas.literature import Author, OpenAccessStatus, ProviderRecord, utc_now_iso
from app.services.normalization import (
    clean_text,
    normalize_doi,
    normalize_orcid,
    parse_year,
    strip_markup,
)

_BASE_URL = "https://api.openalex.org"


def _openalex_short_id(value: str | None) -> str | None:
    if not value:
        return None
    return value.rstrip("/").rsplit("/", 1)[-1] or None


def _reconstruct_abstract(inverted_index: Any) -> str | None:
    if not isinstance(inverted_index, dict):
        return None
    positions: dict[int, str] = {}
    for word, raw_positions in inverted_index.items():
        if not isinstance(word, str) or not isinstance(raw_positions, list):
            continue
        for position in raw_positions:
            if isinstance(position, int):
                positions[position] = word
    if not positions:
        return None
    text = " ".join(positions[key] for key in sorted(positions))
    return strip_markup(text[:8000])


def _author_details(authorships: Any) -> list[Author]:
    authors: list[Author] = []
    if not isinstance(authorships, list):
        return authors
    for authorship in authorships:
        if not isinstance(authorship, dict):
            continue
        author = authorship.get("author") if isinstance(authorship.get("author"), dict) else {}
        name = clean_text(
            author.get("display_name") or authorship.get("raw_author_name")
        )
        if not name:
            continue
        affiliations: list[str] = []
        raw_affiliations = authorship.get("raw_affiliation_strings")
        if isinstance(raw_affiliations, list):
            affiliations.extend(
                value for value in (clean_text(item) for item in raw_affiliations) if value
            )
        institutions = authorship.get("institutions")
        if isinstance(institutions, list):
            for institution in institutions:
                if isinstance(institution, dict):
                    inst_name = clean_text(institution.get("display_name"))
                    if inst_name and inst_name not in affiliations:
                        affiliations.append(inst_name)
        authors.append(
            Author(
                name=name,
                orcid=normalize_orcid(author.get("orcid") or authorship.get("raw_orcid")),
                affiliations=affiliations[:5],
            )
        )
    return authors


def _named_list(value: Any, limit: int = 12) -> list[str]:
    results: list[str] = []
    if not isinstance(value, list):
        return results
    for item in value:
        if isinstance(item, dict):
            name = clean_text(item.get("display_name") or item.get("name"))
        elif isinstance(item, str):
            name = clean_text(item)
        else:
            name = None
        if name and name.lower() not in {existing.lower() for existing in results}:
            results.append(name)
        if len(results) >= limit:
            break
    return results


class OpenAlexAdapter(ProviderAdapter):
    provider = "openalex"
    label = "OpenAlex"
    role = "search"
    capabilities = ["search", "doi_lookup", "identifier_lookup"]
    docs_url = "https://docs.openalex.org/"
    rate_limit_note = (
        "Public keyless requests share a free daily budget per network. "
        "OPENALEX_API_KEY gives the instance a dedicated daily budget; "
        "polite mailto is sent when configured."
    )
    config_requirements = [
        "OPENALEX_API_KEY (optional, recommended for a dedicated daily budget)",
        "OPENALEX_MAILTO or AWORK_CONTACT_EMAIL (optional polite contact)",
    ]
    max_queries = 2
    supports_pagination = True

    def __init__(
        self,
        settings: Settings,
        *,
        transport: Any = None,
    ) -> None:
        super().__init__(settings, transport=transport)
        headers = {"Accept": "application/json"}
        if settings.openalex_api_key:
            headers["Authorization"] = f"Bearer {settings.openalex_api_key}"
        self.http = ProviderHttpClient(
            self.provider,
            settings,
            base_url=_BASE_URL,
            headers=headers,
            min_interval_seconds=0.2,
            transport=transport,
        )

    def is_configured(self) -> bool:
        return True

    def _common_params(self) -> dict[str, str]:
        params: dict[str, str] = {}
        mailto = self.settings.openalex_mailto_value
        if mailto:
            params["mailto"] = mailto
        return params

    def reset_stats(self) -> None:
        self.http.reset_stats()

    def request_stats(self):
        return self.http.stats

    async def aclose(self) -> None:
        await self.http.aclose()

    async def search(
        self, query: str, *, limit: int, query_id: str | None = None, page: int = 1,
    ) -> list[ProviderRecord]:
        params = self._common_params()
        params.update({"search": query, "per-page": str(max(1, min(limit, 25)))})
        if page > 1:
            params["page"] = str(page)
        payload = await self.http.get_json("/works", params=params)
        results = payload.get("results") if isinstance(payload, dict) else None
        records: list[ProviderRecord] = []
        if not isinstance(results, list):
            raise ProviderError("invalid_response", "OpenAlex returned an unreadable works list.")
        for item in results:
            record = self._to_record(item, query=query)
            if record is not None:
                records.append(record)
        return records

    async def lookup_doi(self, doi: str) -> ProviderRecord | None:
        params = self._common_params()
        params.update({"filter": f"doi:{doi}", "per-page": "1"})
        payload = await self.http.get_json("/works", params=params)
        results = payload.get("results") if isinstance(payload, dict) else None
        if isinstance(results, list) and results:
            return self._to_record(results[0], query=None)
        return None

    async def lookup_identifier(
        self, identifier_type: str, value: str
    ) -> list[ProviderRecord]:
        if identifier_type not in {"openalex", "openalex_id"}:
            return []
        short = _openalex_short_id(value)
        if not short:
            return []
        params = self._common_params()
        payload = await self.http.get_json(
            f"/works/{quote(short, safe='')}", params=params
        )
        record = self._to_record(payload, query=None) if isinstance(payload, dict) else None
        return [record] if record is not None else []

    def _to_record(self, item: Any, *, query: str | None) -> ProviderRecord | None:
        if not isinstance(item, dict):
            return None
        title = strip_markup(item.get("title") or item.get("display_name"))
        if not title:
            return None

        openalex_url = clean_text(item.get("id"))
        openalex_id = _openalex_short_id(openalex_url)
        doi = normalize_doi(item.get("doi"))
        if not doi and isinstance(item.get("ids"), dict):
            doi = normalize_doi(item["ids"].get("doi"))

        authors = _author_details(item.get("authorships"))
        primary_location = (
            item.get("primary_location")
            if isinstance(item.get("primary_location"), dict)
            else {}
        )
        best_oa_location = (
            item.get("best_oa_location")
            if isinstance(item.get("best_oa_location"), dict)
            else {}
        )
        source = (
            primary_location.get("source")
            if isinstance(primary_location.get("source"), dict)
            else {}
        )
        venue = clean_text(source.get("display_name"))
        publisher = clean_text(
            source.get("host_organization_name") or source.get("host_organization")
        )

        landing_page_url = (
            clean_text(primary_location.get("landing_page_url"))
            or clean_text(best_oa_location.get("landing_page_url"))
            or clean_text((item.get("open_access") or {}).get("oa_url"))
            or (f"https://doi.org/{doi}" if doi else None)
            or openalex_url
        )
        pdf_url = clean_text(best_oa_location.get("pdf_url")) or clean_text(
            primary_location.get("pdf_url")
        )
        license_value = clean_text(best_oa_location.get("license")) or clean_text(
            primary_location.get("license")
        )

        open_access = item.get("open_access") if isinstance(item.get("open_access"), dict) else {}
        is_oa_raw = open_access.get("is_oa")
        oa_status_raw = clean_text(open_access.get("oa_status"))
        open_access_status: OpenAccessStatus
        open_access_bool: bool | None
        evidence: str | None
        if isinstance(is_oa_raw, bool):
            open_access_bool = is_oa_raw
            open_access_status = "open_access" if is_oa_raw else "closed"
            evidence = f"OpenAlex open_access.is_oa={str(is_oa_raw).lower()}"
            if oa_status_raw:
                evidence += f" (oa_status={oa_status_raw})"
        else:
            open_access_bool = None
            open_access_status = "unknown"
            evidence = None

        keywords = _named_list(item.get("keywords"), limit=10)
        concepts = _named_list(item.get("concepts"), limit=8)
        for topic in _named_list(item.get("topics"), limit=3):
            if topic.lower() not in {c.lower() for c in concepts}:
                concepts.append(topic)

        abstract = _reconstruct_abstract(item.get("abstract_inverted_index"))
        biblio = item.get("biblio") if isinstance(item.get("biblio"), dict) else {}
        first_page = clean_text(str(biblio.get("first_page") or ""))
        last_page = clean_text(str(biblio.get("last_page") or ""))
        pages = None
        if first_page and last_page and first_page != last_page:
            pages = f"{first_page}-{last_page}"
        elif first_page:
            pages = first_page

        publication_type = clean_text(item.get("type"))
        is_preprint = (publication_type or "").lower() in {"preprint", "posted-content"}
        cited_by = item.get("cited_by_count")
        cited_by_count = cited_by if isinstance(cited_by, int) else None
        referenced_by = item.get("referenced_works_count")
        reference_count = referenced_by if isinstance(referenced_by, int) else None

        return ProviderRecord(
            provider="openalex",
            provider_id=openalex_id,
            record_url=openalex_url,
            title=title,
            authors=[author.name for author in authors],
            author_details=authors,
            year=parse_year(item.get("publication_year")),
            publication_date=clean_text(item.get("publication_date")),
            venue=venue,
            publisher=publisher,
            publication_type=publication_type,
            doi=doi,
            openalex_id=openalex_id,
            abstract=abstract,
            abstract_available=bool(abstract),
            keywords=keywords,
            concepts=concepts,
            is_preprint=is_preprint,
            landing_page_url=landing_page_url,
            pdf_url=pdf_url,
            open_access=open_access_bool,
            open_access_status=open_access_status,
            open_access_evidence=evidence,
            license=license_value,
            cited_by_count=cited_by_count,
            reference_count=reference_count,
            volume=clean_text(str(biblio.get("volume") or "")),
            issue=clean_text(str(biblio.get("issue") or "")),
            pages=pages,
            retrieved_at=utc_now_iso(),
            query=query,
        )
