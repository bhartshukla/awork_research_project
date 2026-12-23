# System Architecture (Current)

## Overview

- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS. The public UI lives in `frontend/src/features/landing` and `frontend/src/features/research`; there is no auth provider, router guard, sidebar, dashboard, guest workspace or Firestore/Firebase client code.
- **Backend:** Python FastAPI modular monolith (`backend/app/api`, `services`, `integrations`, `repositories`, `schemas`, `core`).
- **AI:** Optional local Ollama integration only. Public analyses default to `use_ai=false`; `PUBLIC_RESEARCH_ALLOW_AI=false` rejects AI requests. No paid LLM API is used.

## Frontend routing

Defined in `frontend/src/app/router.tsx`:

- `/` — public landing page (`LandingPage`) with a topic input that navigates to `/research?topic=...&autostart=1`.
- `/research` — public research workspace (`ResearchPage`) with the intake form, real staged progress, results report, evidence inspection and export.
- `*` — redirects to `/`.

The frontend keeps only the active temporary job reference (`analysis_id`, `session_token`, topic, start time) in `sessionStorage` so a reload can reattach. It never stores results or identity. A `404` from the poll/export endpoint clears the stored session and shows an expiry message. `frontend/src/services/api.ts` uses no auth interceptor.

## Public research flow

1. `ResearchPage` loads provider status from `GET /api/v1/research-intelligence/providers`.
2. Submitting calls `POST /api/v1/research-intelligence/analyses`; the backend validates with `PublicResearchRequest` (no account/project fields allowed), rate limits, checks active-job and retention caps, and queues an asyncio task that runs `GapExplorerService.run_public_analysis` with a real stage callback.
3. The client polls `GET /api/v1/research-intelligence/analyses/{id}` with `X-Research-Session` until status is `completed` or `failed`, displaying actual backend stage labels (no estimated percentages).
4. `ResearchReport` renders Overview, Literature Landscape, Research Themes, Research Limitations, Future Directions, Potential Research Gaps (prominent, expandable), Research Questions, Supporting Evidence, References and Export.
5. Export downloads Markdown or JSON from `GET /api/v1/research-intelligence/analyses/{id}/export?format=...`; PDF uses `window.print()` with print CSS that keeps gap evidence visible.

## Public research API design

- `backend/app/api/v1/public_research.py`: public router, temporary in-memory job store, session-token checks (constant-time compare, same `404` for unknown ID and wrong token), TTL expiry, active-job and retained-job bounds, safe error responses.
- `backend/app/schemas/public_research.py`: strict request validation (`extra="forbid"`), stage and job schemas; response is the same evidence-preserving analysis shape as Gap Explorer, with no `userId`.
- `backend/app/core/rate_limit.py`: in-memory per-client sliding-window limiter returning `429` with `Retry-After`.
- `backend/app/services/research_intelligence/report.py`: deterministic Markdown and JSON export builders preserving references and evidence provenance.
- `backend/app/main.py`: CORS configured with `Authorization`, `Content-Type` and `X-Research-Session`; generic unhandled-exception handler returns safe JSON without stack traces.
- **Persistence:** none for public analyses. Nothing is written to Firestore or the local development JSON store, and workspace export/reset do not see public jobs.
- **Operational limitation:** jobs and rate-limit counters are process-local memory, so the public API is intended for a single backend worker process (or sticky routing). Restarting the process discards active jobs; they expire after `PUBLIC_RESEARCH_JOB_TTL_SECONDS` (default 1800 s).

## Evidence engine (shared by public and legacy APIs)

- **Provider layer** (`backend/app/integrations/academic/`): OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE (optional), DOAJ, and optional Unpaywall OA-location lookup. Shared timeouts, bounded retries, `Retry-After`/429 handling, GET caching, provider state tracking and DOI/title normalization.
- **Services** (`backend/app/services/gap_explorer/`):
  - `fulltext.py`: bounded concurrent open-access full-text retrieval (PDF and JATS XML), safe public URL validation (SSRF protection), size/type limits, section splitting, caching.
  - `mining.py`: verbatim excerpt mining with provenance, deterministic themes/coverage/gaps/questions, optional AI JSON parsing with evidence validation and claim rejection.
  - `ai_synthesis.py`: optional local Ollama adapter; never required.
  - `service.py`: orchestration — retrieval → dedupe/rank → full-text enrichment → evidence mining → deterministic findings → optional validated AI suggestions. `run_public_analysis` runs the pipeline with stage callbacks and without persistence.
- **Evidence rules:** findings are labeled **“Potential gap in the retrieved literature”**; excerpts are verbatim with paper ID, DOI/canonical URL, provider(s), year, section, excerpt, access level, extraction timestamp and extraction method; optional page number only from an exact unique match against extracted per-page text and never inferred. Coverage and confidence describe only the retrieved corpus. AI outputs are labeled suggestions/interpretations, rejected if not grounded in cited excerpts or if they assert global absence/novelty, and never overwrite deterministic findings.

## Legacy authenticated backend (kept, not used by public frontend)

- Routers remain under `/api/v1`: health, auth, projects, research, papers, pdf, ai, notes, reports, citations, activity, evidence, gap_explorer, workspace.
- `gap_explorer` endpoints require auth and persist analyses in `gap_analyses` via `UserScopedRepository` (Firestore when configured, local JSON store otherwise).
- These routes are retained for backward compatibility and internal reuse; the public product does not depend on Firebase or expose those screens.

## Key design rules

- **Source-first:** factual research outputs must be traceable to retrieved sources/evidence.
- No fabricated citations, metadata, excerpts, statistics or percentages.
- Provider failures degrade gracefully and are shown to the user; partial results remain usable.
- Public analyses never require authentication or create persistent user data.
