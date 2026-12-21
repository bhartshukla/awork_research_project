# Phase 6A — Research Gap Explorer Implementation Plan & Development Log

**Started:** 2026-12-21
**Branch:** `main` (tracks `origin/main` at `https://github.com/bhartshukla/awork_research_project.git`)
**Baseline commit:** `d101629` — "Add Phase 6A Research Gap Explorer with evidence-backed gap analysis"

> This log records incremental Phase 6A work performed after the pre-existing baseline commit.
> Pre-existing history is not rewritten, amended, or force-pushed.
> Final A-N report: `docs/PHASE_6A_FINAL_REPORT.md`.

## 1. Repository inspection baseline (Task 1)

### Git state before any new task
- Working tree: clean (`git status --short` returned no entries).
- Active branch: `main`.
- Remote: `origin` → `https://github.com/bhartshukla/awork_research_project.git`.
- `origin/main` matched local `HEAD` at `d101629`.
- No pre-existing uncommitted user modifications were present at the start of this pass.

### Existing architecture preserved
- 13 existing modules and Discover → Understand → Organize → Create workflow remain intact.
- Guest-first identity isolation, IndexedDB + backend persistence, workspace export/reset, landing page and frozen-copy tests remain unchanged.
- Existing Ollama integration and free-first architecture are reused; no paid API or paid dependency added.
- Existing Phase 6A files:
  - Backend API: `backend/app/api/v1/gap_explorer.py`
  - Schemas: `backend/app/schemas/gap_explorer.py`
  - Service: `backend/app/services/gap_explorer/{service,mining,fulltext,ai_synthesis}.py`
  - Academic providers: `backend/app/integrations/academic/*`
  - Frontend: `frontend/src/features/gap-explorer/*`, `frontend/src/test/GapExplorerPage.test.tsx`
  - Tests: `backend/tests/test_gap_explorer.py`, `backend/tests/test_academic_resilience.py`

### Baseline test results (executed 2026-12-21)
- Backend (`backend\.venv\Scripts\python.exe -m pytest -q`): **53 passed**, 6 warnings.
  - Note: the global `python` on PATH lacks PyMuPDF (`fitz`); the project virtualenv at `backend/.venv` contains all required dependencies.
- Frontend (`cd frontend; npx vitest run`): **34 passed** across 6 files.

### Gap analysis against the Phase 6A specification
| Spec feature | Existing baseline | Gap to close |
|---|---|---|
| A. Academic retrieval | OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, CORE adapters with retries/cache/health | Add DOAJ adapter; evaluate Shodhganga access constraints; add opt-in live test harness |
| B. Research overview | Coverage counters, provider statuses, papers/themes/gaps/questions | Add publication-trend/facet overview data where relevant |
| C. Theme analysis | Indexed topic / title term frequency + paper IDs | Optionally add AI theme interpretation validated against evidence |
| D. Coverage analysis | Only generic counts and themes | Add structured topics, methods, datasets, populations, publication trends, under-represented areas (corpus-scoped, no global absence claims) |
| E. Limitation mining | Deterministic verbatim extraction with provenance | Preserve; add page number when PDF page extraction can locate excerpt |
| F. Future-work mining | Deterministic verbatim extraction separated from AI suggestions | Preserve; optionally add validated AI interpretation |
| G. Potential gap detection | Clusters of limitations/future work with limited/moderate strength and label | Add gap type taxonomy, Explicit/Inferred/Unverified classification, evidence coverage, confidence explanation, contradictory evidence |
| H. Research questions | Deterministic questions linked to evidence; validated AI questions | Preserve; add overclaim rejection tests |
| I. Notes integration | Save findings to Notes with markdown provenance | Include new classification/coverage/contradiction fields |
| J. Report integration | Editable structured report with references | Include coverage analysis and classification/contradiction details |
| Full-text discovery | OA PDF/JATS retrieval, Unpaywall best PDF lookup, HTML never scraped | Add OpenAlex additional OA locations, Unpaywall multi-location PDF lookup, optional PDF page provenance |
| Evidence integrity | Provenance on every excerpt; no inferred page numbers | Add optional `page_number` only from exact PDF page text match; never inferred |
| AI integration | Ollama availability check, JSON parse, citation/term validation, deterministic fallback | Optional validated theme/future-work interpretation; reject global-absence overclaims |
| Documentation | Provider status, test report, API docs | Incrementally update docs and final report |

