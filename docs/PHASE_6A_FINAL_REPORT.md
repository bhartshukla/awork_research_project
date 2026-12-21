# Phase 6A - Research Gap Explorer Final Report

**Date:** 2026-12-21
**Branch:** `main`, tracking `origin/main` (`https://github.com/bhartshukla/awork_research_project.git`)
**Baseline commit:** `d101629` - `Add Phase 6A Research Gap Explorer with evidence-backed gap analysis` (preserved; not rewritten, amended, or force-pushed)
**Implementation commits (Tasks 1-8):** `69914e9`, `56f46f5`, `a7bcb89`, `6d62dfe`, `e4be21f`, `8a6c836`, `b42ad9f`, `3786afa`
**Task 9 validation/finalization commits:** recorded in `docs/PHASE_6A_IMPLEMENTATION_PLAN.md` (development log)

Sections **A-J** correspond to the ten requested Phase 6A features. Sections **K-N** cover cross-cutting evidence integrity, optional local AI validation, final verification evidence, and honest limitations/operational status. Full commit-by-commit history, test results, and push log are in `docs/PHASE_6A_IMPLEMENTATION_PLAN.md`. Provider status and observed live-run evidence are in `docs/API_PROVIDER_STATUS.md`.

---

## A. Real academic retrieval

**Implemented.** The Gap Explorer retrieves real academic metadata/abstracts through the shared provider layer (`backend/app/integrations/academic/`), with bounded timeouts, bounded exponential-backoff retries, `Retry-After`/HTTP 429 handling, TTL caching with refresh bypass, DOI normalization, cross-provider deduplication, partial-result preservation, explicit provider states, health reporting, and clear per-provider errors.

- Registered providers: OpenAlex, Crossref, arXiv, Semantic Scholar, Europe PMC, PubMed, CORE (optional `CORE_API_KEY`), and DOAJ (public API v4, no key; 2 requests/second respected via 0.5 s minimum request interval). Optional keys remain optional; missing keys are reported as `not_configured` and never block analysis.
- Full-text discovery uses legally accessible open-access sources: OpenAlex OA locations (all reported PDF locations), Europe PMC JATS XML, arXiv PDFs, DOAJ explicit publisher PDF links where present, CORE where configured, and optional Unpaywall lookup (`UNPAYWALL_EMAIL`). Safe public URLs only; HTML landing pages are never scraped; download size/time/concurrency bounds apply; explicit full-text states are returned (`retrieved`, `not_available`, `too_large`, `unsupported_type`, `failed`, `not_attempted`).
- Shodhganga was evaluated and **not** implemented: observed OAI endpoints returned HTTP 404 and the site served an Anubis bot challenge; no verified accessible API/OAI-PMH was found. Bypassing bot challenges or scraping was rejected. The decision is documented in `docs/API_PROVIDER_STATUS.md`.
- **Live evidence (2026-12-21 final regression run, opt-in harness):** health probe: OpenAlex, Crossref, arXiv, Europe PMC, PubMed, and DOAJ available (1 probe result each); Semantic Scholar `rate_limited` (HTTP 429); CORE and Unpaywall `not_configured` (optional keys unset); Ollama unavailable. Analysis run: status `completed`; OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, and DOAJ returned 10 results each; CORE and Unpaywall `not_configured`. An earlier 2026-12-21 run observed Semantic Scholar `rate_limited` in the analysis and correctly returned `partial` with partial results preserved. Single-network/single-run observations are not guarantees; see section N.

## B. Research overview

**Implemented.** Each persisted analysis returns and displays an evidence-scoped overview: status (`completed | partial | no_results | failed`), `gap_status` (`supported | insufficient_evidence`), corpus counts (retrieved papers, abstracts, full-text retrieved, abstract-only, metadata-only), evidence counts by type and access level, provider statuses/errors, observed themes, coverage and coverage-analysis summaries, potential gaps, questions, AI status, and progress/timeline. Publication-year distribution and a corpus-scoped trend note are included in `coverage_analysis`. Overview text and all disclaimers state that results reflect only the retrieved corpus, not the global literature; partial results are explicitly prefixed when providers degrade. The frontend Gap Explorer overview renders these counters and states. Notes/reports include scope, coverage analysis, gap status, and evidence counts.

## C. Theme analysis

**Implemented.** Deterministic theme derivation (`derive_themes`) groups recurring indexed topics (or recurring title terms as fallback) with theme ID, label, paper count, paper IDs, terms, and basis. Deterministic themes are never overwritten by AI.

Optional local AI theme interpretation was added in Task 8 (`ai_theme_interpretations`):

