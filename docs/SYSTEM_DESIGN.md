# AWORK.RE — System Design

## 1. High-Level Architecture

AWORK.RE follows a **modular monolith** architecture with strict separation between:
- **Frontend (`frontend/src`)**: React 18, TypeScript, Tailwind CSS v4, lazy-loaded feature modules, Axios API client, and Firebase Web SDK.
- **Backend (`backend/app`)**: FastAPI REST API (`/api/v1`), Pydantic v2 validation, authentication middleware, user-scoped repositories, academic provider adapters, PyMuPDF/scikit-learn PDF & NLP service, and Ollama AI adapter.
- **Database & Auth**: Firebase Authentication (Google Sign-In only) and Cloud Firestore with default-deny `firestore.rules`.

## 2. Authentication Flow

- **Production**: Users sign in via Firebase Google Sign-In (`signInWithPopup`). The frontend attaches the Firebase ID token (`Authorization: Bearer <token>`) to every backend request. The backend verifies the token via Firebase Admin SDK (`verify_id_token`).
- **Local Development Fallback**: When `FIREBASE_*` environment variables are empty and `APP_ENV=development`, the frontend provides an explicit "Local Development Mode" sign-in and the backend uses a local JSON store (`backend/tmp/dev_store.json`) scoped to `userId`. Production mode (`APP_ENV=production`) strictly rejects development tokens.

## 3. Academic Discovery Flow

1. Frontend sends `GET /api/v1/research/search` with query, provider list, and filters.
2. `ResearchSearchService` dispatches concurrent async requests (`asyncio.gather`) to `OpenAlexProvider`, `SemanticScholarProvider`, `CrossrefProvider`, and `ArxivProvider`.
3. Partial provider failures are captured in `provider_errors` without failing the entire search.
4. Results are normalized into `NormalizedPaper` and deduplicated primarily by DOI, then by normalized title.

## 4. PDF & AI Processing Flow

- **PDFs**: Rendered locally in the browser using `pdfjs-dist`, and sent to `POST /api/v1/pdf/extract` or `/pdf/analyze` where PyMuPDF extracts text from temporary files that are immediately deleted in a `finally` block.
- **AI (Ollama)**: `OllamaProvider` communicates with `http://localhost:11434` using `qwen2.5:1.5b`, an `asyncio.Semaphore(1)` concurrency limit for 8 GB RAM Windows hardware, and a 60s timeout. If Ollama is unreachable, `/ai/*` returns `available: false` with an informative message.

## 5. Branding & Assets

- **Logo:** AW monogram (deep blue on transparent) at `frontend/public/awork-logo.svg`. Used on the landing page, sidebar, and login screen.
- **Favicon:** `frontend/public/favicon.svg` (deep blue background, white AW monogram), plus generated `favicon-16.png`, `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png` (180x180), and `site.webmanifest`.
- **HTML head:** `frontend/index.html` references the SVG favicon, ICO alternate, Apple touch icon, and web app manifest.

## 6. Resilience Improvements

- Dashboard data loading uses `Promise.allSettled` so a single endpoint failure does not blank the whole dashboard; partial data is shown with an error banner.
- Reports page includes loading, error, and skeleton states with retry, and cancels in-flight requests on unmount.

