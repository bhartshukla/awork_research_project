# System Architecture

| Boundary | Responsibilities |
| --- | --- |
| React and TypeScript workspace | Topic intake, corpus browser, evidence extraction and review, comparison, dataset search controls, drafts, notes, assistant and exports |
| IndexedDB | Structured research sessions, evidence, comparison reports, shortlist, licensed sections and conversation |
| LocalStorage | Active session reference and lightweight preferences |
| FastAPI | Provider orchestration, public dataset metadata, optional licensed full-text excerpts, model-based citation selection, request limits and configuration |
| Provider adapters | Bounded retries, normalizing API responses, preserving provider identifiers and reporting partial failures |

The corpus is the source of truth for paper identity, relevance and metadata. Initial ingestion runs when a user submits a topic. Later responses enrich the same corpus without replacing the papers, evidence relationships and selections already saved there. Excerpts and candidates are derived from attributable sources in the browser. Saved analyses open without replaying retrieval. See [Shared Research Corpus](SHARED_RESEARCH_CORPUS.md) for identity, provenance and evaluation scope.

The workspace route uses a browser-local session ID and optional module or detail parameters. The session provider resolves that ID against IndexedDB before rendering the workspace. An unavailable link offers retry and saved-research navigation. Older links without a session ID still use the active session. The initial literature query preserves the exact topic, while variant planning uses a normalized copy. Retrieval checks the intended session and current run before applying results. API cancellation and deadlines cover response body loading.

Provider API keys stay in the server process. The browser sends a topic to search services and can explicitly send a question and a bounded set of excerpts to an operator-configured model. The assistant displays selected citations through local source IDs. Session notes, other messages and user preferences are excluded from that request.

The API is stateless with respect to research sessions. Provider health and request budgets are process-local. Use a trusted ingress for HTTPS, log retention and fleet-wide controls if running multiple workers.

[Cross-Paper Comparison](CROSS_PAPER_COMPARISON.md) derives a typed matrix from selected canonical IDs and traceable browser-owned sources. Saved reports share the session store and retain stable references. Only an explicit licensed-text action calls the backend. Comparison navigation and exports do not replay retrieval.
