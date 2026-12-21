# AWORK.RE — Local Setup Guide

## Prerequisites
- **Node.js** 20+ (tested on v24.22.3)
- **Python** 3.11+ (tested on 3.12.6)
- **Ollama** (optional, for local AI features)

## 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

## 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`. In local development mode (without Firebase keys), click **Enter Local Workspace** on `/login` to test all features immediately.

## 3. Ollama Setup (Optional Local AI)

1. Install Ollama from https://ollama.com
2. Pull the lightweight model:
   ```powershell
   ollama pull qwen2.5:1.5b
   ```
3. Ensure Ollama is running on `http://localhost:11434`.

## 4. Optional Academic Provider Configuration (Phase 6A)

No paid keys are required. OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, and DOAJ work with public endpoints (optional keys raise rate limits). Unpaywall full-text lookup requires a contact email per Unpaywall policy (`UNPAYWALL_EMAIL`); CORE requires `CORE_API_KEY`; NCBI optionally uses `NCBI_API_KEY` and `NCBI_EMAIL`. Missing optional keys are reported as `not_configured` and skipped gracefully.

Additional tunables (defaults in `backend/.env.example`): `PROVIDER_TIMEOUT_SECONDS`, `PROVIDER_MAX_RETRIES`, `PROVIDER_RETRY_BASE_SECONDS`, `PROVIDER_RETRY_MAX_SECONDS`, `PROVIDER_CACHE_TTL_SECONDS`, `FULLTEXT_TIMEOUT_SECONDS`, `FULLTEXT_MAX_CONCURRENT_DOWNLOADS`, `GAP_MAX_PAPERS`.

## 5. Opt-In Live Provider Validation (Phase 6A)

The normal backend test suite stays offline; the live validation harness is skipped unless explicitly enabled:

```powershell
cd backend
$env:RUN_LIVE_PROVIDER_TESTS = "1"
.\.venv\Scripts\python.exe -m pytest tests/test_live_providers_opt_in.py -s -q
```

It runs a real provider health probe and a full Gap Explorer analysis against live academic providers/full-text hosts, prints JSON summaries, and asserts provenance/page-number/classification, question/contradiction, coverage-scope, and AI-interpretation field/count invariants. Optional controls: `LIVE_TEST_TOPIC`, `LIVE_TEST_MAX_PAPERS` (default 6), `LIVE_TEST_PROVIDERS` (comma-separated subset), and `LIVE_TEST_USE_AI=1` (requests local Ollama synthesis; default off). It uses an isolated temporary development store and never modifies workspace data. See `docs/API_PROVIDER_STATUS.md` for the 2026-12-21 live run results and `docs/PHASE_6A_FINAL_REPORT.md` for the final A-N report.

## 6. Post-Coding Firebase & API Credentials

When ready to connect real Firebase & optional academic keys:
1. Create a Firebase project on the **Spark (Free)** plan.
2. Enable **Authentication → Google Sign-In** and **Cloud Firestore**.
3. Copy your Firebase Web SDK keys into `frontend/.env` (`VITE_FIREBASE_*`).
4. Download a Firebase Admin service account JSON (keep it out of Git) and set `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_PATH` in `backend/.env`.
5. Optionally add `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `UNPAYWALL_EMAIL`, `CORE_API_KEY`, `NCBI_API_KEY`, and `NCBI_EMAIL` in `backend/.env`.

