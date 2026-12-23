# AWORK.RE — Complete Product Audit (Phase 0: Reality Check)

**Audit date:** 2026-12-23  
**Repository:** `bhartshukla/awork_research_project`  
**Branch / HEAD:** `main` @ `1ebd82d66e2f660340e9d37e74bf888fa3e9b47e` (matches `origin/main`)  
**Audit mode:** Read-only audit. No source code, configuration, auth, database, or UI files were changed. No commits or pushes were made. Only this documentation set was added under `docs/`.

> **Evidence labels used across all audit reports**
> - **Verified** — directly exercised in this audit (automated test, build/lint command, or real HTTP/API call).
> - **Code-inspected only** — read in source code; not executed against a live dependency/browser.
> - **Not tested** — no verification performed.
> - **Blocked** — verification could not be performed because a dependency/tool was unavailable.

## 1. Executive Verdict

AWORK.RE today is a **public, account-free, single-topic research intelligence web app** with two frontend routes (`/` and `/research`) and a public FastAPI job API (`/api/v1/research-intelligence/*`). It retrieves real scholarly records from independent academic providers, attempts bounded open-access full-text retrieval, extracts verbatim limitation/future-work excerpts with provenance, derives deterministic themes/coverage/gaps/questions, and exports Markdown or JSON (PDF via browser print).

**The intended flagship USP — evidence-backed research gap discovery — is implemented as a credible MVP, but only partially realized today.**

- The evidence trail, corpus-scoped disclaimers, provider-failure transparency, deterministic fallback, and export path are real and working.
- In the live audit run for `"Artificial Intelligence in Early Mental Health Detection"` (`max_papers=12`, real providers), the API returned **12 real papers, 8 themes, 6 limitation excerpts, 6 future-work excerpts, 8 candidate gaps, and 6 questions** in ~35 seconds. Two configured providers were rate-limited (OpenAlex, Semantic Scholar) and PubMed was unreachable, so the product correctly reported **`partial` results**.
- The evidence base was thin: only **1 of 12 papers** yielded open-access full text, **8 of 12 were metadata-only**, and all 12 excerpts came from only **2 papers**. Gaps were largely single-paper restatements of author-stated limitations with generic titles and overlapping findings.
- Extraction noise was observed in the live output (e.g., the heading `"Future Research Directions"` emitted as a future-work excerpt, and a layout-fragment excerpt `"tions for stakeholders, and suggests directions for future research."`). This is a quality defect in the flagship feature, not a fabricated claim.
- Optional local AI (Ollama) is implemented and guarded by validation, but was **unavailable** in this environment (`localhost:11434` unreachable). Deterministic analysis worked without it.

**Journey status:** The full topic → literature discovery → landscape/themes → author-reported limitations → future directions → potential gaps → evidence inspection → export journey completes at the API level with `partial` provider results (**PASS with partial degradation**). The browser UI flow is verified only by jsdom/RTL tests and a production build; a real browser E2E run was **not tested** (no browser automation tooling in the repo/environment).

## 2. What AWORK.RE Actually Is Today

| Layer | Reality |
|---|---|
| Public UX | Landing page at `/`, research workspace at `/research`. No login, registration, account menu, dashboard, sidebar, projects, library, notes, or settings UI. |
| Public API | Unauthenticated `/api/v1/research-intelligence/providers`, `POST /analyses`, `GET /analyses/{id}`, `GET /analyses/{id}/export` protected by a per-job `X-Research-Session` token. |
| Job model | Temporary in-memory jobs (default TTL 1800 s, max 3 active, max 200 retained), process-local. Single backend worker required; jobs and rate-limit counters are lost on restart. |
| Retrieval | 8 discovery providers: OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, DOAJ, plus optional CORE (API key). Optional Unpaywall enrichment (contact email). |
| Analysis | Deterministic evidence mining, corpus coverage/themes, gap classification, contradictions, questions; optional validated Ollama synthesis. |
| Persistence | **None for public analyses** — not written to Firestore, JSON store, workspace, or account. Only a tab-scoped `sessionStorage` reference stores `analysisId` + token to reattach after reload. |
| Exports | Backend-generated Markdown and JSON reports preserving references/provenance. PDF is browser print/save-as-PDF only. |
| Legacy backend | Authenticated `/api/v1/gap-explorer/*`, projects, papers, notes, reports, citations, PDF, AI, evidence, workspace routes remain mounted for compatibility but are not linked or used by the public frontend. |
| Frontend stack | React 18 + Vite 6 + TypeScript + Tailwind + React Router + axios + lucide-react. Legacy Firebase/recharts/react-markdown/remark-gfm/pdfjs-dist/date-fns dependencies removed. |
| Backend stack | Python 3.12 virtualenv + FastAPI + Pydantic v2 + httpx + uvicorn; tests with pytest. |

