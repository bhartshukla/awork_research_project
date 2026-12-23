# AWORK.RE — Product Roadmap After Audit

**Audit date:** 2026-12-23  
**Basis:** `docs/COMPLETE_PRODUCT_AUDIT.md`, `docs/FEATURE_INVENTORY.md`, `docs/MISSING_FEATURES_AND_GAPS.md`, `docs/RESEARCH_INTELLIGENCE_AUDIT.md`, `docs/TECHNICAL_AUDIT.md`, `docs/TEST_AND_VERIFICATION_REPORT.md`.  
**Status:** Recommendations only — **nothing in this roadmap has been implemented, committed, or pushed**.  
**Evidence labels:** Verified / Code-inspected only / Not tested / Blocked.

## 0. Current Baseline (What Exists)

- Public account-free SPA: `/` landing, `/research` analysis workflow.
- Public API: `/api/v1/research-intelligence/{providers, analyses, analyses/{id}, analyses/{id}/export}`.
- Real provider retrieval (8 discovery + optional Unpaywall), deterministic evidence/themes/coverage/gaps/questions, optional Ollama synthesis, Markdown/JSON exports, browser print PDF.
- Verified tests: backend 92 passed / 2 skipped; frontend 22 passed; lint/build clean.
- Live run: partial provider results, 12 papers, 1 full text, 12 excerpts from 2 papers, 8 gaps, 6 questions, exports HTTP 200; AI unavailable.
- Audit report files are uncommitted/untracked; do not commit/push unless the user explicitly asks after review.

## Phase 0 — Audit Review & Scope Decisions (Immediate, Non-Code)

Goals: confirm intended product scope before investing in fixes.

1. Decide whether account/history/library features are permanently out of scope or a later phase (currently deliberately removed).
2. Confirm success criteria for “evidence-backed gap discovery”: e.g., minimum full-text yield, gap dedupe/synthesis quality, provider coverage, acceptable partial rate.
3. Decide deployment topology: single worker (current) vs shared job/rate-limit store (multi-worker).
4. Review whether to commit these audit reports (user decision required).

**Acceptance:** written product decisions recorded; no source changes yet.

## Phase 1 — Evidence Trust & Flagship Quality (P0, Highest Priority)

### 1.1 Extraction cleanup
- Remove heading-only and boilerplate excerpts; filter short/fragmentary sentences; repair PDF hyphenation/line-break artifacts; reject mid-word fragments; keep verbatim text but avoid non-evidence artifacts.
- Preserve exact page provenance semantics (only exact match).
- Add golden regression tests built from real PDF/JATS/text fixtures observed in audit (heading/fragment cases).

**Acceptance:** live-like regression fixtures produce clean limitation/future-work excerpts; no heading-only excerpts; tests assert minimum sentence quality; page provenance still exact-only.

### 1.2 Gap clustering, dedupe, and titles
- Merge overlapping excerpts/findings per paper and across papers; dedupe near-duplicate gap cards.
- Generate informative titles from top domain content terms + gap type instead of `"Author-stated limitation in <truncated title>"`.
- Down-rank or label single-paper findings as limited leads; avoid multiple near-identical gaps per paper; retain evidence links and coverage truthfulness.

**Acceptance:** for a 12-paper/2-evidence-paper corpus, gaps are non-duplicative, meaningfully titled, and traceable; deterministic unit tests cover merge/dedupe/title generation; live smoke topic produces readable distinct candidates.

### 1.3 Evidence depth
- Document and guide `UNPAYWALL_EMAIL` and `CORE_API_KEY` setup; consider `.env` onboarding hints in startup logs (no secrets printed).
- Improve full-text candidate ordering/preference and per-paper unavailability reasons; surface why full text was unavailable in UI/export where already modelled.
- Evaluate retrieval balance across providers; investigate why live top results were Crossref-heavy despite 4 available providers; consider provider-diverse ranking/selection.

**Acceptance:** on audit topic, full-text yield and evidence-bearing paper count measurably improve (target defined by product, e.g., ≥30–50% full text or ≥5 evidence-bearing papers when OA available); partial states remain explicit; tests cover selection diversity.

### 1.4 Provider resilience & truthfulness
- Fix provider status UX: either add a rate-limited public lightweight probe or relabel status chips/Remove “Refresh status” before any analysis so it does not imply live probing. Keep `probe=false` safe default if no public probe.
- Add clear retry guidance when providers rate-limit; investigate polite-pool/contact headers/keys for OpenAlex/Semantic Scholar/NCBI; tune backoff and caching.
- Consider last-good cached results for transient 429 where appropriate (with stale indicator), without misrepresenting freshness.

