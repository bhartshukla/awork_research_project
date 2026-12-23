# AWORK.RE — Feature Inventory (Current Implementation)

**Audit date:** 2026-12-23  
**Scope:** Every user-facing and backend feature relevant to the current product, classified from actual source inspection plus live/automated verification.  
**Evidence labels:** Verified / Code-inspected only / Not tested / Blocked.

## Classification Legend (A–H)

| Class | Meaning |
|---|---|
| **A** | Public feature, reachable in UI + backend, directly verified live or by build/runtime in this audit. |
| **B** | Public feature, reachable in UI + backend, verified by automated tests/mocks only (not live browser). |
| **C** | Implemented in backend/API or code but **not reachable/linked from the public UI** (internal, compatibility, or API-only). |
| **D** | Partially working / degraded dependency / quality limited (functional but unreliable or incomplete). |
| **E** | Implemented but disabled/unusable in the current environment due to optional config or external dependency. |
| **F** | Defective or misleading behavior found in audit (works as coded but fails user expectation). |
| **G** | Removed or absent by design (former feature no longer present). |
| **H** | Legacy backend-only compatibility surface retained but outside the current public product. |

---

## 1. Frontend Routes & Shell

| # | Feature | Route / Component | Status / Class | Details & Evidence |
|---|---|---|---|---|
| 1.1 | Homepage / landing page | `/` → `LandingPage.tsx` composing `LandingNavbar`, `HeroSection`, `HowItWorksSection`, `IntelligenceSection`, `SourcesSection`, `AboutSection`, `FAQSection`, `FinalCTA`, `LandingFooter` | **A** Verified (RTL tests + build); visual browser **Not tested** | Explains evidence-backed gap discovery, structural preview (explicitly illustrative, no fake data), FAQ with scope/privacy/AI/exports disclaimers, source list. |
| 1.2 | Hero topic search | `HeroSection.tsx` form input + button | **A** Verified (LandingPage test) | Validates ≥3 chars (max 300), navigates to `/research?topic=<encoded>&autostart=1`. Empty/short input shows inline alert. |
| 1.3 | Navigation & anchors | `LandingNavbar.tsx` / `LandingFooter.tsx` | **A** Verified (tests + code) | Anchors `#research-intelligence`, `#how-it-works`, `#sources`, `#about`, `#faq`; `Start Research` → `/research`; mobile modal with focus trap/Escape handling; no login/account/dashboard links. |
| 1.4 | Research page shell | `/research` → `ResearchPage.tsx` | **A** Verified (RTL tests + live API indirectly) | Hosts form, provider status, progress, report, notices, error/retry states. Full-screen public page with navbar/footer. |
| 1.5 | Unknown route handling | `router.tsx` `*` → `<Navigate to="/" replace />` | **B** Code-inspected; route behavior inferred from router (no dedicated E2E) | Any unknown URL redirects to landing. |
| 1.6 | Auth/account/dashboard/workspace screens | — | **G** Removed | No `/login`, `/dashboard`, `/projects`, `/library`, `/notes`, `/reports`, `/settings`, etc. in router. Old components/deps removed. |
| 1.7 | Session reattach after reload | `researchSession.ts` using `sessionStorage` key `awork.research.session.v1`; `ResearchPage` initialization | **B** Verified by RTL test | Stores only `analysisId`, `sessionToken`, `topic`, `startedAt` in tab session. Reload reattaches by polling; if topic query differs, starts new analysis and clears old session. Cleared on 404 expiry. |
| 1.8 | Deep-link auto-start | `/research?topic=X&autostart=1` | **B** Verified by RTL test + LandingPage test | Auto-submits analysis with default form fields; strips query params after start; validates topic ≥3. |

---

## 2. Public Research Form & Provider Status

