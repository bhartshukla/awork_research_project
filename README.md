# AWORK.RE — Public Research Intelligence Platform

**Tagline:** Research Smarter. Discover Deeper. Create Better.

AWORK.RE is a public, account-free research intelligence platform built around one promise: **don't just find research — discover what research is missing.** Enter a research topic and AWORK.RE retrieves real academic literature from public scholarly sources, extracts verbatim author-reported limitations and future-work statements, derives research themes and corpus coverage, identifies **potential gaps in the retrieved literature** with an evidence trail, suggests evidence-linked research questions, and lets you export the report as Markdown, JSON or PDF (via browser print).

The public workflow has **no login, account, profile, dashboard, projects, library, notes or workspace**. It is built with **React + Vite + TypeScript + Tailwind CSS** on the frontend and **Python + FastAPI** on the backend. Optional internal AI synthesis is off by default for public analyses and is never required; no paid AI API is used.

## Public Workflow

1. **Homepage** (`/`) — explains the evidence-backed research gap discovery workflow and links to the research page.
2. **Research page** (`/research`) — enter a topic plus optional research question, discipline, year range, keywords and retrieval limits.
3. **Real retrieval & analysis** — an analysis job queries scholarly sources, deduplicates records, attempts open-access full text within safe limits, and extracts verbatim excerpts with provenance.
4. **Research Intelligence Report** — exactly 10 sections: Research Overview, Literature Landscape, Research Themes, Author-Reported Limitations, Future Research Directions, Potential Research Gaps, Evidence-Backed Research Questions, Supporting Evidence, References, Export.
5. **Evidence inspection & export** — every gap and question links to supporting excerpts. Export downloads Markdown or JSON from the backend, or print/save as PDF in the browser.

Every gap finding is labelled **“Potential gap in the retrieved literature”**. Results describe only the retrieved corpus and are never proof that research is absent or novel. Source failures, partial coverage, missing full text and insufficient evidence are shown explicitly; no references, statistics or progress percentages are fabricated. Internal details (model names, provider configuration, queue/store internals) are not shown in the public UI, reports or exports.

## Public Research Intelligence API

Prefix: `/api/v1/research-intelligence`. These endpoints require **no authentication**.

- `GET /providers` — non-probing configured source status (rate limited; no live probing for anonymous visitors).
- `POST /analyses` — validate and start/queue an analysis; returns `202` with `analysis_id`, a one-time `session_token` and current status. Body size is bounded (`PUBLIC_RESEARCH_MAX_REQUEST_BYTES`, default 64 KB, returns `413`).
- `GET /analyses/{analysis_id}` — poll status, real stage labels and the completed result. Requires `X-Research-Session: <session_token>`.
- `GET /analyses/{analysis_id}/export?format=markdown|json` — download the 10-section report. Requires `X-Research-Session`.

Unknown analysis IDs, missing tokens and wrong tokens all return the same `404` response to prevent enumeration. Session tokens are stored only as SHA-256 hashes in job state and compared in constant time. Public responses set `Cache-Control: no-store`.

Operations endpoints: `GET /api/v1/health` and `/health/live` (liveness) and `/health/ready` (readiness: checks shared job store and rate limiter, returning `503` when unavailable; exposes only coarse component states). Errors include a safe `request_id`; responses carry security headers.

### Shared state and scaling

The public API never relies on a process-local dictionary for correctness. It uses pluggable interfaces:

| Setting | Options | Use |
| --- | --- | --- |
| `PUBLIC_RESEARCH_JOB_STORE` | `memory` (default), `redis` | Shared job records, TTL, capacity counters, queue and leases |
| `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND` | `memory` (default), `redis` | Shared sliding-window rate limits |
| `PUBLIC_RESEARCH_MODE` | `inline` (default), `worker` | Inline asyncio execution or queued execution by standalone worker(s) |
| `PUBLIC_RESEARCH_ALLOW_AI` | `false` (default), `true` | Internal optional AI; keep `false` for public deployments |

