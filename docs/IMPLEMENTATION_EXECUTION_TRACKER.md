# Implementation execution tracker

| Stage | Module | Status |
|---|---|---|
| 0 | Repository and baseline audit | PASS |
| 1 | Provider reliability | PASS WITH LIMITATIONS |
| 2 | Research topic understanding | Eligible after Stage 1 remote verification |
| 3 | Literature retrieval | Pending Stage 2 |
| 4 | Evidence infrastructure | Pending Stage 3 |
| 5 | Research Gap Explorer | Pending Stage 4 |
| 6 | Paper comparison | Pending Stage 5 |
| 7 | Dataset discovery | Pending Stage 6 |
| 8 | Shared research intelligence | Pending Stage 7 |
| 9 | Evaluation and generalisation | Pending Stage 8 |
| 10 | Final product verification | Pending Stage 9 |

## Stage 0 · Repository and baseline audit

- **Objective and initial condition** Inspect the existing system before implementation. The working tree started clean on `main` at `8b12856`.
- **Inspection and root causes** Mapped the UI, API, provider adapters, corpus, evidence, Ollama and evaluation code. The architecture audit records the findings and dependencies.
- **Files created** This tracker and [the architecture audit](RESEARCH_INTELLIGENCE_ARCHITECTURE.md). Existing reports and application files were preserved.
- **Reproducibility** The 100-topic captured baseline reproduced at 2.0/10 overall. The generated report exactly matched the committed report. The replay used the existing captured responses.
- **Tests executed** All 90 backend tests and 76 frontend tests passed. The production frontend build passed. The backend suite emitted the existing Starlette TestClient deprecation warning.
- **Real-world verification** Replayed the recorded live search responses and inspected their provider failures. Fresh provider calls and page verification are reserved for Stage 1.
- **Audit and corrections** Corrected the brief's conflation of 37 nonresponse cases with 46 close-paper matches in the audit record. Confirmed that case manifests are separate from application imports. The existing lexical rubric remains a baseline measure.
- **Open issues** See the issue register. Provider-by-provider environmental verification belongs to Stage 1.
- **Commit** The commit introducing this Stage 0 tracker entry.
- **Final status** PASS.

## Stage 1 · Provider reliability

- **Objective and initial condition** Confirm scholarly and dataset sources return usable responses and report failures without discarding successful results. The baseline evidence recorded widespread nonresponse without consistent diagnostics.
- **Inspection and root causes** The [provider report](PROVIDER_RELIABILITY_REPORT.md) records each live probe. Three providers returned HTTP 429, DataCite list requests timed out, and two providers required missing configuration. Code inspection also identified retry congestion and lost supplemental-query error information.
- **Implementation** Updated the shared provider HTTP client, Semantic Scholar pacing, literature diagnostics, dataset catalog service, and dataset workspace and assistant consumers. Added Figshare public article details on demand with retry and verified that the search summary remains available during a failed detail request. Added backend and frontend regression coverage.
- **Files created and modified** Added `docs/PROVIDER_RELIABILITY_REPORT.md`. Updated the execution tracker and environment guide. Application changes are in `app/providers`, `app/schemas/literature.py`, and `app/services` under `backend`, plus the frontend research dataset, session and assistant consumers. The final Figshare change also updates `backend/app/api/routes/datasets.py`, `frontend/src/features/research/api/datasetApi.ts`, and `frontend/src/features/research/components/DatasetDiscovery.tsx`. Updated provider contracts, API integration, research modules, and frontend App tests.
- **Tests executed** Closure suites passed with 99 backend tests and 78 frontend tests. All eight controlled reliability checks, the production frontend build and `git diff --check` passed. Verified Figshare details, retry, provider diagnostics and preservation of the earlier result in a browser using simulated upstream responses. Earlier frontend timing failures are recorded in the provider report.
- **Real-world verification** Seven of eleven configured first probes returned records. Later, OpenAlex passed an anonymous probe after cooldown and Europe PMC returned metadata for a single identifier, with general search reliability still unverified. Figshare returned two separate search pages and live metadata through the new app route. The [provider report](PROVIDER_RELIABILITY_REPORT.md) records coverage, timings and retest conditions for all thirteen providers.
- **Audit and corrections** Verified that HTTP 503 Retry-After applies to queued requests and that identical Figshare reads coalesce without merging different pages. arXiv is limited to a single connection at a time. Failed supplemental catalog requests preserve initial results. A malformed Figshare detail response is not cached, so retry can recover immediately. OpenAlex uses bearer authentication so the key stays outside the request URL.
- **Open issues** Semantic Scholar and Harvard Dataverse remain rate limited, DataCite catalog search times out, Europe PMC has only partial live verification, and Unpaywall and Kaggle require backend configuration. OpenAlex passed one anonymous request after cooldown. Keyed verification remains open. R1 and the remaining live portion of R2 stay open. Topic understanding and subsequent dependent modules remain pending.
- **Commit** The commit introducing this Stage 1 closure entry. Stage 0 was pushed as `9729d36`. GitHub verification of the closure commit is required before opening Stage 2.
- **Final status** PASS WITH LIMITATIONS. Application failure handling is verified. The full live ecosystem and 95% live availability target have not been demonstrated. See the provider report for individual outcomes and retest requirements.

## Open issue register

| ID | Finding | Owner | Status |
|---|---|---|---|
| R1 | Scholarly and dataset requests fail across enough topics to compromise evaluation. Current reports mix timeout, rate limit and genuine no-match cases unless each response is examined. | Stage 1 | Open |
| R2 | Late catalog responses and provider-specific validation need consistent outcome and timing evidence. | Stage 1 | Application fix verified. Provider availability tracked in R1 and the provider report. |
| R3 | Rule-based intent and ranking miss paraphrases and can rank background mentions. | Stages 2–3 | Open |
| R4 | Current cross-paper excerpt grouping does not establish entailment or underlying study independence. | Stages 4–5 | Open |
| R5 | Matching comparison fields do not prove comparable measurements or outcomes. | Stage 6 | Open |
| R6 | Catalog term overlap does not verify dataset variables, geographic coverage or file contents. | Stage 7 | Open |
| R7 | Additional searches need a common corpus lineage and explicit update semantics. | Stage 8 | Open |
| R8 | The existing rubric is inadequate as independent proof of relevance or USP quality. | Stage 9 | Open |