| # | Feature | Component / Endpoint / Service | Inputs → Outputs | Persistence / Access | Errors / Limitations | Class |
|---|---|---|---|---|---|---|
| 2.1 | Topic / research question entry | `ResearchForm.tsx`, `researchFormState.ts` | topic (3–300), optional research_question (≤1000) | No persistence; POST body | Client validation mirror + server Pydantic 422 | **A** Verified |
| 2.2 | Optional discipline & keywords | `ResearchForm.tsx` `<details>` | domain (≤120), keywords comma-separated ≤20 items; deduped server-side | No persistence | Validation messages; keywords built into query | **B** Verified via form tests/code; API live tested basic fields |
| 2.3 | Year range & max papers | `ResearchForm.tsx` | year_from/year_to 1800–2100 ordered; max_papers 1–25 (default 12) | No persistence | Client + server validation; live invalid topic 422 verified | **A** Verified (API live; UI form tests) |
| 2.4 | Include open-access full text toggle | `ResearchForm.tsx` checkbox | boolean default true | No persistence | Disabling skips full-text fetch; stage label reflects it (verified live second run) | **A** Verified |
| 2.5 | Optional local AI synthesis toggle | `ResearchForm.tsx` checkbox `useAi` default false | boolean | No persistence | If server `PUBLIC_RESEARCH_ALLOW_AI=false` → 400; if Ollama unreachable → graceful `ai.status=unavailable` (verified live) | **D/E** UI works; AI blocked in env |
| 2.6 | Provider selection | API field `providers` exists in `PublicResearchRequest` / `ResearchRequest`, validated against registry | optional list ≤10 valid IDs | Not stored | **Not exposed in UI** — UI only shows provider chips, no selection control | **C** Code-inspected only |
| 2.7 | Academic source status chips | `ResearchForm.tsx` → `getResearchProviders()` → `GET /api/v1/research-intelligence/providers` → `GapExplorerService.provider_health(probe=False)` | → `{checked_at, probed:false, providers:[{id,name,state,...}], ai:{available,model,details}, states, note}` | In-memory provider last state; no auth | Endpoint calls AI status check (Ollama) each time; configured discovery providers initially return `not_checked`; CORE/Unpaywall `not_configured` if env empty | **D** Verified API |
| 2.8 | “Refresh status” button | `ResearchForm.tsx` calls same `GET /providers` | Same as 2.7 | In-memory | **Does not send `probe=true`** (public endpoint hardcodes `probe=False`; only legacy authenticated `/gap-explorer/providers/health?probe=true` probes). Clicking refresh does not test provider reachability; UI may still say “Not checked yet”. | **F** Verified live & code |
| 2.9 | Form submit / Analyze Research Gaps | `ResearchPage.handleSubmit` → `startResearchAnalysis` → `POST /api/v1/research-intelligence/analyses` | request → HTTP 202 `{analysis_id, session_token, status, stages, poll_interval_ms}` | In-memory job | 422 validation; 429 rate limit/concurrency; 503 disabled/busy; frontend shows error alert + retry | **A** Verified live (202) + tests |
| 2.10 | Rate limiting | `core/rate_limit.py` sliding window; key `bucket:client_host` | Per-client per-bucket limits: analyze 6/60s, status 180/60s, providers 30/60s, export 30/60s | In-memory; resets on restart | 429 with `Retry-After`; **proxy IP sharing risk**; process-local only | **C/D** Code-inspected + tests |

---

## 3. Analysis Job, Progress & Error States

