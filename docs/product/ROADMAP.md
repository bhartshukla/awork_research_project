# Product development roadmap

This tracker covers the next product development pass. Existing capabilities are listed as starting points. Record a milestone as **Implemented** after its UI, service and data paths are connected, and **Verified** after the acceptance workflows and regression checks pass. Work being actively changed is **In progress**.

| Milestone | Status | Starting point and next verification |
| --- | --- | --- |
| 1. Application foundation | Not started | Landing, navigation, topic intake and workspace exist. Verify a complete workflow across screen sizes, including retry, partial and empty states. |
| 2. Shared research corpus | Not started | Provider adapters preserve provenance, normalize and deduplicate results, and report failures. Verify targeted retrieval and controlled corpus updates through the workspace. |
| 3. Research Gap Explorer | Not started | Source-linked extraction and candidate review exist. Verify that evidence, inferred opportunities and suggested questions remain distinguishable through source inspection and saving. |
| 4. Cross-Paper Comparison | Not started | Selection, evidence fields and CSV export exist. Verify comparable measurements, source links, unknown fields and report recovery. |
| 5. Research Paper Intelligence | Not started | Bibliographic metadata, abstracts, excerpts and original links exist. Verify source identity and licensed excerpt handling through the detail view. |
| 6. Dataset Discovery | Not started | Repository search, pagination and shortlisting exist. Verify useful scope and license metadata, provider failures and persistence. |
| 7. Research Assistant | Not started | Topic-first entry, sourced answers, deep links and optional local model exist. Verify the session handoff and no-model recovery. |
| 8. Session and persistence | Not started | IndexedDB sessions and export/import exist. Verify migrations, reload, returning to saved research and new-topic behavior. |
| 9. UI, performance and reliability | Not started | Responsive layout and accessibility primitives exist. Verify keyboard and mobile workflows, rendering cost, request budgets and deployment behavior. |

Start Milestone 1 after the cleanup pull request merges. Each milestone gets its own branch, tests and review. Schedule formal alpha and research-quality evaluation once the core user workflows are complete. The earlier research verification record remains available in the [evaluation tracker](../IMPLEMENTATION_EXECUTION_TRACKER.md).
