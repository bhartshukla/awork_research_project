from __future__ import annotations

import asyncio
import re
import time
import uuid
from typing import Any

from app.core.config import Settings
from app.core.errors import AppError
from app.providers.base import (
    ProviderAdapter,
    ProviderError,
    ProviderRunStats,
    finish_status,
    status_from_error,
)
from app.providers.registry import ProviderRegistry
from app.schemas.literature import (
    CORPUS_VERSION,
    GeneratedQuery,
    LiteratureSearchRequest,
    LiteratureSearchResponse,
    PaperDetailResponse,
    ProviderId,
    ProviderRecord,
    ProviderRunStatus,
    ProviderStatus,
    QueryPlan,
    ResearchCorpus,
    ResearchInput,
    utc_now_iso,
)
from app.services.dedup import PROVIDER_PRIORITY, build_papers
from app.services.normalization import normalize_doi
from app.services.query_expansion import expand_query
from app.services.relevance import score_relevance


def _select_queries_for_adapter(
    plan_queries: list[Any], adapter: ProviderAdapter, settings: Settings
) -> list[str]:
    max_queries = min(adapter.max_queries, settings.queries_per_provider)
    if max_queries <= 0 or not plan_queries:
        return []
    if max_queries == 1:
        return [next((query.text for query in plan_queries if query.source == "topic"), plan_queries[0].text)]
    return [query.text for query in plan_queries[:max_queries]]


def _stats_snapshot(adapter: ProviderAdapter) -> ProviderRunStats:
    try:
        return adapter.request_stats()
    except Exception:
        return ProviderRunStats()


def _status_for_adapter(
    adapter: ProviderAdapter,
    *,
    status: ProviderRunStatus,
    message: str,
    started_at: str,
    started_monotonic: float,
    result_count: int,
    queries_executed: list[str],
    error_code: str | None = None,
) -> ProviderStatus:
    stats = _stats_snapshot(adapter)
    payload = finish_status(
        provider=adapter.provider,
        label=adapter.label,
        role=adapter.role,
        status=status,
        message=message,
        started_at=started_at,
        started_monotonic=started_monotonic,
        request_count=stats.request_count,
        result_count=result_count,
        attempts=stats.attempts,
        queries_executed=queries_executed,
        rate_limited=stats.rate_limited,
        retry_after_seconds=stats.retry_after_seconds,
    )
    return ProviderStatus(**payload, error_code=error_code)