- An AI interpretation must reference an existing deterministic `theme_id`; unknown themes, duplicate theme interpretations, missing theme IDs, and limits above 5 are rejected.
- Cited `paper_ids` must exist in the retrieved corpus and belong to the cited theme; `paper_id_not_in_theme` is rejected.
- The interpretation must share at least two content terms with the theme/cited papers/excerpts and at least one content term with the cited paper/evidence; unsupported or novel ungrounded claims are rejected as `unsupported_or_conflicting_with_cited_evidence`.
- Global-absence/novelty/overclaim language is rejected as `global_absence_or_novelty_overclaim`.
- Accepted interpretations are returned with `theme_id`, `theme_label`, `interpretation`, `paper_ids`, `matched_terms`, `origin=ai_assisted_interpretation`, `ai_assisted=true`, and a disclaimer that they are not findings or proof of global absence.
- When AI is unavailable, invalid, fails, or returns no valid items, deterministic themes remain unchanged and interpretation arrays are empty.

The UI shows observed themes and, when present, a clearly labeled "AI-assisted theme interpretations (verify against cited papers)" block with cited paper IDs, matched terms, and disclaimer. Notes and reports include them with the same caveat. Tests cover accepted, overclaiming, unknown-theme, wrong-paper, unsupported, and duplicate interpretations; deterministic fallback was verified.

## D. Coverage analysis

**Implemented** (`analyze_coverage`, `GapCoverageAnalysis`). Corpus-scoped analysis derives:

- topics (indexed topics/title-abstract cues with paper IDs),
- methods (deterministic phrase/cue lexicon),
- explicitly named datasets,
- populations (deterministic cue lexicon),
- publication-year distribution and trend note,
- under-represented/undetected facets within the retrieved corpus.

All outputs carry `scope=observed_retrieved_corpus_only`, explicit disclaimers, paper IDs, per-facet basis/explanation, and `method_note` explaining cue-based detection and retrieval/metadata limitations. Undetected or low-support facets explicitly describe **only the retrieved corpus** and are never claimed as absent from the wider literature. Coverage analysis is rendered in the frontend and included in saved Notes and generated Reports. Backend, frontend, and live tests cover facets, trends, disclaimers, and absence-of-global-claims wording.

## E. Limitation mining

**Implemented.** Verbatim limitation excerpts are extracted deterministically from author-stated limitation sections in accessible full text (JATS XML sections or PDF-split sections) and explicit limitation cue sentences in abstracts. Metadata-only records never contribute excerpts. Extraction respects access level (`full_text | abstract | metadata`) and never marks abstract evidence as full-text evidence.

Every excerpt retains full provenance: paper ID, DOI where available, provider and providers list, canonical URL, year, section, verbatim excerpt, page number where allowed, extraction timestamp, extraction method, and access level. PDF `page_number` is assigned only when the excerpt sentence is an exact whitespace-normalized case-insensitive substring match on **exactly one** page of a retrieved PDF's extracted per-page text; XML/abstract evidence, absent matches, ambiguous multi-page matches, and non-PDF evidence yield `null`. Page numbers are never inferred or estimated. Live validation verifies all excerpt provenance fields and page-number safety. The frontend evidence inspector displays full provenance and marks unavailable page numbers as not inferred.

## F. Future-work mining

**Implemented.** Deterministic future-work mining extracts verbatim author-stated future-work excerpts separately from limitations and AI suggestions, retaining the same full provenance and access-level rules. Fallback future-work cue sentences in abstracts are captured when present.

Optional local AI future-work interpretation was added in Task 8 (`ai_future_work_interpretations`):

- Interpretations must cite paper IDs that actually supplied author-stated future-work excerpts; papers without future-work evidence, unknown papers, missing IDs, and over-limit items are rejected.
- Every accepted interpretation is lexically grounded (at least two shared content terms) in the cited papers' verbatim future-work excerpts and is returned with up to six cited future-work evidence excerpts with complete provenance.
- Overclaiming interpretations are rejected as `global_absence_or_novelty_overclaim`; unsupported interpretations are rejected as `unsupported_or_conflicting_with_cited_evidence`.
- Accepted items are labeled `ai_assisted_interpretation` with a disclaimer that they are not author claims, findings, or proof of global absence.
- Deterministic future-work excerpts are never modified; deterministic fallback is preserved on AI unavailability/failure/invalid output.

The frontend Future Work tab shows verbatim excerpts and, when present, a labeled AI-assisted interpretations block with cited paper IDs, matched terms, cited evidence cards, and disclaimer. Notes/reports include both. Tests cover valid/invalid cases, deterministic fallback, and report/note output.

## G. Potential gap detection

