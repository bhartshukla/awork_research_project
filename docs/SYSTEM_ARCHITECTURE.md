# System Architecture — AWORK.RE

## 1. Overview

AWORK.RE is a public, account-free research intelligence platform with a stateless-capable FastAPI backend, a React/Vite/Tailwind frontend, pluggable shared state, and an optional standalone worker for queued analyses.

```text
 Browser (public)
   │  GET / (static SPA)                GET/POST /api/v1/research-intelligence/*
   ▼                                              │
 Frontend (React + Vite build)  ── HTTPS ──►  API (FastAPI / Uvicorn, N instances)
   • Landing page                                 │  • strict validation, rate limit, session auth
   • Research form / progress / report            │  • job store + limiter interfaces
   • sessionStorage: analysis_id + token only     ▼
   • no auth, no dashboard            ┌─────────────────────────────┐
                                      │ Shared state (JobStore /    │
                                      │ RateLimiter interfaces)     │
                                      │  memory (single process)    │
                                      │  redis  (multi-instance)    │
                                      └────────────┬────────────────┘
                                                   │ queue + leases + job records
                                                   ▼
                                      Worker process(es) (optional, worker mode)
                                        python -m app.workers.public_research_worker
                                                   │
                                                   ▼
                                      GapExplorerService pipeline
                                        academic providers → dedupe/rank →
                                        open-access full-text → evidence mining →
                                        themes/coverage/gaps/questions → report
```

## 2. Components

### 2.1 Frontend (`frontend/`)

- React 18 + Vite 6 + TypeScript + Tailwind CSS 4.
- Routes: `/` (landing), `/research` (public research experience), `*` → `/`.
- No auth provider, no Firebase client, no workspace/dashboard code, no API interceptors with credentials.
- `src/services/api.ts`: Axios client; base URL from `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`); sends `X-Research-Session` on status/export; no `use_ai` field.
- `src/features/research/researchSession.ts`: stores only temporary session reference in `sessionStorage`; never stores report data.
- Report renderer: `ResearchReport.tsx` with exact 10 sections; gap evidence expandable; export via blob download or print.
- Provider onboarding/status UI intentionally removed: sources are used automatically and partial failures are disclosed in the report.
- Production image: multi-stage Node build → nginx serving `dist/` with SPA fallback and `/api/` proxy to `api:8000`.

### 2.2 Backend (`backend/app/`)

- **API routers:** `app/api/v1/public_research.py` (public account-free API), `health.py`, plus legacy authenticated routers retained for compatibility (`auth`, `projects`, `research`, `papers`, `pdf`, `ai`, `notes`, `reports`, `citations`, `activity`, `evidence`, `gap_explorer`, `workspace`).
- **Public schemas:** `app/schemas/public_research.py` — strict request (`extra="forbid"`), sanitized request summary, job start/status, analysis response.
- **Public state:**
  - `app/services/public_research/jobs.py`: `JobStore` ABC, `MemoryJobStore`, `RedisJobStore`, `ResearchJobRecord`, token hashing/verification, store factory/config.
  - `app/services/public_research/runner.py`: shared job execution (`execute_research_job`, `run_one_worker_job`), stage persistence.
  - `app/workers/public_research_worker.py`: optional long-running worker with graceful shutdown and polling.
- **Rate limiting:** `app/core/rate_limit.py` — `SlidingWindowRateLimiter` (memory, thread-safe) and `RedisRateLimiter` (Lua-backed sorted set), `configure_rate_limiter`, `extract_client_ip` with trusted-proxy awareness.
- **Research engine:** `app/services/gap_explorer/`:
  - `service.py`: orchestration, stage callbacks, public result sanitization (`run_public_analysis`), provider resolution.
  - `mining.py`: deterministic evidence extraction, themes, coverage facets, gaps, questions, optional AI validation.
  - `fulltext.py`: bounded open-access full-text retrieval (PDF/JATS) with URL/SSRF/size/type safety.
  - `ai_synthesis.py`: optional internal local AI adapter (never required).
- **Academic integrations:** `app/integrations/academic/` for OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE (optional key), DOAJ, optional Unpaywall OA lookup; shared HTTP resilience (timeouts, bounded retries/backoff, 429 handling, caching, provider state).
- **Reports:** `app/services/research_intelligence/report.py` builds deterministic Markdown/JSON 10-section exports and references from retrieved metadata only.
- **Core:** `app/core/config.py` (Pydantic settings), `exceptions.py` (structured errors with request IDs), `logging.py`.
- **Application shell (`app/main.py`):** lifespan configures shared state and closes it on shutdown; public body-size middleware (413); CORS allow-list including `X-Research-Session`/`X-Request-ID`; request ID + security headers middleware; disciplined exception handlers (no stack traces or internal details).

## 3. Public Request Flow

