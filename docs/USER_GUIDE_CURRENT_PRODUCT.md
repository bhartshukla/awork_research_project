# AWORK.RE — User Guide for the Current Product

**Audit date:** 2026-12-23  
**Applies to:** current public build (branch `main`, commit `1ebd82d`)  
**Access:** public, no account, temporary in-memory research session

> This guide describes only what the current implementation actually does. It separates public UI features from API-only capabilities and tells you what the product cannot do today.

## 1. What AWORK.RE Is

AWORK.RE is a public academic research intelligence tool. You enter a research topic; it:

1. Searches multiple real academic sources.
2. Retrieves real paper records and attempts legal open-access full text for some of them.
3. Extracts verbatim **author-reported limitations** and **future-work statements** with provenance.
4. Produces deterministic observations about the retrieved corpus: literature landscape, themes, coverage, potential gaps, and evidence-linked questions.
5. Lets you inspect the evidence behind each finding and export the report as Markdown or JSON (or print/save as PDF in your browser).

It is **not** an account-based workspace, a systematic review tool, or a guarantee that a gap is novel. All findings describe **only the retrieved corpus for that single analysis**. A missing paper or topic is never proof that research does not exist.

## 2. Quick Start (Public UI)

### Step 1 — Open the homepage (`/`)

- Enter a research topic of **3–300 characters** in the hero field and click **Discover Research Gaps**.
- You are taken to `/research?topic=...&autostart=1` and the analysis starts immediately with default settings.
- Alternatively click **Start Research** in the navbar or **Start a research analysis** in the page body to open the form without auto-starting.

### Step 2 — Or use the research form (`/research`)

Required:
- **Research topic** — at least 3 characters, max 300. Example: `Artificial Intelligence in Early Mental Health Detection`.

Optional (inside “Optional refinements and retrieval settings”):
- **Research question** — up to 1000 characters (appended to query).
- **Academic discipline** — up to 120 characters (appended to query).
- **Keywords** — comma-separated, max 20 unique terms (first 6 appended to query).
- **Year from / Year to** — whole years 1800–2100; from must be ≤ to. These filter provider results.
- **Maximum unique papers** — 1–25, default 12. Controls the final ranked corpus size.
- **Retrieve open-access full text when legally available** — default ON. Only URLs explicitly exposed by provider metadata or optional Unpaywall are fetched. Paywalls are never bypassed.
- **Use optional local AI synthesis (Ollama)** — default OFF. If the server allows AI and Ollama is reachable, validated AI suggestions may be added and labelled; otherwise deterministic analysis still completes.

Below the form, **Academic sources** shows status chips. Note:
- Optional providers (CORE, Unpaywall) are marked optional and show `Not configured` unless server keys/email are set.
- Configured providers commonly show **Not checked yet** before an analysis; the **Refresh status** button re-reads status but does **not** send a live probe to providers (known limitation).
- You can still start an analysis; provider outcomes are reported in results.

Click **Analyze Research Gaps**.

### Step 3 — Watch progress

The progress panel shows **actual backend stage labels**, for example:
- “Searching 8 academic source(s) and collecting literature”
- “Collected 12 record(s) and deduplicated them to 12 unique paper(s)”
- “Checked open-access full text for 12 paper(s); extracting available evidence”
- “Extracted 6 author-reported limitation(s) and 6 future-work excerpt(s)”
- “Analyzed the literature landscape and coverage across 12 paper(s)”
- “Identified 8 potential gap(s) in the retrieved literature and 6 research question(s)”
- “Analysis complete: …”

There are **no fake percentages or timers**. Keep the tab open; the analysis runs briefly in server memory. At ~35 seconds for a 12-paper real-provider analysis in audit, typical runtime is under a minute but depends on providers and full-text downloads.

### Step 4 — Read the report

The report contains these sections (jump links at the top):