**Implemented.** Deterministic findings cluster limitation/future-work evidence and optional validated AI gap suggestions can be added without removing deterministic findings. Every finding uses the exact label **"Potential gap in the retrieved literature"** and identifies its origin (deterministic evidence analysis or AI-assisted suggestion).

- **Gap types** (`gap_type` + label): `theoretical`, `methodological`, `empirical`, `contextual`, `technological`, based on deterministic cue detection with conservative `empirical` fallback.
- **Gap classes** (`gap_class` + labels): `explicit` -> `Explicit Gap` (author-stated limitation/future work), `inferred` -> `Inferred Gap` (AI synthesis across at least two papers), `unverified_candidate` -> `Unverified Candidate` (single-paper AI candidate), each with a basis note.
- Each finding includes supporting papers, verbatim supporting evidence with provenance, corpus-scoped `evidence_coverage` (supporting paper/excerpt counts, full-text/abstract/metadata breakdown, ratio, coverage label, contradiction count), `confidence_level`, `confidence_explanation`, and `confidence_is_proof: false`.
- **Contradictory evidence:** conservative cross-paper lexical scan maps contrast/null-result/mitigating cue excerpts sharing salient terms, excludes the supporting paper's own excerpts, caps mapped items, retains full provenance, and includes a note that the mapping is a lexical contrast candidate only, not proof of disconfirmation. Supporting evidence and findings are never removed or overwritten.
- **Overclaim rejection:** AI suggestions or questions asserting global absence, no prior research, first/only study, confirmed gaps, or guaranteed novelty are rejected with reason `global_absence_or_novelty_overclaim`. AI/model confidence is explicitly not proof; no global novelty or confirmed-gap claim is presented.
- Insufficient explicit evidence yields `gap_status=insufficient_evidence`, no generated gaps/questions, explanatory evidence-status text, and save/report actions disabled.

Live validation on 2026-12-21 produced 12 deterministic findings (all `Explicit Gap`; types contextual/empirical/technological) with exact labels and confidence-not-proof fields; mocked tests cover all classes/types, contradictions, evidence coverage, overclaim rejection, and AI/fallback paths.

## H. Evidence-grounded research questions

**Implemented.** Deterministic questions are generated from supported findings with the finding's evidence attached and explicit paper IDs; optional validated AI questions are appended only after validation against actual cited paper evidence. Questions must end with `?`, cite only existing papers with supporting evidence, share content terms with cited evidence, and are rejected on unknown papers, missing evidence, unsupported/conflicting claims, or global-absence/novelty overclaims. Suggested questions are labeled as suggestions, not findings, and are not treated as proof of a gap. They are shown in the UI, optionally included in saved Notes/Reports, and excluded from saved notes when `include_questions=false` while still counting saved findings correctly. Live validation verified 6 evidence-grounded questions; backend/frontend tests cover deterministic and AI question validation and overclaim rejection.

## I. Save findings to Research Notes

**Implemented.** `POST /gap-explorer/analyses/{analysis_id}/save-notes` saves evidence-backed findings to identity-scoped Research Notes. Only findings with the exact `Potential gap in the retrieved literature` label and verified supporting evidence excerpts can be saved; invalid or empty selections and insufficient-evidence analyses return HTTP 400. The generated markdown includes scope/coverage, corpus-scoped coverage analysis, optional AI theme/future-work interpretations with disclaimers, potential gaps with class/type/evidence coverage/confidence/contradictions and per-excerpt provenance, optional suggested questions, and corpus/analysis limitations. Saved notes are tagged (`gap-explorer`, `evidence-backed`, optional domain, `ai-assisted` when AI content is present), and the note ID is recorded in the analysis's `saved_note_ids` without overwriting unrelated notes. Ownership isolation is enforced and verified.

## J. Editable Research Gap reports

**Implemented.** `POST /gap-explorer/analyses/{analysis_id}/create-report` creates a structured Research Report from supported findings with sections: `literature_review` (Literature Review & Observed Themes including optional AI theme interpretations), `findings` (Potential Gaps with classification/coverage/confidence/contradictions and provenance), `limitations` (author-stated limitations and analysis limitations), `future_scope` (verbatim future work, optional AI future-work interpretations, optional suggested questions), `methodology` (providers, retrieval time, extraction methods, AI status, rejected-claim count, retained AI interpretation counts, AI-not-proof disclaimer), and `conclusion`. References are generated from retrieved paper metadata via the existing citation service with a safe metadata fallback; no fabricated references are introduced. Reports are persisted with `paper_ids`, `selected_sections`, and `sections`, and remain editable through the existing Reports PATCH/update workflow. The report ID is recorded in `created_report_ids`. Insufficient-evidence analyses cannot create reports (HTTP 400). Ownership isolation, report content, and editing are covered by backend/frontend tests, including the Task 8 AI-interpretation report/note test.