1. Client `POST /api/v1/research-intelligence/analyses` with validated JSON.
2. Backend enforces rate limit (per resolved client), validates providers, loads job store, purges expired jobs.
3. Generates `analysis_id` (UUID) and `session_token` (32-byte URL-safe random); stores only SHA-256 hash in job record with expiry.
4. Atomically creates record enforcing active/retained limits.
5. **Inline mode (default):** schedules an asyncio task executing the pipeline; stores task only for process lifecycle tracking. **Worker mode:** enqueues job ID; `202` returns `status="queued"`.
6. Runner executes `GapExplorerService.run_public_analysis` with `on_stage` callback; appends real stage labels and persists to store.
7. Client polls `GET /analyses/{id}` with `X-Research-Session`; identical 404 for unknown/missing/wrong token.
8. On completion, result is persisted on the job record; client renders report.
9. Export `GET /analyses/{id}/export?format=markdown|json` verifies session and builds export from stored analysis.
10. TTL expiry purges records; late saves never resurrect deleted/expired jobs.

## 4. Shared-State Architecture

| Concern | Interface | Memory backend | Redis backend |
| --- | --- | --- | --- |
| Job records, TTL, capacity | `JobStore` | `MemoryJobStore` | `RedisJobStore` |
| Rate limits | limiter `acheck`/`health`/`close` | `SlidingWindowRateLimiter` | `RedisRateLimiter` |
| Queue + leases | `enqueue`, `claim_next` | in-process deque + lease map | Redis list + lease keys + sorted set |
| Readiness | `health()` | always ok | PING / connection check |

- Redis keys are namespaced by `PUBLIC_RESEARCH_REDIS_PREFIX` (default `awork:public`): `:job:{id}`, `:jobs` (expiry zset), `:active` (zset), `:queue` (list), `:leases` (zset), `:lease:{id}` (string), and `:ratelimit:<bucket>:<client>` + `:seq`.
- Capacity checks and saves use Redis Lua scripts for atomicity.
- Tokens are never stored plaintext.
- The `redis` Python package is optional; imports are lazy. Missing/unreachable Redis causes `/health/ready` to return `503` with coarse states and public endpoints fail closed with safe 503 responses.

## 5. Runtime Topologies

### 5.1 Local / single process (default)

`PUBLIC_RESEARCH_JOB_STORE=memory`, `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=memory`, `PUBLIC_RESEARCH_MODE=inline`.
Correct for development, tests and single-instance deployments. Restart discards in-flight jobs; no multi-instance correctness.

### 5.2 Multi-instance / load balanced

`PUBLIC_RESEARCH_JOB_STORE=redis`, `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis`, `PUBLIC_RESEARCH_MODE=worker`; API instances and workers share `REDIS_URL` and prefix. Any API instance can serve status/export; workers compete for queue entries with leases. Frontend/API require no sticky sessions.

### 5.3 Reverse proxy / load balancer

Terminate TLS and forward to API instances. Set `TRUST_PROXY_HEADERS=true` and list trusted proxy IPs in `TRUSTED_PROXY_IPS` (`["*"]` only when API is not directly exposed). The right-most non-proxy `X-Forwarded-For` hop is used for rate limiting.

## 6. Health & Graceful Shutdown

- `GET /api/v1/health` and `/health/live`: process is up; `200`.
- `GET /api/v1/health/ready`: checks job store and limiter health; `200` with `{"status":"ready","checks":{"job_store":"ok","rate_limiter":"ok"}}` or `503` with `not_ready`/`unavailable`; never exposes Redis URLs/hostnames/secrets.
- `/api/v1/health/services`: legacy detailed service info (kept for compatibility; not linked from public frontend). Avoid exposing publicly in production if provider configuration details are sensitive.
- Lifespan `shutdown_public_state`: cancels tracked inline tasks, waits for them, closes job store and limiter clients. Worker handles SIGINT/SIGTERM, stops polling and closes state.

## 7. Trust Boundaries & Data Handling

- Public browser ↔ API: untrusted input; strict validation, body limit, rate limit, session token, CORS allow-list.
- API ↔ academic sources/full-text URLs: external content is untrusted; safe URL validation and SSRF/metadata protections; extracted text is treated as data (prompt-injection isolation for optional AI).
- API/worker ↔ shared store: trusted infrastructure; session tokens hashed; results contain only retrieved/derived content.
- Legacy authenticated API: remains for compatibility, not linked in the public UI; uses Firebase or local fallback store, not part of public correctness.

## 8. Deployment Artifacts

- `backend/Dockerfile` (API image; worker overrides command), `backend/requirements.txt`, `backend/requirements-redis.txt`.
- `frontend/Dockerfile`, `frontend/nginx.conf` (SPA fallback, `/api/` proxy, gzip, security headers).
- `docker-compose.yml`: Redis + API + worker + nginx frontend on `:8080`; API not published directly; API readiness healthcheck; frontend depends on API health.
- See `DEPLOYMENT_GUIDE.md`, `SCALABILITY_AND_LOAD_BALANCING.md` and `JOB_PROCESSING_ARCHITECTURE.md`.

## 9. Honest Verification Status

- Verified locally: memory job store/inline mode, mocked Redis job store/rate limiter unit tests, public API integration tests, frontend unit/lint/build, Playwright Chromium mocked E2E/a11y/mobile, live full-stack Chromium browser journey with real backend.
- Unverified locally: live Redis integration, Docker/Compose build/run, multi-instance behind a real load balancer, real worker processes against Redis (infrastructure absent in this workspace). These must be exercised in the target environment using the checks in `TESTING_STRATEGY.md`.