| # | Feature | Component / Endpoint / Service | Details | Class |
|---|---|---|---|---|
| 3.1 | Async job lifecycle | `public_research.py` `_ResearchJob`, `_execute_job`, `run_public_analysis` | POST creates in-memory job + `asyncio` task; GET polls status; TTL 1800 s (min 30); purge on request; max 3 active, max 200 retained. No DB/JSON-store writes. | **A** Verified live lifecycle + tests |
| 3.2 | Session token protection | `X-Research-Session` header + `secrets.token_urlsafe(32)`; `secrets.compare_digest` | Missing/wrong/unknown → identical 404. Token returned once on job start. Frontend stores in sessionStorage only. | **A** Verified live (all 404 equal) + tests |
| 3.3 | Polling & retry handling | `ResearchPage.watchJob` poll 1 s; 4 consecutive failures → failed with message; 404 → clear session, idle + notice | Stops on unmount; reattach supported. | **B** Tests |
| 3.4 | Staged progress | Backend `on_stage` callbacks; `ProgressStages.tsx` | Lists real stage labels (e.g., “Searching 8 academic source(s)…”, counts, “Extracted X limitation(s)…”); **no fabricated percentages**; tested. Live jobs returned 8 stages. | **A** Verified live + tests |
| 3.5 | Job start failure / network errors | `extractApiError`, form/job alerts; `ErrorState` retry | Maps axios errors, 422 detail arrays, 429 message, no-response connection message, generic unexpected error. | **B** Tests + code |
| 3.6 | Expired/unknown session UX | `ResearchPage` 404 branch, `researchSession.clearResearchSession()` | Shows amber notice and returns to form. | **B** Tests + live 404 verified |
| 3.7 | Analysis failure state | Backend status `failed` with safe generic message (no stack traces); frontend shows stages reported before failure + retry | Generic exception handler in `main.py` returns safe 500 JSON. | **B** Tests |

---

## 4. Research Report Sections (Public UI)

All sections render from the completed `PublicResearchAnalysis`; empty states explicitly say no fabricated content.

| # | Section | Component / Data | Details | Class |
|---|---|---|---|---|
| 4.1 | Report header & status | `ResearchReport.tsx` statusMeta | Status labels: completed / partial results / no papers / failed before completion; topic, gap count, badges; provenance timestamps; analysis ID; jump links; AI-assisted badges when applicable. | **A** Tests; live result data verified |
| 4.2 | Overview & corpus coverage | Overview text + `coverage` fields + provider status list + errors | Live overview reported partial results, 12 papers, years, abstract/full-text counts, methodology note/disclaimer. Lists provider statuses/errors and AI label. | **A** Live + tests |
| 4.3 | Literature landscape / coverage analysis | `coverage_analysis` (topics, methods, datasets, populations, publication_trends, underrepresented_areas) + paper cards | Code supports facet chips with paper counts/IDs, year trends, papers list with metadata/abstracts/links/access badges. Live result carried all keys; only 3 abstracts + 1 full text limits depth. | **A** API live; UI **B** tests/code |
| 4.4 | Research themes | `themes` (`label`, `paper_count`, `paper_ids`, `terms`, `basis`) | Up to 8 deterministic theme clusters from retrieved text; live run returned 8 themes. Optional AI theme interpretations rendered separately with badges/disclaimers. | **A** API live; UI **B** tests |
| 4.5 | Author-reported limitations | `limitations` excerpts | Verbatim limitations only from abstract/full-text extraction; `EvidenceExcerptCard` shows paper, section, access level, extraction method, page (if exact PDF page), links. Live: 6 excerpts. | **D** Live feature works but fragment noise observed; UI **B** |
| 4.6 | Future directions | `future_work` excerpts + AI future-work interpretations | Verbatim author-stated future work kept separate from system observations/AI. Live: 6 excerpts (one heading artifact). | **D** Live noise observed; UI **B** |
| 4.7 | Potential research gaps (flagship) | `GapFindingCard.tsx` list | Label “Potential gap in the retrieved literature”; gap class (explicit/inferred/unverified candidate), type, evidence strength, support count, coverage label; expandable details: rationale, classification basis, coverage explanation/confidence (not proof), supporting excerpts, supporting papers, contradictory evidence, disclaimer. Live: 8 candidates, largely generic single-paper findings. | **D** UI/tests + live API; quality limited |
| 4.8 | Evidence-linked research questions | `QuestionCard` | Deterministic or AI-assisted suggestion label, rationale, linked papers, linked evidence cards or explicit “unsupported” warning, disclaimer. Live: 6 questions with evidence. | **A** Live API; UI **B** |
| 4.9 | Supporting evidence | `result.evidence` cards | All verbatim excerpts with provenance; empty state message. Live: 12 excerpts. | **A** Live API; UI **B** |
| 4.10 | References | Client-built from retrieved papers (`buildReferences`) | Numbered reference list from metadata only; DOI, source, PDF links; no invented references. Live JSON export had 12 references; Markdown had references section. | **B** Tests + code; live export verified |
| 4.11 | Export panel | `ExportPanel` → `exportResearchAnalysis(api.ts)` | Buttons: Download Markdown, Download JSON (blob + filename), Print/Save as PDF (`window.print()`); errors shown inline. | **A** Live exports HTTP 200; UI **B** tests |
| 4.12 | Print styles | `landing.css` `.no-print`, `print:block` on gap details | Print expands collapsed gap evidence automatically; hides controls. | **C** Code-inspected only (browser print not tested) |
| 4.13 | Empty / insufficient evidence states | `ResearchReport` conditionals | For gaps/questions/limitations/future work/evidence: explicit messages when none available. | **B** Tests |
| 4.14 | AI status & rejected claims | `result.ai` rendering | Shows not requested / used / requested-not-used + details; rejected AI claims count when present. Live `use_ai=true` showed unavailable detail. | **D/E** Live unavailable |

