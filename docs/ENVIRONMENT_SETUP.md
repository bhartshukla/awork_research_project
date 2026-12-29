# Environment Setup

Use Node.js 22.12+ or 24 LTS, npm and Python 3.11+. The frontend uses IndexedDB and LocalStorage in a modern browser. Install dependencies and run the two services using the commands in the [README](../README.md).

Backend variables are read from the process environment. Set them in the terminal or through the deployment service manager. The example file lists available settings. Configure secrets on the backend only.

| Variable | Purpose |
| --- | --- |
| `AWORK_ENVIRONMENT` | Set to `production` to disable framework API documentation |
| `AWORK_CORS_ORIGINS` | Exact, comma-separated frontend origins for cross-origin deployments |
| `AWORK_FRONTEND_DIR` | Absolute path to `frontend/dist` when FastAPI serves the SPA |
| `AWORK_CONTACT_EMAIL` | Shared contact for participating providers, including Unpaywall where accepted |
| `AWORK_CONTACT_INBOX` | Absolute private directory where the contact form stores submissions |
| `OPENALEX_API_KEY` | OpenAlex API key for sustained usage |
| `SEMANTIC_SCHOLAR_API_KEY` | Semantic Scholar API key to improve anonymous rate-limit behavior |
| `CROSSREF_MAILTO`, `PUBMED_EMAIL`, `NCBI_API_KEY` | Provider-specific contact and access settings |
| `UNPAYWALL_EMAIL` | Contact email for Unpaywall DOI enrichment |
| `KAGGLE_API_TOKEN` | Server-side Kaggle bearer token for dataset search |
| `AWORK_OLLAMA_ENABLED`, `AWORK_OLLAMA_URL`, `AWORK_OLLAMA_MODEL` | Enable the local provider and configure the Ollama service and model |
| `AWORK_ASSISTANT_URL`, `AWORK_ASSISTANT_MODEL` | Optional fully qualified compatible chat-completions endpoint and its model |
| `AWORK_ASSISTANT_TOKEN` | Optional bearer token for the model endpoint |
| `VITE_API_BASE_URL` | Public backend origin for a split deployment, without an `/api` suffix |
| `VITE_CONTACT_EMAIL` | Public contact address for the Contact page |

Provider-specific timeouts, retries, deadlines and concurrency are listed in [backend/.env.example](../backend/.env.example). Leave `VITE_API_BASE_URL` unset for same-origin deployment or the default Vite proxy. Check `GET /api/health` if the UI reports a connection error.