## K. Evidence integrity and provenance

**Implemented across retrieval, extraction, persistence, UI, Notes, Reports, and live assertions.**

- Every excerpt/finding retains paper ID, DOI where available, provider(s), canonical URL, publication year, section where available, verbatim evidence excerpt, page number only where exact unique PDF page text matches (never inferred), extraction method, access level (`full_text | abstract | metadata`), and retrieval/extraction timestamp.
- Metadata-only records contribute to corpus counts but never to excerpt-based findings. Abstract evidence is separated from full-text evidence and counted explicitly.
- No excerpts, citations, DOIs, page numbers, or findings are fabricated; verbatim excerpts may retain PDF layout artifacts.
- Insufficient-evidence handling is explicit and blocks fabricated conclusions, notes, and reports.
- Contradiction mappings are conservative lexical candidates with provenance and a non-proof note; they never overwrite supporting evidence.
- Confidence is explained and marked `confidence_is_proof: false`; disclaimers state that findings reflect only the retrieved corpus and are not proof of global absence.
- Live opt-in assertions check excerpt provenance, valid paper IDs, exact gap labels, page-number backing, contradiction notes, classification enums, and corpus-scoped coverage.

## L. Optional local AI integration, validation, and fallback

**Implemented.** The Gap Explorer reuses the existing backend-only Ollama configuration (`OLLAMA_BASE_URL`, configured model such as `qwen2.5:1.5b`); Ollama is never exposed publicly and no paid AI API is used. When `use_ai=true`, the service checks model availability first, sends retrieved papers, observed themes, evidence excerpts, future-work excerpts, and deterministic gap titles to the local model with an explicit JSON-only contract, and parses the response.

- AI outputs are limited to: gap suggestions, research questions, theme interpretations, and future-work interpretations. All are validated against actual cited papers/evidence/theme membership; max 5 per list (future-work interpretations cite up to 6 excerpts).
- Rejection reasons include unknown/absent paper IDs, papers without limitations/future-work evidence, missing/unknown theme IDs, paper IDs outside the cited theme, duplicate theme interpretations, unsupported/conflicting claims, missing IDs, over-limit items, invalid JSON/response, and `global_absence_or_novelty_overclaim`.
- Rejected claims are reported in `ai.rejected_claims`; `ai.status` distinguishes `not_requested | unavailable | skipped_no_evidence | used | no_valid_suggestions | invalid_response | request_failed` (and parser errors) with details/error, model, and counts for gap suggestions, questions, theme interpretations, and future-work interpretations.
- Deterministic themes, excerpts, gaps, and questions are never overwritten or removed; on unavailability, invalid output, request failure, or rejection-only output the deterministic analysis remains.
- AI-assisted items are labeled as AI-assisted/interpretations/suggestions (not proof) in API, UI, Notes, and Reports.
- **Verification honesty:** Ollama was unavailable in this environment (`http://localhost:11434` unreachable; model `qwen2.5:1.5b`), so live model-generated synthesis including live interpretation output was **NOT TESTED**. Mocked AI tests verify unavailable, invalid JSON/response, request failure, rejected claims/overclaims, valid gap/question suggestions, valid theme/future-work interpretations, and deterministic fallback.

## M. Verification and final regression evidence (2026-12-21)

