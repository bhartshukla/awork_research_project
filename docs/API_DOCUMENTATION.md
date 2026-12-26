# AWORK.RE — API Documentation

Base URL: `/api/v1`

## Public Research Intelligence API (no authentication)

These endpoints power the public `/research` workflow. They require **no `Authorization` header** and never touch Firestore, the local JSON store or any user workspace. Each analysis is a temporary in-memory job protected by a one-time session token and expires automatically.

### `GET /research-intelligence/providers`

Returns configured academic provider status (`probed: false`, no live probe for anonymous visitors) and optional local AI availability.

- Rate limit bucket: `RATE_LIMIT_PROVIDERS_PER_WINDOW` (default 30 / 60 s per client).
- Returns `503` with error code `PUBLIC_RESEARCH_DISABLED` when `PUBLIC_RESEARCH_ENABLED=false`.

### `POST /research-intelligence/analyses`

Validates and queues a public research analysis. Returns **`202 Accepted`** immediately.

Request body (extra fields such as user/project IDs are rejected):

| Field | Type | Rules |
|---|---|---|
| `topic` | string | required, 3–300 chars after whitespace normalization |
| `research_question` | string \| null | optional, max 1000 chars |
| `keywords` | string[] | optional, max 20 unique items, each up to 120 chars |
| `domain` | string \| null | optional, max 120 chars |
| `year_from` / `year_to` | int \| null | 1800–2100; `year_from <= year_to` |
| `max_papers` | int | default 12, 1–25 |
| `providers` | string[] \| null | optional subset of supported providers; default all |
| `include_full_text` | bool | default `true` |
| `use_ai` | bool | default `false`; optional local Ollama only |

Response (`202`):

```json
{
  "analysis_id": "uuid",
  "session_token": "random-one-time-token",
  "status": "running",
  "stages": []
}
```

- The session token is shown only in this response; store it only for the current tab.
- Rate limit bucket: `RATE_LIMIT_ANALYZE_PER_WINDOW` (default 6 / 60 s per client). Returns `429` with `Retry-After`.
- Concurrency: if `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS` (default 3) jobs are running, returns `429` with `Retry-After: 5`. If retained jobs reach `PUBLIC_RESEARCH_MAX_RETAINED_JOBS` (default 200), returns `503` with `Retry-After: 5`.
- `use_ai: true` returns `400` when `PUBLIC_RESEARCH_ALLOW_AI=false`.
- `422` for validation errors; `400` for an unknown provider.

### `GET /research-intelligence/analyses/{analysis_id}`

Requires header `X-Research-Session: <session_token>`. Unknown IDs, wrong/missing tokens and expired jobs all return `404` with the same safe message to prevent enumeration.

Response:

```json
{
  "analysis_id": "uuid",
  "status": "running | completed | failed",
  "stages": [{ "key": "retrieval_started", "label": "Querying selected academic sources" }],
  "result": null,
  "error": null,
  "expires_in_seconds": 1780
}
```

- `stages` are real pipeline checkpoints; there are no estimated percentages.
- `result` is populated only when `status == "completed"` and contains the full evidence-preserving analysis: `status` (`completed | partial | no_results | failed`), `gap_status`, `evidence_status_message`, `overview`, `corpus_note`, `providers_requested`, `provider_statuses`, `provider_errors`, `papers`, `themes`, `coverage`, `coverage_analysis`, `evidence`, `limitations`, `future_work`, `gaps`, `questions`, optional validated `ai_theme_interpretations` / `ai_future_work_interpretations`, and `ai` status. No `userId` or workspace data is included.
- `error` is populated only when `status == "failed"` with a safe message.
- Rate limit bucket: `RATE_LIMIT_STATUS_PER_WINDOW` (default 180 / 60 s per client).
- Jobs expire after `PUBLIC_RESEARCH_JOB_TTL_SECONDS` (default 1800 s); expired jobs are purged and return `404`.

### `GET /research-intelligence/analyses/{analysis_id}/export?format=markdown|json`

Requires header `X-Research-Session: <session_token>`. `format` defaults to `markdown`.

