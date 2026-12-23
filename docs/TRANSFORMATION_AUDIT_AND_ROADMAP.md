# AWORK.RE Transformation Audit and Roadmap

Date: 2026-12-23
Repository: `bhartshukla/awork_research_project` (branch `main`, HEAD `8f38411`)

## 1. Repository State Audit

### Frontend (React + Vite + TypeScript + Tailwind)

- `src/app/router.tsx` mounts `LandingPage` at `/` and a sidebar/dashboard shell
  (`AppLayout`) for `/dashboard`, `/projects`, `/discover`, `/library`,
  `/pdf-workspace`, `/analysis`, `/compare`, `/ai-assistant`, `/citations`,
  `/notes`, `/gap-explorer`, `/reports`, `/profile`, `/settings`.
- `src/app/providers.tsx` wraps the app in `AuthProvider`; `api.ts` injects a
  Firebase ID token or a local dev/guest token (`dev-local:<uid>:...`) from
  localStorage on every request.
- `src/features/landing/*` is already positioned around research intelligence,
  but its navigation CTA links to `/dashboard` ("Open Workspace") and the FAQ
  documents the guest workspace.
- `src/features/gap-explorer/GapExplorerPage.tsx` is the existing flagship
  analysis UI (form, provider health, limitations, future work, evidence,
  coverage). It depends on authenticated `/gap-explorer/*` endpoints and
  includes notes/report actions that belong to the old workspace.
- `src/services/guestDb.ts`, `guestIdentity.ts`, `guestWorkspace.ts` and
  `src/integrations/firebase/config.ts` implement guest workspace identity and
  browser persistence. These are not required for the public research flow.
- Frontend baseline: `npm test` -> 43 passing, 1 timing-sensitive failure
  (`GapExplorerPage.test.tsx` timed out at 5s in a 60s run).

### Backend (FastAPI)

- `app/api/v1/gap_explorer.py` exposes the research intelligence engine, but
  every route depends on `get_current_user` (Firebase token or `dev-local:`
  token in non-production). There is no public route.
- `app/services/gap_explorer/service.py` orchestrates retrieval through
  `ResearchSearchService` (OpenAlex, Semantic Scholar, Crossref, arXiv,
  Europe PMC, PubMed, CORE, DOAJ), bounded open-access full-text retrieval
  (`FullTextService`, public-URL/SSRF checks, size limits), deterministic
  evidence mining (`mining.py`), corpus-scoped coverage analysis, gap findings
  with evidence coverage and contradictory evidence, research questions and
  optional validated local Ollama synthesis.
- `app/repositories/store.py` persists analysis records through Firestore or a
  development JSON store, scoped by `userId`.
- `app/core/config.py` holds provider resilience settings; there is no rate
  limiting, no job/session isolation for anonymous visitors and no generic
  unhandled-exception handler.
- Backend baseline: `pytest` -> 80 passed, 2 skipped (opt-in live provider
  tests).

### Data / Auth Dependencies

- Firebase Admin is optional: when unconfigured the app uses a local JSON
  store and accepts `dev-local:` tokens outside production.
- No public route should require Firebase. The existing authenticated API can
  remain intact for backward compatibility while the new public research API
  never depends on it.

## 2. Target Architecture

### Public workflow

`Homepage -> topic input -> POST /api/v1/research-intelligence/analyses ->
poll GET /api/v1/research-intelligence/analyses/{id} (scoped by a one-time
session token) -> evidence inspection -> export (Markdown / JSON / print PDF)`.

### Backend changes

1. `GapExplorerService._run_analysis` gains an optional real stage callback so
   progress reflects actual pipeline checkpoints (no fake percentages).
2. `GapExplorerService.run_public_analysis` runs the same evidence engine
   without persisting to any user workspace.
3. New `app/api/v1/public_research.py`:
   - `GET /research-intelligence/providers` - public provider status.
   - `POST /research-intelligence/analyses` - validated, rate-limited,
     concurrency-bounded job start; returns `analysis_id` + `session_token`.
   - `GET /research-intelligence/analyses/{id}` - session-scoped status/stages
     and final result.
   - `GET /research-intelligence/analyses/{id}/export?format=markdown|json` -
     evidence-preserving report export.
   - Jobs live in memory only, expire after a TTL and are deleted on expiry.
