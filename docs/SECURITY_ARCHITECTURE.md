# Security Architecture — AWORK.RE

## 1. Scope & Assets

Protected assets:
- Availability and integrity of the public research service.
- Retrieved/derived analysis data and session tokens.
- Server-side secrets (provider keys, Redis URL credentials, optional AI config, legacy Firebase credentials).
- Server infrastructure via full-text fetching (SSRF/metadata endpoints).
- Backend internals (model/provider names, queue/store details, stack traces, logs, config).

Public product has no accounts, passwords, billing or user data store, which removes credential/payment attack surface but still requires abuse, isolation and data-leak controls.

## 2. Threat Model & Implemented Controls

### 2.1 Input Validation & Abuse Limits

- Strict Pydantic schema for public requests (`extra="forbid"`), bounded lengths/ranges, provider allow-list validation, keyword/provider dedupe and cap.
- Public request body size limited by middleware: `PUBLIC_RESEARCH_MAX_REQUEST_BYTES` default 65,536 bytes; `Content-Length` check plus streaming byte count; returns safe `413 PAYLOAD_TOO_LARGE` with `request_id`.
- Sliding-window rate limits per resolved client for analyze/status/providers/export (`RATE_LIMIT_*`); `429` with `Retry-After`.
- Global bounds: active jobs (`PUBLIC_RESEARCH_MAX_ACTIVE_JOBS`), retained jobs (`PUBLIC_RESEARCH_MAX_RETAINED_JOBS`), job TTL (`PUBLIC_RESEARCH_JOB_TTL_SECONDS`), max papers 25, provider/full-text concurrency/timeout/size limits.
- Shared-state outage fails closed with safe `503` (`JOB_STATE_UNAVAILABLE` / `RATE_LIMIT_UNAVAILABLE`), never bypasses limits silently.

### 2.2 Session & Report Access Control

- Random 32-byte URL-safe session token generated at `POST /analyses`.
- Stored server-side as SHA-256 hash only; compared with `secrets.compare_digest` (constant time).
- Unknown ID, missing header and wrong token produce the **same** `404` response (no enumeration oracle).
- Export/status require valid token; expired/purged jobs return the same `404`.
- Public responses set `Cache-Control: no-store`.
- Raw token exists only in the initial `202` response and browser tab `sessionStorage`; never written to reports, job payload, logs or URLs.

### 2.3 Client IP & Proxy Trust

- Default rate-limit key is the direct peer IP; spoofable forwarding headers are ignored.
- `X-Forwarded-For` is consulted only when `TRUST_PROXY_HEADERS=true` **and** immediate peer is in `TRUSTED_PROXY_IPS` (exact IP or `["*"]`).
- Right-most non-proxy hop is used, preventing client-prepended spoofed addresses from bypassing limits.
- `["*"]` should only be used when the API is not directly reachable (e.g., compose API not published; only nginx published).

### 2.4 SSRF / Metadata / File Safety

- Full-text retrieval validates URLs: HTTPS/public hosts only; blocks loopback, private networks, link-local/metadata addresses and unsafe schemes; validates redirects; enforces content type, size and timeout limits (`FULLTEXT_*`, `MAX_UPLOAD_SIZE_MB`).
- PDFs parsed with bounded extraction; no server-side public file upload or public PDF rendering route is used by the frontend.
- Legacy upload/PDF routes are authenticated/not linked publicly; protect them at the edge if kept deployed.

### 2.5 Prompt Injection & Optional AI

- AI is optional internal infrastructure, off by default for public analyses (`PUBLIC_RESEARCH_ALLOW_AI=false`); public UI never requests it; frontend omits `use_ai`.
- Retrieved source text is treated as untrusted data with explicit isolation instructions; AI output must be JSON validated against schemas and grounded in cited excerpt/paper IDs; global absence/novelty and unsupported claims rejected; caps/dedupe enforced.
- AI failures are fail-open to deterministic output.
- Public output hides AI status/model/rejections/interpretations and strips origin/AI diagnostics from reports/exports.

