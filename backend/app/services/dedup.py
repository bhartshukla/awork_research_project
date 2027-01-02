from __future__ import annotations

import difflib
import hashlib
import re
import unicodedata
from dataclasses import dataclass, field

from app.schemas.literature import (
    CORPUS_VERSION,
    AccessInfo,
    Author,
    DedupInfo,
    DedupSummary,
    MetadataConflict,
    MetadataConflictValue,
    OpenAccessClaim,
    Paper,
    PaperMetrics,
    ProcessingInfo,
    ProviderId,
    ProviderRecord,
    QueryPlan,
    RetrievalQueryHit,
    utc_now_iso,
)
from app.services.normalization import clean_text, normalize_arxiv_id, normalize_doi
from app.services.paper_relationships import attach_paper_relationships
from app.services.relevance import score_relevance

PROVIDER_PRIORITY: dict[str, int] = {
    "openalex": 0,
    "crossref": 1,
    "semantic_scholar": 2,
    "arxiv": 3,
    "pubmed": 4,
    "europe_pmc": 5,
    "unpaywall": 6,
}

_CONFLICT_FIELDS = ("title", "year", "venue", "doi", "publication_type")
_MAX_SNAPSHOT_ABSTRACT = 1200


@dataclass(frozen=True)
class MatchDecision:
    method: str
    confidence: str  # "high" | "medium"
    identifiers: tuple[str, ...] = ()


@dataclass
class Cluster:
    records: list[ProviderRecord] = field(default_factory=list)
    query_hits: list[RetrievalQueryHit] = field(default_factory=list)
    methods: list[str] = field(default_factory=list)
    confidences: list[str] = field(default_factory=list)
    identifiers: list[str] = field(default_factory=list)
    record_count: int = 0


def normalize_title(value: str | None) -> str:
    if not value:
        return ""
    decomposed = unicodedata.normalize("NFKD", value)
    ascii_text = "".join(
        character for character in decomposed if not unicodedata.combining(character)
    )
    lowered = ascii_text.lower()
    cleaned = re.sub(r"[^\w]+|_", " ", lowered)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if cleaned.startswith("the "):
        cleaned = cleaned[4:]
    return cleaned


def _last_names(record: ProviderRecord) -> set[str]:
    names: list[str] = []
    if record.author_details:
        names.extend(author.name for author in record.author_details)
    names.extend(record.authors)
    last_names: set[str] = set()
    for name in names:
        cleaned = clean_text(name)
        if not cleaned:
            continue
        if "," in cleaned:
            last = cleaned.split(",", 1)[0].strip().lower()
        else:
            last = cleaned.split()[-1].lower()
        last = re.sub(r"[^a-z\-]", "", last)
        if last:
            last_names.add(last)
    return last_names


def _title_similarity(left: str, right: str) -> float:
    if not left or not right:
        return 0.0
    if left == right:
        return 1.0
    return difflib.SequenceMatcher(None, left, right).ratio()


def _identifiers(record: ProviderRecord) -> dict[str, str]:
    return {field: value.casefold().strip() for field, value in (
        ("doi", normalize_doi(record.doi)), ("pmid", record.pmid), ("pmcid", record.pmcid),
        ("arxiv_id", normalize_arxiv_id(record.arxiv_id)),
    ) if value and value.strip()}


def _conflicts(left: ProviderRecord, right: ProviderRecord) -> bool:
    first, second = _identifiers(left), _identifiers(right)
    if any(value != second[key] for key, value in first.items() if key in second):
        return True
    if first.get("doi") and first["doi"] == second.get("doi"):
        return False
    published_types = {"journal-article", "journal article", "proceedings-article"}
    return any(
        preprint.is_preprint and not published.is_preprint
        and (published.publication_type or "").casefold() in published_types
        for preprint, published in ((left, right), (right, left))
    )


