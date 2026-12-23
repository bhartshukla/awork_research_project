# AWORK.RE — Public Research Intelligence Platform

**Tagline:** Research Smarter. Discover Deeper. Create Better.

AWORK.RE is a public, account-free research intelligence platform for evidence-backed research gap discovery. Enter a research topic and AWORK.RE retrieves real academic literature from public scholarly sources, extracts verbatim author-reported limitations and future work, derives deterministic themes, coverage and candidate gaps with an evidence trail, suggests evidence-linked research questions, and lets you export the result as Markdown, JSON or PDF (via browser print).

The public workflow has **no login, account, profile, dashboard, projects, library, notes or workspace**. It is built with **React + Vite + TypeScript + Tailwind CSS** on the frontend and **Python + FastAPI** on the backend. Optional local AI synthesis uses **Ollama** and is off by default for public analyses; nothing is sent to a paid LLM API.

## Public Workflow

1. **Homepage** (`/`) — explains the research-intelligence workflow and links to the public research page.
2. **Research page** (`/research`) — enter a topic plus optional research question, discipline, year range, keywords and advanced limits.
3. **Real retrieval & analysis** — the backend job queries public academic sources, deduplicates, attempts open-access full text within safe limits, and extracts verbatim excerpts with provenance.
4. **Results** — Overview, Literature Landscape, Research Themes, Research Limitations, Future Directions, Potential Research Gaps (most prominent and expandable), Research Questions, Supporting Evidence, References, Export.
5. **Export** — Markdown or JSON from the backend, or print/save as PDF in the browser.

Every finding is labeled **“Potential gap in the retrieved literature”**. Results describe only the retrieved corpus and are never proof that research is absent or novel. Provider failures, partial results, missing full text and insufficient evidence are shown explicitly; no references, statistics or progress percentages are fabricated.

## Public Research Intelligence API

Prefix: `/api/v1/research-intelligence`. These endpoints require **no authentication**.

- `GET /providers` — configured academic provider status (no live probing for anonymous visitors).
- `POST /analyses` — validate and queue an analysis; returns `202` with `analysis_id`, a one-time `session_token` and current stages.
- `GET /analyses/{analysis_id}` — poll status, real pipeline stages and the completed result. Requires header `X-Research-Session: <session_token>`.
- `GET /analyses/{analysis_id}/export?format=markdown|json` — download the report. Requires `X-Research-Session`.

Public analyses run as **temporary in-memory jobs** and are never written to Firestore, a JSON store, a user workspace or any account. They expire after `PUBLIC_RESEARCH_JOB_TTL_SECONDS` (default 1800s). Because jobs live in process memory, the public API is designed for a **single backend worker process**; running multiple workers would route polls to a process that does not hold the job. In-memory sliding-window rate limits (`RATE_LIMIT_*`) and bounded active/retained jobs (`PUBLIC_RESEARCH_MAX_ACTIVE_JOBS`, `PUBLIC_RESEARCH_MAX_RETAINED_JOBS`) protect the service. The frontend stores only the current temporary analysis reference in `sessionStorage` for the tab; closing or refreshing the tab reattaches or expires cleanly.

Configuration flags are documented in `backend/.env.example` and `docs/API_DOCUMENTATION.md`.

## Project Structure

```text
awork_research_project/
├── frontend/               # React + Vite + TypeScript + Tailwind CSS public UI
│   ├── src/features/landing/   # Homepage sections and navigation
│   ├── src/features/research/  # Research form, progress, results, evidence, export
│   └── src/services/api.ts     # Public API client (no auth interceptors)
├── backend/                # Python + FastAPI modular monolith
│   ├── app/api/v1/public_research.py     # Public research intelligence API
│   ├── app/services/research_intelligence/  # Report builders
│   └── app/services/gap_explorer/        # Evidence/theme/limitation/gap engine
├── docs/                   # Architecture, API, setup, and product docs
├── TEST_REPORT.md          # Latest frontend/backend test results
└── README.md
```

The legacy authenticated API (`/gap-explorer/*`, projects, papers, notes, reports, citations, PDF, AI assistant, workspace) remains in the backend for backward compatibility, but it is not linked from the public frontend. The public frontend does not include Firebase, auth providers, guest workspace code or old workspace screens.

## Quick Start

See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for full instructions.

1. **Backend:**
   ```powershell
   cd backend
   .\.venv\Scripts\uvicorn app.main:app --reload --port 8000
   ```
2. **Frontend:**
   ```powershell
   cd frontend
   npm run dev
   ```
3. **Verify:**
   ```powershell
   backend\.venv\Scripts\python.exe -m pytest backend\tests -q
   cd frontend; npm test; npm run lint; npm run build
   ```

## Key Documentation

- [docs/PRODUCT_OVERVIEW.md](docs/PRODUCT_OVERVIEW.md)
- [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md)
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
- [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md)
- [docs/TRANSFORMATION_AUDIT_AND_ROADMAP.md](docs/TRANSFORMATION_AUDIT_AND_ROADMAP.md)
- [TEST_REPORT.md](TEST_REPORT.md)
