# Environment Configuration — AWORK.RE

All backend settings are defined in `backend/app/core/config.py` (Pydantic Settings, loads `backend/.env`; environment variables override). Template: `backend/.env.example`. Never commit real `.env` values or secrets.

## 1. Application

| Variable | Default | Notes |
| --- | --- | --- |
| `APP_NAME` | `AWORK.RE` | Displayed in API metadata/health |
| `APP_ENV` | `development` | `development` \| `test` \| `production`; production disables `/docs`/`/redoc` and enables HSTS |
| `DEBUG` | `true` | Logging verbosity; set `false` in production |
| `API_V1_PREFIX` | `/api/v1` | API route prefix; public paths and body-limit prefix derive from this at import time |
| `CORS_ORIGINS` | `["http://localhost:5173","http://127.0.0.1:5173"]` | JSON list of exact frontend origins |

## 2. Legacy Integrations (Not Required for Public Product)

| Variable | Default | Notes |
| --- | --- | --- |
| `FIREBASE_PROJECT_ID` | `""` | Legacy authenticated API only |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | `""` | Never commit service account JSON |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Internal optional AI; not exposed publicly |
| `OLLAMA_MODEL` | `qwen2.5:1.5b` | Internal optional AI model |
| `AI_MAX_CONCURRENT_REQUESTS` | `1` | Internal AI concurrency bound |
| `AI_TIMEOUT_SECONDS` | `60` | Internal AI timeout |
| `MAX_UPLOAD_SIZE_MB` | `20` | Legacy upload bound |

## 3. Academic Source Credentials (Optional)

| Variable | Default | Notes |
| --- | --- | --- |
| `OPENALEX_API_KEY` | `""` | Optional; public endpoint otherwise |
| `SEMANTIC_SCHOLAR_API_KEY` | `""` | Optional; reduces rate limits |
| `UNPAYWALL_EMAIL` | `""` | Required for Unpaywall OA lookup; skipped if unset |
| `CORE_API_KEY` | `""` | Required for CORE; reported not configured if unset |
| `NCBI_API_KEY` | `""` | Optional PubMed/NCBI E-utilities key |
| `NCBI_EMAIL` | `""` | Optional NCBI contact email |

## 4. Provider & Full-Text Resilience

| Variable | Default | Notes |
| --- | --- | --- |
| `PROVIDER_TIMEOUT_SECONDS` | `15.0` | Per-provider HTTP timeout |
| `PROVIDER_MAX_RETRIES` | `2` | Bounded retries for transient errors |
| `PROVIDER_RETRY_BASE_SECONDS` | `0.75` | Backoff base |
| `PROVIDER_RETRY_MAX_SECONDS` | `6.0` | Backoff cap |
| `PROVIDER_CACHE_TTL_SECONDS` | `300.0` | Shared GET cache TTL |
| `FULLTEXT_TIMEOUT_SECONDS` | `20.0` | Full-text download timeout |
| `FULLTEXT_MAX_CONCURRENT_DOWNLOADS` | `3` | Parallel full-text download bound |
| `GAP_MAX_PAPERS` | `25` | Max retrieved papers |

## 5. Public Research API

| Variable | Default | Notes |
| --- | --- | --- |
| `PUBLIC_RESEARCH_ENABLED` | `true` | Set false to disable public endpoints (503) |
| `PUBLIC_RESEARCH_ALLOW_AI` | `false` | Keep false for public; rejects `use_ai=true`; public output always hides internals |
| `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS` | `3` | Active (queued+running) cap; exceeded → 429 + Retry-After |
| `PUBLIC_RESEARCH_MAX_RETAINED_JOBS` | `200` | Retained record cap; exceeded → 503 + Retry-After |
| `PUBLIC_RESEARCH_JOB_TTL_SECONDS` | `1800` | Session lifetime; minimum 30 enforced |
| `PUBLIC_RESEARCH_MAX_REQUEST_BYTES` | `65536` | Public body limit → 413 |

## 6. Shared State & Job Processing

| Variable | Default | Allowed / Notes |
| --- | --- | --- |
| `PUBLIC_RESEARCH_JOB_STORE` | `memory` | `memory` \| `redis` |
| `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND` | `memory` | `memory` \| `redis` |
| `PUBLIC_RESEARCH_MODE` | `inline` | `inline` \| `worker` |
| `PUBLIC_RESEARCH_REDIS_PREFIX` | `awork:public` | Redis key namespace |
| `REDIS_URL` | `redis://localhost:6379/0` | Shared Redis DSN (optional dependency `requirements-redis.txt`) |
| `PUBLIC_RESEARCH_WORKER_POLL_SECONDS` | `1.0` | Worker idle poll interval |
| `PUBLIC_RESEARCH_JOB_LEASE_SECONDS` | `300` | Worker lease; worker entry enforces ≥30, store ≥10 |

### Mode presets

**Local/dev/tests (default):**
```env
PUBLIC_RESEARCH_JOB_STORE=memory
PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=memory
PUBLIC_RESEARCH_MODE=inline
```

**Multi-instance production:**
```env
PUBLIC_RESEARCH_JOB_STORE=redis
PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis
PUBLIC_RESEARCH_MODE=worker
REDIS_URL=redis://redis:6379/0
PUBLIC_RESEARCH_REDIS_PREFIX=awork:public
```

## 7. Proxy / Client IP

| Variable | Default | Notes |
| --- | --- | --- |
| `TRUST_PROXY_HEADERS` | `false` | Only enable behind a trusted proxy/LB |
| `TRUSTED_PROXY_IPS` | `[]` | JSON list of exact immediate-peer IPs, or `["*"]` only when API is not directly reachable. Right-most non-proxy `X-Forwarded-For` hop is used. |

Note: `TRUSTED_PROXY_IPS` currently compares the peer host string exactly; CIDR ranges are **not** parsed. List actual proxy IPs or use `["*"]` in private compose topology where API has no public port.

## 8. Rate Limiting

| Variable | Default | Notes |
| --- | --- | --- |
| `RATE_LIMIT_ENABLED` | `true` | Disable only in controlled tests/dev |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Sliding window |
| `RATE_LIMIT_ANALYZE_PER_WINDOW` | `6` | POST analyses per client |
| `RATE_LIMIT_STATUS_PER_WINDOW` | `180` | GET status per client |
| `RATE_LIMIT_PROVIDERS_PER_WINDOW` | `30` | GET providers per client |
| `RATE_LIMIT_EXPORT_PER_WINDOW` | `30` | GET export per client |
| `RATE_LIMIT_MAX_TRACKED_CLIENTS` | `10000` | Memory limiter tracked-key bound (sweeps old entries) |

Redis limiter keys: `{PUBLIC_RESEARCH_REDIS_PREFIX}:ratelimit:{bucket}:{client}` (+ `:seq`).

## 9. Frontend Build-Time Configuration

| Variable | Default | Notes |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | Public API base; Docker build arg set to `/api/v1` for same-origin nginx proxy. Contains no secrets. |

## 10. Operational Guidance

- Changing settings requires API/worker restart.
- Misconfigured `PUBLIC_RESEARCH_JOB_STORE=redis` without `redis` installed: startup continues, `/health/ready` returns 503 with `job_store: unavailable`, public job endpoints return safe 503.
- Misconfigured proxy trust can weaken rate limits; verify immediate peer IPs.
- Keep `PUBLIC_RESEARCH_ALLOW_AI=false` for the public surface; enabling AI requires separate evaluation and keeps public responses sanitized.
- Production secrets: inject via environment/secret manager; ensure `.env`, service-account JSON and Redis credentials are never committed (`.gitignore` covers common patterns).
