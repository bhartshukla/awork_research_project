# Phase 3 — Browser QA, Functional Testing & UI Audit Report

**Date:** 2026-12-17
**Scope:** Existing AWORK.RE modules only. No new research modules, paid services, accounts, API keys, billing, or authentication requirements were introduced.
**Status legend:** **PASS** = tested and working; **PARTIAL** = some workflows work, others remain unverified; **FAIL** = tested and broken; **NOT TESTED** = not actually tested.

## 1. Testing environment

| Item | Value |
|---|---|
| Operating system | Windows |
| Backend | FastAPI/Uvicorn, `http://127.0.0.1:8000` (`/api/v1/health` returned `200`, `status: ok`) |
| Frontend | Vite dev server, `http://127.0.0.1:5173` |
| Frontend API base | `http://localhost:8000/api/v1` |
| Browser automation | Playwright `1.56.1`, headless Chromium from the cached Chromium 1255 executable (the default Playwright headless shell was unavailable) |
| Test identity | Fresh browser context using guest mode; no login and no external accounts |
| Local storage | `localStorage` guest identity + IndexedDB `awork_re_guest_workspace` |
| AI runtime | Ollama was not running; AI available-state output could not be verified |
| Test fixtures | Deterministic local PDFs: valid 2-page text PDF, no-text PDF, corrupt-signature PDF, oversized PDF, and invalid `.txt`; temporary, not committed |
| Browser suite result | **46 / 46 checks PASS**, 237 observed API requests, **0 unexpected 401 responses**, **0 5xx responses**, **0 uncaught page errors** |

**Testing-method limitation:** Browser verification was automated headless Playwright plus review of captured screenshots. It was not human manual browser testing, and no physical mobile devices, Firefox, Safari, or screen readers were used.

## 2. Modules tested

| Module | Status | Verified coverage / remaining gap |
|---|---|---|
| Guest mode, routing & session | **PASS** | Landing CTA → guest dashboard, refresh persistence, direct navigation, 13 app routes, no login redirect, no infinite loader, confirmed reset, offline fallback |
| Dashboard | **PASS** | Existing KPI/card/chart rendering, empty-workspace zero state after reset, route navigation, responsive layout |
| Research Projects | **PASS** | Create, edit, archive, archived-filter verification, delete, confirmation dialog, refresh persistence |
| Academic Paper Discovery | **PASS** | Short-query validation, recoverable 429 error state, retry, live OpenAlex search (8 results), no-results state, details modal, save paper, partial-provider error banner |
| Paper Library | **PASS** | Saved-paper listing, search/filter no-match state, refresh persistence, mark read/unread, edit tags/notes, IndexedDB count |
| PDF Reader & Extraction | **PARTIAL** | Valid PDF render, 2-page navigation, zoom in/out, in-document text search, invalid type, oversized file, corrupt signature, no-text rejection. Fullscreen button was not independently browser-verified; text selection/highlighting is not implemented |
| Paper Analysis | **PARTIAL** | Pasted-text analysis, structured sections, Markdown export, saved analysis after refresh. PDF-file-based analysis path was not browser-tested |
| Paper Comparison | **PARTIAL** | Saved-paper readiness state, two-paper selection, structured comparison table, AI-unavailable graceful message. AI comparison output with Ollama available was **NOT TESTED** |
| AI Research Assistant | **PARTIAL** | General-mode unavailable state, live evidence endpoint insufficient-evidence response, Evidence Mode source-card source link/copy actions with a UI fixture. Live LLM answer generation and real evidence-backed synthesis were **NOT TESTED** because Ollama was offline |
| Citation Manager | **PASS** | Load saved-paper metadata, generate APA7/MLA9/IEEE/Chicago, copy, export `.txt`, live Crossref DOI lookup, incomplete-metadata warning without fabricated fields |
| Research Notes | **PASS** | Create, edit, manual save confirmation, Markdown preview, refresh persistence, delete |
| Research Report Generator | **PASS** | Select project/saved paper inputs, generate structured draft, metadata-only references label, save, export Markdown, persistence after refresh |
| Profile | **PASS** | Existing guest profile edit and refresh persistence |
| Settings | **PASS** | JSON workspace export, light/dark theme switch, reset confirmation cancel/confirm, guest identity rotation, local-store clearing |
| Source-first integrity | **PARTIAL** | Tested UI paths avoid fabricated metadata and distinguish unavailable AI/insufficient evidence. Real AI answers with live evidence could not be exercised without Ollama |

