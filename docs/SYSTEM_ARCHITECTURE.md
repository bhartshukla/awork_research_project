# System Architecture (Current)

## Overview
- **Frontend:** React 18 + Vite + TypeScript + Tailwind CSS (feature-based folders under `frontend/src/features`).
- **Backend:** Python FastAPI modular layout (`backend/app/api`, `services`, `integrations`, `repositories`, `schemas`, `core`).
- **Data (current phase):**
  - Firebase/Firestore is optional for authenticated flows when configured; backend also supports a **local dev store** JSON file for development (see `repositories/store.py`).
  - Guest/local-first behavior is being specified in product docs; implementation is in progress per the main prompt.
- **AI:** Optional local **Ollama** integration (`/ai/*`, status endpoint). No paid LLM APIs required by design.

## Frontend routing (high level)
Defined in `frontend/src/app/router.tsx`:
- Public: `/`, `/login`
- Protected (current): `/dashboard`, `/projects`, `/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/compare`, `/ai-assistant`, `/citations`, `/notes`, `/reports`, `/profile`, `/settings`

## Backend API
- Prefix: `/api/v1` (see `core/config.py`)
- Routers: health, auth, projects, research, papers, pdf, ai, notes, reports, citations, activity, evidence (see `api/router.py`).

## Key design rules (target)
- **Source-first:** factual research outputs must be traceable to sources/evidence via the existing evidence pipeline where applicable.
- No fabricated citations/metadata.
- Provider failures must degrade gracefully (do not break the whole app).