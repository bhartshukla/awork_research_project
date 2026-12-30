# Deployment Guide

## Same-origin deployment

From the workspace root, build the frontend and point the FastAPI service at the resulting directory.

```powershell
cd frontend
npm ci
npm run build
cd ../backend
$env:AWORK_ENVIRONMENT = 'production'
$env:AWORK_FRONTEND_DIR = (Resolve-Path '../frontend/dist').Path
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log
```

Install backend dependencies into the deployment environment first with `python -m pip install -r requirements.txt`. Use the virtual-environment interpreter if dependencies were installed there. Keep this process behind a TLS-terminating reverse proxy for a public site. Use a stable domain so users can reopen their browser-local sessions. The same-origin server serves the SPA and its assets, with API routes handled separately.

## Split hosting

Set `VITE_API_BASE_URL` to the backend HTTPS origin before running the build. Configure SPA routing fallback on the frontend host. Set `AWORK_CORS_ORIGINS` to the exact frontend origin at the backend. Use HTTPS on both origins.

## Release checks

1. Run frontend type checking, tests, production build and dependency audit. Run the Python test suite.
2. Check `GET /api/health`, provider status and a real topic search from the deployed environment. Check authorized provider credentials and unexpected 429 or 403 responses.
3. Run dataset search and verify an official record link. Check the direct workspace URL, reload restore and New Analysis.
4. Apply rate limits and request timeouts at ingress. Trust proxy headers only from the proxy. Monitor response status, latency and provider coverage. API logs use route names and correlation IDs.
5. Set the operator contact address and any optional provider credentials. If model ranking is enabled, disclose the provider and its processing terms before launch.

The service has a process-local request limit and concurrency ceiling. Public release needs a configured HTTPS ingress and end-to-end validation on the target deployment. Browser-local data can be exported before switching to a different origin.

## Contact form and local Ollama

Set `AWORK_CONTACT_INBOX` to an absolute private writable directory outside the static web root. The site returns a receipt only after it saves a message. Protect the inbox from public access, monitor it, and set retention and backup policies before exposing the form publicly. The form does not send email.

For local assistance use an Ollama service on a private interface. Default backend settings are `AWORK_OLLAMA_URL=http://127.0.0.1:11434` and `AWORK_OLLAMA_MODEL=qwen3:4b-instruct`. With Ollama available, pull the model using `ollama pull qwen3:4b-instruct`. Keep the runtime, cache and model within operator-approved storage. The assistant checks that the model is present and validates model selections against the supplied source IDs. The workspace continues with source-linked local evidence during Ollama downtime.

If you unpack the Windows standalone release under `.local-data/ollama/runtime`, run this from the repository root to restart it:

```powershell
$ollamaProjectDirectory = (Resolve-Path '.local-data/ollama').Path
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_MODELS = Join-Path $ollamaProjectDirectory 'models'
$env:OLLAMA_NO_CLOUD = '1'
& (Join-Path $ollamaProjectDirectory 'runtime/ollama.exe') serve
```

The portable runtime and model stay in the project's ignored local data directory. Ollama initializes its own configuration in the Windows user profile.

Run `python -m scripts.research_benchmark --focused --output .local-data/release-research-benchmark.md` from `backend` to check the 24 predeclared topics using the configured gap-search settings. Create `backend/.local-data` first if it does not exist. The [sample research benchmark](RESEARCH_BENCHMARK.md) shows how the report records provider coverage and ranked source links.
