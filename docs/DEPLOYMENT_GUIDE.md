# AWORK.RE — Deployment Guide

## Firebase Spark Plan Architecture Note

Firebase Hosting and Cloud Firestore on the **Spark (Free)** plan host the static React frontend and enforce user-scoped database security rules. The Spark plan does **not** include Cloud Functions or a Python/FastAPI runtime, and local Ollama must **not** be exposed directly to public users.

- **Frontend**: Deploy `frontend/dist` to Firebase Hosting.
- **Database**: Deploy `firestore.rules` and `firestore.indexes.json` to Cloud Firestore.
- **Backend**: Run FastAPI locally during development, or deploy to a separate Python-capable host (e.g., Render, Fly.io, Railway, or a university VM) and point `VITE_API_BASE_URL` to that URL.

## Frontend & Firestore Deployment Commands

```powershell
cd frontend
npm run build
cd ..
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

## Production Security Checklist

- [ ] Set `APP_ENV=production` and `DEBUG=false` in backend `.env`.
- [ ] Configure real `VITE_FIREBASE_*` and `FIREBASE_SERVICE_ACCOUNT_PATH` credentials.
- [ ] Verify `CORS_ORIGINS` contains only your deployed Firebase Hosting domain.
- [ ] Confirm `firestore.rules` is deployed and default-deny is active.
- [ ] Never commit `.env` or `*firebase-adminsdk*.json` files to Git.

