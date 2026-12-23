# AWORK.RE — Missing Features and Gaps

**Audit date:** 2026-12-23  
**Perspective:** Compare the intended Academic Research Intelligence Platform / evidence-backed gap discovery product against the actual current implementation (branch `main` @ `1ebd82d`).  
**Evidence labels:** Verified / Code-inspected only / Not tested / Blocked.

## 1. Summary

The public transformation is real: the app is account-free, retrieves real literature, produces an inspectable evidence report, and exports Markdown/JSON. There is **no catastrophic missing core flow** — topic → retrieval → evidence → gaps → questions → export exists. The main gaps are:

1. **Flagship quality gaps** — extraction noise, generic/overlapping gap findings, thin cross-paper synthesis.
2. **Evidence depth gaps** — low full-text yield; optional OA/retrieval keys unconfigured; provider rate limits reduce coverage.
3. **Truthfulness/UX gaps** — “Refresh status” does not probe providers; provider status initially “Not checked yet”.
4. **Operational gaps** — process-local jobs/rate limits, single worker, proxy IP rate-limit collapse, no monitoring.
5. **Product scope gaps (partly deliberate)** — no accounts/history/library/annotations/comparison, no server PDF, no provider picker in UI.
6. **Assurance gaps** — no real-browser E2E/responsive/a11y tests; live providers untested in default CI.
7. **Documentation gaps** — legacy docs still describe removed features.

## 2. P0 — Critical to Trust in the Flagship USP

| ID | Gap | What is missing / wrong | Impact | Evidence | Suggested direction |
|---|---|---|---|---|---|
| P0-1 | Extraction quality | Real PDF text yields heading-only excerpts (e.g., `"Future Research Directions"`) and mid-word layout fragments (`"tions for stakeholders..."`). Sentence splitting/cleaning does not fully remove headings, artifacts, or broken hyphenation. | Users see low-quality “evidence”, weakening trust in the flagship evidence trail. | Verified live output (topic run). | Filter headings/short fragments, repair PDF line-break/hyphen artifacts, require meaningful sentence, add real PDF fixture regression tests. |
| P0-2 | Gap synthesis & dedupe | Live run produced 8 gaps from 12 excerpts across only 2 papers, with generic titles (“Author-stated limitation in …”, “Author-stated limitation / future-work need in …”) and overlapping clusters. | Looks like restated excerpts rather than discovered gaps; duplicates dilute report value. | Verified live output; code-inspected `mining.py`. | Merge related excerpts into richer cross-paper gap clusters; enforce dedupe/similarity thresholds; generate informative domain-aware titles; cap single-paper gaps or downgrade label. |
| P0-3 | Full-text coverage | Live: 1/12 full text retrieved, 3 abstracts, 8 metadata-only; Unpaywall/CORE unconfigured; evidence confined to 2 papers. | Most of corpus contributes no limitation/future-work evidence; coverage analysis thin. | Verified live + env/config inspected. | Enable/document `UNPAYWALL_EMAIL` and `CORE_API_KEY`; surface setup hint to operators; prefer OA-friendly providers/results; report per-paper why full text unavailable. |
| P0-4 | Provider fragility | OpenAlex & Semantic Scholar 429, PubMed unreachable in live audit; only Crossref/arXiv/Europe PMC/DOAJ available. | Partial results are normal, not exceptional; discovery breadth varies run-to-run. | Verified live; provider retry code inspected. | Respect Retry-After, add polite pool/email/user-agent where applicable, optional provider keys docs, cached results, backoff tuning, surface retry-after guidance; consider provider health circuit breaker. |

## 3. P1 — High-Impact Functional & UX Gaps

| ID | Gap | Details | Evidence | Suggested direction |
|---|---|---|---|---|
| P1-1 | Misleading provider “Refresh status” | Public `/providers` never probes (`probe=False`); UI button just refetches cached/last states, so chips stay “Not checked yet” before analysis. | Verified API live; code-inspected `public_research.py`, `service.py`, `ResearchForm.tsx`. | Either implement a rate-limited public lightweight probe, or relabel button/copy (“Status from last analysis” / remove before first run), or show per-run results clearly. |
| P1-2 | No provider selection in UI | API accepts `providers` but form only displays read-only status chips. | Code-inspected `ResearchForm.tsx` / `PublicResearchRequest`. | Add optional multi-select with sensible defaults and environment-disabled providers. |
| P1-3 | Single-worker/in-memory architecture | Jobs + rate limits live in process memory; uvicorn multi-worker or restart breaks polling; TTL purge only on incoming requests; no shared store. | Code-inspected `public_research.py`, `rate_limit.py`; documented in README. | If production traffic matters: Redis/shared store for jobs + limits; startup deployment check; or clear single-worker deployment guard. |
| P1-4 | Rate limiting behind proxy | Key uses `request.client.host`, not trusted `X-Forwarded-For`; all users behind one reverse proxy share 6 analyses/min. | Code-inspected `_client_key`. | Configurable trusted proxy handling or per-session/IP key; document; add deployment tests. |
| P1-5 | No persistence/history (deliberate but limiting) | Results vanish after 30 min TTL, tab close, or server restart. No saved analyses, share links, or personal library. | Verified API/design; code-inspected sessionStorage. | Confirm intended scope; if desired, add opt-in lightweight persistence/export history without bringing back full workspace. |
| P1-6 | No server-side PDF export | `format=pdf` → 422; PDF relies on browser print, whose layout/browser output is not verified. | Verified API; code-inspected `export_public_analysis`. | Add server PDF generation if downloadable PDF is expected beyond browser print, with proper fonts/CJK/layout tests. |
| P1-7 | Live AI not demonstrable | Ollama unreachable in audit; no model provisioned. Deterministic analysis is solid, but AI-backed features cannot be experienced or live-verified. | Verified live; unit tests mocked only. | Document optional Ollama install/model pull; provide Docker/compose or setup script; add optional opt-in live AI smoke test; ensure UI clearly frames AI as optional enhancement. |
| P1-8 | No actual browser E2E/responsive/a11y verification | Repo contains only Vitest/jsdom/RTL tests; no Playwright/Cypress. Responsive layouts, print CSS, mobile menu, focus behavior, real network UI flow are unverified in a browser. | Verified repo/test files; Not tested. | Add Playwright E2E with backend stub/real local server; add mobile viewport + axe checks + print snapshot. |
| P1-9 | Stale legacy docs | Several docs under `docs/` still describe removed dashboard/guest/Firebase/workspace features; historical reports not clearly marked superseded. | Verified grep matches. | Move legacy docs to `docs/legacy/` or add prominent “superseded” banners; keep current docs consistent. |