def match_records(left: ProviderRecord, right: ProviderRecord) -> MatchDecision | None:
    """Return a safe merge decision for two provider records, or None.

    Strong identifiers are authoritative. If both records carry different values
    for the same strong identifier, they are never merged. Title-based matching
    requires normalized title similarity plus compatible years and author
    overlap, and never overrides a DOI/identifier disagreement.
    """

    if _conflicts(left, right):
        return None
    right_identifiers = _identifiers(right)
    for field, value in _identifiers(left).items():
        if right_identifiers.get(field) == value:
            return MatchDecision(f"exact_{field}", "high", (field,))
    if (
        left.openalex_id
        and right.openalex_id
        and left.openalex_id == right.openalex_id
    ):
        return MatchDecision("exact_openalex_id", "high", ("openalex_id",))
    if (
        left.semantic_scholar_id
        and right.semantic_scholar_id
        and left.semantic_scholar_id == right.semantic_scholar_id
    ):
        return MatchDecision(
            "exact_semantic_scholar_id", "high", ("semantic_scholar_id",)
        )
    if (
        left.provider == right.provider
        and left.provider_id
        and right.provider_id
        and left.provider_id == right.provider_id
    ):
        return MatchDecision("exact_provider_id", "high", ("provider_id",))

    left_title = normalize_title(left.title)
    right_title = normalize_title(right.title)
    similarity = _title_similarity(left_title, right_title)
    if similarity < 0.97 or min(len(left_title), len(right_title)) < 20:
        return None

    left_year = left.year
    right_year = right.year
    if left_year is not None and right_year is not None:
        year_ok = abs(left_year - right_year) <= 1
        both_years = True
    else:
        year_ok = True
        both_years = False
    if not year_ok:
        return None

    left_authors = _last_names(left)
    right_authors = _last_names(right)
    author_overlap = len(left_authors & right_authors)
    if author_overlap < 1 or (similarity < 1 and (not both_years or author_overlap < 2)):
        return None
    if left.is_preprint != right.is_preprint:
        return None
    method = "title_year_author" if both_years else "title_author"
    return MatchDecision(method, "medium", ("title", "author"))


def _priority(record: ProviderRecord) -> int:
    return PROVIDER_PRIORITY.get(record.provider, 99)


def _sorted_records(records: list[ProviderRecord]) -> list[ProviderRecord]:
    return sorted(records, key=lambda record: _priority(record))


def _pick_text(records: list[ProviderRecord], attr: str) -> str | None:
    for record in records:
        value = getattr(record, attr)
        if isinstance(value, str) and value.strip():
            return value.strip()
    return None


def _pick_year(records: list[ProviderRecord]) -> int | None:
    for record in records:
        if record.year is not None:
            return record.year
    return None


def _merge_authors(records: list[ProviderRecord]) -> list[Author]:
    for record in records:
        if record.author_details:
            return [
                Author(
                    name=author.name,
                    orcid=author.orcid,
                    affiliations=list(author.affiliations),
                )
                for author in record.author_details
            ]
    for record in records:
        if record.authors:
            return [Author(name=name) for name in record.authors]
    return []


def _merge_unique_text(records: list[ProviderRecord], attr: str, limit: int) -> list[str]:
    merged: list[str] = []
    seen: set[str] = set()
    for record in records:
        values = getattr(record, attr) or []
        for value in values:
            cleaned = clean_text(value)
            if not cleaned:
                continue
            key = cleaned.lower()
            if key in seen:
                continue
            seen.add(key)
            merged.append(cleaned)
            if len(merged) >= limit:
                return merged
    return merged


def _longest_abstract(records: list[ProviderRecord]) -> str | None:
    best: str | None = None
    for record in records:
        if record.abstract and (best is None or len(record.abstract) > len(best)):
            best = record.abstract
    return best


def _snapshot(record: ProviderRecord) -> ProviderRecord:
    if record.abstract and len(record.abstract) > _MAX_SNAPSHOT_ABSTRACT:
        return record.model_copy(
            update={"abstract": record.abstract[:_MAX_SNAPSHOT_ABSTRACT].rstrip() + "…"}
        )
    return record


def _conflict_value(field_name: str, record: ProviderRecord) -> str | None:
    if field_name == "title":
        return clean_text(record.title)
    if field_name == "year":
        return str(record.year) if record.year is not None else None
    if field_name == "venue":
        return clean_text(record.venue)
    if field_name == "doi":
        return normalize_doi(record.doi)
    if field_name == "publication_type":
        return clean_text(record.publication_type)
    return None


