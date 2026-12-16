# AWORK.RE — API Documentation

Base URL: `/api/v1`

All endpoints except `/health` and `/health/services` require `Authorization: Bearer <Firebase_ID_Token>` (or `dev-local:<uid>:<email>:<name>` in local development mode).

## Endpoints

### Health & Auth
- `GET /health` — Application health check.
- `GET /health/services` — Status of Firebase Admin, Ollama AI, OpenAlex, Semantic Scholar, Crossref, and arXiv.
- `GET /auth/me` — Returns authenticated user identity.

### Projects
- `GET /projects` — List user's research projects.
- `POST /projects` — Create a research project.
- `GET /projects/{id}` — Get a single project (403 if owned by another user).
- `PATCH /projects/{id}` — Update project fields/status/progress.
- `DELETE /projects/{id}` — Delete a project.

### Academic Discovery
- `GET /research/providers` — List supported academic APIs.
- `GET /research/search?q=...&providers=...&year_from=...&year_to=...&author=...&open_access=...&sort=...&page=...` — Unified search with deduplication.
- `GET /research/papers/{paper_id}` — Fetch single paper details by provider ID or DOI.

### Paper Library
- `GET /papers` — List saved papers.
- `POST /papers` — Save a paper.
- `GET /papers/{id}` — Get saved paper.
- `PATCH /papers/{id}` — Update tags, notes, project links, read/important flags.
- `DELETE /papers/{id}` — Remove saved paper.

### PDF & Analysis
- `POST /pdf/extract` — Multipart PDF upload; validates `.pdf` + `%PDF` signature + size <= 20 MB; returns metadata, full text, and per-page text.
- `POST /pdf/analyze` — Extract and analyze PDF or pasted text into 12 structured sections + TF-IDF keywords.
- `GET /pdf/analyses` — List saved analyses.
- `DELETE /pdf/analyses/{id}` — Delete a saved analysis.

### AI Assistant (Ollama)
- `GET /ai/status` — Check Ollama availability and configured model.
- `POST /ai/chat` — Multi-turn research chat with optional paper/PDF context.
- `POST /ai/summarize` — Structured summary.
- `POST /ai/analyze-paper` — AI-assisted section extraction.
- `POST /ai/compare-papers` — Compare 2–5 papers.
- `POST /ai/generate-research-questions` — Generate research questions.
- `POST /ai/literature-review` — Literature review outline from provided papers.

### Citations, Notes, Reports & Activity
- `POST /citations/generate` — Format APA 7, MLA 9, IEEE, Chicago citations + missing metadata warnings.
- `POST /citations/lookup` — Lookup DOI metadata via Crossref.
- `GET /notes`, `POST /notes`, `PATCH /notes/{id}`, `DELETE /notes/{id}`
- `GET /reports`, `POST /reports`, `POST /reports/draft`, `GET /reports/{id}`, `PATCH /reports/{id}`, `DELETE /reports/{id}`
- `GET /activity` — Recent user activity feed.

