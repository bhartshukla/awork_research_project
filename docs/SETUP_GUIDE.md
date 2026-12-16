# AWORK.RE — Local Setup Guide

## Prerequisites
- **Node.js** 20+ (tested on v24.22.3)
- **Python** 3.11+ (tested on 3.12.6)
- **Ollama** (optional, for local AI features)

## 1. Backend Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

## 2. Frontend Setup

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open `http://localhost:5173`. In local development mode (without Firebase keys), click **Enter Local Workspace** on `/login` to test all features immediately.

## 3. Ollama Setup (Optional Local AI)

1. Install Ollama from https://ollama.com
2. Pull the lightweight model:
   ```powershell
   ollama pull qwen2.5:1.5b
   ```
3. Ensure Ollama is running on `http://localhost:11434`.

## 4. Post-Coding Firebase & API Credentials

When ready to connect real Firebase & optional academic keys:
1. Create a Firebase project on the **Spark (Free)** plan.
2. Enable **Authentication → Google Sign-In** and **Cloud Firestore**.
3. Copy your Firebase Web SDK keys into `frontend/.env` (`VITE_FIREBASE_*`).
4. Download a Firebase Admin service account JSON (keep it out of Git) and set `FIREBASE_PROJECT_ID` and `FIREBASE_SERVICE_ACCOUNT_PATH` in `backend/.env`.
5. Optionally add `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, and `UNPAYWALL_EMAIL` in `backend/.env`.

