# Future Integration Guide — AWORK.RE

## 1. Extension Principles

Any future integration must preserve the product contract:
- No fabricated papers/citations/evidence/metrics or global absence claims.
- Public findings remain scoped to retrieved corpus with “Potential gap in the retrieved literature”.
- No account/dashboard/billing UI in the public product unless a deliberate product decision changes it (current non-goal).
- Internal infrastructure details stay hidden from public UI/reports; optional AI stays internal/validated/fail-open.
- Shared state must remain behind interfaces (no correctness dependency on process-local dictionaries).
- New failure modes must degrade gracefully and be visible honestly in coverage/status.

## 2. Adding an Academic Provider

1. Implement provider client under `backend/app/integrations/academic/`, matching existing interface/normalization (title, authors, year, DOI, venue, abstract, URL, OA status, topics, provider IDs).
2. Use shared HTTP resilience helpers: timeout, bounded retries/backoff, `Retry-After`/429 handling, caching, safe error messages.
3. Register provider id/metadata in provider resolution/config and provider health listing; ensure request schema allow-list accepts it.
4. Normalize/dedupe compatibility: DOI/title normalization should merge records and union providers.
5. Full-text: only provide legally accessible OA URLs; never bypass paywalls; fulltext fetch still validates URL/SSRF/content type/size.
6. Add deterministic unit tests with static provider doubles (success, empty, rate-limited, failure) verifying no fabricated records and partial-status reporting.
7. Run pipeline quality tests and update docs (`ENVIRONMENT_CONFIGURATION`, `API_SPECIFICATION` providers note if user-visible status changes).
8. Public UI remains unchanged (provider status chips intentionally removed); provider errors surface in report `provider_statuses`/`provider_errors`.

## 3. Replacing/Adding Shared Job Store or Queue

1. Implement `JobStore` ABC in `backend/app/services/public_research/jobs.py` or a new module: `initialize`, `close`, `create`, `get`, `save`, `delete`, `purge_expired`, `counts`, `enqueue`, `claim_next`, `health`.
2. Requirements:
   - Atomic capacity checks (`max_active`, `max_retained`), never resurrect expired/deleted jobs on save.
   - TTL/expiry semantics aligned to `expires_at`.
   - Worker claims must be exclusive with lease expiry/reclaim; increment attempts.
   - Never store plaintext session tokens.
   - Health returns `(bool, coarse_reason)` with no secrets; failures map to safe 503/readiness.
3. Extend `create_job_store(settings)` selection and `Settings` validator. Update `JOBS` factory/tests.
4. Provide a mirrored in-memory/fake implementation for tests and test concurrency/lease/expiry/outage paths.
5. If moving off Redis, update `docker-compose.yml`, `requirements-redis.txt`, docs and readiness checks.
6. Verify with real infrastructure: multiple API instances polling/exporting, multiple workers competing, crash/lease reclaim, graceful shutdown, load test.
7. Rate limiter: implement `acheck`, `health`, `close`; atomic window trim/count/record; return `(allowed, retry_after)`; configure in `configure_rate_limiter`; fail closed with safe 503 when unavailable.

## 4. Optional Internal AI Provider

Current internal AI is optional Ollama adapter (`app/services/gap_explorer/ai_synthesis.py`), off by default for public. To add/replace a provider:
- Keep provider-independent interface; do not call paid APIs unless a deliberate budget/abuse policy exists (currently prohibited).
- Keep raw retrieval text isolated as untrusted data with prompt-injection instructions.
- Enforce schema/length/count limits and evidence-grounding validation (`validate_ai_suggestions`): cited paper/excerpt IDs must exist, claims must be supported, global absence/novelty rejected, dedupe/caps.
- Preserve deterministic baseline: AI failure/invalid output/empty results never block or replace deterministic results.
- Keep public output sanitized: `run_public_analysis` neutralizes AI status/interpretations and strips `use_ai`; exports hide AI keys/status. Public frontend never sends `use_ai` nor renders AI controls/badges.
- Add unit tests for rejection/validation/failure/timeout and public sanitization.

## 5. Frontend Integrations

- API base is `VITE_API_BASE_URL`; add new public endpoints in `frontend/src/services/api.ts` without auth interceptors or persistent user storage.
- Preserve tab-scoped `sessionStorage` session behavior and expiry handling.
- Keep exact 10 report section names/labels in `ResearchReport.tsx` and exports; any new section requires deliberate product/requirements update across backend report builder, exports, frontend renderer/tests and docs.
- Do not reintroduce provider health chips/refresh/AI toggle/internal terminology; public copy stays result-centric.
- Accessibility: run Vitest, ESLint, build and Playwright mocked E2E (axe + mobile) after UI changes.
- If introducing user accounts/workspace later (explicit new product decision), keep it separate from the account-free public flow and do not break public contracts.

## 6. Export Formats

- To add a format (e.g., server-side PDF): implement in `app/services/research_intelligence/report.py` or a new service; ensure output uses stored analysis only, exact section names, references/evidence provenance, disclaimers, and strips internal AI details.
- Add API route with session validation and rate limit bucket; update `API_SPECIFICATION` and frontend export control; add tests checking no internal terms.
- Paywall/legal: full-text source compliance must be preserved.

## 7. Legacy Authenticated API Modernization

- Legacy routes remain mounted under `/api/v1`; if removing/deprecating, coordinate clients and tests, keep public routes unaffected.
- If exposing old endpoints, ensure authn/authz, rate limits, body limits, error safety and legacy Firebase config are reviewed. Do not let legacy health/service details leak publicly; restrict `/health/services` at edge.
- Data model separation: public jobs stay ephemeral; do not write public analyses into user repositories.

## 8. Observability & Operations

- Add metrics/logs server-side only; never include raw session tokens, full payloads or secrets.
- Alert on readiness 503, Redis latency/evictions, 5xx, 429 rates, job failures/expired leases, provider failure spikes.
- Keep `/health/ready` coarse; detailed diagnostics belong to internal metrics/endpoints protected at edge.

## 9. Rollout Checklist for Integrations

1. Design & threat model update (data, secrets, abuse, failure modes).
2. Feature-flag/config default safe for public (`PUBLIC_RESEARCH_ALLOW_AI=false`, etc.).
3. Unit/integration tests, mocked shared-state tests, Playwright E2E, a11y/mobile.
4. Real-infra verification plan (Redis/Docker/LB/load/provider reliability).
5. Docs updates: `API_SPECIFICATION`, `DATA_MODEL`, `SECURITY_ARCHITECTURE`, `ENVIRONMENT_CONFIGURATION`, `TESTING_STRATEGY`, `DEPLOYMENT_GUIDE`, user guide if UX changes.
6. Incremental conventional commits, explicit staging, no secrets/unrelated files.
7. Staged rollout with readiness/rollback plan and monitoring.