async def _run_search_provider(
    adapter: ProviderAdapter,
    *,
    queries: list[str],
    plan: QueryPlan,
    exact_doi: str | None = None,
    limit: int,
    records_shared: list[ProviderRecord],
    queries_executed_shared: list[str],
    started_at: str,
    started_monotonic: float,
) -> ProviderStatus:
    adapter.reset_stats()
    if not adapter.is_configured():
        message = adapter.configuration_message() or (
            f"{adapter.label} is not configured on the backend."
        )
        return _status_for_adapter(
            adapter,
            status="not_configured",
            message=message,
            started_at=started_at,
            started_monotonic=started_monotonic,
            result_count=0,
            queries_executed=[],
        )
    if exact_doi and "doi_lookup" not in adapter.capabilities:
        return _status_for_adapter(
            adapter, status="skipped", message="This provider does not support exact DOI resolution.",
            started_at=started_at, started_monotonic=started_monotonic, result_count=0,
            queries_executed=[],
        )

    last_error: ProviderError | None = None
    completed = 0
    try:
        for query in queries:
            queries_executed_shared.append(query)
            try:
                if exact_doi:
                    record = await adapter.lookup_doi(exact_doi)
                    if record and normalize_doi(record.doi) == exact_doi:
                        records_shared.append(record)
                else:
                    records_shared.extend(await adapter.search(query, limit=limit))
                completed += 1
            except ProviderError as error:
                last_error = error
                if exact_doi or error.code in {
                    "rate_limited", "timeout", "network_error", "upstream_unavailable",
                    "circuit_open", "provider_cooldown", "authentication_rejected",
                }:
                    break
                # A provider can reject one spelling or syntax while accepting the next query.
                continue
            except Exception:
                last_error = ProviderError(
                    "internal_error",
                    f"{adapter.label} returned an unexpected response that could not be processed.",
                )
                break
        if not exact_doi and adapter.supports_pagination and queries and limit <= 25 and len(records_shared) >= limit and last_error is None:
            evidence = {
                record.doi or record.title
                for record in records_shared if record.abstract and record.title and score_relevance(
                    plan, title=record.title, abstract=record.abstract, keywords=record.keywords,
                    concepts=record.concepts, venue=record.venue, retrieval_queries=[],
                ).topic_match
            }
            if len(evidence) < min(4, max(1, limit // 2)):
                queries_executed_shared.append(f"{queries[0]} (page 2)")
                try:
                    records_shared.extend(await adapter.search(queries[0], limit=limit, page=2))
                except ProviderError as error:
                    last_error = error
    except asyncio.CancelledError:
        raise

    stats = _stats_snapshot(adapter)
    if last_error is not None:
        if records_shared or completed:
            status: ProviderRunStatus = "partial"
            message = (
                f"{last_error.message} Partial results from earlier queries were preserved."
            )
        else:
            status = status_from_error(last_error)
            message = last_error.message
    else:
        override = adapter.overridden_status("ok")
        if override is not None:
            status, override_message = override
            message = override_message or f"Completed for {adapter.label}."
        elif records_shared:
            status = "ok"
            message = f"Retrieved {len(records_shared)} record(s)."
        else:
            status = "ok"
            message = "Completed; no matching records were returned."

    if stats.rate_limited and last_error is None:
        message = f"{message} The provider rate-limited at least one attempt."

    return _status_for_adapter(
        adapter,
        status=status,
        message=message,
        started_at=started_at,
        started_monotonic=started_monotonic,
        result_count=len(records_shared),
        queries_executed=list(queries_executed_shared),
        error_code=last_error.code if last_error else None,
    )


def _timeout_status(
    adapter: ProviderAdapter,
    *,
    records: list[ProviderRecord],
    queries_executed: list[str],
    started_at: str,
    started_monotonic: float,
    stats: ProviderRunStats,
) -> ProviderStatus:
    if records:
        status: ProviderRunStatus = "partial"
        message = (
            "The retrieval deadline was reached before all queries finished; "
            "partial results were preserved."
        )
    else:
        status = "timeout" if not stats.rate_limited else "rate_limited"
        message = (
            "The retrieval deadline was reached before this provider finished."
            if status == "timeout"
            else "The provider rate-limited requests before the retrieval deadline."
        )
    payload = finish_status(
        provider=adapter.provider,
        label=adapter.label,
        role=adapter.role,
        status=status,
        message=message,
        started_at=started_at,
        started_monotonic=started_monotonic,
        request_count=stats.request_count,
        result_count=len(records),
        attempts=stats.attempts,
        queries_executed=queries_executed,
        rate_limited=stats.rate_limited,
        retry_after_seconds=stats.retry_after_seconds,
    )
    return ProviderStatus(**payload, error_code="rate_limited" if status == "rate_limited" else "timeout")


async def _run_unpaywall_enrichment(
    adapter: ProviderAdapter,
    *,
    all_records: list[ProviderRecord],
    settings: Settings,
) -> tuple[list[ProviderRecord], ProviderStatus]:
    started_at = utc_now_iso()
    started_monotonic = time.monotonic()
    adapter.reset_stats()
    if not adapter.is_configured():
        message = adapter.configuration_message() or (
            "Unpaywall is not configured on the backend."
        )
        status = _status_for_adapter(
            adapter,
            status="not_configured",
            message=message,
            started_at=started_at,
            started_monotonic=started_monotonic,
            result_count=0,
            queries_executed=[],
        )
        return [], status
    if settings.unpaywall_max_lookups <= 0:
        status = _status_for_adapter(
            adapter,
            status="skipped",
            message="Unpaywall enrichment is disabled by configuration.",
            started_at=started_at,
            started_monotonic=started_monotonic,
            result_count=0,
            queries_executed=[],
        )
        return [], status

    dois: list[str] = []
    seen_dois: set[str] = set()
    ordered = sorted(all_records, key=lambda record: PROVIDER_PRIORITY.get(record.provider, 99))
    for record in ordered:
        doi = normalize_doi(record.doi)
        if doi and doi not in seen_dois:
            seen_dois.add(doi)
            dois.append(doi)
        if len(dois) >= settings.unpaywall_max_lookups:
            break
    if not dois:
        status = _status_for_adapter(
            adapter,
            status="skipped",
            message="No DOIs were available for Unpaywall enrichment.",
            started_at=started_at,
            started_monotonic=started_monotonic,
            result_count=0,
            queries_executed=[],
        )
        return [], status

    records: list[ProviderRecord] = []
    errors: list[ProviderError] = []
    for doi in dois:
        try:
            record = await adapter.lookup_doi(doi)
            if record is not None:
                records.append(record)
        except ProviderError as error:
            errors.append(error)
            if error.code == "rate_limited":
                break
        except Exception:
            errors.append(
                ProviderError(
                    "internal_error",
                    "Unpaywall returned an unexpected response.",
                )
            )
            break

    if errors and records:
        status_name: ProviderRunStatus = "partial"
        message = (
            f"Verified {len(records)} of {len(dois)} DOI lookup(s); "
            f"{errors[0].message}"
        )
    elif errors and not records:
        status_name = status_from_error(errors[0])
        message = errors[0].message
    elif records:
        status_name = "ok"
        message = f"Open-access metadata added for {len(records)} of {len(dois)} DOI(s)."
    else:
        status_name = "ok"
        message = f"Checked {len(dois)} DOI(s); Unpaywall found no open-access locations."

    status = _status_for_adapter(
        adapter,
        status=status_name,
        message=message,
        started_at=started_at,
        started_monotonic=started_monotonic,
        result_count=len(records),
        queries_executed=[],
    )
    return records, status


async def _wait_for_tasks(
    tasks: list[asyncio.Task[ProviderStatus]],
    *,
    deadline_seconds: float,
    cancel_event: asyncio.Event | None,
) -> tuple[set[asyncio.Task[ProviderStatus]], set[asyncio.Task[ProviderStatus]], bool]:
    """Wait for provider tasks until all finish, the deadline passes or cancel."""

    loop = asyncio.get_running_loop()
    deadline = loop.time() + max(1.0, deadline_seconds)
    pending: set[asyncio.Task[ProviderStatus]] = set(tasks)
    done: set[asyncio.Task[ProviderStatus]] = set()
    cancelled = False
    while pending:
        if cancel_event is not None and cancel_event.is_set():
            cancelled = True
            break
        remaining = deadline - loop.time()
        if remaining <= 0:
            break
        step = min(remaining, 0.2) if cancel_event is not None else remaining
        just_done, pending = await asyncio.wait(
            pending, timeout=step, return_when=asyncio.FIRST_COMPLETED
        )
        done |= just_done
    return done, pending, cancelled


async def run_literature_search(
    *,
    request: LiteratureSearchRequest,
    registry: ProviderRegistry,
    settings: Settings,
    request_id: str,
    cancel_event: asyncio.Event | None = None,
) -> LiteratureSearchResponse:
    research_input = request.normalized_input()
    plan = expand_query(research_input)
    normalized_doi = normalize_doi(research_input.topic)
    exact_doi = normalized_doi if normalized_doi and re.fullmatch(r"10\.\d{4,9}/[^\s]+", normalized_doi) else None
    if exact_doi:
        plan.queries = [GeneratedQuery(
            id="q1", text=exact_doi, source="doi",
            reason="Resolve the supplied DOI directly against providers that support lookup.",
        )]
    elif request.evidence_focus == "gaps":
        # Keep the original topic and concepts for relevance scoring.
        review_terms = "research limitations" if "systematic review" in research_input.topic.casefold() else "systematic review"
        selected_terms = " ".join(re.findall(r"[^\W_]+", request.evidence_terms or "")[:10])
        focused = next((query for query in plan.queries if query.source == "focused_topic"), None)
        base_query = focused or plan.queries[0]
        original = plan.queries[0]
        review = GeneratedQuery(
            id="gap-review", text=f"{base_query.text} {selected_terms or review_terms}",
            source="gap_review", reason=("Check the selected gap against additional studies." if selected_terms
                                         else "Look for reviews that compare evidence and describe unresolved questions."),
        )
        alternatives = [query for query in plan.queries if query != original]
        if focused and not selected_terms and re.search(r"[?¿]|\b(?:among|using|between|across)\b", original.text, re.I):
            plan.queries = [original, focused, review, *[query for query in alternatives if query != focused][:3]]
        else:
            plan.queries = [original, review, *alternatives[:4]]
    limit = min(
        settings.per_provider_limit,
        max(1, request.per_provider_limit or settings.per_provider_limit),
    )

    selected_ids: set[ProviderId] | None = (
        set(request.providers) if request.providers else None
    )
    all_adapters = registry.all()
    search_adapters = [
        adapter
        for adapter in all_adapters
        if adapter.role == "search"
        and (selected_ids is None or adapter.provider in selected_ids)
    ]
    unpaywall = registry.get("unpaywall")
    include_unpaywall = (
        unpaywall is not None
        and unpaywall.role == "doi_enrichment"
        and (selected_ids is None or unpaywall.provider in selected_ids)
    )

    records_by_provider: dict[ProviderId, list[ProviderRecord]] = {
        adapter.provider: [] for adapter in search_adapters
    }
    executed_by_provider: dict[ProviderId, list[str]] = {
        adapter.provider: [] for adapter in search_adapters
    }
    started_at_by_provider: dict[ProviderId, str] = {}
    started_monotonic_by_provider: dict[ProviderId, float] = {}
    stats_by_provider: dict[ProviderId, ProviderRunStats] = {}

    semaphore = asyncio.Semaphore(max(1, settings.search_concurrency))

    async def run_one(adapter: ProviderAdapter) -> ProviderStatus:
        started_at = utc_now_iso()
        started_monotonic = time.monotonic()
        started_at_by_provider[adapter.provider] = started_at
        started_monotonic_by_provider[adapter.provider] = started_monotonic
        queries = _select_queries_for_adapter(plan.queries, adapter, settings)
        async with semaphore:
            try:
                return await _run_search_provider(
                    adapter,
                    queries=queries,
                    plan=plan,
                    exact_doi=exact_doi,
                    limit=limit,
                    records_shared=records_by_provider[adapter.provider],
                    queries_executed_shared=executed_by_provider[adapter.provider],
                    started_at=started_at,
                    started_monotonic=started_monotonic,
                )
            finally:
                stats_by_provider[adapter.provider] = _stats_snapshot(adapter)

    tasks = [asyncio.create_task(run_one(adapter)) for adapter in search_adapters]
    statuses_by_provider: dict[ProviderId, ProviderStatus] = {}
    if tasks:
        done, pending, was_cancelled = await _wait_for_tasks(
            tasks,
            deadline_seconds=settings.search_deadline_seconds,
            cancel_event=cancel_event,
        )
        for task in done:
            try:
                status = task.result()
            except Exception:
                status = None
            if status is not None:
                statuses_by_provider[status.provider] = status
        for task in pending:
            task.cancel()
        if pending:
            await asyncio.gather(*pending, return_exceptions=True)
        for adapter in search_adapters:
            if adapter.provider in statuses_by_provider:
                continue
            started_at = started_at_by_provider.get(adapter.provider, utc_now_iso())
            started_monotonic = started_monotonic_by_provider.get(
                adapter.provider, time.monotonic()
            )
            stats = stats_by_provider.get(adapter.provider, ProviderRunStats())
            if was_cancelled:
                partial_records = records_by_provider[adapter.provider]
                status_payload = finish_status(
                    provider=adapter.provider,
                    label=adapter.label,
                    role=adapter.role,
                    status="partial" if partial_records else "cancelled",
                    message=(
                        "Retrieval was cancelled before this provider finished; "
                        "partial results were preserved."
                        if partial_records
                        else "Retrieval was cancelled before this provider finished."
                    ),
                    started_at=started_at,
                    started_monotonic=started_monotonic,
                    request_count=stats.request_count,
                    result_count=len(partial_records),
                    attempts=stats.attempts,
                    queries_executed=list(executed_by_provider[adapter.provider]),
                    rate_limited=stats.rate_limited,
                    retry_after_seconds=stats.retry_after_seconds,
                )
                statuses_by_provider[adapter.provider] = ProviderStatus(**status_payload, error_code="cancelled")
                continue
            statuses_by_provider[adapter.provider] = _timeout_status(
                adapter,
                records=records_by_provider[adapter.provider],
                queries_executed=executed_by_provider[adapter.provider],
                started_at=started_at,
                started_monotonic=started_monotonic,
                stats=stats,
            )

    for adapter in search_adapters:
        if adapter.provider not in statuses_by_provider:
            # No task ran (for example, no queries); mark skipped without hiding it.
            statuses_by_provider[adapter.provider] = _status_for_adapter(
                adapter,
                status="skipped",
                message="No search queries were available for this provider.",
                started_at=utc_now_iso(),
                started_monotonic=time.monotonic(),
                result_count=0,
                queries_executed=[],
            )

    search_records: list[ProviderRecord] = []
    for adapter in search_adapters:
        search_records.extend(records_by_provider[adapter.provider])

    provider_statuses: list[ProviderStatus] = [
        statuses_by_provider[adapter.provider] for adapter in search_adapters
    ]
    all_records = list(search_records)

    if include_unpaywall and unpaywall is not None:
        enrichment_records, enrichment_status = await _run_unpaywall_enrichment(
            unpaywall,
            all_records=search_records,
            settings=settings,
        )
        all_records.extend(enrichment_records)
        provider_statuses.append(enrichment_status)

    # Preserve registry/provider order in response statuses.
    order = {adapter.provider: index for index, adapter in enumerate(all_adapters)}
    provider_statuses.sort(key=lambda status: order.get(status.provider, 99))

    papers, dedup_summary, _ = build_papers(all_records, plan)
    omitted = max(0, len(papers) - settings.max_results)
    if len(papers) > settings.max_results:
        papers = papers[: settings.max_results]
        visible_ids = {paper.id for paper in papers}
        for paper in papers:
            paper.relationships = [
                link if link.related_paper_id in visible_ids else link.model_copy(update={"related_paper_id": None})
                for link in paper.relationships if link.related_paper_id in visible_ids or link.related_doi
            ]

    failing_statuses = {
        "partial",
        "error",
        "timeout",
        "rate_limited",
        "cancelled",
    }
    partial = any(status.status in failing_statuses for status in provider_statuses)

    warnings: list[str] = []
    if omitted:
        warnings.append(f"The result limit omitted {omitted} unique publications. Deduplication counts cover the retrieved set before this limit.")
    for status in provider_statuses:
        if status.status in failing_statuses:
            warnings.append(f"{status.label}: {status.message}")
        elif status.status == "not_configured":
            warnings.append(f"{status.label}: {status.message}")
    if not papers:
        completed = any(status.role == "search" and status.status in {"ok", "partial"} for status in provider_statuses)
        warnings.append("The responding providers returned no records." if completed else "No search provider completed. Retry to check for records.")

    now = utc_now_iso()
    corpus = ResearchCorpus(
        corpus_version=CORPUS_VERSION,
        corpus_id=f"corpus_{uuid.uuid4().hex[:16]}",
        created_at=now,
        updated_at=now,
        input=research_input,
        query_plan=plan,
        papers=papers,
        provider_statuses=provider_statuses,
        dedup_summary=dedup_summary,
        warnings=warnings,
        partial=partial,
        total_papers=len(papers),
        full_text_retrieved=False,
    )
    registry.record_statuses(provider_statuses)
    return LiteratureSearchResponse(
        request_id=request_id,
        corpus=corpus,
        provider_statuses=provider_statuses,
        query_plan=plan,
        partial=partial,
        warnings=warnings,
        generated_at=now,
    )


async def _gather_lookup_tasks(
    coroutines: list[Any], deadline_seconds: float
) -> list[Any]:
    if not coroutines:
        return []
    tasks = [asyncio.create_task(coroutine) for coroutine in coroutines]
    done, pending = await asyncio.wait(tasks, timeout=max(1.0, deadline_seconds))
    for task in pending:
        task.cancel()
    if pending:
        await asyncio.gather(*pending, return_exceptions=True)
    results: list[Any] = []
    for task in tasks:
        if task in done:
            try:
                results.append(task.result())
            except Exception as error:  # pragma: no cover - defensive
                results.append(error)
        else:
            results.append(asyncio.TimeoutError())
    return results


def _plan_for_resolved_paper(records: list[ProviderRecord]) -> Any:
    ordered = sorted(
        records, key=lambda record: PROVIDER_PRIORITY.get(record.provider, 99)
    )
    title = next(
        (record.title for record in ordered if record.title and record.title.strip()),
        "Resolved paper",
    )
    return expand_query(ResearchInput(topic=title[:400]))


async def resolve_paper_by_doi(
    *,
    doi: str,
    registry: ProviderRegistry,
    settings: Settings,
    request_id: str,
) -> PaperDetailResponse:
    normalized = normalize_doi(doi)
    if not normalized:
        raise AppError(
            status_code=400,
            code="invalid_doi",
            message="The supplied DOI is not a valid DOI identifier.",
        )
    adapters = [
        adapter
        for adapter in registry.all()
        if "doi_lookup" in adapter.capabilities
        and (adapter.provider != "unpaywall" or adapter.is_configured())
    ]

    async def lookup(adapter: Any) -> tuple[ProviderId, ProviderRecord | None, ProviderError | None]:
        adapter.reset_stats()
        try:
            record = await adapter.lookup_doi(normalized)
            return adapter.provider, record, None
        except ProviderError as error:
            return adapter.provider, None, error
        except Exception:
            return (
                adapter.provider,
                None,
                ProviderError(
                    "internal_error",
                    f"{adapter.label} returned an unexpected response.",
                ),
            )

    results = await _gather_lookup_tasks(
        [lookup(adapter) for adapter in adapters], settings.search_deadline_seconds
    )
    records: list[ProviderRecord] = []
    resolved_from: list[ProviderId] = []
    warnings: list[str] = []
    for adapter, result in zip(adapters, results):
        if isinstance(result, asyncio.TimeoutError):
            warnings.append(
                f"{adapter.label}: The lookup deadline was reached before this provider finished."
            )
            continue
        if isinstance(result, Exception):
            warnings.append(f"{adapter.label}: Lookup failed safely.")
            continue
        _provider, record, error = result
        if error is not None:
            warnings.append(f"{adapter.label}: {error.message}")
            continue
        if record is not None:
            records.append(record)
            resolved_from.append(adapter.provider)
    if not records:
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message=(
                "No configured academic provider returned a paper for that DOI. "
                "The paper was not fabricated."
            ),
        )
    plan = _plan_for_resolved_paper(records)
    papers, _, _ = build_papers(records, plan)
    if not papers:
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message="A provider response did not contain a usable paper record.",
        )
    return PaperDetailResponse(
        request_id=request_id,
        paper=papers[0],
        resolved_from=resolved_from,
        warnings=warnings,
    )