- `markdown` → `text/markdown; charset=utf-8`, attachment filename `awork-research-report-{short_id}.md`.
- `json` → `application/json; charset=utf-8`, attachment filename `awork-research-report-{short_id}.json`.
- Returns `400` “The analysis is not ready for export.” if the job is not completed.
- Returns `404` for unknown/expired sessions.
- Both exports preserve references and evidence provenance; PDF export is performed client-side via browser print.

### Scientific rules enforced in responses

Every finding is labeled **“Potential gap in the retrieved literature”** with provenance (`paper_id`, DOI when available, provider(s), canonical URL, year, section, verbatim excerpt, access level, extraction timestamp, extraction method and optional exact-match page number). `coverage`, `confidence_level` and `confidence_is_proof: false` describe only the retrieved corpus; they are not proof of global absence or novelty. Optional AI suggestions are labeled and only retained after validation against cited excerpts; global-absence/novelty overclaims are rejected with reason `global_absence_or_novelty_overclaim`.

### Public configuration (`backend/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PUBLIC_RESEARCH_ENABLED` | `true` | Feature switch for all public research-intelligence endpoints |
| `PUBLIC_RESEARCH_ALLOW_AI` | `false` | Whether public analyses may request optional local Ollama synthesis |
| `PUBLIC_RESEARCH_MAX_ACTIVE_JOBS` | `3` | Concurrent running public analyses |
| `PUBLIC_RESEARCH_MAX_RETAINED_JOBS` | `200` | In-memory job retention cap |
| `PUBLIC_RESEARCH_JOB_TTL_SECONDS` | `1800` | Temporary job lifetime (min 30) |
| `RATE_LIMIT_ENABLED` | `true` | Enable in-memory sliding-window limits |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Window size |
| `RATE_LIMIT_ANALYZE_PER_WINDOW` | `6` | `POST /analyses` per client per window |
| `RATE_LIMIT_STATUS_PER_WINDOW` | `180` | Polling `GET` per client per window |
| `RATE_LIMIT_PROVIDERS_PER_WINDOW` | `30` | Provider status requests per client per window |
| `RATE_LIMIT_EXPORT_PER_WINDOW` | `30` | Export requests per client per window |
| `RATE_LIMIT_MAX_TRACKED_CLIENTS` | `10000` | Bound on limiter key map |

**Deployment note:** with the default `memory` / `inline` settings, public jobs and rate-limit counters are process-local, so a single backend worker process is required and a restart clears active jobs. Multi-instance deployments should use `redis` for `PUBLIC_RESEARCH_JOB_STORE` and `PUBLIC_RESEARCH_RATE_LIMIT_BACKEND` plus `PUBLIC_RESEARCH_MODE=worker` (see README).

### CORS and errors

- CORS allows configured origins with `Authorization`, `Content-Type` and `X-Research-Session` headers.
- Unhandled server errors return `500` JSON `{ "error": { "code": "INTERNAL_ERROR", "message": "An unexpected error occurred. Please try again.", "details": null } }` with no stack traces or internal details.

---

# Authenticated Workspace API

These endpoints power the connected research workspace (`/dashboard`, `/projects`, `/literature`, `/gap-explorer`, `/landscape`, `/questions`, `/methodology`, `/datasets`, `/planning`, `/library`, `/copilot`, `/activity`, `/settings`). Except for `/health`, they require `Authorization: Bearer <Firebase_ID_Token>` (or a dev-only `dev-local:<uid>:<email>:<name>` token when Firebase Admin is unconfigured outside production). The workspace frontend uses a local guest identity in development; production requires a configured auth token. Data persists via Firestore or the local development JSON store with per-user ownership isolation.

### Health & Auth
- `GET /health` — application health check (public).
- `GET /health/services` — status of Firebase Admin, Ollama and academic providers.
- `GET /auth/me` — authenticated user identity.