### Existing planned modules not present in the UI

Research Topic Finder, Trending Research Topics, Highly Rated Research Topics, Research Gap Explorer, Dataset Discovery & Matching, Research Methodology Assistant, Research Pipeline Explainer, Research Tools Directory, and India Research Ethics & Legal Guide are not implemented as dedicated existing modules. They were **NOT TESTED** and were not added in Phase 3.

## 3. Test scenarios

The automated browser journey exercised the following scenario groups against the running frontend and backend:

1. Open `/` without logging in, activate the primary CTA, and enter `/dashboard` as a guest.
2. Refresh and confirm the guest UID persists with no `/login` redirect.
3. Visit `/dashboard`, `/projects`, `/discover`, `/library`, `/pdf-workspace`, `/analysis`, `/compare`, `/ai-assistant`, `/citations`, `/notes`, `/reports`, `/profile`, and `/settings`.
4. Confirm empty workspace states for projects, library, and notes.
5. Create, edit, archive, filter-verify, refresh-verify, and delete projects.
6. Run discovery searches: short query, injected 429 failure, retry, real no-result query, and live OpenAlex query returning metadata.
7. Open and close paper details with Escape; save two papers.
8. Verify library search/no-match state, refresh persistence, mark-read toggle, and tag/metadata update.
9. Create, edit, save, preview, refresh-check, and delete a research note.
10. Generate, save, and export a report based on a retained project and selected saved-paper metadata.
11. Generate/edit citations, copy a citation, export citations, live-look up a DOI via Crossref, and generate citations with missing authors.
12. Compare two saved papers; invoke AI comparison while Ollama is unavailable.
13. Upload invalid, oversized, corrupt, and no-text PDFs; upload a valid 2-page PDF, navigate pages, zoom, and search extracted text.
14. Create and export a text-based paper analysis; refresh to confirm persistence.
15. Exercise AI Assistant unavailable state and Evidence Mode source-card actions; probe live `/evidence/answer` with Ollama offline.
16. Verify provider partial-failure/rate-limit banner using a deterministic mocked 429 response with a UI fixture (not saved as research evidence).
17. Update profile preferences and confirm persistence after refresh.
18. Export workspace JSON, toggle theme, and exercise reset cancel and confirmed reset.
19. Abort API calls in a separate page to verify IndexedDB fallback with no 401 loop.
20. Measure/overflow-check dashboard, projects, PDF workspace, mobile navigation, and project modal at five required viewports.
21. Check accessible names, one `h1` per route, reduced-motion behavior, modal focus trap, Escape dismissal, focus restoration, and focus indication.
22. Refresh after reset and verify cleared local data does not reappear.

## 4. Passed tests

Final browser run: **46 PASS, 0 FAIL**.

