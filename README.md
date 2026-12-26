# AWORK.RE — Academic Research Intelligence & Decision Support Platform

**Tagline:** Research Smarter. Discover Deeper. Create Better.

AWORK.RE is a research intelligence platform built around one promise: **don't just find research — discover what research is missing.** Enter a research topic and AWORK.RE retrieves real academic literature from public scholarly sources, extracts verbatim author-reported limitations and future-work statements, derives research themes and corpus coverage, identifies **potential gaps in the retrieved literature** with an evidence trail, suggests evidence-linked research questions, and lets you export the report as Markdown, JSON or PDF (via browser print).

The product has two connected surfaces:

- **Public research workflow** (`/`, `/research`) — account-free, no login required. The temporary analysis is not written to any account or workspace.
- **Research workspace** (`/dashboard`, `/discover`, `/projects`, `/projects/:projectId`, `/library`, `/planning`, `/saved`, `/activity`, `/settings`, `/assistant`) — a connected **Academic Research Intelligence & Decision Support Platform** covering Discover → Understand → Evaluate → Identify Gaps → Form Questions → Design Methodology → Find Data → Plan Research → Make Decisions. It persists projects, papers, notes, reports, gap analyses and per-project workspace documents through the authenticated API under a per-identity local guest workspace in development. Legacy routes (`/literature`, `/gap-explorer`, `/landscape`, `/questions`, `/methodology`, `/datasets`, `/copilot`) redirect to the current surfaces.

The public landing page and policy pages share an editorial academic design system with the workspace: warm ivory paper, deep forest pine, muted brass accents, Newsreader display serif and Arimo body type. Landing-page interface previews are explicitly labelled as illustrative and use only real product labels and states — no invented papers, counts, findings or metrics.

It is built with **React + Vite + TypeScript + Tailwind CSS** on the frontend and **Python + FastAPI** on the backend. Optional local AI synthesis is off by default for public analyses and workspace AI suggestions are never required; no paid AI API is used.

## Public Workflow

1. **Homepage** (`/`) — explains the evidence-backed research gap discovery workflow and links to the research page.
2. **Research page** (`/research`) — enter a topic plus optional research question, discipline, year range, keywords and retrieval limits.
3. **Real retrieval & analysis** — an analysis job queries scholarly sources, deduplicates records, attempts open-access full text within safe limits, and extracts verbatim excerpts with provenance.
4. **Research Intelligence Report** — exactly 10 sections: Research Overview, Literature Landscape, Research Themes, Author-Reported Limitations, Future Research Directions, Potential Research Gaps, Evidence-Backed Research Questions, Supporting Evidence, References, Export.
5. **Evidence inspection & export** — every gap and question links to supporting excerpts. Export downloads Markdown or JSON from the backend, or print/save as PDF in the browser.

Every gap finding is labelled **“Potential gap in the retrieved literature”**. Results describe only the retrieved corpus and are never proof that research is absent or novel. Source failures, partial coverage, missing full text and insufficient evidence are shown explicitly; no references, statistics or progress percentages are fabricated. Internal details (model names, provider configuration, queue/store internals) are not shown in the public UI, reports or exports.

## Research Workspace

The workspace is a connected application shell with an expanded/collapsible sidebar, top bar with breadcrumbs/actions, optional contextual right panel, mobile navigation and an explicit **5 + 3** navigation model: primary destinations **Home**, **Discover Research**, **My Projects**, **Research Library** and **Research Planning**, with secondary utilities **Saved Items**, **Recent Activity** and **Settings**. AI support is secondary and contextual: the optional AI Research Assistant opens on `/assistant` or from the project workspace rather than competing with the primary research workflow. It uses the custom **Research Folio** visual system (parchment canvas, deep-pine masthead/sidebar, brass accents, editorial serif headings, numbered navigation) across the dashboard, project portfolio, project-workspace cover and tabs, context panel, project-scoped pages and shared components. Every screen acts on real workspace state and backend APIs, with loading, error, partial, empty, validation, retry and confirmation states.

