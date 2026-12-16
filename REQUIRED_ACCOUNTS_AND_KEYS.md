# AWORK.RE — Required Accounts & API Keys

**Status: Coding & verification phase — DO NOT create accounts or add credentials yet.**

This file is a single consolidated checklist of every account, configuration, and API key required to run AWORK.RE in production. All setup will be performed together in a later single configuration phase. **Nothing below should be configured during this phase.**

## Summary Table

| Service | Account Required | API Key Required | Mandatory | Free Access / Tier |
|---|---|---|---|---|
| Firebase | Yes | Project web config (`VITE_FIREBASE_*`) + Admin service account (`FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH`) | Yes for production auth & database | Spark (Free) |
| OpenAlex | Optional | Optional `OPENALEX_API_KEY` | No | Yes, rate-limited (higher quota with key) |
| Semantic Scholar | Optional | Optional `SEMANTIC_SCHOLAR_API_KEY` | No | Yes, rate-limited (higher quota with key) |
| Crossref | No | No (polite `mailto` header used) | No | Yes |
| arXiv | No | No | No | Yes |
| OpenAIRE | Optional | Check endpoint requirements | No | Free access subject to policy |
| Unpaywall | No separate paid account | `UNPAYWALL_EMAIL` (email parameter only) | No | Yes, email-based |
| Ollama | No cloud account | No | No | Local runtime — free |
| Qwen2.5 1.5B | No | No | No | Local model — free |

## Per-Service Details

### Firebase (Mandatory — Production Only)
- **Account:** Google account to create a Firebase project
- **Credentials:** Firebase Web SDK config (`apiKey`, `authDomain`, `projectId`, `appId`) and optionally an Admin service account JSON
- **Mandatory:** Yes — for production Google Sign-In and Cloud Firestore
- **Plan:** Spark (Free) — do NOT upgrade to Blaze
- **Config keys:** `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_PATH`
- **Notes:** Keep service account JSON out of Git (already in `.gitignore`)

### OpenAlex (Optional)
- **Account:** Optional
- **API Key:** Optional `OPENALEX_API_KEY` (increases rate limit)
- **Mandatory:** No — public endpoint works without a key
- **Free Access:** Yes, subject to rate limits (lower without key)

### Semantic Scholar (Optional)
- **Account:** Optional
- **API Key:** Optional `SEMANTIC_SCHOLAR_API_KEY`
- **Mandatory:** No — public endpoint works without a key
- **Free Access:** Yes, subject to rate limits

### Crossref (Optional)
- **Account:** No
- **API Key:** No
- **Mandatory:** No
- **Free Access:** Yes — polite API with `mailto` User-Agent header

### arXiv (Optional)
- **Account:** No
- **API Key:** No
- **Mandatory:** No
- **Free Access:** Yes

### OpenAIRE (Optional)
- **Account:** Optional — check endpoint requirements at time of setup
- **API Key:** Check endpoint requirements
- **Mandatory:** No
- **Free Access:** Yes, free access subject to policy

### Unpaywall (Optional)
- **Account:** No separate paid account
- **Credential:** `UNPAYWALL_EMAIL` — a valid email address (no API key)
- **Mandatory:** No — DOI lookup only, not general search
- **Free Access:** Yes

### Ollama + Qwen2.5 1.5B (Local AI)
- **Account:** No cloud account
- **API Key:** No
- **Mandatory:** No — AI assistant degrades gracefully when offline
- **Free Access:** Yes — runs locally on CPU/GPU; no cloud cost
- **Note:** The model `qwen2.5:1.5b` must be pulled locally via `ollama pull qwen2.5:1.5b`

## Configuration Files

| File | Purpose | Real Credentials |
|---|---|---|
| `frontend/.env.example` | Frontend env placeholders | Copied to `frontend/.env` later |
| `backend/.env.example` | Backend env placeholders | Copied to `backend/.env` later |
| `firestore.rules` | Firestore security rules | Not credentials — deployable as-is |
| `firestore.indexes.json` | Firestore composite indexes | Not credentials — deployable as-is |

## Rule

**Do not add billing details, credit cards, or upgrade any plan.** The initial architecture runs entirely on free tiers (Firebase Spark, local Ollama, free academic API endpoints). If a feature cannot be provided reliably for free, implement the available free functionality and document the limitation rather than adding a paid dependency.
