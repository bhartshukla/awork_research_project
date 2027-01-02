# System Architecture

| Boundary | Responsibilities |
| --- | --- |
| React and TypeScript workspace | Topic intake, corpus browser, evidence extraction and review, comparison, dataset search controls, drafts, notes, assistant and exports |
| IndexedDB | Structured research sessions, evidence, comparison reports, shortlist, licensed sections and conversation |
| LocalStorage | Active session reference and lightweight preferences |
| FastAPI | Provider orchestration, public dataset metadata, optional licensed full-text excerpts, model-based citation selection, request limits and configuration |
| Provider adapters | Bounded retries, normalizing API responses, preserving provider identifiers and reporting partial failures |

The corpus is the source of truth for paper identity, relevance and metadata. A successful retrieval creates one corpus. Excerpts and candidates are derived in the browser, where edits and reviews are saved with the session. A saved analysis opens without replaying network operations. Initial ingestion runs when the user submits a topic. A newer corpus resets corpus-derived selections and chat to avoid carrying citations across searches.

Provider API keys stay in the server process. The browser sends a topic to search services and can explicitly send a question and a bounded set of excerpts to an operator-configured model. The assistant displays selected citations through local source IDs. Session notes, other messages and user preferences are excluded from that request.

The API is stateless with respect to research sessions. Provider health and request budgets are process-local. Use a trusted ingress for HTTPS, log retention and fleet-wide controls if running multiple workers.
