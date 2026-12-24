# Deployment Guide — AWORK.RE

## 1. Overview

Public AWORK.RE deployment consists of:
- Static React frontend (nginx/CDN or any static host) with SPA fallback.
- FastAPI API (Uvicorn) with shared public state.
- Optional standalone worker process(es) when using worker mode.
- Shared Redis when running multiple API instances/workers or when shared rate limits are required.

No account database is required for the public product. Legacy authenticated APIs remain in the backend and require separate Firebase/config/secrets only if kept enabled.

## 2. Local Development

### Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```
Health: `http://localhost:8000/api/v1/health/ready`

### Frontend
```powershell
cd frontend
npm ci
npm run dev
```
Open `http://localhost:5173`. Default API base is `http://localhost:8000/api/v1`; override with `VITE_API_BASE_URL` at build/dev time. CORS defaults allow `http://localhost:5173` and `http://127.0.0.1:5173`.

## 3. Production Configuration Minimum

```env
APP_ENV=production
DEBUG=false
CORS_ORIGINS=["https://your-frontend.example"]
PUBLIC_RESEARCH_ENABLED=true
PUBLIC_RESEARCH_ALLOW_AI=false
PUBLIC_RESEARCH_JOB_STORE=redis
PUBLIC_RESEARCH_RATE_LIMIT_BACKEND=redis
PUBLIC_RESEARCH_MODE=worker
PUBLIC_RESEARCH_JOB_TTL_SECONDS=1800
PUBLIC_RESEARCH_MAX_ACTIVE_JOBS=12
PUBLIC_RESEARCH_MAX_RETAINED_JOBS=500
PUBLIC_RESEARCH_MAX_REQUEST_BYTES=65536
REDIS_URL=redis://redis:6379/0
TRUST_PROXY_HEADERS=true
TRUSTED_PROXY_IPS=["<proxy-ip-or-internal-range-exact-list>"]
RATE_LIMIT_ENABLED=true
```
- `APP_ENV=production` disables `/docs` and `/redoc` and enables HSTS header.
- Keep `CORS_ORIGINS` exact public origin(s); no wildcard with credentials.
- `TRUSTED_PROXY_IPS` uses exact string matching on the immediate peer IP (or `["*"]` when API is only reachable via the trusted proxy, as in compose). Do not trust proxy headers when the API is directly exposed.
- Install Redis dependency: `pip install -r backend/requirements-redis.txt`.
- Configure secrets via environment/secret manager: `CORE_API_KEY`, `UNPAYWALL_EMAIL`, `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `NCBI_API_KEY`, `NCBI_EMAIL`, `REDIS_URL` credentials. Never commit `.env` or service account files.

## 4. Docker Compose (Production-Shaped)

Files: `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`.

```powershell
docker compose up --build
# Frontend: http://localhost:8080
# API is internal only; nginx proxies /api/ to api:8000
```

Services:
- `redis`: redis:7-alpine, internal only, healthcheck `redis-cli ping`, persistence disabled.
- `api`: built from `backend/`, `PUBLIC_RESEARCH_MODE=worker`, Redis job store + limiter, readiness healthcheck, internal `expose: 8000` (not published).
- `worker`: same image, command `python -m app.workers.public_research_worker`.
- `frontend`: multi-stage build with `VITE_API_BASE_URL=/api/v1`, nginx on host port 8080, `/api/` proxied to `api:8000`, SPA fallback.

Scale workers:
```powershell
docker compose up --build --scale worker=3
```
Scale API (requires LB in front of API; compose single nginx proxy points to service name DNS which Docker resolves round-robin; for real HA use an orchestrator/LB with health checks). Cache static assets with immutable headers; only `/api/` hits Python.

**Important:** Docker/Compose execution was **not verified** in this workspace (no Docker runtime). Review and run in target environment; confirm image builds, healthchecks pass, `/health/ready` is green, Redis network isolation holds, and frontend proxy works.

## 5. Reverse Proxy / Load Balancer

- Terminate TLS at proxy/LB; forward `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`; preserve `X-Research-Session` and `X-Request-ID`.
- Health checks: liveness `/api/v1/health/live`; readiness `/api/v1/health/ready` (skip/unregister on 503).
- No sticky sessions required in Redis/worker mode.
- Restrict `/api/v1/health/services` to internal monitoring (legacy endpoint can expose configuration/provider status).
- Recommended edge limits: request rate/size limits, WAF, TLS modern profile, HSTS.
- Frontend static host must rewrite unknown routes to `/index.html` (nginx `try_files $uri $uri/ /index.html`).

## 6. Worker Deployment

```powershell
# from backend with env configured (PUBLIC_RESEARCH_MODE=worker on API; store redis)
.\.venv\Scripts\python.exe -m app.workers.public_research_worker
```
- Run ≥1 worker per environment; scale horizontally sharing `REDIS_URL` and `PUBLIC_RESEARCH_REDIS_PREFIX`.
- Handles SIGINT/SIGTERM gracefully; in-flight job lease expiry allows recovery if killed.
- Monitor logs for pipeline failure types and queue depth (`active`/`retained` via Redis or admin tooling).
- Ensure `PUBLIC_RESEARCH_JOB_LEASE_SECONDS` exceeds expected pipeline duration (default 300s) or increase for slow provider/full-text conditions.

## 7. Environment-Specific Notes

- **Single instance / small demo:** memory/inline is acceptable; document restart job loss and no horizontal scaling.
- **Managed platforms (Render/Fly/Railway/VM):** deploy API and worker as separate services sharing managed Redis; set health check path `/api/v1/health/ready`; build frontend with `VITE_API_BASE_URL` pointing to API or serve via CDN/static host.
- **Firebase Hosting:** only for static frontend; set `VITE_API_BASE_URL` to a Python-capable API host (Spark plan does not run FastAPI/workers). Firestore/rules are only for legacy authenticated APIs, not the public product.
- **Redis:** private network only, ideally auth/TLS; choose eviction policy deliberately (ephemeral job data; `allkeys-lru` in compose example prevents OOM but can evict active jobs under memory pressure — size capacity/active limits and monitor).

## 8. Post-Deployment Verification Checklist

- [ ] `GET /api/v1/health` and `/health/live` return 200.
- [ ] `/health/ready` returns 200 with `job_store: ok`, `rate_limiter: ok`; returns 503 when Redis stopped.
- [ ] Frontend loads homepage, starts an analysis, displays real stages, renders all 10 sections, expands gap evidence, downloads Markdown/JSON.
- [ ] Wrong/missing session token returns 404; oversized body returns 413; rate limit returns 429 with Retry-After.
- [ ] Public responses/exports hide internal model/provider/store details (`grep` for `ollama`, `model:`, `redis`, `ai-assisted`).
- [ ] Multiple API instances can poll/export the same analysis; multiple workers share queue; kill worker mid-job and confirm requeue after lease.
- [ ] Logs lack raw session tokens/secrets; Redis not publicly reachable; HSTS/CORS correct for domain.
- [ ] Limit `/api/v1/health/services` at edge; optionally disable legacy auth routers if unused.
- [ ] Backups/retention: none needed for ephemeral jobs; Redis persistence not required.

## 9. Rollback / Operations

- Deploy immutable images tagged by commit SHA; roll back by redeploying previous image.
- No database migrations for public product.
- Draining: stop sending new analyses/traffic; allow jobs to finish or let TTL expiry handle them; workers stop gracefully and leases recover.
- Config changes require API/worker restart (settings cached via `get_settings`).
- Monitor 5xx, 429, readiness, provider error rates, job failure/expiry counts, Redis memory/connections.
