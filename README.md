# AWORK.RE

**Discover what research is missing.**

AWORK.RE is a topic-first academic research workspace. It retrieves and deduplicates scholarly records, extracts source-linked evidence, compares selected papers, and searches dataset repositories. Research sessions are saved in the browser. The service runs without accounts, a database, or a required model subscription.

## Start in VS Code

Open this project directory in VS Code. Run the following commands in separate PowerShell terminals.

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

## Work with a research session

1. Enter a topic and optionally provide a domain, objective, keywords and context.
2. Inspect the shared corpus and each provider's coverage. The four primary modules use that session.
3. Review or reject source-linked gap candidates and evidence, compare up to six papers, or inspect a paper's source record. Check eligible PMCID records for licensed Europe PMC sections.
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

See the [setup guide](docs/ENVIRONMENT_SETUP.md), [system architecture](docs/SYSTEM_ARCHITECTURE.md), [API guide](docs/API_INTEGRATIONS.md), [data sources](docs/DATA_SOURCES.md), [evidence pipeline](docs/EVIDENCE_PIPELINE.md), [implementation status](docs/IMPLEMENTATION_STATUS.md) and [deployment guide](docs/DEPLOYMENT_GUIDE.md).

The [30-topic workspace audit](docs/WORKSPACE_QUALITY_AUDIT.md) records paper and dataset matches, provider availability, source links, and gaps in coverage. Run the benchmark from `backend` with `python -m scripts.research_benchmark --focused --output .local-data/workspace-audit-30.md`.
