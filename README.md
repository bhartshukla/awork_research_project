# AWORK.RE

**Discover what research is missing.**

AWORK.RE is an academic research workspace that turns one topic into one shared paper corpus. Use it to review source-backed research gaps, compare studies, inspect individual papers, and find related datasets. Research sessions are saved in your browser. A local model can assist with evidence selection when configured.

## Start in VS Code

Open the project directory in VS Code. Use Python 3.11 or later and Node.js 24 LTS (24.15 or later). GitHub Actions uses Python 3.12 and Node.js 24. Run the following commands in separate PowerShell terminals.

**Backend**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**Frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies API calls to port 8000. Development API documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

On macOS or Linux, use `python3 -m venv .venv` and `./.venv/bin/python` in the backend commands. Anonymous access works for supported providers where upstream policy allows it. See [environment setup](docs/development/ENVIRONMENT_SETUP.md) for optional provider credentials, contact delivery, and local assistant configuration.

## Work with a research session

1. Enter a topic and optionally provide a domain, objective, keywords and context.
2. Inspect the shared corpus and each provider's coverage. The four primary modules use that session.
3. Review or reject source-linked gap candidates and evidence, compare up to six papers, or inspect a paper's source record. Eligible PMCID records can provide bounded excerpts from licensed sources.
4. Use **Search datasets** to query repositories and shortlist records. Topic and optional gap terms explain metadata matches.
5. Open the landing-page assistant, enter a topic, then select Research papers, Research gaps, or Datasets. Use **See More** to open the matching workspace tab. For follow-up questions, the assistant cites retrieved evidence. A configured local Ollama model can help select the relevant excerpts.
6. Export comparisons as CSV or download and import session backups from Saved research. Refresh restores saved analysis. New Analysis opens a fresh topic after confirmation.

Evidence extraction uses conservative rules and labels missing information as unknown. Review the original sources before drawing conclusions. Corpus gaps describe the material retrieved for a particular session.

## Verification

```powershell
# In frontend
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high

# In backend with dependencies installed
python -m pytest -q
```

## Project structure

| Path | What it contains |
| --- | --- |
| `backend/app/` | FastAPI routes, provider clients, validation schemas and retrieval services |
| `backend/tests/`, `backend/scripts/` | API contracts and research diagnostics |
| `frontend/src/features/landing/` | Public pages and topic entry |
| `frontend/src/features/research/` | Shared workspace, its modules and browser persistence |
| `frontend/src/components/` | Shared layout, interaction and feedback components |
| `docs/`, `.github/workflows/` | Project documentation and CI |

## Development status and documentation

The repository implements the core workspace, including the four modules and the optional assistant. The [product roadmap](docs/product/ROADMAP.md) tracks end-to-end verification and remaining release work. Public deployment requires its own provider and hosting verification.

- [Feature guide](docs/product/FEATURES.md)
- [System architecture](docs/architecture/SYSTEM_ARCHITECTURE.md) and [evidence pipeline](docs/architecture/EVIDENCE_PIPELINE.md)
- [Environment setup](docs/development/ENVIRONMENT_SETUP.md), [API integration](docs/development/API_INTEGRATIONS.md) and [data sources](docs/development/DATA_SOURCES.md)
- [Deployment guide](docs/operations/DEPLOYMENT_GUIDE.md)
- [Project archive](docs/archive/README.md)