- **Guest/routing (4):** landing CTA enters guest dashboard; guest session persists across refresh; direct dashboard navigation does not redirect to login; all 13 existing routes load without login redirect or infinite loading.
- **Empty states (1):** projects, library, and notes show empty-workspace states.
- **Projects (5):** create; edit and archive verified via Archived filter; refresh persistence (`IndexedDB projects=1`); delete; retained QA project creation.
- **Discovery (5):** short-query validation, injected rate-limit error, retry recovery and no-results state; live OpenAlex search with 8 result cards; paper-details modal opened and closed with Escape; two distinct papers saved; partial-provider/rate-limit banner rendered beside returned results.
- **Library (2):** search/filter no-match state and refresh persistence (`IndexedDB papers=2`); mark-read/unread and tag/metadata update.
- **Notes (2):** create, edit, manual save toast, preview, refresh persistence; delete.
- **Reports (1):** generate, save, Markdown export (`Phase_3_QA_Report.md`), metadata-only references heading, persistence after refresh.
- **Citations (3):** generate four styles, copy verification, `.txt` export (`citations.txt`); live Crossref DOI lookup populated title and DOI; incomplete metadata warning shown without fabricated authors.
- **Comparison (2):** two-paper selection renders structured comparison table; AI-assisted comparison shows graceful unavailable state.
- **PDF Reader (5):** rejects invalid file type; rejects oversized file; rejects corrupt signature; rejects no-extractable-text PDF; valid PDF renders 2 pages, navigates, changes zoom `120% → 140% → 120%`, and finds a search match.
- **Paper Analysis (1):** text fixture creates structured analysis, exports `Phase_3_QA_Analysis_analysis.md`, persists after refresh.
- **AI Assistant / Evidence (3):** general mode reports local AI unavailable; Evidence Mode fixture renders source card and Open Source/Copy Citation actions work; live evidence endpoint reports insufficient evidence with an AI-unavailable explanation (3 retrieved OpenAlex sources, 0 claims).
- **Profile/Settings (4):** profile preferences save and persist; workspace JSON export (`awork-re-guest-export.json`); theme toggles dark/light; IndexedDB fallback renders local records with backend API aborted and no 401 loop.
- **Responsive/accessibility (5):** five viewports with no clipped content, including mobile nav and project modal fit; all 13 routes have accessible names for controls and one `h1`; reduced-motion sets animation duration to `1e-05s`; modal traps Tab, closes on Escape, restores focus, and shows a focus indicator; no repeated 401 or uncaught page errors.
- **Reset/data deletion (3):** cancel preserves identity; confirmed reset rotates guest UID and empties local stores; cleared data does not reappear after refresh.

Expected browser console error entries in the final run were limited to: the intentionally injected mocked 429 search failure, the expected `400` from the invalid-PDF extraction test, and two expected `net::ERR_FAILED` entries from the intentionally aborted offline-fallback requests. There were no final-run 404, 401, or 5xx responses.

## 5. Failed tests

**Final run:** **0 failed.**

Exploratory earlier runs had failures that were triaged and resolved:

- Product defects fixed (listed in section 6), including nonfunctional SourceCard actions, misleading report/library labels, missing manual-save feedback, accessibility gaps, and a real 375px overflow from a hidden chart tooltip.
- Test-harness races fixed: lazy-route loading was sometimes read before the skeleton appeared; a strict locator matched both “Lookup DOI” and “DOI”; a retried live search was needed for one transient upstream timeout; and a duplicated evidence message was matched by `.first()`.
- No test was marked PASS on the basis of an untested workflow; unverified paths are marked **PARTIAL** or **NOT TESTED** above.

## 6. Bugs discovered

1. Landing page primary CTA still linked guests to `/login` instead of `/dashboard`.
2. Filtered-out library results showed “Your library is empty” rather than a no-match state.
3. Research Notes “Save Now” updated the status badge but gave no explicit success toast.
4. Report draft references were labelled “References (Verified Sources)” even though they came from selected paper metadata.
5. AI Assistant Evidence Mode rendered `SourceCard` action buttons without passing handlers, so “Open Source” and “Copy Citation” did nothing.
6. AI Assistant ignored API `insufficient_message` and displayed a hard-coded source-retrieval failure message.
7. General Mode AI output did not carry an explicit “not verified evidence” caveat in the rendered reply.
8. Search/filter inputs and selects on Projects, Discover, Library, PDF Reader, Notes, Citations, and AI Assistant lacked programmatic accessible names; hidden file inputs also lacked accessible names.
9. Shared `Tabs` primitive lacked `tablist`/`tab` roles, selected state, and arrow-key support.
10. Heading hierarchy was inconsistent: multiple components jumped to `h3`/`h4`, and Reports had no header in loading/error states.
11. Paper Analysis and Compare lacked explicit load-error presentation/retry.
12. Compare, Citations, and AI Assistant fetched saved papers only through raw API calls rather than the guest repository with IndexedDB fallback.
13. The shared modal had Escape/ARIA dialog semantics but no focus trap, initial focus, or focus restoration.
14. No global `prefers-reduced-motion` rule existed.
15. A hidden Recharts tooltip expanded the document to 392px on a 375px viewport.
16. Toasts could stack without limit and had desktop-only right positioning, risking content overlap on mobile and after rapid validation errors.