1. **Overview** — status (completed / partial / no papers / failed), topic, request details, corpus counts (abstracts, full-text, metadata-only), years, providers available/failed/not configured, provider error messages, optional AI status.
2. **Literature Landscape** — retrieved paper cards (title, authors, year, DOI/source/PDF links, access level, evidence count, expandable abstract) and corpus coverage facets/trends.
3. **Research Themes** — deterministic themes observed in the corpus (labels, paper counts, terms). AI theme interpretations, if any, appear separately with **AI-assisted** badges.
4. **Research Limitations** — verbatim author-reported limitation excerpts with paper, section, access level and extraction method. Expand/copy as needed.
5. **Future Directions** — verbatim author-stated future-work excerpts, kept separate from system observations/AI output.
6. **Potential Research Gaps (flagship)** — each card is labelled **Potential gap in the retrieved literature** and shows gap class (explicit / inferred / unverified candidate), gap type if present, evidence strength, supporting paper count, excerpt count and coverage. Click **Inspect evidence and details** to see rationale, classification basis, coverage/confidence explanation (not proof), supporting evidence cards, supporting papers with links, mapped contradictory/complicating evidence, and disclaimer.
7. **Research Questions** — suggested questions linked to papers and evidence excerpts; AI-assisted ones are labelled separately. If no evidence is linked, the UI explicitly says it is unsupported.
8. **Supporting Evidence** — all verbatim excerpts with provenance.
9. **References** — numbered references generated from retrieved paper metadata only; DOI/source/PDF links.
10. **Export** — download Markdown or JSON, or print/save as PDF.

### Step 5 — Inspect evidence & export

- **Download Markdown**: server-generated `.md` report containing all sections, references and provenance.
- **Download JSON**: machine-readable report (`report_type: awork_research_intelligence`, schema 1.0) with analysis metadata, coverage, findings, evidence, references, AI status and limitations.
- **Print / Save as PDF**: opens browser print dialog; choose “Save as PDF”. Collapsed gap details are automatically included in print (`print:block`), controls hidden. There is no server-side PDF file.
- If export fails, an inline alert shows the reason; the report remains on screen.

## 3. Reading Results Correctly

### Result statuses

| API status | Meaning |
|---|---|
| `completed` | Retrieval/analysis finished without provider failures flagged; still corpus-scoped. |
| `partial` | Some providers were rate-limited/unreachable/failed; findings cover only what was retrieved. This is common with free public APIs. |
| `no_results` | No papers retrieved for topic/filters; no findings fabricated. |
| `failed` | Analysis failed before completion (or job error); safe message shown, no findings produced. |

### Gap classes

- **Explicit** — directly tied to an author-stated limitation/future-work excerpt.
- **Inferred** — derived deterministically or by AI from patterns/coverage and mapped evidence; weaker than explicit.
- **Unverified candidate** — AI-generated suggestion lacking sufficient validated grounding; treat with caution.

Every gap carries `confidence_is_proof=false` semantics and a disclaimer: a potential gap is not proof research is absent, novel, or publishable.

### Evidence access levels

- `full_text` — extracted from retrieved open-access full text (PDF/JATS XML).
- `abstract` — extracted from retrieved abstract.
- `metadata` — metadata-level observation; no claim text.
- `page_number` is shown only when an exact PDF page text match exists; otherwise omitted.

## 4. Temporary Session, Privacy & Rate Limits

- **No account, no saved workspace, no database persistence** for public analyses. Results live only in backend process memory for this job.
- TTL: default **1800 seconds (30 minutes)**; expired jobs return 404 and are purged on later requests.
- Browser stores only `analysisId` + `sessionToken` in **tab sessionStorage**. Refreshing the same tab reattaches to the running/completed job without starting a new one; a link with a different `?topic=` starts a new analysis. Closing the tab/session storage or job expiry means the report is gone.
- Access to a job/export requires header `X-Research-Session: <token>`. Missing/wrong/unknown tokens all return the same 404 to prevent enumeration.
- **Do not submit confidential or personal information.** Public analyses are temporary and rate-limited but anonymity is not promised.
- **Rate limits (defaults, per client, per 60 s):** analyze 6; status polls 180; provider status 30; export 30. Max 3 concurrently running jobs; max 200 retained jobs. Exceeding returns HTTP 429 with Retry-After; UI displays a wait message.
- Rate-limit/job state is process-local; restarting backend loses all running/completed jobs. Multi-worker deployment is unsupported without a shared store.

## 5. Troubleshooting