---

## 5. Export API

| # | Feature | Endpoint / Service | Details | Class |
|---|---|---|---|---|
| 5.1 | Markdown export | `GET /api/v1/research-intelligence/analyses/{id}/export?format=markdown` → `build_markdown_report` | Requires session token; requires completed job else 400; `Content-Disposition` attachment; live 55,470 chars; sections: overview, retrieved literature summary, coverage, dominant themes, limitations, future directions, potential gaps, questions, evidence references, known limitations/unanswered areas. | **A** Verified live |
| 5.2 | JSON export | Same endpoint `format=json` → `build_json_report` | Requires session; metadata `report_type=awork_research_intelligence`, schema 1.0, notice, analysis summary, request, overview, literature_landscape, author_reported_limitations, future directions, AI interpretations, potential gaps, questions, supporting evidence, retrieved papers, references, AI status, analysis limitations. Live 18 top-level keys, 12 references. | **A** Verified live |
| 5.3 | PDF export | — | **Not server-side.** `format=pdf` → 422. UI uses browser print/save-as-PDF. | **G** absent by design (print only verified code/tests; browser print **Not tested**) |

---

## 6. Backend Academic Retrieval & Full Text

| # | Feature | Module | Details / Live Status | Class |
|---|---|---|---|---|
| 6.1 | OpenAlex provider | `integrations/academic/openalex.py` | Works search, inverted abstract reconstruction, OA locations, filters/sort; optional `OPENALEX_API_KEY`. **Live audit: rate_limited HTTP 429.** | **D** (external) |
| 6.2 | Semantic Scholar provider | `semantic_scholar.py` | Graph API search/paper lookup, abstracts, citation counts, OA PDF; optional key. **Live: rate_limited HTTP 429.** | **D** (external) |
| 6.3 | Crossref provider | `crossref.py` | Works search + DOI lookup, metadata, references, explicit PDF/OA links. **Live: available (12 results); supplied top-ranked papers.** | **A** live |
| 6.4 | arXiv provider | `arxiv.py` | Atom API search + id lookup, preprints, abstracts, PDF link. **Live: available (12 results).** | **A** live |
| 6.5 | Europe PMC provider | `europe_pmc.py` | REST search + lookup, abstracts, JATS full text/PDF candidates. **Live: available (12 results).** | **A** live |
| 6.6 | PubMed provider | `pubmed.py` | NCBI E-utilities search/fetch XML; optional NCBI key/email. **Live: temporarily_unavailable (unreachable).** | **D** (external) |
| 6.7 | DOAJ provider | `doaj.py` | DOAJ API v4 search/lookup, metadata, PDF links. **Live: available (12 results).** | **A** live |
| 6.8 | CORE provider | `core.py` | Requires `CORE_API_KEY`; search/works lookup, download URLs. **Live: not_configured.** | **E** optional |
| 6.9 | Unpaywall enrichment | `unpaywall.py` | Requires `UNPAYWALL_EMAIL`; DOI OA location lookup, multi-location PDF tries. **Live: not_configured.** | **E** optional |
| 6.10 | Provider resilience | `base.py` | Per-request timeout, bounded retries/backoff, 429 Retry-After, caching (300 s), state tracking (`available`, `rate_limited`, `temporarily_unavailable`, `no_results`, `request_failed`, etc.), partial-results merge; no API keys in errors. | **B** Unit tests + code; live partial handling verified |
| 6.11 | Deduplication & ranking | `gap_explorer/service.py` | DOI/title-key dedupe with metadata merging; relevance score based on query terms + citations + abstract bonus; limit `max_papers`. Live: 12 unique. | **B** Tests + live |
| 6.12 | Bounded full-text retrieval | `gap_explorer/fulltext.py` | Only metadata-exposed OA URLs/Unpaywall; SSRF/private-IP/scheme validation; HTML rejected; PDF/JATS supported; 160k char cap; 20 s timeout; concurrency 3; failure statuses. Live: 1 full text retrieved, 11 not available. | **D** (low coverage) / **B** tests |
| 6.13 | PDF page provenance | `fulltext.py` / `mining.py` | Page number recorded only when exact page text match exists; never inferred. | **B** Tests |