1. **Home dashboard** (`/dashboard`) — live project/paper/evidence/gap/question/task counts, “Continue your research journey” topic input, recent projects, stage progress, evidence-linked insights, recent activity and next-action recommendations.
2. **Discover Research** (`/discover`) — two modes in one destination: **Literature Search** for real provider search (`/research/search`) with provider, year, open-access, author (where supported), sorting and pagination filters, saving results to the library or linking them to a project; and **Gap & Intelligence Analysis** for running/refreshing project-scoped or global analyses through the existing gap-explorer service, inspecting verbatim excerpts and provenance, marking abstract-only/truncated excerpts “Needs verification”, showing contrary evidence, and turning findings into notes, reports or saved questions only on explicit action. Real-data landscape views (publication-year trends, themes, method cues, population cues, evidence coverage, directions) are derived from retrieved analyses on this surface.
3. **My Projects** (`/projects`) — create, edit, archive and permanently delete projects with confirmation; search, filter, sort, grid/list views.
4. **Project workspace** (`/projects/:projectId`) — eight numbered tabs sharing one project context: `01 Overview`, `02 Literature`, `03 Evidence`, `04 Research Gaps`, `05 Research Questions`, `06 Methodology`, `07 Datasets` and `08 Research Plan`, plus the contextual `AI Copilot` (`?tab=copilot` and an AI Assistant toggle in the project cover).
5. **Research Library** (`/library`) — saved-paper filtering, provenance notes, project linking, read/important marks, citation export and confirmed removal.
6. **Research Planning** (`/planning`) — milestones, tasks (priority, status, due date, notes, prerequisites with cycle prevention, milestone link), timeline and a decision log. Optional AI plan steps require explicit approval before being added.
7. **Saved Items** (`/saved`) — starred papers, evidence-linked selected questions, research notes and saved reports gathered across projects.
8. **Recent Activity** (`/activity`) — recorded workspace activity with action-type/search filters, related-record links and backend refresh.
9. **Settings** (`/settings`) — identity/AI/provider state, JSON workspace export (`/workspace/export`), AI status recheck and confirmed workspace reset (`/workspace/reset`) that rotates the local guest identity. Includes links to the public landing, research workflow and policy pages.
10. **AI Research Assistant** (`/assistant`) — optional, project-aware secondary support in seven modes (topic evaluation, literature intelligence, gap evaluation, question critique, methodology advice, critical review, recommendations). AI is off by default; unavailable AI blocks sends with an honest notice. Conversations stay local until explicitly saved; assistant recommendations can be saved only as pending decisions (`status: suggested`, `source: ai_copilot`) and are always labelled as suggestions, never evidence.
11. **Project sub-tools** — Questions & Methodology validate manual/suggested questions, require an explicit review reason before selecting a question from analysis suggestions, and edit methodology with dirty-state tracking plus optional AI advice that is never auto-applied; Datasets manages dataset candidates with statuses and validated URLs, where “observed mentions” come from corpus `coverage_analysis.datasets` and require review rather than implying availability.

Per-project workspace data (methodology, datasets, tasks, milestones, decisions, selected questions and copilot threads) is stored in a single user-scoped `project_workspaces` document via `GET/PUT /api/v1/projects/{project_id}/workspace`; the backend validates ownership and isolation. See [Workspace Implementation Record](docs/WORKSPACE_PLATFORM_IMPLEMENTATION.md) for capabilities, API details, environment variables, verification results and known gaps.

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
├── frontend/                       # React + Vite + TypeScript + Tailwind CSS UI
│   ├── src/features/landing/       # Homepage sections and navigation
│   ├── src/features/research/      # Research form, progress, report, evidence, export
│   ├── src/features/workspace/      # Connected workspace shell, pages, panels and charts
│   ├── src/services/workspaceApi.ts # Authenticated workspace API client
│   ├── src/services/workspaceIdentity.ts # Local guest identity / dev-only auth header
│   ├── Dockerfile / nginx.conf     # Static production image + API reverse proxy
│   └── src/services/api.ts         # Public API client (no auth interceptors)
├── backend/                        # Python + FastAPI modular monolith
│   ├── app/api/v1/public_research.py       # Public research API
│   ├── app/api/v1/project_workspace.py     # Per-project workspace persistence
│   ├── app/services/public_research/       # Shared job store + execution runner
│   ├── app/workers/public_research_worker.py  # Optional queue worker
│   ├── app/services/gap_explorer/          # Evidence/theme/limitation/gap engine
│   ├── app/services/research_intelligence/ # Report builders
│   └── Dockerfile / requirements-redis.txt
├── docker-compose.yml              # nginx + API + worker + Redis (production-shaped)
├── docs/                           # Production docs, implementation record + audit archive
└── README.md
```

The authenticated API (`/projects`, `/projects/{id}/workspace`, `/papers`, `/research/search`, `/notes`, `/reports`, `/citations`, `/pdf`, `/ai`, `/gap-explorer`, `/activity`, `/workspace`) powers the research workspace. Local development uses a per-identity `dev-local:` guest token (only outside production and when Firebase is unconfigured); production requires real Firebase authentication. The public `/research` workflow continues to use the unauthenticated `/research-intelligence/*` API only.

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
   cd frontend; npx vitest run; npm run lint; npm run build; npm run test:e2e
   ```
   The workspace UI is tested through Vitest/jsdom with the mocked workspace API; Playwright covers the public landing/research/report journeys plus a mocked empty-state workspace shell/navigation smoke test at desktop and mobile. Live Firebase, Ollama, Redis and external providers are not configured in this workspace; see the limitations section of the [Workspace Implementation Record](docs/WORKSPACE_PLATFORM_IMPLEMENTATION.md).

### Docker Compose (unverified in this workspace)

```powershell
docker compose up --build
# Frontend: http://localhost:8080 (proxies /api to the API service)
```

See `docs/DEPLOYMENT_GUIDE.md` for configuration, health checks and scaling notes.

## Production Documentation

- [Workspace Implementation Record](docs/WORKSPACE_PLATFORM_IMPLEMENTATION.md) — workspace capabilities, backend workspace persistence, env vars, verification and limitations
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
