# API Specification — AWORK.RE Public Research Intelligence API

Base URL (local): `http://localhost:8000/api/v1`
Public prefix: `/research-intelligence`
Content type: `application/json` except exports.

## 1. Authentication & Session Model

- Public endpoints require **no account or Authorization header**.
- `POST /analyses` returns a one-time `session_token`. The client must send it as header `X-Research-Session: <token>` on status/export requests.
- Server stores only `SHA-256(token)` in job state; verification uses constant-time comparison.
- Unknown `analysis_id`, missing header and wrong token all return the **same** `404` response (`error.code = NOT_FOUND`, message `Analysis session was not found.` style) to prevent enumeration.
- Sessions are temporary; TTL default 1800 s (`PUBLIC_RESEARCH_JOB_TTL_SECONDS`, minimum enforced 30 s). No workspace/user persistence.
- Responses on public endpoints carry `Cache-Control: no-store`.

## 2. Common Headers

Request headers:
- `Content-Type: application/json` for POST.
- `X-Research-Session: <token>` on GET status/export.
- `X-Request-ID: <8–64 chars [A-Za-z0-9._-]>` optional; invalid/missing replaced with server-generated ID.

Response headers:
- `X-Request-ID` (echoed/generated)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`
- `Strict-Transport-Security` when `APP_ENV=production`
- `Cache-Control: no-store` on public endpoints
- `Retry-After` on `429` responses

## 3. Error Format

Structured application errors:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Analysis session was not found.",
    "details": null,
    "request_id": "d4f1c0a2e9b34c6f8f1c2a3b4c5d6e7f"
  }
}
```

Validation errors (`422`) and HTTP errors include `detail` and `request_id`:

```json
{ "detail": [...], "request_id": "..." }
```

Could not be reached / unavailable shared state (`503`):

```json
{
  "error": {
    "code": "JOB_STATE_UNAVAILABLE",
    "message": "The research service is temporarily unavailable. Please retry shortly.",
    "details": null,
    "request_id": "..."
  }
}
```

Rate limiter outage (`503`, fail-closed): `error.code = RATE_LIMIT_UNAVAILABLE` with safe retry message.

Body too large (`413`) from middleware:

```json
{ "detail": "Request body is too large.", "code": "PAYLOAD_TOO_LARGE", "request_id": "..." }
```

Unhandled errors return `500` with `error.code = INTERNAL_ERROR`, generic message and `request_id`; no stack traces, provider URLs or secrets.

## 4. Endpoints

### 4.1 `GET /research-intelligence/providers`

Returns configured academic source status without live probing for anonymous visitors.

- Rate limit bucket: `providers` (default 30 / 60s per client).
- `200` response (shape): `{ "checked_at": "...", "probed": false, "states": {...}, "note": "...", "ai": {...}, "providers": [{ "id", "name", "description", "configured", "state", "state_label", "message", "requires_api_key", "supports_full_text" }] }`
- `503 PUBLIC_RESEARCH_DISABLED` if `PUBLIC_RESEARCH_ENABLED=false`.
- Not used by the public frontend (provider UI removed); retained as API contract.

### 4.2 `POST /research-intelligence/analyses`

Validate and start (inline) or queue (worker) a public analysis.

Request body (`PublicResearchRequest`, `extra="forbid"`):

| Field | Type | Rules | Default |
| --- | --- | --- | --- |
| `topic` | string | required, 3–300 chars after whitespace collapse | — |
| `research_question` | string \| null | max 1000, trimmed; blank → null | null |
| `keywords` | string[] | max 20 items, each trimmed ≤120, deduped case-insensitively | `[]` |
| `domain` | string \| null | max 120, trimmed; blank → null | null |
| `year_from` | int \| null | 1800–2100 | null |
| `year_to` | int \| null | 1800–2100; `year_from <= year_to` | null |
| `max_papers` | int | 1–25 | 12 |
| `providers` | string[] \| null | max 10, lowercased/deduped, must be known provider ids | null (all) |
| `include_full_text` | bool | — | true |
| `use_ai` | bool | compatibility field; if true and `PUBLIC_RESEARCH_ALLOW_AI=false` → `400`; public frontend omits it | false |

Unknown fields (e.g., `user_id`, `project_id`) are rejected with `422`.

Responses:
- `202`:

```json
{
  "analysis_id": "uuid",
  "session_token": "url-safe-random-token",
  "status": "running",
  "stages": [],
  "poll_interval_ms": 1000
}
```

  Status is `queued` in worker mode.