---

## 7. Research Intelligence Engine (Deterministic + Optional AI)

| # | Feature | Module | Details | Class |
|---|---|---|---|---|
| 7.1 | Verbatim evidence mining | `gap_explorer/mining.py` | Phrase/section cue detection over abstracts/full text; sections (abstract, discussion, limitations, future scope, body); provenance fields; dedup/clean excerpts. Live: 12 excerpts. Quality noise observed (headings/fragments). | **D** live quality |
| 7.2 | Themes | `derive_themes` | Deterministic keyword/vocabulary clustering observed in corpus (labels/terms/paper IDs/basis). Live: 8 themes. | **A** API live |
| 7.3 | Coverage analysis | `analyze_coverage` | Deterministic cue extraction: topics, methods, datasets, populations, publication trends, underrepresented areas; notes say corpus-scoped. Empty corpus safe. Live: keys present. | **B/A** tests + live |
| 7.4 | Gap findings & classification | `build_gap_findings`, `classify_gap_*` | Findings from limitations/future work/coverage/contradictions; taxonomy (`theoretical`, `methodological`, `empirical`, `contextual`, `technological`); gap classes `explicit`, `inferred`, `unverified_candidate`; evidence strength/confidence/coverage; single-paper findings labelled limited coverage. Live: 8 gaps (sampled explicit). | **D** working but generic/overlapping |
| 7.5 | Contradiction mapping | `attach_contradictions_to_findings`, `mining.py` | Cross-paper contrast cues mapped as `contradictory_evidence` with reason/terms/excerpt; avoids false positive substring checks (tests). | **B** tests + code |
| 7.6 | Research questions | `build_deterministic_questions` | Evidence-linked questions from supported gaps/findings; disclaimer; max count; omitted when insufficient evidence. Live: 6 questions. | **A** API live |
| 7.7 | Optional local AI synthesis | `ai_synthesis.py`, `OllamaProvider` | Ollama chat with strict prompt (no invented citations/global absence claims); structured JSON parsed; suggestions validated against retrieved papers/excerpts; overclaims rejected and reported; deterministic output always preserved on failure. Live `use_ai=true`: unavailable, deterministic preserved. | **E** environment unavailable; **B** tests |
| 7.8 | AI theme/future-work interpretations | `mining.py` validators | Optional validated interpretations with citations to supplied papers/themes, labelled AI-assisted with disclaimer; deterministic fallback preserved. | **B** tests; **E** live unavailable |
| 7.9 | Deterministic report builders | `research_intelligence/report.py` | APA-style reference formatting via CitationService with retrieval-only metadata; Markdown/JSON exports preserve excerpts/coverage/disclaimers. Live outputs verified. | **A** live |

