# API Integrations

The backend normalizes provider responses, retries temporary failures within a bounded deadline and returns a status for each provider. Browser sessions are persisted in IndexedDB.

| Endpoint | Use |
| --- | --- |
| `GET /api/health` | Service liveness |
| `POST /api/v1/literature/search` | Build the shared literature corpus from a topic or exact DOI |
| `GET /api/v1/providers/status` | Literature adapter configuration and process-local provider health |
| `GET /api/v1/papers/doi/{doi}` | Resolve a particular DOI across available providers |
| `GET /api/v1/papers/{paper_id}` | Resolve a supported provider identifier |
| `GET /api/v1/papers/open-text/{pmcid}` | Verify identity and reuse license, then return bounded article excerpts from PubMed Central or Europe PMC |
| `POST /api/v1/datasets/search` | Search six adapters, returning normalized records, term matches and per-repository status |
| `GET /api/v1/datasets/figshare/{article_id}` | Load a Figshare record's detailed public metadata |
| `GET /api/v1/assistant/status` | Check whether the configured local Ollama model is ready |
| `POST /api/v1/assistant/evidence` | Select evidence from submitted excerpts using Ollama or an explicitly configured compatible model |
| `POST /api/v1/assistant/study-questions` | Draft questions from supplied evidence with source references when configured |
| `POST /api/v1/contact` | Validate and store a contact message when the private inbox is configured |

Dataset requests accept a topic, up to 20 relevance terms and a page from one through five. DataCite searches DOI records explicitly classified as datasets. Zenodo and Figshare use page numbers, Dataverse uses an offset, Hugging Face takes an expanding bounded window, and Kaggle uses its public dataset list interface with a configured bearer token. Repository responses can differ by network location, credential and upstream policy.

The assistant supports the native Ollama chat API and an optional OpenAI-compatible chat completions endpoint. AWORK.RE validates selections against the submitted candidate positions. Invalid or unavailable model output falls back to local evidence. See [deployment settings](../operations/DEPLOYMENT_GUIDE.md), [environment variables](ENVIRONMENT_SETUP.md) and [provider sources](DATA_SOURCES.md).