async def _lookup_identifier_records(
    *,
    identifier_type: str,
    value: str,
    adapters: list[ProviderAdapter],
) -> tuple[list[ProviderRecord], list[ProviderId], list[str]]:
    async def lookup(adapter: ProviderAdapter) -> tuple[ProviderId, list[ProviderRecord], ProviderError | None]:
        adapter.reset_stats()
        try:
            records = await adapter.lookup_identifier(identifier_type, value)
            return adapter.provider, records, None
        except ProviderError as error:
            return adapter.provider, [], error
        except Exception:
            return (
                adapter.provider,
                [],
                ProviderError(
                    "internal_error",
                    f"{adapter.label} returned an unexpected response.",
                ),
            )

    results = await _gather_lookup_tasks(
        [lookup(adapter) for adapter in adapters], 20.0
    )
    records: list[ProviderRecord] = []
    resolved_from: list[ProviderId] = []
    warnings: list[str] = []
    for adapter, result in zip(adapters, results):
        if isinstance(result, (asyncio.TimeoutError, Exception)):
            warnings.append(f"{adapter.label}: Lookup did not complete in time.")
            continue
        _provider, found, error = result
        if error is not None:
            warnings.append(f"{adapter.label}: {error.message}")
            continue
        if found:
            records.extend(found)
            if adapter.provider not in resolved_from:
                resolved_from.append(adapter.provider)
    return records, resolved_from, warnings