### 2.6 Error Handling & Information Disclosure

- Structured exceptions return safe messages + `request_id`; unhandled handler logs type server-side and returns generic `500 INTERNAL_ERROR`; no stack traces.
- Readiness exposes only `{job_store, rate_limiter}` coarse states, never Redis URLs/hostnames/secrets.
- Public readme/UI/report remove model names, provider config, queue/database/store terminology, API key hints and `use_ai`.
- FastAPI docs/redoc disabled when `APP_ENV=production`.
- Security headers on all responses: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, HSTS in production; nginx adds static headers.
- Request ID input validated (`^[A-Za-z0-9._-]{8,64}$`); invalid IDs replaced, preventing header/log injection/reflection.

### 2.7 CORS

- Allow-list from `CORS_ORIGINS`; methods GET/POST/PATCH/DELETE/OPTIONS; headers include `Authorization`, `Content-Type`, `X-Research-Session`, `X-Request-ID`; exposed headers `X-Request-ID`, `Retry-After`. Production should list only the exact frontend origin(s) and avoid `*` with credentials.

### 2.8 Secrets & Configuration

- Secrets loaded from environment/`.env` (gitignored); `.env.example` contains no real keys.
- Never commit real provider keys, Firebase service accounts, Redis credentials or AI endpoints to source; Docker Compose uses environment variables/secret injection placeholders.
- Public build does not embed secrets; only `VITE_API_BASE_URL` (public URL) is build-time.
- Legacy health/services endpoint can reveal configuration/provider availability details; do not expose it publicly at the edge (restrict `/api/v1/health/services` to internal monitoring or remove in a future deployment).

## 3. Residual Risks & Operational Requirements

- **No anonymous identity:** session tokens protect report access but are bearer tokens in browser storage for the tab lifetime; do not submit confidential/personal data.
- **Public research abuse:** rate limits/caps protect service but a determined distributed attacker can consume provider quotas; deploy WAF/edge rate limits and provider credentials where possible.
- **Redis security:** Redis must be private (no public port), with TLS/auth in production where supported; current compose keeps Redis internal but unauthenticated on the private network.
- **Reverse proxy correctness:** `TRUST_PROXY_HEADERS` misconfiguration can weaken rate limiting; verify trusted proxy chain and ensure API is not bypassed. Compose `["*"]` relies on API not being published externally.
- **Legacy API exposure:** authenticated legacy routes remain; ensure they are disabled or protected at the gateway if not needed, and never expose local fallback stores publicly.
- **External content:** academic APIs/full-text sources could return malicious files; parsing/downloads are bounded but should run with least privilege/container isolation and monitor resource use.
- **AI disabled default:** if operators enable internal AI, review model output validation, network isolation of Ollama and prompt-injection posture separately.
- **Logging:** ensure logs do not contain raw session tokens or full user payloads; current error logging uses exception type/request ID.
- **CSP on HTML:** FastAPI API responses use restrictive CSP; static nginx HTML currently sets basic headers (no CSP) — consider adding a production CSP at the edge for the SPA.

## 4. Security Verification Status

Verified by automated tests:
- Input validation, oversized body `413`, uniform `404` for missing/wrong/unknown session, expiry handling, session token hash-only persistence, constant-time verification, security headers, request ID validation, safe error bodies, CORS preflight includes `X-Research-Session`, rate-limit `429` + `Retry-After`, limiter fail-closed safe `503`, readiness hides internals, provider/IP trust behavior, mocked Redis shared-state paths, no internal AI details in public responses/exports.

Requires target-environment verification:
- TLS termination and HSTS behind real proxy, WAF/edge rate limits, Redis auth/TLS/network isolation, container least privilege, dependency/container vulnerability scanning, external full-text SSRF tests against live network, load/DoS testing.
