# Job Processing Architecture — AWORK.RE

## 1. Overview

Public research analyses are jobs with a temporary, token-protected record. Job state is abstracted behind a `JobStore`; execution is handled by the shared runner either inline (asyncio task in API process) or in standalone worker process(es).

Components:
- `backend/app/api/v1/public_research.py`: API endpoints, session validation, rate limiting, job creation/enqueue, polling/export.
- `backend/app/services/public_research/jobs.py`: `JobStore` ABC, `MemoryJobStore`, `RedisJobStore`, record serialization, token hashing/verification, store factory.
- `backend/app/services/public_research/runner.py`: `execute_research_job` (pipeline + stage persistence), `run_one_worker_job` (claim + execute).
- `backend/app/workers/public_research_worker.py`: optional long-running worker (`python -m app.workers.public_research_worker`) with signal handling.

## 2. Job Lifecycle

```text
POST /analyses
  │ validate + rate limit + provider check
  │ create record (expiry = now + TTL)
  ├─ inline mode: status=running, create asyncio task, return 202
  └─ worker mode: status=queued, enqueue id, return 202
        │
        ▼
  [queued] ── claim_next (lease NX, attempts++) ──► [running]
        │                                               │
        │ pipeline stages persisted                    │ stages persisted; final result/error
        ▼                                               ▼
  [completed] (result set, terminal)          [failed] (safe error message, terminal)
        │                                               │
        └──────────── expires_at TTL ───────────────────┘
                         purge / 404
```

State meanings:
- `queued`: waiting in worker queue.
- `running`: inline task or claimed worker executing; stages appended in order.
- `completed`: `result` populated (`PublicResearchAnalysis`); export/status available until expiry.
- `failed`: `error` populated with safe visitor-facing message; retry starts new analysis.
- Expired/deleted: purged; any status/export returns uniform 404.

## 3. JobStore Interface

```python
class JobStore(ABC):
    async def initialize() -> None
    async def close() -> None
    async def create(record, *, max_active, max_retained) -> str  # ok|active_limit|retained_limit|error
    async def get(analysis_id) -> Optional[ResearchJobRecord]
    async def save(record) -> None
    async def delete(analysis_id) -> None
    async def purge_expired() -> int
    async def counts() -> tuple[int, int]  # active, retained
    async def enqueue(analysis_id) -> None
    async def claim_next(*, lease_seconds, worker_id) -> Optional[ResearchJobRecord]
    async def health() -> tuple[bool, str]
```

### 3.1 MemoryJobStore

- Thread-safe (`RLock`) dict + deque + lease map.
- Purges expired on create/get/save/counts/claim; terminal save removes queue/lease entries; saves never resurrect missing jobs.
- `claim_next`: requeues jobs whose lease expired while status `running`; pops queue, skips missing/terminal/running entries, sets lease, status `running`, increments attempts.
- Suitable for tests/dev/single instance only.

### 3.2 RedisJobStore

- Lazy async Redis client (`redis.asyncio.from_url`, 2s connect/socket timeouts, decode responses).
- Lua scripts for atomic create (capacity checks + TTL + zsets) and save (no resurrection + TTL refresh + zset transitions).
- `enqueue` LPUSH; `claim_next` requeues expired leases (zset scan), RPOP candidate, atomic `SET lease_key worker NX EX lease`, reads record, skips terminal/running, sets running/attempts, saves, records lease expiry.
- `get` checks payload expiry and deletes stale; malformed payload deleted and treated missing.
- `health` uses `PING`; exceptions return unavailable without exposing details.
- Missing `redis` package raises internal RuntimeError mapped to safe 503/readiness unavailable.

## 4. Inline vs Worker Mode

### Inline (default, `PUBLIC_RESEARCH_MODE=inline`)

- `POST /analyses` creates record status `running`, `asyncio.create_task(_run_inline_job(...))`, returns 202.
- `_inline_tasks` maps analysis_id → task only for process lifecycle; job progress/result always in store.
- Shutdown cancels tasks and awaits them; runner catches `CancelledError`, marks failed safely and saves if possible.
- If process dies mid-run, job disappears with process (unless shared store still has record up to TTL; no worker will pick it up in inline mode).

### Worker (`PUBLIC_RESEARCH_MODE=worker`)

- API only creates queued record + enqueues; no pipeline execution in API process.
- One or more workers run loop: `run_worker_once` configures public state, initializes store, claims/executes one job or sleeps poll interval; signal handlers stop gracefully and close state.
- Worker identity = `hostname-pid-rand6`; lease seconds `max(30, PUBLIC_RESEARCH_JOB_LEASE_SECONDS)` in worker entry; store enforces minimum 10.
- Scale with `docker compose up --scale worker=N` or multiple service replicas sharing Redis.

## 5. Stage Reporting

- `GapExplorerService.run_public_analysis(..., on_stage=callback)` emits non-technical stage labels.
- Runner's synchronous `on_stage` appends `{"key","label"}` (dedupes consecutive identical entries) and schedules `_safe_save`.
- Store failures during stage save are logged by type and do not crash execution; final `finally` awaits a best-effort save.
- Client polls status every ~1s (or `poll_interval_ms`); UI renders stage labels without percentages.

## 6. Failure, Cancellation & Expiry

- `BadRequestException` from pipeline → failed job with safe exception message.
- Generic exception → failed with generic retry message; error type logged internally.
- Cancellation → failed “The analysis was cancelled.” and save attempt, then re-raise.
- Client-side 404 on poll → clears tab session and shows expiry notice; starts new analysis on next submit.
- Late `save()` after expiry/deletion is ignored (memory and Redis script check existence) so expired jobs are never resurrected.
- `POST /analyses` calls `purge_expired()` before capacity checks.

## 7. Configuration

| Setting | Default | Role |
| --- | --- | --- |
| `PUBLIC_RESEARCH_MODE` | `inline` | `inline` or `worker` |
| `PUBLIC_RESEARCH_JOB_STORE` | `memory` | `memory` or `redis` |
| `PUBLIC_RESEARCH_JOB_TTL_SECONDS` | 1800 | Job lifetime (min 30 enforced) |
| `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS` | 3 | Active/queued cap |
| `PUBLIC_RESEARCH_MAX_RETAINED_JOBS` | 200 | Retained records cap |
| `PUBLIC_RESEARCH_JOB_LEASE_SECONDS` | 300 | Worker lease duration |
| `PUBLIC_RESEARCH_WORKER_POLL_SECONDS` | 1.0 | Idle poll interval |
| `PUBLIC_RESEARCH_REDIS_PREFIX` | `awork:public` | Key namespace |

## 8. Operational Checklist

1. Set `PUBLIC_RESEARCH_MODE=worker`, `PUBLIC_RESEARCH_JOB_STORE=redis`, `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis`, `REDIS_URL`.
2. Install Redis extra (`pip install -r backend/requirements-redis.txt`) or use Docker image.
3. Run API replicas with readiness probe `/api/v1/health/ready`; ensure Redis reachable from API and workers.
4. Run ≥1 worker; monitor queue depth and job failure logs; ensure lease > expected pipeline time.
5. Test graceful shutdown (`Ctrl+C`/SIGTERM) drains safely; expired leases reclaim crashed worker jobs.
6. Verify Redis memory/eviction policy and private network exposure.
