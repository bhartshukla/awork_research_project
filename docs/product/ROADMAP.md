# Product development roadmap

This tracker covers the next product development pass. Existing capabilities are listed as starting points. Record a milestone as **Implemented** after its UI, service and data paths are connected, and **Verified** after the acceptance workflows and regression checks pass. Work being actively changed is **In progress**.

| Milestone | Status | Starting point and next verification |
| --- | --- | --- |
| 1. Application foundation | Verified | Exact topic intake, session-aware navigation, visible source coverage, recovery and saved-session workflows passed automated and live browser checks. |
| 2. Shared research corpus | Verified in controlled workflows | Publication identity, version links, conservative study candidates, provenance and additive session updates passed the controlled integration checks. [Results and limitations](../architecture/SHARED_RESEARCH_CORPUS.md). Independent relevance and study-family evaluation remain open. |
| 3. Research Gap Explorer | Verified in controlled workflows | Exact source validation, scoped corroboration, separate counter-evidence, bounded question suggestions and persisted review decisions passed the controlled checks. [Evaluation and limits](../architecture/RESEARCH_GAP_EXPLORER.md). Independent scholarly evaluation remains open. |
| 4. Cross-Paper Comparison | Verified in controlled workflows | The source-traced matrix, compatibility checks, counter-evidence, report editing and export passed controlled regression and browser checks. [Results and limits](../architecture/CROSS_PAPER_COMPARISON.md). Independent scholarly evaluation remains open. |
| 5. Research Paper Intelligence | Not started | Bibliographic metadata, abstracts, excerpts and original links exist. Verify source identity and licensed excerpt handling through the detail view. |
| 6. Dataset Discovery | Not started | Repository search, pagination and shortlisting exist. Verify useful scope and license metadata, provider failures and persistence. |
| 7. Research Assistant | Not started | Topic-first entry, sourced answers, deep links and optional local model exist. Verify the session handoff and no-model recovery. |
| 8. Session and persistence | Not started | IndexedDB sessions and export/import exist. Verify migrations, reload, returning to saved research and new-topic behavior. |
| 9. UI, performance and reliability | Not started | Responsive layout and accessibility primitives exist. Verify keyboard and mobile workflows, rendering cost, request budgets and deployment behavior. |

Each milestone gets its own branch, tests and review. Begin the shared corpus milestone after the Application Foundation acceptance checks pass. Schedule formal alpha and research-quality evaluation once the core user workflows are complete. The earlier research verification record remains available in the [evaluation tracker](../IMPLEMENTATION_EXECUTION_TRACKER.md).

## Application Foundation verification

- A clean npm install, frontend type checking, 83 frontend tests, the production build, and 112 backend tests passed. The backend emitted the existing Starlette TestClient deprecation warning.
- Chrome served the production build through local FastAPI. The homepage and workspace passed overflow checks at 1440, 1280, 1024, 768, 390 and 360 CSS pixels. The mobile menu returned focus after Escape. Citation details fit at 390 and 360 pixels.
- A live topic submission preserved the entered wording, opened a single workspace and reported the partial provider response. The browser saved a source-linked gap, preserved comparison choices, opened a paper citation, restored a dataset shortlist, and opened the assistant's results in the matching module.
- Saved research reopened without a new retrieval. Back navigation restored the previous analysis after New Analysis created a clean draft. A real session export reimported successfully, and a browser-offline search retried in the same session when connectivity returned.
- The local API returned HTTP 200 for health, assistant status, DOI details and a licensed PMC excerpt. The contact form showed receipt after its test message was stored in the isolated inbox. Provider coverage varies and the browser run used the optional model's fallback path with Ollama disabled.
