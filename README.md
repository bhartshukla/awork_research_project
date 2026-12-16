# AWORK.RE — AI-Powered Academic Research & Intelligence Workspace

**Tagline:** Research Smarter. Discover Deeper. Create Better.

AWORK.RE is a modular monolith academic research platform built with **React + Vite + TypeScript + Tailwind CSS** on the frontend, **Python + FastAPI** on the backend, **Firebase Authentication (Google Sign-In) & Cloud Firestore**, and **local Ollama (Qwen2.5 1.5B)** for privacy-preserving AI research assistance.

## Key Features

- **Unified Academic Discovery**: Query OpenAlex, Semantic Scholar, Crossref, and arXiv simultaneously with automatic DOI deduplication and filtering.
- **Research Project Management**: Track objectives, research questions, keywords, statuses, and progress.
- **Personal Paper Library**: Save papers, tag, mark read/important, add notes, and link to projects.
- **Local PDF Reader & Extraction**: Browser-side PDF.js rendering and local PyMuPDF text/metadata extraction without silent external uploads.
- **Structured Paper Analysis**: Extract research problems, methodologies, datasets, findings, limitations, and TF-IDF keywords.
- **Paper Comparison**: Side-by-side metadata/abstract comparison table with optional AI synthesis.
- **AI Research Assistant**: Source-grounded assistance via local Ollama (`qwen2.5:1.5b`) with graceful offline fallback.
- **Citation Manager**: Generate APA 7th, MLA 9th, IEEE, and Chicago citations with missing-metadata warnings and Crossref DOI lookup.
- **Research Notes & Report Generator**: Markdown notes with autosave and structured report drafting + Markdown/PDF export.

## Project Structure

```text
awork_research_project/
├── frontend/               # React + Vite + TypeScript + Tailwind CSS
├── backend/                # Python + FastAPI modular monolith
├── docs/                   # Architecture, schema, API, setup, and deployment docs
├── firebase.json           # Firebase Hosting & Firestore config
├── firestore.rules         # Default-deny user-scoped Firestore security rules
├── firestore.indexes.json  # Composite Firestore indexes
├── frontend/public/        # Brand assets (AW logo, favicons, manifest)
├── REQUIRED_ACCOUNTS_AND_KEYS.md   # Consolidated future account/key checklist
├── FREE_SERVICES_AUDIT.md          # Free-only dependency & quota audit
├── CODE_AUDIT_REPORT.md            # Full code audit & bug report
└── TEST_REPORT.md                  # Frontend & backend test results
```

## Quick Start

See [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) for full instructions.

1. **Backend:**
   ```powershell
   backend\.venv\Scripts\uvicorn app.main:app --reload --app-dir backend
   ```
2. **Frontend:**
   ```powershell
   cd frontend
   npm run dev
   ```
3. **Tests:**
   ```powershell
   backend\.venv\Scripts\pytest backend\tests -v
   cd frontend; npm test; npm run build
   ```