def _conflict_key(field_name: str, value: str) -> str:
    if field_name == "title":
        return normalize_title(value)
    if field_name == "doi":
        return normalize_doi(value) or value.lower()
    return re.sub(r"\s+", " ", value).strip().lower()


def _metadata_conflicts(records: list[ProviderRecord]) -> list[MetadataConflict]:
    conflicts: list[MetadataConflict] = []
    for field_name in _CONFLICT_FIELDS:
        values: list[MetadataConflictValue] = []
        distinct_keys: set[str] = set()
        seen_pairs: set[tuple[str, str]] = set()
        for record in records:
            value = _conflict_value(field_name, record)
            if not value:
                continue
            key = _conflict_key(field_name, value)
            pair = (record.provider, key)
            if pair in seen_pairs:
                continue
            seen_pairs.add(pair)
            distinct_keys.add(key)
            values.append(MetadataConflictValue(provider=record.provider, value=value))
        if len(distinct_keys) > 1:
            conflicts.append(
                MetadataConflict(field=field_name, values=values[:12])
            )
    return conflicts


def _access_info(
    records: list[ProviderRecord], abstract: str | None
) -> tuple[AccessInfo, list[MetadataConflict]]:
    records = _sorted_records(records)
    claims: list[OpenAccessClaim] = []
    seen_claims: set[tuple[str, str, str]] = set()
    for record in records:
        if record.open_access_status not in {"open_access", "closed"}:
            continue
        evidence = record.open_access_evidence or (
            f"{record.provider} reports {record.open_access_status}"
        )
        key = (record.provider, record.open_access_status, evidence)
        if key in seen_claims:
            continue
        seen_claims.add(key)
        claims.append(
            OpenAccessClaim(
                provider=record.provider,
                status=record.open_access_status,
                evidence=evidence,
                url=record.pdf_url or record.landing_page_url,
                license=record.license,
            )
        )

    statuses = {claim.status for claim in claims}
    if "open_access" in statuses:
        open_access_status = "open_access"
        verified_open_access: bool | None = True
    elif "closed" in statuses:
        open_access_status = "closed"
        verified_open_access = False
    else:
        open_access_status = "unknown"
        verified_open_access = None

    doi = _pick_text(records, "doi")
    record_url = _pick_text(records, "record_url")
    landing_page_url = (
        _pick_text(records, "landing_page_url")
        or (f"https://doi.org/{doi}" if doi else None)
        or record_url
    )
    pdf_url = _pick_text(records, "pdf_url")
    license_value = _pick_text(records, "license") or next(
        (claim.license for claim in claims if claim.license), None
    )
    abstract_available = bool(abstract)
    access = AccessInfo(
        record_exists=True,
        abstract_available=abstract_available,
        landing_page_url=landing_page_url,
        pdf_url=pdf_url,
        verified_open_access=verified_open_access,
        open_access_status=open_access_status,
        open_access_claims=claims,
        license=license_value,
        full_text_retrieved=False,
        access_level="abstract" if abstract_available else "metadata",
    )
    return access, []


def _canonical_key(paper_fields: dict[str, object], records: list[ProviderRecord]) -> str:
    for prefix, field_name in (
        ("doi", "doi"),
        ("arxiv", "arxiv_id"),
        ("pmid", "pmid"),
        ("pmcid", "pmcid"),
        ("openalex", "openalex_id"),
        ("s2", "semantic_scholar_id"),
    ):
        value = paper_fields.get(field_name)
        if isinstance(value, str) and value:
            return f"{prefix}:{value.lower()}"
    title = normalize_title(str(paper_fields.get("title") or ""))
    year = paper_fields.get("year")
    providers = sorted((record.provider, record.provider_id or record.record_url or "") for record in records)
    names = sorted({name for record in records for name in _last_names(record)})
    return f"title:{title}|{year or ''}|{names}|{providers}"


