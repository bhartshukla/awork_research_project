"""Optional standalone worker for queued public research analyses.

Run with ``PUBLIC_RESEARCH_MODE=worker`` on the API and
``PUBLIC_RESEARCH_JOB_STORE=redis`` (same ``REDIS_URL``) on both API and worker:

    python -m app.workers.public_research_worker

The worker claims queued jobs with a lease, executes the evidence pipeline and
persists real stages/results back to the shared job store. In-flight jobs are
not lost on graceful shutdown: the lease expires and another worker/this worker
can reclaim them. Integration with a live Redis instance is documented as
unverified unless exercised in the target environment.
"""

from __future__ import annotations

import asyncio
import os
import signal
import socket
import uuid
from typing import Optional

from app.core.config import Settings, get_settings
from app.core.logging import get_logger, setup_logging
from app.services.gap_explorer.service import GapExplorerService
from app.services.public_research.jobs import ResearchJobRecord, get_job_store
from app.services.public_research.runner import run_one_worker_job
from app.api.v1.public_research import configure_public_state, shutdown_public_state

logger = get_logger(__name__)


async def run_worker_once(
    settings: Optional[Settings] = None,
    *,
    service: Optional[GapExplorerService] = None,
    worker_id: Optional[str] = None,
) -> Optional[ResearchJobRecord]:
    """Process at most one queued job; returns the processed record or None."""
    settings = settings or get_settings()
    if worker_id is None:
        worker_id = f"{socket.gethostname()}-{os.getpid()}-{uuid.uuid4().hex[:6]}"
    configure_public_state(settings)
    store = get_job_store()
    await store.initialize()
    return await run_one_worker_job(
        store,
        service or GapExplorerService(),
        lease_seconds=max(30, settings.PUBLIC_RESEARCH_JOB_LEASE_SECONDS),
        worker_id=worker_id,
    )


async def run_forever(settings: Optional[Settings] = None) -> None:
    settings = settings or get_settings()
    setup_logging(debug=settings.DEBUG)
    stop = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, stop.set)
        except (NotImplementedError, RuntimeError):
            pass
    logger.info("Public research worker started")
    try:
        while not stop.is_set():
            processed = await run_worker_once(settings)
            if processed is None:
                try:
                    await asyncio.wait_for(
                        stop.wait(), timeout=max(0.2, settings.PUBLIC_RESEARCH_WORKER_POLL_SECONDS)
                    )
                except asyncio.TimeoutError:
                    pass
    finally:
        await shutdown_public_state()
        logger.info("Public research worker stopped")


def main() -> None:
    asyncio.run(run_forever())


if __name__ == "__main__":
    main()