### Projects, Research, Papers, PDF
- `GET /projects/{project_id}/workspace`, `PUT /projects/{project_id}/workspace` — read/save the per-project workspace document (methodology, dataset candidates, tasks with optional `depends_on` prerequisites and `milestone_id`, milestones, decisions, selected questions, copilot threads). Requires an owned project; missing workspaces return an empty default until first save. Export/reset (`/workspace/export`, `/workspace/reset`) include project workspaces.
- `GET/POST /projects`, `GET/PATCH/DELETE /projects/{id}` — user research projects (additive fields: `research_objective`, `academic_discipline`, `year_from`, `year_to`, `research_stage`).
- `GET /research/providers`, `GET /research/search`, `GET /research/papers/{paper_id}` — academic discovery with deduplication.
- `GET/POST /papers`, `GET/PATCH/DELETE /papers/{id}` — personal paper library.
- `POST /pdf/extract`, `POST /pdf/analyze` (upload ≤ 20 MB validated PDF or pasted text), `GET /pdf/analyses`, `DELETE /pdf/analyses/{id}`.

### AI Assistant (optional local Ollama)
- `GET /ai/status`, `POST /ai/chat`, `POST /ai/summarize`, `POST /ai/analyze-paper`, `POST /ai/compare-papers`, `POST /ai/generate-research-questions`, `POST /ai/literature-review`.

### Citations, Notes, Reports, Activity, Workspace
- `POST /citations/generate`, `POST /citations/lookup`.
- `GET/POST /notes`, `PATCH/DELETE /notes/{id}`.
- `GET/POST /reports`, `POST /reports/draft`, `GET/PATCH/DELETE /reports/{id}`.
- `GET /activity`.
- `GET /workspace/export`, `DELETE /workspace/reset` — export or purge all records owned by the active identity, including `gap_analyses` and `project_workspaces`.

### Research Gap Explorer (authenticated)
All endpoints require authentication, enforce ownership and persist analyses.

- `POST /gap-explorer/analyses` — run a persisted research gap analysis synchronously. Body: `topic` (required, 3–300 chars), `research_question`, `keywords` (max 20), `domain`, `year_from`, `year_to`, `max_papers` (1–25, default 12), `providers` (subset of `openalex`, `semantic_scholar`, `crossref`, `arxiv`, `europe_pmc`, `pubmed`, `core`, `doaj`; default all), `include_full_text` (default true), `use_ai` (default true; optional local Ollama only), `project_id` (must be owned). Returns the persisted analysis with `status` (`completed | partial | no_results | failed`), provider statuses/errors, papers, themes, corpus coverage, `coverage_analysis` (corpus-scoped topics, method cues, datasets, population cues, publication-year distribution, under-represented/undetected facets with disclaimers), verbatim excerpts, deterministic gaps, questions and AI status.
- `GET /gap-explorer/analyses` — list the active user's saved analyses.
- `GET /gap-explorer/analyses/{analysis_id}` — full persisted analysis.
- `GET /gap-explorer/analyses/{analysis_id}/status` — status/progress snapshot.
- `GET /gap-explorer/analyses/{analysis_id}/evidence` — coverage, excerpts, limitations, future work and paper provenance.
- `POST /gap-explorer/analyses/{analysis_id}/refresh` — re-run retrieval/analysis, incrementing `analysis_version`.
- `POST /gap-explorer/analyses/{analysis_id}/save-notes` — save supported findings/questions to Research Notes.
- `POST /gap-explorer/analyses/{analysis_id}/create-report` — create a Research Report with references from retrieved metadata.
- `GET /gap-explorer/providers/health?probe=true|false` — provider and local AI health; `probe=true` sends a lightweight live request to each configured provider.

Evidence rules (both APIs): every excerpt carries `paper_id`, DOI (if available), provider(s), canonical URL, year, section, verbatim excerpt, access level (`full_text | abstract | metadata`), extraction timestamp, extraction method and optional `page_number` (only from an exact unique whitespace-normalized case-insensitive match on one page of retrieved PDF text; never inferred). Gap findings include `gap_type` (`theoretical | methodological | empirical | contextual | technological`), `gap_class` (`explicit | inferred | unverified_candidate`), `supporting_papers`, conservative `contradictory_evidence` candidates, `evidence_coverage`, `confidence_level`, `confidence_explanation` and `confidence_is_proof: false`. AI gap suggestions, questions and theme/future-work interpretations are retained only after lexical/provenance validation against cited excerpts and are rejected with `global_absence_or_novelty_overclaim` when they assert global absence, first/only studies, confirmed gaps or guaranteed novelty. Saved notes and created reports include validated interpretations with verification disclaimers.