def _paper_id(canonical_key: str) -> str:
    digest = hashlib.sha256(canonical_key.encode("utf-8")).hexdigest()[:16]
    return f"paper_{digest}"


def _build_paper(cluster: Cluster, plan: QueryPlan) -> Paper:
    records = _sorted_records(cluster.records)
    title = _pick_text(records, "title") or "Untitled record"
    authors = _merge_authors(records)
    year = _pick_year(records)
    publication_date = _pick_text(records, "publication_date")
    venue = _pick_text(records, "venue")
    publisher = _pick_text(records, "publisher")
    publication_type = _pick_text(records, "publication_type")
    volume = _pick_text(records, "volume")
    issue = _pick_text(records, "issue")
    pages = _pick_text(records, "pages")
    doi = normalize_doi(_pick_text(records, "doi"))
    pmid = _pick_text(records, "pmid")
    pmcid = _pick_text(records, "pmcid")
    arxiv_id = _pick_text(records, "arxiv_id")
    openalex_id = _pick_text(records, "openalex_id")
    semantic_scholar_id = _pick_text(records, "semantic_scholar_id")
    abstract = _longest_abstract(records)
    abstract_source = next((record for record in records if abstract and record.abstract == abstract), None)
    keywords = _merge_unique_text(records, "keywords", limit=20)
    concepts = _merge_unique_text(records, "concepts", limit=20)
    is_preprint = any(record.is_preprint for record in records)
    providers: list[ProviderId] = []
    for record in records:
        if record.provider not in providers:
            providers.append(record.provider)
    conflicts = _metadata_conflicts(records)
    access, _ = _access_info(records, abstract)

    cited_values = [
        record.cited_by_count for record in records if record.cited_by_count is not None
    ]
    reference_values = [
        record.reference_count
        for record in records
        if record.reference_count is not None
    ]
    metrics = PaperMetrics(
        cited_by_count=cited_values[0] if cited_values else None,
        reference_count=reference_values[0] if reference_values else None,
    )

    query_hits = list(cluster.query_hits)
    retrieval_queries = [hit.query for hit in query_hits]
    relevance = score_relevance(
        plan,
        title=title,
        abstract=abstract,
        keywords=keywords,
        concepts=concepts,
        venue=venue,
        retrieval_queries=retrieval_queries,
    )

    canonical_fields: dict[str, object] = {
        "title": title,
        "year": year,
        "doi": doi,
        "pmid": pmid,
        "pmcid": pmcid,
        "arxiv_id": arxiv_id,
        "openalex_id": openalex_id,
        "semantic_scholar_id": semantic_scholar_id,
    }
    methods = list(dict.fromkeys(cluster.methods))
    confidence: str | None = None
    if cluster.record_count > 1 or len(records) > 1:
        confidence = "high" if "high" in cluster.confidences else "medium"
    now = utc_now_iso()
    dedup_info = DedupInfo(
        merged=cluster.record_count > 1,
        methods=methods,
        confidence=confidence,  # type: ignore[arg-type]
        merged_provider_count=len(providers),
        merged_record_count=max(1, cluster.record_count),
        identifiers_matched=list(dict.fromkeys(cluster.identifiers)),
    )

    return Paper(
        id=_paper_id(_canonical_key(canonical_fields, records)),
        title=title,
        authors=authors,
        year=year,
        publication_date=publication_date,
        venue=venue,
        publisher=publisher,
        publication_type=publication_type,
        volume=volume,
        issue=issue,
        pages=pages,
        doi=doi,
        pmid=pmid,
        pmcid=pmcid,
        arxiv_id=arxiv_id,
        openalex_id=openalex_id,
        semantic_scholar_id=semantic_scholar_id,
        abstract=abstract,
        keywords=keywords,
        concepts=concepts,
        is_preprint=is_preprint,
        providers=providers,
        provider_records=[record if record is abstract_source else _snapshot(record) for record in records],
        metadata_conflicts=conflicts,
        access=access,
        metrics=metrics,
        relevance=relevance,
        retrieval_queries=query_hits,
        dedup=dedup_info,
        processing=ProcessingInfo(
            normalized_at=now,
            deduplicated_at=now,
            ranked_at=now,
            corpus_version=CORPUS_VERSION,
        ),
    )


