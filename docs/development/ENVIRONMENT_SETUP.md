# Environment Setup

Use Node.js 24 LTS (24.15 or later within the 24 release line), npm and Python 3.11 or later. CI runs on Node.js 24 and Python 3.12. The frontend uses IndexedDB and LocalStorage in a modern browser. Install dependencies and run the two services using the commands in the [README](../../README.md).

Backend variables are read from the process environment. Set them in the terminal or through the deployment service manager. The example file lists available settings. Configure secrets on the backend only.

For local development, you can also copy [the backend template](../../backend/.env.example) to `backend/.env`, enter your values and add `--env-file .env` to the Uvicorn command when launching it from `backend`. For public build settings, copy [the frontend template](../../frontend/.env.example) to `frontend/.env.local` and restart Vite. Git ignores these local configuration files.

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

Provider-specific timeouts, retries, deadlines and concurrency are listed in [backend/.env.example](../../backend/.env.example). Leave `VITE_API_BASE_URL` unset for same-origin deployment or the default Vite proxy. Check `GET /api/health` if the UI reports a connection error.

### Configure a provider on Windows

Set provider values in the PowerShell session that launches the backend, or use the deployment service's secret manager. The backend reads its process environment and does not automatically load the example file. In PowerShell, the commands below prompt for a value without displaying it or placing it in shell command history. Run them separately for each integration you intend to enable and launch the backend from that same session.

```powershell
$providerVariable = 'KAGGLE_API_TOKEN'
$providerValue = Read-Host "Enter $providerVariable" -AsSecureString
[Environment]::SetEnvironmentVariable($providerVariable, [System.Net.NetworkCredential]::new('', $providerValue).Password, 'Process')
Remove-Variable providerValue
```

- Use `OPENALEX_API_KEY` for the key from your OpenAlex account. [OpenAlex API authentication](https://help.openalex.org/api/authentication/)
- Use `SEMANTIC_SCHOLAR_API_KEY` for the key issued to your service. [Semantic Scholar API access](https://www.semanticscholar.org/product/api)
- Use `UNPAYWALL_EMAIL` for a real contact address, or configure `AWORK_CONTACT_EMAIL` as the shared fallback. [Unpaywall API](https://unpaywall.org/products/api)
- Use `KAGGLE_API_TOKEN` for a bearer token from your Kaggle account API settings. [Kaggle authentication guide](https://github.com/Kaggle/kaggle-cli/blob/main/docs/README.md)

Keep these values out of chat, command output, frontend configuration, and GitHub. Rotate any credential shared as plain text before configuring it. Restart the backend after adding settings, and verify from the resulting provider diagnostics whether the requests succeeded.