- `400` invalid provider/disabled AI request (`BadRequestException`).
- `413 PAYLOAD_TOO_LARGE` body over `PUBLIC_RESEARCH_MAX_REQUEST_BYTES` (default 65536).
- `422` request schema validation failure.
- `429` rate limit exceeded (per resolved client) or active job cap reached; includes `Retry-After`.
- `503` disabled (`PUBLIC_RESEARCH_DISABLED`), retained job cap reached, or shared state unavailable (`JOB_STATE_UNAVAILABLE`).

### 4.3 `GET /research-intelligence/analyses/{analysis_id}`

Poll real status/stages and fetch completed result.

Headers: `X-Research-Session` required.

Response `200` (`PublicResearchJobStatus`):

```json
{
  "analysis_id": "uuid",
  "status": "running | queued | completed | failed",
  "stages": [{ "key": "retrieval_started", "label": "Searching academic sources and collecting literature" }],
  "result": null,
  "error": null,
  "expires_in_seconds": 1700
}
```

- `result` is present only when `status == "completed"`; `error` only when `failed`.
- `status` reflects job lifecycle; inside `result`, `result.status` may be `completed`, `partial`, `no_results` or `failed` depending on corpus/provider outcomes.
- `result.request` is a sanitized summary (no `use_ai`); `result.ai` is neutral default with empty model; AI interpretation lists are empty.
- `404` identical for unknown id/missing token/wrong token/expired/purged job.
- `429` status rate limit (default 180 / 60s).
- `503 JOB_STATE_UNAVAILABLE` when shared store read fails.

### 4.4 `GET /research-intelligence/analyses/{analysis_id}/export`

Headers: `X-Research-Session`.
Query: `format=markdown` (default) or `json` (regex `^(markdown|json)$`).

- `200 markdown`: `text/markdown; charset=utf-8`, `Content-Disposition: attachment; filename="awork-research-report-<shortid>.md"`, body contains exact headings:
  1. Research Overview
  2. Literature Landscape
  3. Research Themes
  4. Author-Reported Limitations
  5. Future Research Directions
  6. Potential Research Gaps
  7. Evidence-Backed Research Questions
  8. Supporting Evidence
  9. References
  10. Export
- `200 json`: `application/json; charset=utf-8`, `Content-Disposition: attachment; filename="awork-research-report-<shortid>.json"`. Top-level includes `report_sections` equal to exact 10 names, `analysis_limitations`, references, evidence, gaps/questions; excludes `ai_status`, `ai_theme_interpretations`, `ai_future_work_interpretations`.
- `400` analysis not completed/ready for export.
- `404` uniform session failure.
- `429` export rate limit (default 30 / 60s).

Exports contain no model names, AI-assisted labels, endpoints, queue/store names or internal diagnostics.

### 4.5 Health & Readiness

| Endpoint | Auth | Response |
| --- | --- | --- |
| `GET /health` | none | `200 {"status":"ok","app_name":"AWORK.RE","environment":"..."}` |
| `GET /health/live` | none | same as `/health` |
| `GET /health/ready` | none | `200 {"status":"ready","checks":{"job_store":"ok","rate_limiter":"ok"}}` or `503` with `not_ready`/`unavailable`; `Cache-Control: no-store`; no backend details |
| `GET /health/services` | none (legacy) | detailed legacy service statuses; not linked in public UI; consider restricting at edge in production |

## 5. Rate Limits

Default sliding windows per resolved client (configurable):

| Bucket | Default limit / window | Setting |
| --- | --- | --- |
| `analyze` | 6 / 60s | `RATE_LIMIT_ANALYZE_PER_WINDOW` |
| `status` | 180 / 60s | `RATE_LIMIT_STATUS_PER_WINDOW` |
| `providers` | 30 / 60s | `RATE_LIMIT_PROVIDERS_PER_WINDOW` |
| `export` | 30 / 60s | `RATE_LIMIT_EXPORT_PER_WINDOW` |

`429` includes `Retry-After` (integer seconds ≥1). Client IP resolution: direct peer by default; `X-Forwarded-For` only when `TRUST_PROXY_HEADERS=true` and peer is in `TRUSTED_PROXY_IPS`; right-most non-proxy hop used.

## 6. Legacy API Boundary

Legacy authenticated routes under `/api/v1` (`auth`, `projects`, `papers`, `reports`, `notes`, `citations`, `gap-explorer`, `workspace`, etc.) remain for backward compatibility and are not used by the public frontend. They are outside the public product contract and should be protected/deprecated separately.

## 7. Versioning & Compatibility

- Prefix `/api/v1` is stable for the public contract.
- `use_ai` remains accepted optional compatibility input but is not echoed and is rejected when AI is disabled (default).
- Removing unused provider status UI does not remove `GET /providers`; it remains non-probing and rate limited.
