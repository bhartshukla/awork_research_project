# System Architecture (Current)

## Overview
- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS (feature-based folders under `frontend/src/features`).
- **Backend:** Python FastAPI modular layout (`backend/app/api`, `services`, `integrations`, `repositories`, `schemas`, `core`).
- **Data (current phase):**
  - Firebase/Firestore is optional for authenticated flows when configured; backend also supports a **local dev store** JSON file for development (see `repositories/store.py`).
  - Guest/local-first behavior is implemented for the existing app: guest identity in `localStorage`, API-first guest repository with IndexedDB mirror/fallback (`frontend/src/services/guestDb.ts`, `guestWorkspace.ts`), and confirmed workspace reset. Since 2026-12-19, Settings reset calls `DELETE /api/v1/workspace/reset` to purge backend records for the active identity when reachable; the frozen landing-page copy still describes the older behavior.
- **AI:** Optional local **Ollama** integration (`/ai/*`, status endpoint). No paid LLM APIs required by design. When Ollama is unavailable, AI endpoints/UI report AI unavailability rather than source-retrieval failure.

## Frontend routing (current)
Defined in `frontend/src/app/router.tsx`:
- Public/entry: `/` (landing). The app routes are also directly accessible in guest mode; `/login` is no longer used as app entry and routes are not wrapped in `ProtectedRoute`.
- Guest-accessible app routes: `/dashboard`, `/projects`, `/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/compare`, `/ai-assistant`, `/citations`, `/notes`, `/gap-explorer`, `/reports`, `/profile`, `/settings`.
- Unknown/fallback paths redirect to the landing page (`/`), consistent with no mandatory auth gate.

## Backend API
- Prefix: `/api/v1` (see `core/config.py`)
- Routers: health, auth, projects, research, papers, pdf, ai, notes, reports, citations, activity, evidence, gap_explorer (see `api/router.py`).

## Phase 6A — Research Gap Explorer architecture
- **Provider layer** (`backend/app/integrations/academic/`): `base.py` provides bounded request timeouts, bounded exponential-backoff retries, Retry-After/429 handling, GET caching, provider state tracking (`available`, `no_results`, `rate_limited`, `temporarily_unavailable`, `not_configured`, `partial_results`, `request_failed`, `not_checked`), and shared DOI/title normalization. `registry.py` registers OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE, and DOAJ in deterministic order. Unpaywall OA-location lookup is optional via `UNPAYWALL_EMAIL`. `NormalizedPaper` gained additive fields (`external_ids`, `full_text_urls`, `references`, `providers`, `metadata`) while preserving existing discovery behavior.
- **Gap Explorer services** (`backend/app/services/gap_explorer/`):
  - `fulltext.py`: bounded concurrent open-access full-text retrieval (PDF and Europe PMC JATS XML), safe public URL validation, size/type limits, section splitting, caching.
  - `mining.py`: verbatim excerpt mining with complete provenance, deterministic themes/coverage/gaps/questions, AI JSON parsing and evidence/provenance validation with claim rejection.
  - `ai_synthesis.py`: optional local Ollama adapter; availability/model checked before generation; never required.
  - `service.py`: orchestration of retrieval → deduplication/ranking → full-text enrichment → evidence mining → deterministic findings → optional validated AI suggestions → persistence; also refresh, save-to-notes, create-report, provider health, ownership enforcement.
- **Persistence**: `gap_analyses` collection via `UserScopedRepository` (Firestore when configured, local dev JSON store otherwise); included in workspace export/reset. No breaking migration of existing collections.
- **API**: `/api/v1/gap-explorer/*` router (`backend/app/api/v1/gap_explorer.py`): start analysis, list/get, status, supporting evidence, refresh, save findings to Notes, create report, provider health (`?probe=true` optional). All require auth and enforce ownership.
- **Frontend**: `frontend/src/features/gap-explorer/` (`GapExplorerPage.tsx`, `GapEvidence.tsx`, `format.ts`), API helpers in `frontend/src/services/api.ts`, additive types in `frontend/src/types/index.ts`, lazy route `/gap-explorer` in `router.tsx`, nav entry in `AppLayout.tsx`.
- **Evidence rules**: findings labeled **“Potential gap in the retrieved literature”**; snippets are verbatim with paper ID, DOI/canonical URL, provider(s), year, section, excerpt, access level, extraction timestamp, and extraction method; optional page number only from an exact unique match against extracted PDF per-page text and never inferred; corpus coverage is observed retrieved-corpus coverage only; AI outputs are labeled suggestions and rejected if not grounded in cited excerpts or if they assert global absence/novelty overclaims.

## Key design rules (target)
- **Source-first:** factual research outputs must be traceable to sources/evidence via the existing evidence pipeline where applicable.
- No fabricated citations/metadata.
- Provider failures must degrade gracefully (do not break the whole app).