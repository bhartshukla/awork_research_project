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
- Guest-accessible app routes: `/dashboard`, `/projects`, `/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/compare`, `/ai-assistant`, `/citations`, `/notes`, `/reports`, `/profile`, `/settings`.
- Unknown/fallback paths redirect to the landing page (`/`), consistent with no mandatory auth gate.

## Backend API
- Prefix: `/api/v1` (see `core/config.py`)
- Routers: health, auth, projects, research, papers, pdf, ai, notes, reports, citations, activity, evidence (see `api/router.py`).

## Key design rules (target)
- **Source-first:** factual research outputs must be traceable to sources/evidence via the existing evidence pipeline where applicable.
- No fabricated citations/metadata.
- Provider failures must degrade gracefully (do not break the whole app).