**Acceptance:** provider status behavior matches UI label; unit/integration tests cover status lifecycle; live provider smoke report recorded.

## Phase 2 — Verification & Reliability (P1)

### 2.1 Browser E2E and visual/a11y verification
- Add Playwright (or equivalent) E2E covering: landing → hero topic → `/research` auto-start → staged progress → report sections → expand gap evidence → download Markdown/JSON (assert filename/content) → print media emulation.
- Use a deterministic fake provider server or mocked network for CI stability, plus an opt-in live smoke test.
- Add mobile viewport checks, keyboard/focus nav, axe checks, print layout snapshot.
- Verify loading/empty/partial/failed/expired/rate-limit states in real browser.

**Acceptance:** E2E passes in CI against real frontend+backend with deterministic providers; documented manual live smoke result.

### 2.2 Deployment hardening
- Decide single-worker enforcement vs shared backend:
  - Minimum: startup warning/guard when multiple workers detected; explicit deployment docs; test proxy rate-limit behavior.
  - Preferred for scale: Redis/shared store for public jobs and rate-limit windows; avoid `request.client.host` proxy collapse via trusted proxy config.
- Add provider/job metrics and structured logs (no secrets/personal data); health checks.
- Add npm/pip dependency audit to maintenance workflow; address any real production vulnerabilities.

**Acceptance:** documented deployment architecture; multi-worker or guarded single-worker verified; rate limiting correct behind proxy; monitoring signals available.

### 2.3 Documentation hygiene
- Mark historical/legacy docs as superseded or move to `docs/legacy/`; ensure current docs (README, API, setup, architecture) match behavior (single worker, temporary jobs, provider status semantics, optional keys, AI optionality, PDF via print).
- Include audit findings references.

**Acceptance:** no unmarked conflicting instructions about removed dashboard/guest/Firebase features in current docs.

## Phase 3 — Product Enhancements (P2, After Trust & Reliability)

Candidates in priority order (choose based on strategy):
1. **Provider selection UI** — expose API's `providers` filter with sensible defaults and configured/unconfigured indicators.
2. **Richer exports** — BibTeX/RIS/CSV, optional server-generated PDF; deterministic formatting tests.
3. **Advanced search controls** — language, document type, citation threshold, exact phrase/sort; update backend schema/providers/tests.
4. **Optional persistence** — if product strategy changes, add privacy-respecting saved analyses/history/shareable report links (would require storage/auth design and privacy review; not current scope).
5. **More coverage analytics** — deeper evidence-based themes/contradiction surfacing once extraction/gap quality is solid.
6. **Optional AI packaging** — documented Ollama setup (model pull/compose), opt-in live AI test, UI indication of local-only model; keep deterministic path fully functional.

**Acceptance per item:** explicit scope approval; backend/frontend tests; E2E for new UI; live smoke where applicable.

## Suggested Milestone Breakdown (If Implemented Later)

| Milestone | Scope | Exit Criteria |
|---|---|---|
| M1 | Extraction cleanup + golden fixtures | Clean real-world excerpts; P0-1 tests passing |
| M2 | Gap dedupe/merge/titles + single-paper labeling | Distinct, readable gaps; P0-2 tests + live smoke |
| M3 | Full-text setup guidance/ranking/provider fairness | Improved full-text/evidence yield; documented env keys |
| M4 | Provider status UX fixing `Refresh status`/not_checked | Status UI truthful; tests; no misleading affordance |
| M5 | Playwright E2E + axe/viewport/print | Real browser full journey + a11y baseline in CI |
| M6 | Deployment hardening (single-worker guard or shared stores, proxy-aware rate limit, metrics) | Documented + tested |
| M7 | Legacy docs cleanup / current docs refresh | No stale current guidance |
| M8+ | Product enhancements by explicit prioritization | Per feature acceptance criteria |

## What NOT to Prioritize Right Now

- Reintroducing the old dashboard/Firebase/workspace surface without a product decision; it contradicts the current account-free positioning and would add maintenance/security surface.
- Adding paid LLM APIs or heavy dependencies without scope approval; deterministic engine is the trust baseline and AI is optional.
- Flashy UI/analytics before fixing extraction/gap quality; the flagship promise depends on evidence trust.

## Guardrails for Future Changes

- Never fabricate papers, excerpts, statistics, page numbers, references, or progress percentages.
- Always keep corpus-scoped disclaimers and partial/failure transparency.
- Preserve public no-persistence/temporary-session model unless explicitly redesigned with privacy review.
- Keep optional external/AI dependencies fail-open to deterministic results.
- Verify with backend/frontend test suites, lint, build, and real journey tests; do not claim live verification without an actual live request.