---

## 8. Backend Legacy / Auth / Compatibility Surface

| # | Feature | Endpoint(s) | Visibility / Access | Class |
|---|---|---|---|---|
| 8.1 | Legacy Gap Explorer API | `/api/v1/gap-explorer/*` (start/list/get/status/evidence/refresh/save-findings/create-report/notes/reports/providers health with probe) | Requires `Authorization: Bearer` (Firebase or dev-local token in non-prod); NOT called by public frontend | **H** retained compatibility; tested in suite |
| 8.2 | Legacy auth, projects, papers, pdf, ai, notes, reports, citations, evidence, workspace, research, activity APIs | `/api/v1/*` | Auth required (except health); unused by public UI; data persisted via repository JSON/Firestore | **H** |
| 8.3 | Dev-local auth token | `core/security.py`: `dev-local:<uid>:...` accepted when non-production and Firebase unconfigured | Not exposed in public UI; legacy tests use it. | **H** |
| 8.4 | Health endpoint | `GET /api/v1/health` | Public | **C** backend only |

---

## 9. Explicitly Removed Frontend Features (Class G)

Authentication/login/register forms, Firebase client, guest identity/workspace/IndexedDB mirror, sidebar/dashboard layout, Projects, Discover, Library, PDF reader/workspace, Paper Analysis, Compare, AI Assistant, Citations manager, Notes, Reports workspace, Profile/Settings, old landing demo assets. Evidence: router only mounts Landing/Research; package dependencies removed; test suite and source tree contain no old feature files.

## 10. Summary Counts

- **A** (live/public verified): landing/nav/hero, research form core fields, public API job lifecycle/session, staged progress, report sections, Markdown/JSON export, retrieval via Crossref/arXiv/Europe PMC/DOAJ, deterministic questions/themes/report.
- **B** (automated/mocked UI or unit verified): session reattach, auto-start, form validation edge cases, report UI interactions, export UI, error/empty states, provider resilience tests, full-text SSRF/page provenance, AI validation.
- **C** (API/code only): `providers` request selection; legacy health; rate limiter operational caveat; print CSS.
- **D** (partial quality/external): OpenAlex, Semantic Scholar, PubMed live availability; full-text coverage; extraction/gap quality; provider status chip freshness.
- **E** (optional dependency unavailable): CORE, Unpaywall, local Ollama AI.
- **F** (defect/mismatch): “Refresh status” does not live-probe public provider status.
- **G** (removed/absent): accounts/dashboard/workspace; server-side PDF export.
- **H** (legacy backend-only): `/gap-explorer/*` and other authenticated workspace APIs.

## 11. Notable Limitations by Feature

- No user accounts, saved analyses, history, sharing, collaboration, or cross-session persistence (deliberate; results expire).
- Public job/rate-limit stores are process-local → single worker; restart loses jobs; proxy client IP collapse risk.
- Provider coverage varies; 429/unreachable providers degrade to partial results; no retry-now guidance in UI beyond error message.
- Only explicit OA full text is fetched; paywalls never bypassed (by design).
- Optional keyed providers (CORE) and Unpaywall require manual env configuration and are not exposed in UI.
- No server PDF generation.
- No browser E2E / responsive / accessibility automation in repo.