## 3. Repository & Git Reality

- Branch `main`; `HEAD` = `origin/main` = `1ebd82d66e2f660340e9d37e74bf888fa3e9b47e`.
- Working tree before this audit contained only two pre-existing untracked files: `favicon.png` and `logo.png` (left untouched).
- Latest 20 commits inspected; the transformation is backed by real commits:
  - `1ebd82d` docs(product): document public research intelligence architecture
  - `048a003` test(frontend): stabilize async UI assertions under parallel runs
  - `ce0e5ae` fix(api): allow public research session header in CORS
  - `1abf9af` feat(frontend): launch public research intelligence experience
  - `d98ddae` feat(research): add public evidence-backed research intelligence API
  - `e0702b1` docs(product): add research intelligence transformation audit and roadmap
  - Earlier 14 commits cover Phase 6A Gap Explorer capabilities (coverage, gap classification, contradictions, full-text page provenance, DOAJ, AI interpretations, homepage redesign).
- Tracked file state was clean after audit; `frontend/tsconfig.app.tsbuildinfo` was momentarily modified by `tsc -b` during build verification and restored to its committed state.
- No audit commits/pushes were made.

## 4. Verification Snapshot

| Check | Result | Evidence |
|---|---|---|
| Backend suite | **92 passed, 2 skipped, 6 warnings** (~14.6 s), exit 0. Skipped tests are opt-in live provider tests. | Verified |
| Frontend Vitest | **22 passed** across 5 files (~26.2 s), exit 0. | Verified |
| ESLint | Clean, exit 0. | Verified |
| Production build | `tsc -b && vite build` passed (1681 modules; JS 353.26 kB / gzip 110.32 kB; CSS 36.83 kB / gzip 7.78 kB). | Verified |
| Live public API journey | `POST` → poll → `partial` result in ~34.8 s; Markdown/JSON exports HTTP 200; session isolation returns identical 404s. | Verified (real providers; no persistence) |
| Optional AI path | `use_ai=true` returned `completed` job with `ai.status=unavailable`, `available=false`; deterministic analysis preserved. Ollama not reachable. | Verified live status / AI output **Blocked** (no Ollama) |
| Real browser E2E / responsive / a11y | No Playwright/Cypress/real-browser run exists or was run; UI behavior is jsdom/RTL + build/lint only. | Not tested |
| Frontend dev server + backend running concurrently | Not run in this audit; API tested in-process via FastAPI `TestClient`; frontend tests mocked API. | Not tested |

See `docs/TEST_AND_VERIFICATION_REPORT.md` for full command output and journey table.

## 5. Live Journey Findings (Topic: “Artificial Intelligence in Early Mental Health Detection”)

Main run: `max_papers=12`, `include_full_text=true`, `use_ai=false`.