- **Local development / single process:** defaults (`memory`, `inline`).
- **Multi-instance / load balanced:** `redis` + `redis` + `worker`, install `pip install -r backend/requirements-redis.txt`, run one or more `python -m app.workers.public_research_worker` processes and point every API instance at the same `REDIS_URL`. Any API instance can read any job.
- **Reverse proxy:** enable `TRUST_PROXY_HEADERS=true` only when the immediate peer is a trusted proxy listed in `TRUSTED_PROXY_IPS` (exact IP or `["*"]`); the right-most non-proxy `X-Forwarded-For` hop is used.
- Public jobs expire after `PUBLIC_RESEARCH_JOB_TTL_SECONDS` (default 1800 s) and are never written to Firestore, a workspace or any account. The frontend keeps only the current temporary analysis reference in tab-scoped `sessionStorage` to reattach after refresh.

Configuration is documented in `backend/.env.example` and the docs below. The local workspace has no Docker/Redis runtime, so live Redis and container verification must be performed in the target environment (see `docs/TESTING_STRATEGY.md`); the Redis code paths are covered by mocked-backend unit tests.

## Project Structure

```text
awork_research_project/
├── frontend/                       # React + Vite + TypeScript + Tailwind CSS public UI
│   ├── src/features/landing/       # Homepage sections and navigation
│   ├── src/features/research/      # Research form, progress, report, evidence, export
│   ├── Dockerfile / nginx.conf     # Static production image + API reverse proxy
│   └── src/services/api.ts         # Public API client (no auth interceptors)
├── backend/                        # Python + FastAPI modular monolith
│   ├── app/api/v1/public_research.py       # Public research API
│   ├── app/services/public_research/       # Shared job store + execution runner
│   ├── app/workers/public_research_worker.py  # Optional queue worker
│   ├── app/services/gap_explorer/          # Evidence/theme/limitation/gap engine
│   ├── app/services/research_intelligence/ # Report builders
│   └── Dockerfile / requirements-redis.txt
├── docker-compose.yml              # nginx + API + worker + Redis (production-shaped)
├── docs/                           # 15 production docs + audit/report archive
└── README.md
```

The legacy authenticated API (`/gap-explorer/*`, projects, papers, notes, reports, citations, PDF, AI assistant, workspace) remains in the backend for backward compatibility and is not linked from the public frontend.

## Quick Start

1. **Backend** (from `backend/`):
   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```
2. **Frontend** (from `frontend/`):
   ```powershell
   npm install
   npm run dev
   ```
3. **Verify** (from repo root / frontend):
   ```powershell
   backend\.venv\Scripts\python.exe -m pytest backend\tests -q
   cd frontend; npm test; npm run lint; npm run build
   ```

### Docker Compose (unverified in this workspace)

```powershell
docker compose up --build
# Frontend: http://localhost:8080 (proxies /api to the API service)
```

See `docs/DEPLOYMENT_GUIDE.md` for configuration, health checks and scaling notes.

## Production Documentation

- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Product User Experience](docs/PRODUCT_USER_EXPERIENCE.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Research Engine Architecture](docs/RESEARCH_ENGINE_ARCHITECTURE.md)
- [Evidence and Gap Methodology](docs/EVIDENCE_AND_GAP_METHODOLOGY.md)
- [API Specification](docs/API_SPECIFICATION.md)
- [Data Model](docs/DATA_MODEL.md)
- [Security Architecture](docs/SECURITY_ARCHITECTURE.md)
- [Scalability and Load Balancing](docs/SCALABILITY_AND_LOAD_BALANCING.md)
- [Job Processing Architecture](docs/JOB_PROCESSING_ARCHITECTURE.md)
- [Testing Strategy](docs/TESTING_STRATEGY.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Environment Configuration](docs/ENVIRONMENT_CONFIGURATION.md)
- [Future Integration Guide](docs/FUTURE_INTEGRATION_GUIDE.md)
- [Complete User Guide](docs/COMPLETE_USER_GUIDE.md)

Older audit and historical reports remain in `docs/` for traceability.