## 7. Bugs fixed

All items in section 6 were fixed in the existing codebase without redesigning the visual language or adding modules:

- Landing CTAs now enter `/dashboard`; semantic heading levels corrected.
- Library distinguishes empty workspace from no-filter-match results.
- Notes manual save shows “Note saved”.
- Reports now describe paper references as metadata-derived and keep the page header visible in loading/error states with in-place retry.
- AI Assistant passes SourceCard handlers, displays API `insufficient_message`, and labels General Mode output as an AI-generated suggestion rather than verified evidence.
- Guest repository fallback is used for saved papers in Compare, Citations, and AI Assistant.
- Shared accessibility improvements: labels/accessible names, Tabs ARIA/keyboard semantics, focus-trap + focus restoration in Modal, global reduced-motion CSS, and semantic heading hierarchy updates.
- Responsive/UI polish: constrained Recharts tooltip overflow, capped toast stack to three, added mobile-safe toast positioning, and marked the toast dismiss button as `type="button"`.
- Error states added/improved for Paper Analysis and Compare; retry on Reports no longer forces a full page reload.

## 8. Bugs remaining

No confirmed functional failure remained in the executed browser scope. Remaining gaps and limitations:

- **Unverified due to no Ollama runtime:** live General Mode AI output, live evidence-backed AI synthesis, and AI-assisted paper-comparison output. The unavailable states are verified.
- **PDF Reader:** fullscreen behavior was not independently verified in headless Chromium; text selection/highlighting is not implemented in the existing reader; uploaded PDF state is in-memory and not persisted across refresh.
- **Paper Analysis:** analysis of an uploaded PDF file (as opposed to pasted text) was not browser-tested.
- **Error consistency:** if both backend and IndexedDB fail when loading saved papers on Citations/AI Assistant, those lists silently fall back to empty rather than surfacing an explicit error state.
- **External providers:** live academic providers can rate-limit or time out. The UI handles partial provider errors and recoverable search failures, but provider availability is outside application control.
- **Accessibility verification depth:** no axe-core run, automated contrast calculation, or real screen-reader session was performed. Dialog focus trapping and accessible names were tested programmatically.
- **Reset semantics:** reset intentionally clears browser-local workspace data and rotates guest identity; old backend local-dev JSON records under the previous UID are not purged by design.
- **Citation style selection:** all four styles are generated together; there is no separate style selector.
- **Browser/device coverage:** only cached headless Chromium on desktop-class Windows was automated; Firefox, Safari, physical touch devices, and standalone print/PDF rendering were not tested.
- **Performance:** no formal Lighthouse/render profiling was run. Production build retains large-chunk warnings (notably the PDF worker and main vendor chunk).

## 9. Responsive testing results

Automated viewport checks were run at:

| Viewport | Dashboard | Projects | Project modal fit | PDF workspace | Mobile nav |
|---|---|---|---|---|---|
| 375 × 812 | PASS | PASS | PASS | PASS | PASS |
| 390 × 844 | PASS | PASS | PASS | PASS | PASS |
| 768 × 1024 | PASS | PASS | PASS | PASS | PASS |
| 1366 × 768 | PASS | PASS | PASS | PASS | n/a (desktop sidebar) |
| 1440 × 900 | PASS | PASS | PASS | PASS | n/a (desktop sidebar) |