- **Start:** HTTP 202, `analysis_id` + random `session_token`, `poll_interval_ms=1000`.
- **Session protection:** missing token, wrong token, and unknown analysis ID all returned HTTP 404 with identical body (`Analysis session` not found) — enumeration-resistant.
- **Final job state:** `completed`; analysis `status=partial`; `gap_status=supported`.
- **Stages reported (real, no fabricated percentages):** searching 8 sources → collected 12 records, deduplicated to 12 → checked open-access full text → extracted 6 limitations + 6 future-work excerpts → analyzed landscape for 12 papers → identified 8 potential gaps + 6 questions → AI skipped (not requested) → complete.
- **Providers (live):**
  - Available: Crossref (12), arXiv (12), Europe PMC (12), DOAJ (12).
  - Rate limited (HTTP 429): OpenAlex, Semantic Scholar.
  - Temporarily unavailable (unreachable): PubMed.
  - Not configured: CORE (`CORE_API_KEY`), Unpaywall (`UNPAYWALL_EMAIL`).
- **Corpus:** 12 unique papers (2016–2026), 3 abstracts, 1 retrieved open-access full text (`10.2147/jmdh.s559626`), 3 abstract-only, 8 metadata-only.
- **Evidence:** 12 excerpts total (11 full-text, 1 abstract): 6 limitations, 6 future-work. Extracted from 2 of 12 papers.
- **Findings:** 8 potential-gap candidates (all shown with `gap_class=explicit` in sampled output), 6 evidence-linked questions, 8 themes, 0 AI-assisted.
- **Quality observations:** generic/overlapping single-paper gap titles; two extracted excerpts are heading/fragment artifacts from PDF text; no thematic synthesis across the wide metadata-only corpus.
- **Exports:** Markdown HTTP 200 (`text/markdown; charset=utf-8`, attachment filename, 55,470 chars, 10 numbered sections); JSON HTTP 200 (18 top-level keys, 12 references); `format=pdf` returns HTTP 422 (PDF is browser print only). Export without session returns 404.

Second live run: `max_papers=3`, `include_full_text=false`, `use_ai=true` → job completed, analysis `partial`, 3 papers, 0 limitations, 1 future-work excerpt, 1 gap, 1 question; AI status `unavailable` (`Ollama is not reachable at http://localhost:11434`), deterministic output retained.

## 6. Flagship USP Assessment

**Question:** Does AWORK.RE deliver an evidence-backed Academic Research Intelligence Platform that discovers research gaps from real literature with an inspectable evidence trail?

**Answer: PARTIALLY — genuine MVP, not yet a strong gap-discovery engine.**

Implemented and verified:
- Real multi-provider retrieval; no fabricated papers or findings when providers fail.
- Explicit provider statuses and partial/no-results/failed states surfaced to users.
- Verbatim excerpts with paper, section, access level, extraction method, provider, canonical/DOI links, and optional exact PDF page number.
- Corpus-scoped gap labels and disclaimers (“Potential gap in the retrieved literature”; not proof of absence).
- Gap classification (`explicit` / `inferred` / `unverified_candidate`), evidence coverage, contradictory evidence mapping, confidence text (`confidence_is_proof=false`), questions linked to excerpts, and rejection of AI overclaims (unit-tested).
- Exports preserving evidence references; optional AI is cleanly separable and fails safely.

Gaps limiting the USP:
- Live evidence coverage is fragile: upstream rate limits reduce providers; Unpaywall/CORE unconfigured; only 1/12 full texts retrieved.
- Gaps are mostly extracted author-stated limitations split into one-finding-per-excerpt clusters; limited cross-paper synthesis/deduplication and generic titles.
- Extraction quality issues (headings/fragments) reduce trust in excerpts.
- Themes/coverage/gap novelty are bounded by the small retrieved corpus; metadata-only papers support very little.
- AI enhancement cannot be demonstrated in this environment and is optional by design.

## 7. Critical Blockers