## 2. Incremental task plan
Each task is implemented, tested, diff-reviewed, committed with a conventional commit message, and pushed to `origin/main` before the next task starts.

| # | Task | Scope | Status |
|---|---|---|---|
| 1 | Repository inspection & implementation plan | This document and development log | Completed |
| 2 | Research coverage analysis (Feature D) | Deterministic methods/datasets/populations/topics/trends/under-represented analysis; API schema; UI; notes/report; tests | Completed |
| 3 | Gap classification & evidence integrity (Feature G) | Gap type taxonomy; Explicit/Inferred/Unverified classification; evidence coverage; confidence explanation; contradictory evidence links; UI; notes/report; tests | Completed |
| 4 | Contradiction detection & overclaim rejection | Cross-paper lexical contradiction mapping; AI global-absence overclaim rejection; tests | Completed |
| 5 | PDF page provenance & expanded full-text discovery | Page number from exact PDF page text lookup; OpenAlex OA locations; Unpaywall multi-location; tests | Completed |
| 6 | DOAJ adapter & Shodhganga evaluation | Real DOAJ API v4 adapter with normalization/tests/health/frontend provider option; documented Shodhganga decision | Completed |
| 7 | Live validation harness | Opt-in live provider/full-text probe test; controlled live run; docs update | Completed |
| 8 | AI synthesis enhancement | Validated optional theme/future-work interpretation preserving deterministic fallback | Completed |
| 9 | End-to-end regression & final release validation | Full tests, typecheck/build/lint, docs, final Phase 6A report | Completed |

## 3. Development log
| Task | Commit SHA | Message | Branch | Push | Tests executed |
|---|---|---|---|---|---|
| 1 | 69914e9 | docs(research): add Phase 6A audit and incremental plan | main | Pushed to origin/main | Backend 53 passed; frontend 34 passed (baseline) |
| 2 | 56f46f5 | feat(gap-explorer): add corpus-scoped coverage analysis | main | Pushed to origin/main | Backend 57 passed; frontend 35 passed; tsc clean |
| 3 | a7bcb89 | feat(gap-explorer): classify gaps with evidence coverage and confidence | main | Pushed to origin/main | Backend 63 passed; frontend 36 passed; tsc clean |
| 4 | 6d62dfe | feat(gap-explorer): map contradictions and reject AI overclaims | main | Pushed to origin/main | Backend 67 passed; frontend 36 passed; tsc clean |
| 5 | e4be21f | feat(gap-explorer): add PDF page provenance and multi-location full text | main | Pushed to origin/main | Backend 73 passed; frontend 37 passed; tsc clean |
| 6 | 8a6c836 | feat(gap-explorer): add DOAJ provider and document Shodhganga decision | main | Pushed to origin/main | Backend 79 passed; frontend 37 passed; tsc clean |
| 7 | b42ad9f | test(gap-explorer): add opt-in live validation harness | main | Pushed to origin/main | Backend 79 passed, 2 skipped; live opt-in 2 passed; frontend 37 passed; tsc clean |
| 8 | 3786afa | feat(gap-explorer): add validated AI theme and future-work interpretations | main | Pushed to origin/main | Backend 80 passed, 2 skipped; frontend 38 passed; tsc clean |
| 9 | 0207d48 | docs(research): finalize Phase 6A validation report | main | Pushed to origin/main | Backend 80 passed, 2 skipped; live opt-in 2 passed; frontend 38 passed; tsc/lint/build clean (lint 3 pre-existing warnings) |