- Measurement checked document `scrollWidth` against `innerWidth` and flagged rendered descendants crossing viewport edges.
- **Found and fixed:** dashboard document width was 392px at 375px before the fix because of a hidden Recharts tooltip; the chart container now clips overflow and the measured width equals 375px.
- Mobile navigation opened as a named `Main navigation` region and closed via the accessible close button at 375, 390, and 768.
- Project modal stayed within every tested viewport with no horizontal panel overflow (it scrolls vertically inside a 90vh cap).
- Screenshots were captured for dashboard, projects, PDF workspace, and mobile nav at the required sizes. Visual review indicated consistent brand typography, card spacing, and sidebar/header behavior; this was limited to automated screenshots, not manual device testing.

## 10. Accessibility findings

**Verified in browser:**

- All interactive controls (`button`, `a`, `input`, `select`, `textarea`) on all 13 existing routes have accessible names, and each route has exactly one `h1`.
- Mobile navigation exposes a named `navigation` region; open/close controls have accessible names.
- Shared modal exposes `role="dialog"`, `aria-modal="true"`, accessible title, traps Tab focus, closes on Escape, and restores focus to the triggering “New Project” button.
- Focus-visible ring is present on the primary button via computed style check.
- `prefers-reduced-motion: reduce` suppresses animation duration (`1e-05s` for an `animate-pulse` probe).
- Decorative icons accompany text or icon-only buttons now have labels; hidden file inputs have accessible names.
- Toast container uses `aria-live="polite"`.

**Source-audit fixes applied:** labels/aria-labels for search/filter/DOI/note/PDF/AI inputs and hidden file inputs; tab semantics and ArrowLeft/ArrowRight navigation in the shared Tabs primitive (not currently mounted by an existing route); heading-level cleanup in Cards, EmptyState, SourceCard, Landing, Projects, Library, Discover, Analysis, and Reports; modal focus management; reduced-motion CSS.

**Not fully verified:** automated contrast ratios, color-blind simulation, screen-reader announcement order, zoom/reflow beyond the five viewport widths, and all interactive states of the unused Tabs primitive.

## 11. Source-first verification results

**Status: PARTIAL** — source-first behavior was verified in every executable UI path; live AI-generated evidence-backed answers require Ollama and were not tested.

Verified:

- **Discovery:** live OpenAlex metadata rendered with title, authors, year, DOI/URL, source badge, and citation count when supplied. No fabricated metadata was observed in UI. Missing fields display as unavailable/no abstract rather than invented values.
- **Provider failure handling:** a deterministic mocked 429 partial-provider response rendered a “Some providers returned partial errors” banner alongside returned results; a mocked failed search rendered an error state and “Try Again” recovered to the real no-results state. No app crash or false success state occurred.
- **Library:** saved papers retain source metadata; tags/notes edits do not overwrite bibliographic metadata.
- **Citations:** four styles derive from entered/saved metadata; incomplete metadata produces a warning and missing-field markers, verified with a missing author. Live Crossref lookup populated a real traceable title, authors, year, DOI, and URL.
- **Reports:** references are now explicitly labelled “References (From Selected Paper Metadata)” and the generator operates on selected project/saved-paper metadata rather than claiming verified-source synthesis.
- **AI Assistant unavailable state:** General Mode clearly states local AI is unavailable. Evidence Mode labels sources with verification badges and shows the API’s insufficient-evidence message.
- **Evidence endpoint live probe:** with Ollama offline, `/api/v1/evidence/answer` returned 3 OpenAlex sources, `insufficient_evidence: true`, 0 claims, and message: “Local AI is not configured or unavailable, so no evidence-backed answer could be generated. Retrieved sources are shown below.” This correctly distinguishes unavailable AI from evidence-retrieval failure.
- **Evidence Mode UI:** using an explicitly named UI fixture (not saved as research evidence), the source card rendered verification status, evidence excerpt, “Open Source” action, and “Copy Citation” action. Both actions were confirmed working.
- **Corrected source-first messaging:** unavailable AI is no longer described as a failure to find sources. General Mode replies (when AI is available) are code-labelled as AI-generated suggestions not verified evidence; that available branch was not runtime-tested.

