# AWORK.RE — Free Services Audit

**Audit Date:** 2026-12-16  
**Policy:** The complete application must run on free tools, free libraries, free API access, and free-tier infrastructure. No paid dependency is mandatory.

## Approved Stack — Audit

### Frontend (All Free)

| Library | Version | License | Paid? | Notes |
|---|---|---|---|---|
| React | 18.3.1 | MIT | No | Free |
| Vite | 6.1.0 | MIT | No | Free |
| Tailwind CSS | 4.0.6 | MIT | No | Free |
| React Router DOM | 7.1.5 | MIT | No | Free |
| Lucide React | 0.474.0 | ISC | No | Free icons |
| Axios | 1.7.9 | MIT | No | Free |
| Firebase JS SDK | 11.2.0 | Apache 2.0 | No | Free (Spark plan) |
| pdfjs-dist | 4.10.38 | Apache 2.0 | No | Browser-side PDF rendering |
| React Markdown | 9.0.3 | MIT | No | Free |
| Remark GFM | 4.0.0 | MIT | No | Free |
| Recharts | 2.15.1 | MIT | No | Free charts |
| date-fns | 4.1.0 | MIT | No | Free |
| TypeScript | 5.7.2 | Apache 2.0 | No | Free |
| Vitest | 3.0.5 | MIT | No | Free testing |
| Testing Library (React/Jest-dom/User-event) | 16.x | MIT | No | Free |
| ESLint | 9.19.0 | MIT | No | Free |

### Backend (All Free)

| Library | Version | License | Paid? | Notes |
|---|---|---|---|---|
| FastAPI | 0.115.8 | MIT | No | Free |
| Uvicorn | 0.34.0 | BSD | No | Free |
| Pydantic | 2.10.6 | MIT | No | Free |
| pydantic-settings | 2.7.1 | MIT | No | Free |
| HTTPX | 0.28.1 | BSD | No | Free async HTTP |
| Firebase Admin SDK | 6.6.0 | Apache 2.0 | No | Free (Spark plan) |
| PyMuPDF (fitz) | 1.25.3 | AGPL | No | Local PDF processing |
| scikit-learn | 1.6.1 | BSD | No | Free NLP/ML |
| NLTK | 3.9.1 | Apache 2.0 | No | Free NLP |
| NumPy | 2.2.3 | BSD | No | Free numerics |
| pytest | 8.3.4 | MIT | No | Free testing |
| pytest-asyncio | 0.25.3 | Apache 2.0 | No | Free |
| python-multipart | 0.0.20 | MIT | No | Free |

### AI (Free — Local)

| Service | Account | Key | Paid? | Notes |
|---|---|---|---|---|
| Ollama | No | No | No | Local runtime |
| Qwen2.5 1.5B | No | No | No | Local model download |

### Academic APIs (Free — Public Endpoints)

| API | Account | Key | Mandatory | Free Quota / Limits |
|---|---|---|---|---|
| OpenAlex | Optional | Optional | No | Rate-limited; higher quota with optional key |
| Semantic Scholar | Optional | Optional | No | Rate-limited; higher quota with optional key |
| Crossref | No | No | No | Polite API; `mailto` header |
| arXiv | No | No | No | Rate-limited (1 request/sec courtesy) |
| OpenAIRE | Optional | Check | No | Free subject to policy |
| Unpaywall | No | Email only | No | DOI lookup only |

### Infrastructure (Free — Spark Tier)

| Service | Plan | Paid? | Notes |
|---|---|---|---|
| Firebase Authentication | Spark | No | Google Sign-In only |
| Cloud Firestore | Spark | No | 1 GB storage, 50k reads/day free tier |
| Firebase Hosting | Spark | No | Static site hosting |
| GitHub | Free | No | Source control |

## Strictly Prohibited (Not Added)

- Paid APIs (OpenAI, paid Gemini, etc.)
- Paid AI models
- Paid database services
- Paid storage services (Firebase Storage not included)
- Paid hosting requirements
- Subscription-only libraries
- Paid authentication providers
- Payment gateways / billing
- Firebase Blaze-only features
- Trial services that auto-convert to paid

## Free Quota Notes (Not Unlimited)

Free APIs are **not unlimited**. Documented limits:

| API | Free Limit |
|---|---|
| OpenAlex | Polite rate limit; higher with optional email/key |
| Semantic Scholar | Rate-limited without key; 100 req/5min burst typical |
| Crossref | Polite usage; no strict public limit but be courteous |
| arXiv | 1 request/second; bulk access requires notification |
| Unpaywall | No strict limit; email required |
| Firestore Spark | 1 GB stored, 50k reads/day, 20k writes/day |
| Firebase Auth Spark | 50k monthly active users |

## Conclusion

✅ **No paid dependency is mandatory.**  
✅ **No billing account is required.**  
✅ **All core functionality works with free-tier access only.**  
✅ **Optional academic API keys raise rate limits but are not required.**