| Check | Result | Notes |
|---|---|---|
| Backend tests (`backend\.venv\Scripts\python.exe -m pytest -q`) | **80 passed, 2 skipped**, 6 warnings | Default offline suite; the 2 skipped tests are the opt-in live harness. Uses project venv because system Python lacks PyMuPDF (`fitz`). |
| Opt-in live harness (`$env:RUN_LIVE_PROVIDER_TESTS='1'`) | **2 passed**, 6 warnings, 48.40 s | Health probe 14.3 s; gap analysis 34.05 s. No optional keys configured; isolated temporary store. |
| Live health probe (2026-12-21 final run) | OpenAlex, Crossref, arXiv, Europe PMC, PubMed, DOAJ available; Semantic Scholar rate_limited; CORE/Unpaywall not_configured; AI unavailable | 1 probe result per available provider; states recorded, not treated as guaranteed. |
| Live gap analysis (2026-12-21 final run) | `completed`, `gap_status=supported`; 6 papers; 4 OA PDF full texts, 2 abstract-only; 18 excerpts (16 full-text, 2 abstract; 16 limitation, 2 future-work); 18 exact-match page numbers; 12 potential gaps (all Explicit; contextual/empirical/technological); 6 questions; coverage 7 topics/6 methods/10 datasets/4 populations/3 trend buckets/10 underrepresented areas; AI not requested | Provider statuses in this run: seven public providers (including Semantic Scholar) available with 10 results each; CORE/Unpaywall not_configured; no provider errors. Assertions verified provenance, page numbers, labels, classification, contradictions notes, questions, coverage scope, AI interpretation counts/fields. Earlier same-day run returned `partial` when Semantic Scholar was 429; both paths validated. |
| Frontend tests (`npx vitest run`) | **38 passed** across 6 files | Includes 16 GapExplorerPage tests (incl. AI theme/future-work interpretation rendering) and frozen landing-page/guest tests. |
| TypeScript (`npx tsc --noEmit -p tsconfig.app.json`) | **passed** (exit 0) | No type errors. |
| ESLint (`npm run lint`) | **0 errors**, 3 warnings | Warnings are pre-existing fast-refresh warnings in `AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`; no new lint issues. |
| Production build (`npm run build`) | **passed** (`tsc -b && vite build`) | Vite 6.4.6, 2390 modules, built in 9.87 s; pre-existing chunk-size advisory (`index` 717.28 kB / gzip 189.07 kB, `DashboardPage` 397.44 kB, `PdfWorkspacePage` 371.78 kB). |
| Git hygiene | focused conventional commits on `main`, pushed to `origin/main`; `git diff --check` clean; remote `origin/main` verified after each task | No secrets, `.env`, PDFs, exports, local databases, user data, or build artifacts committed; no force-push, amend of published commits, branch deletion, or remote changes. |

Git development log (with every task SHA, branch, push status, and test result) is maintained in `docs/PHASE_6A_IMPLEMENTATION_PLAN.md`. Existing architecture preserved: all 13 existing modules, Discover -> Understand -> Organize -> Create workflow, guest-first access, identity isolation, IndexedDB + backend persistence, export/reset, API contracts extended additively, UI design system, free-first architecture, Ollama integration, landing page and frozen-copy tests.

## N. Known limitations, NOT TESTED items, and operational status

- **Browser/responsive E2E: NOT TESTED.** The repository has no Playwright/Cypress browser suite; responsive Tailwind classes are implemented, but no headless-browser/responsive run was executed for the Gap Explorer page in Phase 6A. Vitest/jsdom tests, typecheck, lint, and production build are the frontend evidence.
- **Live local AI/model-generated output: NOT TESTED.** Ollama was unreachable in this environment. Availability/unavailable-state handling, request/parse/validation code, overclaim rejection, deterministic fallback, and UI/report/note rendering were verified with mocked AI and real deterministic analysis. A live model run remains unverified until Ollama is running with the configured model.
- **Optional providers not configured in live runs:** CORE (`CORE_API_KEY`) and Unpaywall (`UNPAYWALL_EMAIL`) were `not_configured` in the tested environment; their adapters/lookup paths are covered by mocked tests, not live calls. DOAJ was live-tested and available; its API may not expose PDF links for all records, and HTML landing pages are never scraped by design.
- **Provider variability:** Semantic Scholar returned HTTP 429 in the health probe and in an earlier analysis run, then returned results in the final analysis run. The app degraded to `partial` with results preserved when 429 occurred. Live observations are single-run/single-network evidence, not a benchmark or availability guarantee. All provider states are reported honestly by the health endpoint and `docs/API_PROVIDER_STATUS.md`.
- **Shodhganga is not operational** in AWORK.RE Phase 6A: it was evaluated and deliberately deferred because no verified permitted API/OAI endpoint was accessible (HTTP 404 OAI paths; Anubis challenge). No scraping or bot-challenge bypass was introduced; revisit only if a documented stable permitted API/OAI endpoint appears.
- **Scope limits:** gap findings, coverage, themes, and under-represented areas describe only the retrieved corpus for an analysis; they are not systematic review coverage, global publication trends, confirmed gaps, or proof of absence. Paywalled content, unavailable/oversized/unsupported full texts, and abstract-only papers limit evidence; PDF text may retain layout artifacts. Human verification of cited excerpts before using any potential gap is required. AI/model confidence is not proof.
- **Compatibility/policy preserved:** no paid APIs or paid dependencies added; no mandatory auth introduced; no landing redesign or feature removal; no incompatible schema changes (new AI interpretation fields are additive with defaults); no user data/build artifacts committed. `docs/API_PROVIDER_STATUS.md` documents provider operational status as observed, and `docs/SETUP_GUIDE.md` documents optional configuration and the opt-in live validation harness.
