from __future__ import annotations

import asyncio
import re
import time
from pathlib import PurePosixPath
from typing import Any, Literal
from urllib.parse import quote, urlsplit

import httpx
from pydantic import Field

from app.core.config import Settings
from app.providers.base import ProviderError, ProviderHttpClient
from app.schemas.literature import CamelModel, ResearchInput, utc_now_iso
from app.services.normalization import clean_text, normalize_doi, strip_markup
from app.services.query_expansion import expand_query
from app.services.relevance import normalize_for_match

Repository = Literal["Zenodo", "Figshare", "Harvard Dataverse", "Hugging Face", "Kaggle", "DataCite"]
PAGE_SIZE = 10
HUB_ID = re.compile(r"^[\w.-]+(?:/[\w.-]+)?$", re.ASCII)
KAGGLE_ID = re.compile(r"^[\w.-]+/[\w.-]+$", re.ASCII)
DATASET_PHRASES = (
    ("school start times", ("school start time", "school starting time", "school schedule")),
    ("student sleep", ("adolescent sleep", "sleep duration", "sleep timing")),
    ("wheelchair users", ("wheelchair user", "wheelchair accessibility", "wheelchair access")),
    ("public transit", ("public transportation", "public transport", "mass transit")),
    ("flood mapping", ("flood extent", "flood inundation mapping", "inundation extent")),
    ("satellite imagery", ("satellite images", "satellite observations", "remote sensing imagery")),
    ("open educational resources", ("open textbooks", "open educational materials", "oer")),
    ("textbook costs", ("textbook prices", "textbook savings", "textbook affordability")),
    ("road traffic", ("road transport", "vehicle traffic", "traffic emissions")),
    ("air quality", ("air pollution", "air pollutant concentrations", "ambient air pollution")),
    ("income inequality", ("income disparities", "socioeconomic inequality", "income distribution")),
    ("public library", ("public libraries", "municipal library", "municipal libraries")),
)
# A local model is not necessarily small. Accept an explicit lightweight
# model size in an on-device language-model benchmark as the missing facet.
LIGHTWEIGHT_BENCHMARK = re.compile(
    r"\b(?:local(?:ly run)?|on[- ]device|edge)\b", re.I
)
LANGUAGE_MODEL = re.compile(r"\blanguage models?\b", re.I)
SMALL_MODEL_SIZE = re.compile(
    r"(?<![\w.])(?:[0-3](?:\.\d+)?|4(?:\.0+)?)[ -]?(?:b\b|billion\s+parameters\b)",
    re.I,
)
DOCUMENTED_FIELDS = {
    "variables": r"variables|features|data dictionary",
    "population": r"study population|population sampled|population",
    "geography": r"geographical coverage|geographic coverage|study area",
    "collection_period": r"collection period|collection dates|observation period",
    "quality": r"data quality|quality control",
    "missingness": r"missingness|missing data",
    "bias": r"known biases|sampling bias|potential bias",
    "sample_size": r"sample size|number of observations|number of records",
    "data_type": r"data type|modality",
}


class DatasetSearch(CamelModel):
    topic: str = Field(min_length=2, max_length=400)
    terms: list[str] = Field(default_factory=list, max_length=20)
    page: int = Field(default=1, ge=1, le=5)


class Dataset(CamelModel):
    id: str
    name: str
    repository: Repository
    source_url: str
    description: str | None = None
    license: str | None = None
    creators: list[str] = Field(default_factory=list)
    published_at: str | None = None
    updated_at: str | None = None
    formats: list[str] = Field(default_factory=list)
    size_bytes: int | None = None
    restrictions: str | None = None
    access_status: Literal["open", "registration_required", "restricted", "embargoed", "unknown"] = "unknown"
    download_urls: list[str] = Field(default_factory=list)
    doi: str | None = None
    version_family: str | None = None
    citation: str | None = None
    subjects: list[str] = Field(default_factory=list)
    matched_terms: list[str] = Field(default_factory=list)
    topic_match: bool | None = None
    publisher: str | None = None
    missing_topic_terms: list[str] = Field(default_factory=list)
    documented_topic_terms: list[str] = Field(default_factory=list)
    documented_fields: dict[str, str] = Field(default_factory=dict)


