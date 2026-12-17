# Source-First Architecture (AWORK.RE)

## Principle
“**No source, no unsupported factual claim.**” For research-facing answers, the system should retrieve traceable sources, extract evidence, map claims to evidence, and clearly communicate uncertainty or insufficient evidence.

## Existing backend components (repository)
- **Source retrieval service:** `backend/app/services/source_retrieval/*` and/or related modules used by research endpoints (see code under `backend/app/services` and `backend/app/api/v1/evidence.py`, `research.py`).
- **Evidence pipeline:** `backend/app/services/evidence/*` (used by evidence APIs).
- **Schemas:** `backend/app/schemas` include paper/source/evidence-related models where defined.

## Evidence workflow (target)
1. Receive query / task
2. Determine required information type
3. Search configured academic (and permitted web) providers
4. Retrieve metadata/content where available
5. Validate/normalize records
6. Extract evidence excerpts (when content accessible)
7. Map claims → evidence
8. Generate answer with citations/sources
9. If insufficient evidence, return an explicit insufficient-evidence response

## UI expectations
- Show source title, authors, date, DOI, links when present
- Distinguish: metadata retrieved vs content accessed vs evidence extracted
- Never invent citations, DOIs, URLs, or authors

## Notes on this codebase
The repository contains evidence-related APIs and services (evidenced by routes like `evidence` in `api/router.py` and test files such as `test_evidence_pipeline.py`, `test_source_retrieval.py`). New modules should reuse these instead of creating parallel systems.