| Symptom | Likely Cause / Action |
|---|---|
| “Partial results: some selected providers failed or were rate limited” | Normal when external free APIs return 429/time out. Report uses available providers; retry later may improve coverage. |
| “No papers retrieved” | Narrow/typo topic or restrictive year filter; broaden wording or clear year range and retry. |
| Many “Metadata only” papers, few limitation excerpts | Paywalled/unindexed full text or missing abstract; configure `UNPAYWALL_EMAIL`/`CORE_API_KEY` server-side for better OA enrichment. |
| **Not checked yet** source chips / Refresh does nothing | Known limitation: public `/providers` does not live-probe; status updates from analysis requests. Ignore and run analysis to see actual outcomes. |
| Optional AI checkbox yields “Optional local AI synthesis was requested … not used: Ollama is not reachable” | Ollama is not running at configured `OLLAMA_BASE_URL` or server has `PUBLIC_RESEARCH_ALLOW_AI=false`. Deterministic report is still complete. |
| Temporary session has expired / 404 | Job exceeded TTL, server restarted, or tab belonged to another backend process. Start a new analysis. |
| “Too many requests” / 429 | Per-client rate limit or max 3 active jobs. Wait briefly and retry. |
| Export alert | Token/session expired or network error; rerun analysis if needed. |
| `format=pdf` API returns 422 | Expected: server exports Markdown/JSON only; use browser print for PDF. |

## 6. Running Locally (Developer/Evaluator)

From repository root (see `docs/SETUP_GUIDE.md` for details):

```powershell
# Backend (one worker only for public jobs)
cd backend
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000

# Frontend
cd frontend
npm run dev
```

Open `http://localhost:5173`. Frontend API base defaults to `http://localhost:8000/api/v1` (`VITE_API_BASE_URL`). CORS allows `http://localhost:5173` and `http://127.0.0.1:5173` and headers `Authorization`, `Content-Type`, `X-Research-Session`.

Optional environment variables (backend `.env`):
- `UNPAYWALL_EMAIL` — optional contact email for Unpaywall OA lookup.
- `CORE_API_KEY` — optional CORE API access.
- `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `NCBI_API_KEY`, `NCBI_EMAIL` — optional provider keys.
- `OLLAMA_BASE_URL` (default `http://localhost:11434`), `OLLAMA_MODEL` (default `qwen2.5:1.5b`).
- `PUBLIC_RESEARCH_ENABLED`, `PUBLIC_RESEARCH_ALLOW_AI`, `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS`, `PUBLIC_RESEARCH_MAX_RETAINED_JOBS`, `PUBLIC_RESEARCH_JOB_TTL_SECONDS`, `RATE_LIMIT_*`.

## 7. API-Only Capabilities (Not in Current UI)

- **Choose providers:** `POST /api/v1/research-intelligence/analyses` accepts optional `"providers": ["crossref","arxiv", ...]`. The UI does not expose this selector.
- **Direct API use:** the same endpoints work without auth (token returned by POST used on subsequent GET/export).
- **Legacy authenticated endpoints:** `/api/v1/gap-explorer/*`, projects/papers/notes/reports/workspace still exist server-side and require Authorization; they are not part of the public product UI and are not linked. Do not rely on them for the public journey.

### Minimal API journey

```http
GET /api/v1/research-intelligence/providers

POST /api/v1/research-intelligence/analyses
{"topic":"Artificial Intelligence in Early Mental Health Detection","max_papers":12,"include_full_text":true,"use_ai":false}
→ 202 {"analysis_id":"...","session_token":"...","status":"running","stages":[],"poll_interval_ms":1000}

GET /api/v1/research-intelligence/analyses/{analysis_id}
Header: X-Research-Session: <session_token>
→ status running | completed | failed, stages, result, expires_in_seconds

GET /api/v1/research-intelligence/analyses/{analysis_id}/export?format=markdown
Header: X-Research-Session: <session_token>
→ text/markdown attachment
```

## 8. What the Current Product Cannot Do

- No login, accounts, saved analyses, project folders, library, notes, annotations, citation manager, collaboration, sharing links, or history across tabs/restarts.
- No PDF upload/analysis in the public UI, no literature comparison, no AI chat assistant.
- No provider selection UI, no live provider availability probe, no cost/usage dashboard.
- No server-side PDF export; no DOCX/RIS/BibTeX export.
- Gap discovery is corpus-scoped and quality-limited by retrieved abstracts/full text; it does not verify scientific correctness or global novelty.
- In-memory job/rate-limit design supports one backend worker only unless re-architected.