async def resolve_paper_by_identifier(
    *,
    paper_id: str,
    registry: ProviderRegistry,
    settings: Settings,
    request_id: str,
) -> PaperDetailResponse:
    cleaned = paper_id.strip()
    if not cleaned:
        raise AppError(404, "paper_not_found", "No paper identifier was supplied.")
    if cleaned.startswith("doi:"):
        return await resolve_paper_by_doi(
            doi=cleaned[4:],
            registry=registry,
            settings=settings,
            request_id=request_id,
        )
    if normalize_doi(cleaned):
        return await resolve_paper_by_doi(
            doi=cleaned,
            registry=registry,
            settings=settings,
            request_id=request_id,
        )
    if cleaned.startswith("paper_"):
        raise AppError(
            status_code=404,
            code="corpus_scoped_paper_id",
            message=(
                "Internal paper_* identifiers belong to a browser-persisted corpus. "
                "Use a DOI or a provider-prefixed identifier (for example "
                "openalex:W..., pmid:..., arxiv:..., pmcid:...) for a live server lookup."
            ),
        )

    prefix_map = {
        "openalex": ("openalex", "openalex"),
        "s2": ("semantic_scholar", "semantic_scholar"),
        "semantic_scholar": ("semantic_scholar", "semantic_scholar"),
        "arxiv": ("arxiv", "arxiv"),
        "pmid": ("pubmed", "pmid"),
        "pubmed": ("pubmed", "pmid"),
        "pmcid": ("europe_pmc", "pmcid"),
        "europe_pmc": ("europe_pmc", "europe_pmc"),
    }
    if ":" not in cleaned:
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message=(
                "Unsupported paper identifier. Use a DOI or a provider-prefixed "
                "identifier such as openalex:W..., pmid:..., arxiv:..., s2:... or pmcid:..."
            ),
        )
    prefix, value = cleaned.split(":", 1)
    mapping = prefix_map.get(prefix.lower())
    if mapping is None or not value.strip():
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message=(
                "Unsupported paper identifier prefix. Use doi:, openalex:, s2:, "
                "arxiv:, pmid:, pmcid: or europe_pmc:."
            ),
        )
    provider_id, lookup_type = mapping
    adapter = registry.get(provider_id)  # type: ignore[arg-type]
    if adapter is None:
        raise AppError(404, "paper_not_found", "That provider is not registered.")

    adapters = [adapter]
    if provider_id == "pubmed":
        epmc = registry.get("europe_pmc")
        if epmc is not None:
            adapters.append(epmc)

    records, resolved_from, warnings = await _lookup_identifier_records(
        identifier_type=lookup_type,
        value=value.strip(),
        adapters=adapters,
    )
    if records and adapter.provider == "semantic_scholar":
        pass
    if records:
        primary_doi = next(
            (record.doi for record in records if normalize_doi(record.doi)), None
        )
        unpaywall = registry.get("unpaywall")
        if (
            primary_doi
            and unpaywall is not None
            and unpaywall.is_configured()
        ):
            try:
                unpaywall.reset_stats()
                oa_record = await unpaywall.lookup_doi(normalize_doi(primary_doi) or primary_doi)
                if oa_record is not None:
                    records.append(oa_record)
                    if unpaywall.provider not in resolved_from:
                        resolved_from.append(unpaywall.provider)
            except ProviderError as error:
                warnings.append(f"Unpaywall: {error.message}")
            except Exception:
                warnings.append("Unpaywall: Open-access lookup failed safely.")
    if not records:
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message=(
                "No configured academic provider returned a paper for that identifier. "
                "The paper was not fabricated."
            ),
        )
    plan = _plan_for_resolved_paper(records)
    papers, _, _ = build_papers(records, plan)
    if not papers:
        raise AppError(
            status_code=404,
            code="paper_not_found",
            message="A provider response did not contain a usable paper record.",
        )
    return PaperDetailResponse(
        request_id=request_id,
        paper=papers[0],
        resolved_from=resolved_from,
        warnings=warnings,
    )
