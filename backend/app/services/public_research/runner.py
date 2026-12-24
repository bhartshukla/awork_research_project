"""Execution runner shared by inline API tasks and optional worker processes."""

from __future__ import annotations

import asyncio
from typing import Any, Callable, Optional

from app.core.exceptions import BadRequestException
from app.core.logging import get_logger
from app.schemas.public_research import PublicResearchAnalysis, PublicResearchRequest
from app.services.gap_explorer.service import GapExplorerService
from app.services.public_research.jobs import JobStore, ResearchJobRecord

logger = get_logger(__name__)


async def _safe_save(store: JobStore, job: ResearchJobRecord) -> None:
    try:
        await store.save(job)
    except Exception as exc:  # noqa: BLE001 - shared store outage must not crash worker
        logger.warning("Could not persist public research job state: %s", type(exc).__name__)


async def execute_research_job(
    store: JobStore,
    job: ResearchJobRecord,
    service: GapExplorerService,
    *,
    poll_interval: Optional[Callable[[], float]] = None,
) -> None:
    """Run one claimed/created job, persisting real stage updates to the store.

    The job payload never contains a plaintext session token. Stage callbacks
    mutate this process's copy and immediately persist to the shared store so
    any instance reading the job observes the latest real stage list.
    """
    del poll_interval
    if job.status == "running" and job.attempts == 0:
        job.attempts = 1
        await _safe_save(store, job)

    def on_stage(key: str, label: str) -> None:
        entry = {"key": str(key), "label": str(label)}
        if job.stages and job.stages[-1] == entry:
            return
        job.stages.append(entry)
        # on_stage is synchronous; schedule persistence and continue execution.
        try:
            loop = asyncio.get_running_loop()
            loop.create_task(_safe_save(store, job))
        except RuntimeError:  # pragma: no cover - defensive
            pass

    try:
        public_request = PublicResearchRequest.model_validate(job.request)
        raw_result = await service.run_public_analysis(
            public_request.to_gap_request(), on_stage=on_stage
        )
        validated = PublicResearchAnalysis(**raw_result)
        job.result = validated.model_dump()
        job.error = None
        job.status = "completed"
    except BadRequestException as exc:
        job.status = "failed"
        job.error = exc.message
    except asyncio.CancelledError:
        job.status = "failed"
        job.error = "The analysis was cancelled."
        await _safe_save(store, job)
        raise
    except Exception as exc:  # noqa: BLE001 - generic safe error for visitors
        logger.warning("Public research analysis failed: %s", type(exc).__name__)
        job.status = "failed"
        job.error = "The research analysis could not be completed. Please try again."
    finally:
        await _safe_save(store, job)


async def run_one_worker_job(
    store: JobStore,
    service: GapExplorerService,
    *,
    lease_seconds: int,
    worker_id: str,
) -> Optional[ResearchJobRecord]:
    """Claim and execute at most one queued job (used by optional workers/tests)."""
    job = await store.claim_next(lease_seconds=lease_seconds, worker_id=worker_id)
    if job is None:
        return None
    await execute_research_job(store, job, service)
    return job