## 4. P2 — Product Depth & Polish Opportunities

| ID | Gap | Details | Evidence |
|---|---|---|---|
| P2-1 | Limited advanced search controls | No language filter, document type filter, minimum citation count, exact-phrase/boolean query, sort control, or per-provider filters. | Code-inspected public request schema (only topic/question/keywords/domain/years/max_papers/providers/fulltext/AI). |
| P2-2 | Export formats limited | Only Markdown + JSON; no BibTeX/RIS/CSV/DOCX; print-only PDF. | Verified code/live. |
| P2-3 | Coverage analysis depth | Deterministic cue matching (topics/methods/datasets/populations/trends/underrepresented), heavily dependent on abstracts/full text; live corpus had 8 metadata-only papers. | Code-inspected `mining.py`; live coverage counts. |
| P2-4 | Contradiction mapping limited | Cross-paper contrast cue mapping is heuristic and not demonstrated in live run sample; relies on full-text/abstract sentences. | Code-inspected/tests; live gaps sample not showing contradictions. |
| P2-5 | No observability/telemetry | Only logs; no metrics/tracing/health dashboard for jobs, provider latencies/error rates, rate-limit hits, job failures. | Code-inspected. |
| P2-6 | No pagination through provider results | Public analysis pulls bounded results and ranks them; no user ability to fetch more/deeper corpora. | Code-inspected; live `max_papers` cap 25. |
| P2-7 | No accessibility/performance browser audit | Semantic ARIA attributes exist in code, but no automated axe/lighthouse/browser checks. | Not tested. |
| P2-8 | Frontend dependency audit unverified | `TEST_REPORT.md` historically mentions 5 vulnerabilities in dev/build deps; not re-run in this audit. | Not tested this audit. |

## 5. Deliberately Removed / Out-of-Scope Features (Not Bugs)

The public transformation intentionally removed: login/register, Firebase auth, guest workspace/IndexedDB, dashboard/sidebar, Projects, Library, PDF reader/workspace, Paper Analysis, Compare, AI Assistant, Citations manager, Notes, Reports workspace, Profile/Settings. Public persistence was deliberately avoided. These are only “gaps” if the product strategy later reintroduces workspace functionality; today they are consistent with the account-free public positioning.

## 6. Gap-to-Feature Mapping

| Intended Journey Step | Current Status | Gap IDs |
|---|---|---|
| Topic input | Works (hero, form, deep-link) | P2-1 |
| Literature discovery | Works but provider-fragile | P0-4, P1-1, P1-2, P2-6 |
| Understand research / landscape | Present but thin on metadata-only corpus | P0-3, P2-3 |
| Themes | Present deterministic; AI interpretations unavailable live | P1-7, P2-3 |
| Author-reported limitations | Present with provenance; noise observed | P0-1, P0-3 |
| Future directions | Present with provenance; noise observed | P0-1, P0-3 |
| Potential gaps | Present, labelled and inspectable; weak synthesis/dedupe | P0-2 |
| Evidence-backed questions | Present; evidence-linked; deterministic | P2-4 |
| Inspect evidence | Works in UI/tests; real browser not tested | P1-8, P2-7 |
| Export | Markdown/JSON live verified; PDF print only | P1-6, P2-2 |

## 7. Recommended Minimum Bar Before Calling the USP “Complete”

1. Fix P0-1 and P0-2 with regression fixtures from real papers and clean, non-duplicative, informative gap clusters.
2. Improve P0-3/P0-4 with operator setup guidance for Unpaywall/CORE, better provider fairness/retry behavior, and transparent per-paper access reasons (already partly present).
3. Fix P1-1 provider status truthfulness.
4. Add P1-8 browser E2E on the real journey with a deterministic test provider double.
5. Address P1-3/P1-4 or explicitly gate/document single-worker/proxy deployment.
6. Clean stale docs (P1-9).

See `docs/PRODUCT_ROADMAP_AFTER_AUDIT.md` for sequencing and acceptance criteria.