def build_papers(
    records: list[ProviderRecord], plan: QueryPlan
) -> tuple[list[Paper], DedupSummary, list[ProviderRecord]]:
    """Deduplicate normalized provider records and assemble ranked papers."""

    valid_records = [
        record
        for record in records
        if isinstance(record.title, str) and record.title.strip()
    ]
    sorted_input = sorted(valid_records, key=lambda record: (
        _priority(record), -len(_identifiers(record)), sorted(_identifiers(record).items()),
        record.provider_id or "", normalize_title(record.title), record.year or 0, sorted(_last_names(record)),
    ))
    clusters: list[Cluster] = []
    by_method: dict[str, int] = {}

    for record in sorted_input:
        best_cluster_index: int | None = None
        best_decision: MatchDecision | None = None
        best_rank = -1
        for index, cluster in enumerate(clusters):
            if any(_conflicts(existing, record) for existing in cluster.records):
                continue
            cluster_decision: MatchDecision | None = None
            matching = 0
            for existing in cluster.records:
                decision = match_records(existing, record)
                if decision is None:
                    continue
                matching += 1
                if cluster_decision is None or (
                    decision.confidence == "high" and cluster_decision.confidence != "high"
                ):
                    cluster_decision = decision
            if cluster_decision is None:
                continue
            if cluster_decision.confidence == "medium" and matching != len(cluster.records):
                continue
            rank = 2 if cluster_decision.confidence == "high" else 1
            if rank > best_rank:
                best_rank = rank
                best_cluster_index = index
                best_decision = cluster_decision
        if best_cluster_index is None or best_decision is None:
            cluster = Cluster()
            cluster.records.append(record)
            cluster.record_count = 1
            if record.query:
                cluster.query_hits.append(
                    RetrievalQueryHit(provider=record.provider, query=record.query)
                )
            clusters.append(cluster)
            continue
        cluster = clusters[best_cluster_index]
        cluster.records.append(record)
        cluster.record_count += 1
        cluster.methods.append(best_decision.method)
        cluster.confidences.append(best_decision.confidence)
        cluster.identifiers.extend(best_decision.identifiers)
        by_method[best_decision.method] = by_method.get(best_decision.method, 0) + 1
        if record.query:
            hit = RetrievalQueryHit(provider=record.provider, query=record.query)
            if all(
                not (existing.provider == hit.provider and existing.query == hit.query)
                for existing in cluster.query_hits
            ):
                cluster.query_hits.append(hit)

    papers = [_build_paper(cluster, plan) for cluster in clusters]
    id_counts: dict[str, int] = {}
    for paper in papers:
        id_counts[paper.id] = id_counts.get(paper.id, 0) + 1
    used_ids = {paper.id for paper in papers if id_counts[paper.id] == 1}
    for paper, cluster in zip(papers, clusters):
        if id_counts[paper.id] == 1:
            continue
        base = _paper_id(f"{paper.id}|{_canonical_key({'title': paper.title, 'year': paper.year}, cluster.records)}"
                         f"|{[sorted(_identifiers(record).items()) for record in cluster.records]}")
        candidate = base
        suffix = 1
        while candidate in used_ids:
            candidate = f"{base}_{suffix}"
            suffix += 1
        paper.id = candidate
        used_ids.add(candidate)
    attach_paper_relationships(papers, [cluster.records for cluster in clusters])
    papers.sort(key=lambda paper: (-paper.relevance.score, normalize_title(paper.title), paper.id))

    by_confidence: dict[str, int] = {}
    for cluster in clusters:
        for confidence in cluster.confidences:
            by_confidence[confidence] = by_confidence.get(confidence, 0) + 1
    summary = DedupSummary(
        input_records=len(valid_records),
        unique_papers=len(papers),
        duplicates_merged=max(0, len(valid_records) - len(papers)),
        conflicts_detected=sum(len(paper.metadata_conflicts) for paper in papers),
        by_method=by_method,
        by_confidence=by_confidence,
    )
    return papers, summary, sorted_input
