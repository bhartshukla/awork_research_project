# AWORK.RE — Local Setup Guide

## Prerequisites
- **Node.js** 20+ (tested on v24.22.3)
- **Python** 3.11+ (tested on 3.12.6)
- **Ollama** (optional, for local AI synthesis)

## 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

Run the public API as a **single worker process**: public analyses are temporary in-memory jobs, so multiple workers would not share job state.

## 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`. No account or login is required. Enter a research topic on the homepage or `/research` and start the analysis. The frontend uses `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`) and no Firebase keys or auth configuration.

## 3. Ollama Setup (Optional Local AI)

1. Install Ollama from https://ollama.com
2. Pull the lightweight model:
   ```powershell
   ollama pull qwen2.5:1.5b
   ```
3. Ensure Ollama is running on `http://localhost:11434`.

Public analyses default to `use_ai=false`. Set `PUBLIC_RESEARCH_ALLOW_AI=false` in `backend/.env` to reject AI requests entirely; when Ollama is unavailable, public and legacy endpoints report AI unavailability and keep deterministic results.

## 4. Optional Academic Provider Configuration

No paid keys are required. OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed and DOAJ work with public endpoints (optional keys raise rate limits). Unpaywall full-text lookup requires a contact email per Unpaywall policy (`UNPAYWALL_EMAIL`); CORE requires `CORE_API_KEY`; NCBI optionally uses `NCBI_API_KEY` and `NCBI_EMAIL`. Missing optional keys are reported as `not_configured` and skipped gracefully.

Additional tunables (defaults in `backend/.env.example`): `PROVIDER_TIMEOUT_SECONDS`, `PROVIDER_MAX_RETRIES`, `PROVIDER_RETRY_BASE_SECONDS`, `PROVIDER_RETRY_MAX_SECONDS`, `PROVIDER_CACHE_TTL_SECONDS`, `FULLTEXT_TIMEOUT_SECONDS`, `FULLTEXT_MAX_CONCURRENT_DOWNLOADS`, `GAP_MAX_PAPERS`, `PUBLIC_RESEARCH_*`, `RATE_LIMIT_*`.

## 5. Public Research Intelligence Configuration

- `PUBLIC_RESEARCH_ENABLED=true` — master switch for `/api/v1/research-intelligence/*`.
- `PUBLIC_RESEARCH_ALLOW_AI=true` — whether visitors may request optional local Ollama synthesis (frontend sends `use_ai: false` unless the visitor opts in).
- `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS=3` — concurrent running analyses.
- `PUBLIC_RESEARCH_MAX_RETAINED_JOBS=200` — retained in-memory jobs.
- `PUBLIC_RESEARCH_JOB_TTL_SECONDS=1800` — job lifetime before automatic purge.
- `RATE_LIMIT_ENABLED=true`, `RATE_LIMIT_WINDOW_SECONDS=60`, `RATE_LIMIT_ANALYZE_PER_WINDOW=6`, `RATE_LIMIT_STATUS_PER_WINDOW=180`, `RATE_LIMIT_PROVIDERS_PER_WINDOW=30`, `RATE_LIMIT_EXPORT_PER_WINDOW=30`, `RATE_LIMIT_MAX_TRACKED_CLIENTS=10000`.
- CORS origins are configured by `CORS_ORIGINS`; `X-Research-Session`, `Authorization` and `Content-Type` headers are allowed.

## 6. Verification

```powershell
backend\.venv\Scripts\python.exe -m pytest backend\tests -q
cd frontend
npm test
npm run lint
npm run build
```

## 7. Opt-In Live Provider Validation

The normal backend test suite stays offline; the live validation harness is skipped unless explicitly enabled:

```powershell
cd backend
$env:RUN_LIVE_PROVIDER_TESTS = "1"
.\.venv\Scripts\python.exe -m pytest tests/test_live_providers_opt_in.py -s -q
```

It runs a real provider health probe and a full Gap Explorer analysis against live academic providers/full-text hosts using an isolated temporary store. Optional controls: `LIVE_TEST_TOPIC`, `LIVE_TEST_MAX_PAPERS` (default 6), `LIVE_TEST_PROVIDERS` (comma-separated subset) and `LIVE_TEST_USE_AI=1`. See `docs/API_PROVIDER_STATUS.md` and `docs/PHASE_6A_FINAL_REPORT.md`.

## 8. Legacy Authenticated API (Internal, Not Used by Public UI)

The legacy authenticated endpoints remain in the backend for backward compatibility. If you need them, configure Firebase Admin (`FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH`) or use the local development JSON store outside production; never commit service-account JSON files or `.env` files.