DatasetRunStatus = Literal["ok", "partial", "error", "timeout", "rate_limited", "not_configured"]


class DatasetStatus(CamelModel):
    repository: Repository
    status: DatasetRunStatus
    message: str
    count: int = 0
    has_more: bool = False
    error_code: str | None = None
    retry_after_seconds: float | None = None
    duration_ms: float | None = None
    request_count: int = 0
    attempts: int = 0
    queries_executed: list[str] = Field(default_factory=list)
    finished_at: str | None = None


class DatasetResults(CamelModel):
    query: str
    page: int
    datasets: list[Dataset]
    statuses: list[DatasetStatus]
    retrieved_at: str


def obj(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def rows(value: Any) -> list[dict[str, Any]]:
    if not isinstance(value, list):
        return []
    return [item for item in value if isinstance(item, dict)]


def catalog_rows(value: Any) -> list[dict[str, Any]]:
    if not isinstance(value, list) or (value and not any(isinstance(item, dict) for item in value)):
        raise ValueError("Expected catalog records")
    return rows(value)


def strings(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [item[:200] for item in value[:50] if isinstance(item, str) and item.strip()]


def size(value: Any) -> int | None:
    return value if type(value) is int and value >= 0 else None


def public_url(value: Any) -> str | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = urlsplit(value)
        if parsed.scheme in ("https", "http") and parsed.hostname and not parsed.username and not parsed.password:
            return value
    except ValueError:
        pass
    return None


def record(repository: Repository, identifier: Any, name: Any, url: Any, **fields: Any) -> Dataset | None:
    actual_name = strip_markup(name) if isinstance(name, str) else None
    actual_url = public_url(url)
    if not identifier or not actual_name or not actual_url:
        return None
    description = fields.get("description")
    documented_fields = {}
    if isinstance(description, str):
        lines = re.split(r"\r?\n|<br\s*/?>|</(?:p|li|div|h[1-6])\s*>", description[:12000], flags=re.I)
        for line in lines:
            cleaned = strip_markup(line)
            if not cleaned:
                continue
            for field, label in DOCUMENTED_FIELDS.items():
                match = re.fullmatch(rf"(?:{label})\s*:\s*(.{{1,400}})", cleaned, flags=re.I)
                if match:
                    documented_fields.setdefault(field, match.group(1))
    for key in ("description", "license", "restrictions", "citation", "published_at", "updated_at"):
        raw = fields.get(key)
        fields[key] = (strip_markup(raw) or "")[:4000] or None if isinstance(raw, str) else None
    raw_doi = fields.get("doi")
    fields["doi"] = normalize_doi(raw_doi) if isinstance(raw_doi, str) else None
    family = fields.get("version_family")
    fields["version_family"] = normalize_doi(family) if isinstance(family, str) else None
    restriction = (fields.get("restrictions") or "").casefold()
    fields["access_status"] = {
        "open": "open", "open access": "open",
        "gated": "registration_required", "restricted": "restricted", "closed": "restricted",
        "embargoed": "embargoed",
    }.get(restriction, "unknown")
    files = fields.get("download_urls", [])
    fields["download_urls"] = list(dict.fromkeys(link for file in files if (link := public_url(file))))[:6]
    return Dataset(id=f"{repository}:{identifier}", repository=repository, name=actual_name[:500],
                   source_url=actual_url, documented_fields=documented_fields, **fields)


def zenodo(item: dict[str, Any]) -> Dataset | None:
    meta, links = obj(item.get("metadata")), obj(item.get("links"))
    files = rows(item.get("files"))
    sizes = [size(file.get("size")) for file in files]
    size_bytes = sum(value for value in sizes if value is not None) if files and None not in sizes else None
    formats = sorted({PurePosixPath(name).suffix.lstrip(".").lower()
                      for file in files if isinstance(name := file.get("key"), str) and PurePosixPath(name).suffix})
    identifier = item.get("id")
    landing_url = links.get("html") or links.get("self_html")
    if not landing_url and str(identifier).isdigit():
        landing_url = f"https://zenodo.org/records/{identifier}"
    file_links = [obj(file.get("links")).get("content") or obj(file.get("links")).get("download") for file in files]
    return record("Zenodo", identifier, meta.get("title"), landing_url,
                  description=meta.get("description"), license=obj(meta.get("license")).get("id"),
                  creators=strings([entry.get("name") for entry in rows(meta.get("creators"))]),
                  published_at=meta.get("publication_date"), updated_at=item.get("updated"),
                  restrictions=meta.get("access_right"), doi=meta.get("doi"),
                  version_family=item.get("conceptdoi"), size_bytes=size_bytes,
                  formats=formats, subjects=strings(meta.get("keywords")),
                  download_urls=file_links if meta.get("access_right") == "open" else [])


def figshare(item: dict[str, Any]) -> Dataset | None:
    if item.get("defined_type_name") != "dataset" and item.get("defined_type") != 3:
        return None
    files = [file for file in rows(item.get("files")) if file.get("is_link_only") is not True]
    sizes = [size(file.get("size")) for file in files]
    formats = sorted({PurePosixPath(name).suffix.lstrip(".").lower()
                      for file in files if isinstance(name := file.get("name"), str) and PurePosixPath(name).suffix})
    links = [url for file in files if (url := public_url(file.get("download_url")))]
    restrictions = None
    if item.get("is_confidential") is True or item.get("is_public") is False:
        restrictions = "Restricted"
    elif item.get("is_embargoed") is True:
        restrictions = "Embargoed"
    elif links and item.get("is_public") is True and item.get("is_metadata_record") is not True:
        restrictions = "Open"
    return record("Figshare", item.get("id"), item.get("title"), item.get("url_public_html"),
                  description=item.get("description"), license=obj(item.get("license")).get("name"),
                  creators=strings([entry.get("full_name") for entry in rows(item.get("authors"))]),
                  published_at=item.get("published_date"), updated_at=item.get("modified_date"), doi=item.get("doi"),
                  subjects=strings(item.get("tags")), citation=item.get("citation"), restrictions=restrictions,
                  formats=formats, size_bytes=sum(sizes) if sizes and None not in sizes else None,
                  download_urls=links if restrictions == "Open" else [])


def dataverse(item: dict[str, Any]) -> Dataset | None:
    return record("Harvard Dataverse", item.get("global_id"), item.get("name"), item.get("url"),
                  description=item.get("description"), creators=strings(item.get("authors")),
                  published_at=item.get("published_at"), updated_at=item.get("updated_at"),
                  subjects=strings(item.get("subjects")), doi=item.get("global_id"), citation=item.get("citation"))


def hugging_face(item: dict[str, Any]) -> Dataset | None:
    identifier = item.get("id")
    if not isinstance(identifier, str) or not HUB_ID.fullmatch(identifier):
        return None
    tags = strings(item.get("tags"))
    licenses = [tag.removeprefix("license:") for tag in tags if tag.startswith("license:")]
    author = item.get("author")
    gated = item.get("gated")
    restriction = "Gated" if gated in (True, "auto", "manual") else None
    if gated is False:
        restriction = "Repository reports no gate"
    return record("Hugging Face", identifier, identifier, f"https://huggingface.co/datasets/{quote(identifier)}",
                  description=item.get("description"), license=", ".join(licenses),
                  creators=[author] if isinstance(author, str) else [], restrictions=restriction,
                  updated_at=item.get("lastModified"), published_at=item.get("createdAt"), subjects=tags)


def kaggle(item: dict[str, Any]) -> Dataset | None:
    identifier = item.get("ref")
    if not isinstance(identifier, str) or not KAGGLE_ID.fullmatch(identifier):
        return None
    creator = item.get("creatorName") or item.get("ownerName")
    return record("Kaggle", identifier, item.get("title"), f"https://www.kaggle.com/datasets/{quote(identifier)}",
                  description=item.get("subtitle"), license=item.get("licenseName"),
                  size_bytes=size(item.get("totalBytes")), updated_at=item.get("lastUpdated"),
                  creators=[creator] if isinstance(creator, str) else [])


def datacite(item: dict[str, Any]) -> Dataset | None:
    meta = obj(item.get("attributes"))
    kind = obj(meta.get("types")).get("resourceTypeGeneral")
    doi = normalize_doi(str(meta.get("doi") or ""))
    if kind != "Dataset" or not doi:
        return None
    titles = strings([entry.get("title") for entry in rows(meta.get("titles"))])
    descriptions = strings([entry.get("description") for entry in rows(meta.get("descriptions"))])
    for entry in rows(meta.get("descriptions")):
        if entry.get("descriptionType") == "Abstract" and isinstance(entry.get("description"), str):
            descriptions.insert(0, entry["description"])
            break
    rights = rows(meta.get("rightsList"))
    rights_ids = strings([entry.get("rightsIdentifier") for entry in rights])
    licenses = [identifier for identifier in rights_ids
                if not re.search(r"open.?access|closed.?access|restricted|embargo", identifier, re.I)]
    access = strings([entry.get("rights") for entry in rights
                      if re.search(r"access|restricted|embargo", str(entry.get("rights") or ""), re.I)])
    for item_rights in rights:
        label = item_rights.get("rights")
        uri = str(item_rights.get("rightsUri") or "")
        if isinstance(label, str) and (uri.startswith(("https://creativecommons.org/", "http://creativecommons.org/",
                                                      "https://spdx.org/licenses/"))
                                       or label.lower().startswith("creative commons")):
            licenses.append(label)
    publisher = meta.get("publisher")
    if isinstance(publisher, dict):
        publisher = publisher.get("name")
    version_parents = {
        normalize_doi(entry["relatedIdentifier"]) for entry in rows(meta.get("relatedIdentifiers"))
        if entry.get("relationType") == "IsVersionOf" and entry.get("relatedIdentifierType") == "DOI"
        and isinstance(entry.get("relatedIdentifier"), str)
    } - {None}
    return record(
        "DataCite", doi, titles[0] if titles else None,
        meta.get("url") or f"https://doi.org/{quote(doi, safe='/')}", doi=doi,
        version_family=next(iter(version_parents)) if len(version_parents) == 1 else None,
        description=descriptions[0] if descriptions else None,
        license=licenses[0] if licenses else None, restrictions=access[0] if access else None,
        publisher=clean_text(publisher)[:150] if isinstance(publisher, str) and clean_text(publisher) else None,
        creators=strings([entry.get("name") for entry in rows(meta.get("creators"))]),
        subjects=strings([entry.get("subject") for entry in rows(meta.get("subjects"))]),
        formats=strings(meta.get("formats")),
        published_at=str(meta.get("publicationYear")) if meta.get("publicationYear") else None,
        updated_at=meta.get("updated"),
    )


def catalog_failure(error: Exception) -> ProviderError:
    if isinstance(error, ProviderError):
        return error
    if isinstance(error, TimeoutError):
        return ProviderError("timeout", "Repository did not respond before the search deadline.")
    return ProviderError("invalid_response", "Repository returned an unreadable response.")


class DatasetCatalog:
    def __init__(self, settings: Settings, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self.settings = settings
        self.semaphore = asyncio.Semaphore(settings.search_concurrency)
        self.repositories = (
            ("Zenodo", zenodo), ("Figshare", figshare), ("Harvard Dataverse", dataverse),
            ("Hugging Face", hugging_face), ("DataCite", datacite), ("Kaggle", kaggle),
        )
        self.clients = {
            name: ProviderHttpClient(name, settings, transport=transport,
                                     min_interval_seconds={"Zenodo": 2.1, "Figshare": 1.05}.get(name, 0.0))
            for name, _ in self.repositories
        }

    async def aclose(self) -> None:
        await asyncio.gather(*(client.aclose() for client in self.clients.values()))

    async def figshare_details(self, article_id: int) -> Dataset | None:
        def matches_request(payload: Any) -> bool:
            return isinstance(payload, dict) and payload.get("id") == article_id and isinstance(payload.get("title"), str)

        async with asyncio.timeout(self.settings.search_deadline_seconds):
            async with self.semaphore:
                payload = await self.clients["Figshare"].get_json(
                    f"https://api.figshare.com/v2/articles/{article_id}", cache_json_if=matches_request,
                )
        if not matches_request(payload):
            raise ProviderError("invalid_response", "Figshare returned an unreadable dataset record.")
        return figshare(payload)

    async def fetch(self, repository: Repository, query: str, page: int) -> list[dict[str, Any]]:
        client = self.clients[repository]
        if repository == "Zenodo":
            body = await client.get_json("https://zenodo.org/api/records", params={
                "q": f'{query} AND resource_type.type:dataset', "size": PAGE_SIZE, "page": page,
            })
            return catalog_rows(obj(obj(body).get("hits")).get("hits"))
        if repository == "Figshare":
            response = await client.request(
                "POST", "https://api.figshare.com/v2/articles/search",
                json={"search_for": query, "page_size": PAGE_SIZE, "page": page, "item_type": 3},
                cacheable_read=True,
            )
            return catalog_rows(response.json())
        if repository == "Harvard Dataverse":
            body = await client.get_json("https://dataverse.harvard.edu/api/search", params={
                "q": query, "type": "dataset", "per_page": PAGE_SIZE, "start": (page - 1) * PAGE_SIZE,
                "show_relevance": "true",
            })
            return catalog_rows(obj(obj(body).get("data")).get("items"))
        if repository == "Hugging Face":
            body = await client.get_json("https://huggingface.co/api/datasets", params={
                "search": query, "limit": page * PAGE_SIZE, "full": "true",
            })
            return catalog_rows(body)[(page - 1) * PAGE_SIZE:page * PAGE_SIZE]
        if repository == "DataCite":
            body = await client.get_json("https://api.datacite.org/dois", params={
                "query": f"({query}) AND types.resourceTypeGeneral:Dataset",
                "page[size]": PAGE_SIZE, "page[number]": page,
            })
            return catalog_rows(obj(body).get("data"))
        body = await client.get_json("https://www.kaggle.com/api/v1/datasets/list", params={
            "search": query, "page": page, "pageSize": PAGE_SIZE,
        }, headers={"Authorization": f"Bearer {self.settings.kaggle_api_token}"})
        return catalog_rows(body)

    async def search(self, request: DatasetSearch) -> DatasetResults:
        # Limit upstream query syntax and discard lengthy pasted passages.
        query = " ".join(re.findall(r"[^\W_]+", request.topic))
        terms = sorted({term.casefold() for term in [*query.split(), *request.terms]
                        if 2 < len(term) <= 60 and term.casefold() not in {
                            "and", "the", "for", "with", "this", "that", "from", "using",
                        }})
        if not query:
            return DatasetResults(query="", page=request.page, datasets=[], statuses=[], retrieved_at=utc_now_iso())
        plan = expand_query(ResearchInput(topic=request.topic))
        topic_terms = [concept.term for concept in plan.concepts if concept.source == "topic"]
        synonyms = dict(plan.synonyms)
        normalized_query = f" {normalize_for_match(query)} "
        uses_dataset_phrases = False
        for phrase, aliases in DATASET_PHRASES:
            if f" {phrase} " not in normalized_query:
                continue
            uses_dataset_phrases = True
            words = set(phrase.split())
            family = set(aliases) | {phrase}
            topic_terms = [term for term in topic_terms if term not in family and not set(term.split()) <= words]
            topic_terms.append(phrase)
            synonyms[phrase] = list(dict.fromkeys([*aliases, *synonyms.get(phrase, [])]))
        subject_terms = [term for term in topic_terms if term not in {
            "prediction", "predictions", "predicting", "evaluation", "evaluating", "benchmarking",
            "assessment", "modeling", "modelling", "forecasting", "optimization",
            "method", "methods", "approach", "approaches",
            "near", "dataset", "datasets", "data",
        }] or topic_terms
        compact_focus = next((variant.text for variant in plan.queries if variant.source == "focused_topic"), "")
        hub_query = next((term for term in subject_terms if " " in term), None) or " ".join(subject_terms[:2]) or query
        compact_query = " ".join(subject_terms)
        intent_terms = list(dict.fromkeys(
            " ".join(re.findall(r"[^\W_]+", term[:60])).casefold()
            for term in request.terms
        ))
        intent_terms = [
            term for term in intent_terms if len(term) > 2 and term not in compact_query.casefold().split()
            and term not in {"which", "where", "whether", "results", "research", "study", "studies", "compare", "dataset", "data"}
        ][:3]
        intent_query = " ".join([compact_query or query, *intent_terms]) if intent_terms else ""
        synonym_query = " ".join(next(iter(synonyms.get(term, [])), term) for term in subject_terms)
        exact_facet_query = " AND ".join(
            "(" + " OR ".join(f'"{variant}"' for variant in [term, *synonyms.get(term, [])][:4]) + ")"
            for term in subject_terms
        )
        minimum_related_facets = max(1, min(2, len(subject_terms)))

        def assess(dataset: Dataset) -> tuple[int, int, int, int, int]:
            title = normalize_for_match(dataset.name)
            summary = normalize_for_match(dataset.description)
            tags = normalize_for_match(" ".join(dataset.subjects))
            documentation = f" {summary} {normalize_for_match(' '.join(dataset.documented_fields.values()))} "
            title_count = 0
            named_phrase = False
            named_subject = False
            actual_matches = []
            benchmark_text = " ".join(filter(None, [dataset.name, dataset.description, " ".join(dataset.subjects)]))
            for term in subject_terms:
                variants = [normalize_for_match(variant) for variant in [term, *synonyms.get(term, [])]]
                variants = [candidate for variant in variants for candidate in (
                    variant, variant + "s" if not variant.endswith("s") else variant.rstrip("s"),
                ) if candidate]
                documented = any(f" {variant} " in documentation for variant in variants)
                if documented:
                    dataset.documented_topic_terms.append(term)
                if any(f" {variant} " in f" {title} " for variant in variants):
                    title_count += 1
                    named_phrase = named_phrase or " " in term
                    actual_matches.append(term)
                elif any(f" {variant} " in f" {tags} " for variant in variants):
                    named_subject = True
                    actual_matches.append(term)
                elif documented:
                    actual_matches.append(term)
                elif term == "small language model" and all(pattern.search(benchmark_text) for pattern in (
                    LIGHTWEIGHT_BENCHMARK, LANGUAGE_MODEL, SMALL_MODEL_SIZE,
                )):
                    actual_matches.append(term)
            # A topic mentioned only in the description may be background or a cited resource.
            # Missing subject facets stay visible only when broader results are requested.
            dataset.topic_match = bool(subject_terms) and (title_count > 0 or named_subject) and (
                len(actual_matches) == len(subject_terms)
            )
            dataset.missing_topic_terms = sorted(set(subject_terms) - set(actual_matches))
            all_text = f" {title} {summary} {tags} "
            dataset.matched_terms = sorted(set(actual_matches) | {
                term for term in terms if normalize_for_match(term) and f" {normalize_for_match(term)} " in all_text
            })
            focus = sum(1 for term in request.terms
                        if (normalized := normalize_for_match(term)) and f" {normalized} " in all_text)
            practical = int(dataset.access_status == "open") + min(len(dataset.documented_fields), 3)
            return (int(dataset.topic_match), len(actual_matches),
                    len(dataset.documented_topic_terms) * 3 + title_count + min(focus, 4), practical, int(named_phrase))

        def related(rank: tuple[int, int, int, int, int]) -> bool:
            return rank[1] >= minimum_related_facets or bool(rank[4])

        async def run(repository, normalize):
            client = self.clients[repository]
            client.reset_stats()
            start = time.monotonic()
            attempted: list[str] = []

            def outcome(status: DatasetRunStatus, message: str, *, count: int = 0, has_more: bool = False,
                        error: ProviderError | None = None) -> DatasetStatus:
                return DatasetStatus(
                    repository=repository, status=status, message=message, count=count, has_more=has_more,
                    error_code=error.code if error else None, retry_after_seconds=error.retry_after if error else None,
                    queries_executed=attempted, request_count=client.stats.request_count, attempts=client.stats.attempts,
                    duration_ms=round((time.monotonic() - start) * 1000, 2), finished_at=utc_now_iso(),
                )

            if repository == "Kaggle" and not self.settings.kaggle_api_token:
                return [], outcome("not_configured", "Set KAGGLE_API_TOKEN on the backend.")
            try:
                primary = hub_query if repository == "Hugging Face" else intent_query or compact_query or query
                async with asyncio.timeout(self.settings.search_deadline_seconds):
                    async with self.semaphore:
                        attempted.append(primary)
                        raw = await self.fetch(repository, primary, request.page)
                datasets = [dataset for item in raw if (dataset := normalize(item)) is not None]
                ranked = [(rank, dataset) for dataset in datasets if related(rank := assess(dataset))]
                alternatives = (compact_query, compact_focus, synonym_query, query)
                if repository == "Hugging Face":
                    alternatives = (next(iter(synonyms.get(hub_query, [])), ""), compact_query, synonym_query)
                elif not intent_query and uses_dataset_phrases and repository in ("DataCite", "Zenodo"):
                    alternatives = (exact_facet_query, *alternatives)
                alternative = next((value for value in alternatives if value and value.casefold() != primary.casefold()), "")
                remaining = self.settings.search_deadline_seconds - (time.monotonic() - start)
                if request.page == 1 and alternative and remaining > 0 and not any(rank[0] for rank, _ in ranked):
                    try:
                        async with asyncio.timeout(min(8, remaining)):
                            async with self.semaphore:
                                attempted.append(alternative)
                                supplemental = await self.fetch(repository, alternative, 1)
                        for item in supplemental:
                            if (dataset := normalize(item)) is not None:
                                rank = assess(dataset)
                                if related(rank):
                                    ranked.append((rank, dataset))
                    except (ProviderError, TimeoutError, TypeError, ValueError) as failure:
                        error = catalog_failure(failure)
                        return ranked, outcome("partial", "Primary response retained. " + error.message,
                                               count=len(ranked), has_more=len(raw) >= PAGE_SIZE, error=error)
                return ranked, outcome("ok", "Repository responded.", count=len(ranked), has_more=len(raw) >= PAGE_SIZE)
            except ProviderError as error:
                status = error.code if error.code in ("timeout", "rate_limited") else "error"
                return [], outcome(status, error.message, error=error)
            except (TimeoutError, TypeError, ValueError) as failure:
                error = catalog_failure(failure)
                status = "timeout" if error.code == "timeout" else "error"
                return [], outcome(status, error.message, error=error)

        results = await asyncio.gather(*(run(repository, normalize) for repository, normalize in self.repositories))
        best: dict[str, tuple[tuple[int, int, int, int, int], Dataset]] = {}
        for datasets, _ in results:
            for ranking, dataset in datasets:
                identity = dataset.version_family or dataset.doi or dataset.id
                mendeley = re.fullmatch(r"(10\.17632/[a-z0-9]+)(?:\.\d+)?", dataset.doi or "")
                if mendeley and not dataset.version_family:
                    identity = f"{mendeley[1]}:{normalize_for_match(dataset.name)}"
                existing = best.get(identity)
                if existing is None or ranking > existing[0] or (
                    ranking == existing[0] and (dataset.updated_at or "") > (existing[1].updated_at or "")
                ):
                    best[identity] = (ranking, dataset)
        ranked = [dataset for _, dataset in sorted(best.values(), key=lambda item: (
            *(-value for value in item[0]), item[1].name.casefold(), item[1].id
        ))]
        return DatasetResults(query=query, page=request.page, datasets=ranked,
                              statuses=[status for _, status in results], retrieved_at=utc_now_iso())
