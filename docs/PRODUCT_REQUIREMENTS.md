# Product Requirements — AWORK.RE

## 1. Product Identity

- **Name:** AWORK.RE
- **Category:** Academic Research Intelligence Platform
- **Tagline:** Research Smarter. Discover Deeper. Create Better.
- **USP:** Evidence-Backed Research Gap Discovery — *“Don't just find research. Discover what research is missing.”*
- **Primary promise:** Turn a research topic into a transparent, evidence-linked Research Intelligence Report derived only from real retrieved literature, with every potential gap traceable to verbatim source excerpts.

## 2. Target Users

- Students and early-career researchers exploring a new topic.
- Researchers preparing a literature review or scoping a study.
- Supervisors, reviewers and innovation teams who need a fast, source-grounded view of a field.
- Users who need a quick, no-signup evidence trail they can inspect and export.

## 3. Product Principles (Non-Negotiable)

1. **Result-centric, not account-centric.** The public product is homepage → topic input → real progress → final Research Intelligence Report → evidence inspection → export.
2. **Evidence before conclusions.** No paper, citation, excerpt, page number, statistic, metric or finding may be fabricated.
3. **Honest scope.** Findings describe only the retrieved corpus. Gap findings are always labelled **“Potential gap in the retrieved literature”** and are never proof that research is absent or novel.
4. **No global absence claims.** The product never states or implies that research on a topic does not exist in the wider literature.
5. **Real progress only.** Progress shows actual pipeline stage labels; no estimated percentages, simulated progress bars or invented counts.
6. **Account-free by design.** No login, registration, profile, dashboard, workspace, saved library, billing or subscription.
7. **Hide internal machinery.** Public UI, reports and exports do not expose model names, AI provider details, API keys/endpoints, backend/framework names, database/store names, queue names, logs or configuration.
8. **Optional AI, fail-open to deterministic output.** AI is internal, off by default for public analyses (`PUBLIC_RESEARCH_ALLOW_AI=false`), never required, never treated as proof, and any internal suggestion must be evidence-grounded and strictly validated. Public responses hide AI status/model/internal diagnostics.
9. **Accessible and mobile-first.** The public journey must be usable by keyboard and assistive technology, on mobile and desktop, and printable to PDF.
10. **Operable at scale.** Shared job state and rate-limit state must live behind interfaces that support multi-instance/load-balanced deployment without correctness depending on a single process-local dictionary.

## 4. In Scope (Public Product)

### 4.1 Homepage (`/`)