4. `app/core/rate_limit.py` - configurable in-memory per-client sliding-window
   limiter with `Retry-After`.
5. `app/services/research_intelligence/report.py` - deterministic Markdown and
   JSON report builders that preserve paper references and evidence provenance.
6. `app/main.py` - generic exception handler (no stack traces to clients) and
   optional rate limit headers.
7. Tests for public access without auth, session isolation, rate limiting,
   partial provider failure, export validity, job expiry/cleanup and input
   validation.

### Frontend changes

1. Remove dashboard/sidebar routes, guest identity, auth provider, guest
   workspace persistence and old workspace feature screens from the app.
2. New public shell: minimal navbar (Research Intelligence, How It Works,
   Academic Sources, About, FAQ, Start Research), landing page focused on
   evidence-backed research gap discovery, footer.
3. `/research`: focused topic form (topic, optional research question,
   discipline, year range, keywords, advanced options) with honest staged
   progress from backend job status.
4. Research report UI: Overview, Literature Landscape, Research Themes,
   Research Limitations, Future Directions, Potential Research Gaps (flagship,
   prominent, expandable with evidence/contradictions/coverage), Research
   Questions, Supporting Evidence, References, Export. Partial/failed/no-result
   states and provider status are explicit.
5. Export: Markdown, JSON (server-generated, evidence preserved), and Print /
   Save as PDF (browser print). PDF is not generated server-side because no
   reliable PDF generator is installed.
6. Uses `sessionStorage` only to keep the current temporary analysis
   reference (`analysis_id` + session token) in the tab; results are not
   persisted in any account.
7. Frontend tests for landing, research workflow, results, evidence expansion,
   export, partial/failed states and mobile navigation.

## 3. Milestones and Commit Plan

| # | Milestone | Commit scope |
|---|-----------|--------------|
| 1 | Product and architecture audit | `docs(product): add research intelligence transformation audit and roadmap` |
| 2 | Public research API engine + session isolation + export | `feat(research): add public evidence-backed research intelligence API` |
| 3 | Public API hardening (rate limits, error handling, config) | `fix(api): harden public research endpoints and rate limits` |
| 4 | Frontend public shell and homepage (remove dashboard/auth/guest UI) | `refactor(frontend): replace dashboard shell with public research shell` |
| 5 | Research topic input, staged retrieval flow and report UI | `feat(research): build public research intelligence workflow and results UI` |
| 6 | Regression tests and documentation | `test(research): add public research workflow regression coverage` / `docs(product): document public research intelligence architecture` |

Each milestone is committed separately with only its files staged and pushed to
`origin/main`, verifying the remote SHA.

## 4. Implementation Status (2026-12-23)

All milestones are implemented and pushed:

- Milestone 1: `e0702b1` `docs(product): add research intelligence transformation audit and roadmap`.
- Public API engine, session isolation, rate limits, safe errors and report exports: `d98ddae` `feat(research): add public evidence-backed research intelligence API`; CORS header follow-up `ce0e5ae` `fix(api): allow public research session header in CORS`.
- Frontend public shell, landing page, `/research` workflow, evidence-first report, expandable potential gaps, Markdown/JSON export and print PDF: `1abf9af` `feat(frontend): launch public research intelligence experience`.

Final verification:

- Backend: `pytest backend/tests -q` → **92 passed, 2 skipped** (opt-in live provider tests skipped offline).
- Frontend: `npm test` → **22 passed** across 5 files; `npm run lint` → clean; `npm run build` → passed.
- Changes vs. original target: the dedicated "Public API hardening" milestone was folded into the public API commit and CORS follow-up; PDF export is browser print/save-as-PDF only (no server PDF library); public jobs and rate limits are in-memory and require a single backend worker process.

### Known limitations

- No browser/E2E test run (jsdom + Testing Library only); responsive layout was not browser-verified in this transformation.
- Public jobs live in process memory and are lost on restart; horizontal scaling would need a shared job store.
- Optional local AI remains unavailable unless Ollama is running locally; deterministic results do not depend on it.