Unverified:

- Live Ollama-generated answers, live claim-to-evidence mapping in rendered AI output, and live AI comparison output. These must not be described as verified until exercised with a running Ollama model.

## 12. Automated test results

Final runs after all source changes:

| Check | Command | Result |
|---|---|---|
| Backend pytest | `backend\.venv\Scripts\python.exe -m pytest tests -q` | **20 passed, 7 warnings** (deprecation/config warnings only) |
| Frontend Vitest | `npm run test` | **2 test files passed, 6 tests passed, 0 failed** |
| TypeScript | `npx tsc --noEmit -p tsconfig.app.json` | **passed, 0 errors** |
| ESLint | `npm run lint` | **0 errors, 3 warnings** — the same pre-existing `react-refresh/only-export-components` warnings in `AuthContext.tsx`, `ThemeContext.tsx`, `ToastContext.tsx`; no new warnings introduced |
| Production build | `npm run build` | **passed** in 23.59s; Vite reports pre-existing large-chunk warnings (>500 kB) |
| Browser QA | Playwright `full-qa.mjs` | **46 passed, 0 failed** |

Build-size warnings: main `index-*.js` ≈708.74 kB (gzip 184.90 kB), `PdfWorkspacePage` ≈371.61 kB, `DashboardPage` ≈396.94 kB, PDF worker ≈1,375.84 kB. These warnings pre-date this phase and were not masked.

## 13. Known limitations

- Ollama was not running; AI available-state behavior is unverified.
- Live search depends on third-party academic providers (OpenAlex, Semantic Scholar, Crossref, arXiv), which can rate-limit or time out. One intermediate QA run hit a transient live-search timeout; the final run returned 8 OpenAlex results. The harness retries once and the UI exposes retry/error handling.
- The Phase 3 browser script and fixtures live in temporary QA tooling outside the repository; they are not committed CI tests. There is still no repeatable in-repo browser E2E suite.
- Internal IndexedDB fallback was verified with API requests aborted in-browser, not by stopping the backend process.
- Firefox/Safari, real mobile devices, screen readers, print output, and deep performance profiling were not tested.
- Some workflows remain intentionally local/demo-scoped: backend dev JSON store is not purged by browser reset, PDF uploads are not persisted, and no cross-device sync is claimed.
- The fixed 3 pre-existing lint warnings and Vite chunk-size warnings remain; they were not introduced by Phase 3 and are non-blocking.

## 14. Recommended next steps

1. Start Ollama with a local model and add browser checks for live General Mode, Evidence Mode with claim/evidence rendering, and AI-assisted comparison; keep insufficient-evidence and AI-unavailable states covered.
2. Move the Playwright QA journey and PDF fixtures into a repeatable repository test command so regressions in guest persistence, source-first messaging, and accessibility are caught in CI.
3. Add explicit load-error states for saved-paper selectors in Citations and AI Assistant instead of silent empty fallback if both API and IndexedDB fail.
4. If PDF fullscreen matters for release confidence, verify it in a real browser session; add text-selection/highlighting only as a separately scoped future feature.
5. Run axe-core/Lighthouse and a screen-reader pass, measure contrast, and validate on physical mobile devices and Firefox/Safari.
6. Consider safe bundle improvements (e.g., PDF worker loading strategy and manual chunking for the main vendor bundle) with build-size budgets, without adding paid services.
7. Preserve current guest-mode security posture: do not enable `dev-local:*` tokens in production, and do not loosen Firestore rules.