- Clear centered hero headline (“Don't just find research. Discover what research is missing.”), topic input and CTA navigating to `/research`; no preview image card in the hero.
- Site branding uses `frontend/public/logo.png` for the logo and `frontend/public/favicon.png` for favicons (no SVG logo/favicon assets).
- Explanation of the workflow, academic sources, evidence-first approach, FAQ, privacy/session facts and final CTA.
- Navigation only to public sections; no dashboard/login/workspace destinations.

### 4.2 Research Page (`/research`)

- Topic input (required, 3–300 chars).
- Optional: research question, academic discipline, comma-separated keywords, year range, maximum unique papers (1–25), open-access full-text toggle.
- Client-side validation and safe server error display.
- Auto-start from homepage query (`?topic=...&autostart=1`).
- Tab-scoped reattach after refresh via `sessionStorage` (`analysis_id`, token, topic, startedAt); results are never persisted in browser storage.
- Real async progress with real stage labels and no percentages.
- Final report with evidence inspection and export controls.
- Clear states: idle, running, completed, partial/no results, failed (retry), expired session (notice + start new).

### 4.3 Research Intelligence Report

Exactly 10 sections, in this order, with these exact names:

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

Required behavior:

- **Research Overview:** topic, question, discipline, keywords, year range, corpus coverage, provenance, analysis status and gap status, provider availability/errors when relevant.
- **Literature Landscape:** unique retrieved records, coverage levels (full text / abstract / metadata), open-access status, provider health/partial failures, publication years, coverage facets (topics, methods, datasets, populations, under-represented facets within retrieved corpus).
- **Research Themes:** recurring themes observed in retrieved records with paper count, basis/explanation, terms and explicit “single record” caveat where applicable.
- **Author-Reported Limitations:** verbatim author-reported limitation excerpts with full provenance; explicit empty state when none extracted.
- **Future Research Directions:** verbatim author-reported future-work excerpts with full provenance; separated from system-observed gaps.
- **Potential Research Gaps:** each candidate labelled “Potential gap in the retrieved literature”, with specific title, description, gap class, gap type, evidence strength/confidence explanation (not proof), supporting papers/excerpts, evidence coverage, contradictory/complicating evidence if mapped, disclaimer, and expandable evidence provenance.
- **Evidence-Backed Research Questions:** suggested questions linked to a gap (`gap_id`, `gap_title`), rationale, possible research direction, supporting evidence, suggestion-not-finding disclaimer.
- **Supporting Evidence:** verbatim excerpts with paper ID/title, DOI/canonical URL, academic source, year, section, access level, extraction method, timestamp, truncation/original-excerpt metadata and page number only from exact page matches.
- **References:** generated from retrieved metadata only; includes DOI/canonical URL, providers, access level, evidence IDs; no invented bibliographic data.
- **Export:** Markdown and JSON downloads from the backend (session-protected), plus browser Print / Save as PDF; exports contain only retrieved/derived content and no internal AI/provider/configuration details.
- Report section navigation links exactly match the 10 section names.

### 4.4 Export

- `GET /analyses/{id}/export?format=markdown|json` with `X-Research-Session`.
- Markdown and JSON must include the 10 section names and preserve references/evidence provenance.
- JSON `report_sections` array equals the exact 10 names above.
- Exports never include AI status, model names, AI-assisted theme/future-work interpretation blocks or deterministic-vs-AI origin internals.
- PDF is produced by browser print styles; no server-side PDF generation is required for the public product.

### 4.5 Minimal Help / Legal

- Public landing FAQ covers evidence, gaps, sources, session handling and AI transparency.
- Footer/legal links exist for public information without account flows.
- Privacy wording: no account/saved workspace, temporary session, rate limits, do not submit confidential or personal information, no anonymity promise.

## 5. Explicit Non-Goals (Public Surface)

- Login, registration, OAuth, Firebase auth UI, profile or account settings.
- Dashboard, sidebar workspace, saved projects, library, notes, history, activity feed or collaboration.
- Billing, subscriptions, paywalls or paid AI API usage.
- User data persistence or user-scoped storage for public analyses.
- Exposing live provider probing, API keys, model names, internal backend/database/queue/provider configuration in public UI or reports.
- Server-side PDF generation for the public flow (browser print is the supported PDF path).
- Claims of systematic review completeness or proof of research absence.

## 6. Functional Requirements by Area

### 6.1 Input Validation

- Public request schema is strict (`extra="forbid"`): account/project/user fields rejected.
- Topic 3–300 chars after whitespace normalization; question ≤1000; domain ≤120; keywords ≤20 deduped; year 1800–2100 with `year_from ≤ year_to`; max papers 1–25; providers ≤10 known ids; body ≤64 KB default.
- Frontend mirrors validation; invalid input never starts an analysis.
- Oversized public request body returns `413` with safe JSON (`PAYLOAD_TOO_LARGE`, `request_id`).

### 6.2 Analysis & Sessions

- `POST /analyses` returns `202` with `analysis_id`, one-time `session_token`, status and optional real stages.
- Token is stored server-side only as SHA-256 hash; verification is constant-time.
- Unknown ID, missing token and wrong token all return the same `404` (`NOT_FOUND`).
- Jobs expire automatically (`PUBLIC_RESEARCH_JOB_TTL_SECONDS`, default 1800 s, minimum 30 s).
- Bounded active/retained jobs; exceeding active limit returns safe `429` with `Retry-After`; retained limit returns safe `503`.
- Expired sessions clear browser state and show an explicit notice.
- Failed jobs return a safe message with retry; partial source failures produce partial results with visible coverage disclosure.

### 6.3 Reliability & Operations

- Liveness: `GET /api/v1/health`, `/health/live`.
- Readiness: `GET /api/v1/health/ready` checks shared job store and rate limiter, returns `503` with coarse `{job_store, rate_limiter}` status only.
- Graceful shutdown cancels in-flight inline tasks/records failure state and closes shared-state clients.
- Multi-instance/load-balanced deployment supported through Redis job store + Redis rate limiter + worker mode.
- Reverse-proxy awareness: forwarded client IP only trusted when explicitly configured; right-most non-proxy hop used.

## 7. Non-Functional Requirements

- **Performance:** status polling is lightweight; frontend polls at the server/interval hint (~1 s) with bounded retries; retrieval time bounded by provider/full-text timeouts.
- **Scalability:** API layer is stateless in worker/Redis mode; worker pool scales horizontally; queue claims use leases so crashed workers' jobs are reclaimable.
- **Security:** strict validation, request limits, rate limiting, safe errors + request IDs, security headers, CORS allow-list, SSRF/metadata protection in full-text retrieval, prompt-injection isolation for optional AI, no secret exposure.
- **Accessibility:** semantic landmarks, skip link, labelled controls, keyboard-operable sections, `aria-expanded` on evidence toggles, WCAG AA contrast on audited pages, automated axe checks passing on homepage and report (Chromium desktop).
- **Responsive:** no horizontal overflow on mobile viewport (Pixel 7 tested).
- **Observability:** structured logging of internal errors with request ID; clients receive safe messages only.

## 8. Acceptance Criteria

1. Homepage has no login/dashboard/workspace links and no internal provider/model/config language.
2. Topic from homepage starts an analysis and shows real stages until completion.
3. Report exposes exactly the 10 sections with exact names and matching navigation labels.
4. Every gap shows the label “Potential gap in the retrieved literature”, disclaimer, and expandable evidence with provenance; questions link to a gap.
5. Markdown/JSON exports return `200`, contain all 10 sections and hide AI/internal details; missing/wrong token returns uniform `404`; expired job returns `404`.
6. No fabricated papers/gaps/citations/metrics/percentages; empty/partial states are explicit.
7. Backend unit/integration suite passes; frontend unit tests, ESLint, production build pass; Playwright mocked E2E (desktop + mobile + accessibility) passes; live full-stack browser journey passes when external sources are reachable.
8. Docker/Redis/multi-instance path is documented honestly; live verification is required in target infrastructure where Docker/Redis are absent locally.

## 9. Product Metrics (Not Fabricated UI Metrics)

The public UI must not display invented confidence percentages, completion percentages or corpus-wide claims. Allowed counts are real counts from the current retrieved corpus only (e.g., “3 of 12 retrieved papers”), clearly scoped to that analysis.
