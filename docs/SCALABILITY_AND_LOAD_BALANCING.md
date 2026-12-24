# Scalability and Load Balancing — AWORK.RE

## 1. Objective

Allow the public research service to run behind a load balancer across multiple API instances and worker processes without depending on any process-local dictionary for correctness.

## 2. Scaling Modes

| Mode | Job store | Rate limiter | Processing | Suitable for |
| --- | --- | --- | --- | --- |
| Single process (default) | `memory` | `memory` | `inline` | Local dev, tests, single-instance demo |
| Multi-instance + workers | `redis` | `redis` | `worker` | Production behind LB with one or more workers |
| Multi-instance + sticky (not recommended) | `memory` | `memory` | `inline` | Only with guaranteed sticky routing; restart loses jobs; no horizontal worker sharing |

Recommended production: `PUBLIC_RESEARCH_JOB_STORE=redis`, `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis`, `PUBLIC_RESEARCH_MODE=worker`, one or more API replicas, one or more worker replicas, shared Redis.

## 3. Stateless API Design

- No correctness state lives in API process memory. `_inline_tasks` tracks only asyncio tasks for lifecycle cancellation; job progress/results are persisted to the `JobStore` on create/save/stage updates.
- Any API instance can serve `GET /analyses/{id}` and exports because reads go through the shared store.
- Session token verification uses stored hash; no server-side session cache required.
- Rate limits are enforced via shared limiter when Redis backend is selected.
- API workers can scale horizontally without sticky sessions.

## 4. Worker Queue & Leases

- `POST /analyses` in worker mode creates a `queued` record and `LPUSH`es the queue in Redis.
- Workers `RPOP` candidate jobs and acquire an atomic `SET NX EX` lease key; a job already leased/running is skipped. Queue order is FIFO for single worker (LPUSH + RPOP).
- Claim increments `attempts`, sets status `running`, persists record and lease expiry.
- Expired leases (crashed worker) are requeued during claim scan; job status reset to `queued`, error cleared, attempt count retained.
- Workers update stages/results via shared store; `on_stage` persists asynchronously and final save is awaited in `finally`.
- Worker count can be increased independently of API count; each worker claims at most one job at a time in `run_forever` loop.

## 5. Capacity Controls

- **Active job cap:** `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS` (default 3; compose example 12). Exceeded → `429` with `Retry-After: 5` for analysis start.
- **Retained job cap:** `PUBLIC_RESEARCH_MAX_RETAINED_JOBS` (default 200; compose example 500). Exceeded → `503` with `Retry-After: 5`.
- **TTL:** `PUBLIC_RESEARCH_JOB_TTL_SECONDS` default 1800s; expired records purged lazily and via TTL.
- **Worker lease:** `PUBLIC_RESEARCH_JOB_LEASE_SECONDS` default 300s (minimum 10s in store implementations); must exceed expected job runtime or jobs can be reclaimed while still running (a reclaimed job should be rare; tune for slow provider conditions).
- **Poll interval:** `PUBLIC_RESEARCH_WORKER_POLL_SECONDS` default 1s; worker sleeps with stop-event wake-up.
- **Request bounds:** body 64KB; max 25 papers; provider timeout 15s with 2 retries; full-text timeout 20s, max 3 concurrent downloads; AI concurrency 1 (internal optional).

Note: active cap counts `queued` and `running` records until terminal. With worker mode and slow jobs, size active cap relative to worker count and TTL.

## 6. Rate Limiting at Scale

- Redis limiter uses sorted sets per `bucket:client` with Lua trim/count/record and `PEXPIRE`; atomic across API instances.
- `Retry-After` computed from oldest hit in window when limited.
- Client resolution: peer IP by default; behind LB set `TRUST_PROXY_HEADERS=true` and `TRUSTED_PROXY_IPS` to exact proxy addresses or `["*"]` only when API isn't directly exposed. Right-most untrusted hop is used.
- Edge/LB rate limiting and WAF are still recommended; application limits are a backstop, not DDoS protection.

## 7. Load Balancer Configuration

- **Health checks:**
  - Liveness: `GET /api/v1/health/live` (or `/health`) — process alive.
  - Readiness: `GET /api/v1/health/ready` — checks job store + limiter; returns 503 with `checks` states when degraded. Use readiness for LB target registration so instances without Redis do not receive traffic.
- **Session affinity:** not required in Redis/worker mode.
- **Timeouts:** analysis creation is fast (queues job); status/export are quick reads; set LB idle/read timeouts ≥30s; frontend Axios timeout 30s. Proxy read timeout in nginx example 120s.
- **TLS:** terminate at LB/reverse proxy; forward `X-Forwarded-For` and set `TRUST_PROXY_HEADERS`. Ensure `X-Research-Session` and `X-Request-ID` headers are forwarded; CORS allowed origins match public frontend.
- **Static frontend:** serve via CDN/nginx; `/api/` proxied to API upstream pool.

## 8. Redis Sizing & Operation

- Keys hold one JSON job record each (analysis results can be tens to hundreds of KB depending on evidence/corpus); expiry set keeps bounded by retained cap.
- Use Redis 7+ with persistence disabled or ephemeral policy for job data (jobs are temporary by design); memory policy should not evict active job keys unexpectedly (compose uses `allkeys-lru`, acceptable for ephemeral cache-like state; for stricter semantics use `noeviction` and capacity alerts).
- Redis must be private, not publicly exposed; use auth/TLS in production where supported (update `REDIS_URL` accordingly). The provided compose uses an internal Docker network and no published Redis port.
- Monitor memory, evictions, connection count and latency; readiness detects Redis outages.
- Redis is optional for local/dev; `redis` Python package installed via `backend/requirements-redis.txt`.

## 9. Failure Behavior & Degradation

- Redis unavailable at startup: API/worker start (initialize swallows ping failure); `/health/ready` returns `503`; public endpoints return safe `503` (job state/rate limit unavailable) rather than bypassing limits.
- Worker crash mid-job: lease expires; next claim requeues and retries (attempts incremented). Pipeline is deterministic/idempotent per request body; duplicate execution result is saved once/overwritten by latest claim.
- API instance crash in worker mode: no in-process job state lost.
- API instance crash in inline mode: jobs on that instance are lost; users see expiry/404 and must restart. Use worker mode for production.

## 10. Verification Status

- Verified locally: memory store concurrency (10 parallel creates enforce active cap exactly), worker mode queue/claim/lease/stage persistence with memory store, mocked Redis store/limiter logic (create limits, claim/lease exclusion, expiry deletion, health failures, Lua result handling), readiness 503 on degraded store, limiter fail-closed 503.
- Not verified locally (no Docker/Redis/load-test infra): live Redis multi-instance behavior, Docker compose startup, actual LB routing/readiness integration, sustained load/latency/throughput benchmarks, Redis memory sizing. See `TESTING_STRATEGY.md` for the validation checklist to run in target infrastructure.