| Severity | Blocker | Impact | Evidence |
|---|---|---|---|
| High (external dependency) | OpenAlex and Semantic Scholar rate-limited; PubMed unreachable in live audit run | Live analyses degrade to `partial`; discovery breadth depends on Crossref/arXiv/Europe PMC/DOAJ | Verified live |
| High (evidence depth) | Unpaywall and CORE unconfigured; only 1/12 papers yielded full text; 8/12 metadata-only | Gap/limitation evidence is thin and concentrated in a few papers | Verified live / config inspected |
| High (product quality) | Gap extraction noise and generic/overlapping gaps | Undermines flagship “evidence-backed gap discovery” credibility | Verified live output |
| Medium (ops) | Public jobs and rate limits are in-process memory; single-worker constraint | Multi-worker/horizontal scaling breaks polling; restart loses jobs; all users behind one proxy IP share rate limit (`request.client.host`) | Code-inspected |
| Medium (UX) | Provider “Refresh status” calls `probe=false`; initial chips show “Not checked yet” | Button does not actually refresh live availability; users may be misled | Verified API + code-inspected |
| Medium (AI) | Ollama unreachable locally | Optional AI synthesis cannot be experienced live; only deterministic mode works | Verified live |
| Low/Medium (docs) | Several historical/legacy docs under `docs/` still describe removed dashboard/guest/Firebase/workspace features | Confusing onboarding/maintenance | Code-inspected (grep) |
| Low | No browser/E2E, responsive, or accessibility automation | UI regressions can slip; visual quality unverified | Not tested / repo inspection |

## 8. Final Classification Summary

- **Available and working public features:** landing page; topic search; research form with optional fields; staged polling progress; provider transparency; literature landscape; themes; limitations; future directions; potential gaps with expandable evidence; questions; supporting evidence; references; Markdown/JSON export; browser print PDF; session reattach; error/empty/partial states.
- **Implemented but degraded/partial:** live provider coverage (external 429/unreachable); full-text coverage; gap quality/deduplication; provider status refresh (not live-probing); optional AI (unavailable env).
- **Code/API present but not exposed in public UI:** provider selection (`providers` field), legacy authenticated research/workspace APIs; live provider probe (`probe=true` exists only on legacy authenticated route); PDF server export (does not exist; format=pdf rejected).
- **Removed/absent:** login, accounts, profiles, dashboard, projects, library, notes, reports workspace, citations manager, PDF workspace, AI assistant, saved history.
- **No confirmed total failure of a public endpoint.** Defects are quality/UX/degradation issues, not crashes.

## 9. Recommended Priorities (Summary)

1. **Protect the flagship evidence quality first:** clean heading/fragment extraction, deduplicate/merge overlapping gaps, add informative cluster titles, show source-text location/page, add tests from real PDF/JATS fixtures.
2. **Improve corpus depth:** enable/guide `UNPAYWALL_EMAIL` and `CORE_API_KEY`; broaden retrieval fairness across providers; cache/deduplicate provider results; handle 429 with Retry-After (already partly implemented) and surface retry guidance.
3. **Make provider status truthful:** actual live probe or clearly label “status from last request”; remove/relabel the non-probing “Refresh status” button.
4. **Operational hardening:** shared job store/rate limiter for multi-worker, correct client IP handling behind proxies, monitoring; explicit single-worker deployment guard/doc.
5. **Product depth (post-MVP):** optional persistence/history if desired, provider selection UI, server-side PDF, saved sessions/shareable reports.
6. **Verification & docs:** add Playwright E2E with real backend on a controlled provider stub, responsive/a11y checks, live smoke test script for providers, and mark legacy docs superseded.

Detailed prioritized plan: `docs/PRODUCT_ROADMAP_AFTER_AUDIT.md`.

## 10. Audit Report Index

1. `docs/COMPLETE_PRODUCT_AUDIT.md` (this file)
2. `docs/FEATURE_INVENTORY.md`
3. `docs/USER_GUIDE_CURRENT_PRODUCT.md`
4. `docs/MISSING_FEATURES_AND_GAPS.md`
5. `docs/RESEARCH_INTELLIGENCE_AUDIT.md`
6. `docs/TECHNICAL_AUDIT.md`
7. `docs/TEST_AND_VERIFICATION_REPORT.md`
8. `docs/PRODUCT_ROADMAP_AFTER_AUDIT.md`
