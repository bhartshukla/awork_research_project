# AWORK.RE — Complete Product Development & Implementation Master Prompt

## 1. PROJECT OVERVIEW

Build **AWORK.RE**, a production-quality Academic Research Intelligence Platform.

**Tagline:** Don't just find research. Discover what research is missing.

**Primary USP:** Evidence-Backed Research Gap Discovery.

AWORK.RE helps students, PhD scholars, academic researchers and independent researchers move from a research topic to an evidence-backed understanding of existing literature, potential research gaps, paper comparisons and relevant datasets.

This must be a genuinely functional research intelligence platform, NOT:
- A static landing page.
- A UI-only dashboard.
- A generic AI chatbot.
- A fake research paper generator.
- A platform populated with mock research data.

The application must retrieve real scholarly information, analyse actual retrieved sources and present traceable evidence.

---

# 2. CORE DEVELOPMENT CONSTRAINTS

Build the initial production-oriented version with these restrictions:

- No user login.
- No signup or registration.
- No authentication system.
- No PostgreSQL.
- No MySQL.
- No Firebase database.
- No MongoDB.
- No server-side user database.
- No mandatory paid API subscriptions.
- No unnecessary infrastructure.

Use browser-side persistence for research sessions.

### Persistence requirements

Use:
- IndexedDB for larger research analysis objects and structured results.
- LocalStorage for lightweight preferences, active session references and UI state.

The application must preserve the complete active research session after:
- Browser refresh.
- Page reload.
- Navigation between analysis sections.
- Closing and reopening the browser, subject to browser storage availability.

Do not automatically rerun research analysis after refresh.

Restore the exact saved analysis state, including:
- Research topic.
- Search parameters.
- Retrieved papers.
- Paper intelligence.
- Research gaps.
- Comparison results.
- Dataset results.
- Evidence references.
- Chat conversation.
- Analysis status and timestamps.

### New Analysis behaviour

Provide a prominent **New Analysis** button.

When clicked:
1. Ask for confirmation if unsaved or active research work would be discarded.
2. Create a completely fresh research session.
3. Clear the previous active analysis from the current workspace.
4. Reset all four core modules.
5. Reset temporary chatbot conversation context.
6. Display the topic-entry screen.
7. Preserve the previous session as a separate local browser session only if session history is enabled.
8. Never mix results from two different research topics.

The user must explicitly start a new analysis. Refreshing the browser must NEVER clear the current analysis.

---

# 3. PRODUCT EXPERIENCE — TOPIC-FIRST WORKFLOW

The entire platform must follow a topic-first research workflow.

### Step 1: User opens the website

Display a premium, professional landing page.

The main hero section should contain:

Headline:

**Discover What Research Is Missing.**

Supporting text:

Explore academic literature, uncover potential research gaps, compare scholarly papers and discover datasets through one evidence-first research workspace.

Primary CTA:

**Start Research Analysis**

### Step 2: Research Topic Input

When the user clicks Start Research Analysis, open a dedicated research initiation screen.

Provide:
- Research topic (required).
- Research domain (optional).
- Research objective (optional).
- Keywords (optional).
- Research context (optional).

Allow natural-language research topics.

Examples:
- Impact of artificial intelligence on Indian healthcare.
- Machine learning approaches for early diabetes prediction.
- Climate change and agricultural productivity in India.
- Explainable AI in medical diagnosis.
- Cybersecurity challenges in large language models.

Do not force users to fill unnecessary fields.

After submission, create a unique local analysis session and start retrieving academic literature.

### Step 3: Research Analysis Workspace

Once the topic is submitted, show all four core modules in this exact order:

1. Research Gap Explorer
2. Cross-Paper Comparison
3. Research Paper Intelligence
4. Dataset Discovery

All four modules must belong to the SAME research session and use the SAME retrieved research corpus.

Do not independently generate unrelated results for each module.

The research pipeline should retrieve literature first, then distribute the normalized evidence to the four modules.

---

# 4. FOUR PRIMARY RESEARCH MODULES

These four modules are the highest development priority.

## MODULE 1 — RESEARCH GAP EXPLORER

This is the central USP of AWORK.RE.

The system must identify potential research gaps through real academic literature analysis.

### Required functionality

A. Author-reported limitations:
- Extract limitations explicitly mentioned by paper authors.
- Link every limitation to its original paper.
- Display available supporting excerpts.
- Identify the source section.

B. Future research directions:
- Extract author-suggested future work.
- Group similar future directions.
- Identify recurring research opportunities.

C. Cross-paper gap identification:
- Identify underexplored methodologies.
- Identify population and geographical limitations.
- Identify contextual limitations.
- Identify conflicting findings.
- Identify research areas that receive limited attention within the retrieved corpus.

D. Gap classification:

Classify each potential gap into:
- Methodological Gap.
- Theoretical Gap.
- Empirical Gap.
- Population Gap.
- Contextual Gap.
- Geographical Gap.
- Data Gap.
- Research Contradiction.

E. Gap presentation:

Every gap must display:

1. Gap title.
2. Detailed explanation.
3. Gap category.
4. Why this gap matters.
5. Supporting research papers.
6. Evidence excerpts where available.
7. Publication years.
8. DOI and source links.
9. Related limitations.
10. Counter-evidence where available.
11. Validation status.
12. Confidence and supporting-evidence coverage, with clearly explained methodology.

### Critical research integrity rules

Never invent research gaps.

Distinguish between:
- Author-reported limitation.
- Author-reported future direction.
- System-observed pattern.
- AI-assisted interpretation.
- Unknown.

A gap identified from retrieved literature must be described as a potential gap in the retrieved corpus.

Never claim that no research exists globally just because a search returned no results.

Allow users to expand, inspect, reject and review every gap.

---

## MODULE 2 — CROSS-PAPER COMPARISON

Automatically compare relevant papers retrieved for the research topic.

The comparison engine must use actual paper metadata and available evidence.

### Comparison dimensions

Compare:

1. Research objectives.
2. Research questions.
3. Research methodology.
4. Research design.
5. Dataset used.
6. Population and sample size.
7. Geographical context.
8. Variables.
9. Tools and technologies.
10. Findings.
11. Conclusions.
12. Limitations.
13. Future research directions.
14. Publication year.
15. Journal or conference.

### Interface

Create a professional comparison matrix.

Rows represent comparison dimensions.

Columns represent individual research papers.

Highlight:
- Similarities.
- Differences.
- Contradictory findings.
- Methodological differences.
- Missing information.

Unknown information must be labelled Unknown or Not Available.

Never fill missing comparison fields with guesses.

### Additional features

- Select papers for comparison.
- Remove papers.
- Compare multiple papers.
- Filter by year.
- Sort by relevance.
- View individual paper details.
- Export comparison reports.

Every comparison observation should link to its supporting paper or evidence.

---

## MODULE 3 — RESEARCH PAPER INTELLIGENCE

Provide detailed, structured intelligence for every retrieved research paper.

### Paper information

Display:

- Paper title.
- Authors.
- Publication year.
- Journal or conference.
- DOI.
- Abstract.
- Publisher.
- Provider.
- Official source URL.
- Open-access availability.
- Citation metadata when available.

### Intelligent paper analysis

Extract available information about:

1. Research objectives.
2. Research problem.
3. Research questions.
4. Literature background.
5. Theoretical framework.
6. Research methodology.
7. Research design.
8. Population.
9. Sample size.
10. Dataset.
11. Independent and dependent variables.
12. Tools and technologies.
13. Data collection.
14. Analysis techniques.
15. Major findings.
16. Conclusions.
17. Author-reported limitations.
18. Future research directions.

Do not pretend to have read full text when only metadata or an abstract is available.

Display an explicit access-level indicator:

- Metadata Only.
- Abstract Available.
- Open Full Text Available.
- User-Provided Document.
- Partial Extraction.

Every extracted fact must have provenance.

### Paper intelligence UI

Use structured sections and expandable panels.

Include:
- Summary.
- Research objectives.
- Methodology.
- Findings.
- Limitations.
- Future work.
- Supporting evidence.
- Source references.

Provide a direct link to the original research paper.

---

## MODULE 4 — DATASET DISCOVERY

Discover real datasets relevant to the research topic and identified research gaps.

### Dataset sources

Integrate:

1. Zenodo.
2. Figshare.
3. Harvard Dataverse.
4. Hugging Face Datasets.
5. Kaggle.

### Dataset information

Display:

- Dataset name.
- Description.
- Repository.
- Creator or authors.
- Publication date.
- Last updated date where available.
- Variables and features.
- Population.
- Geographical coverage.
- Collection period.
- File format.
- Dataset size where available.
- Access URL.
- License.
- Access restrictions.
- Citation information.
- Dataset documentation.

### Dataset relevance analysis

Evaluate relevance using:

- Research topic alignment.
- Research question alignment.
- Relevant variables.
- Population compatibility.
- Geographical compatibility.
- Collection period.
- Methodological suitability.
- Data quality indicators.
- Missingness information when documented.
- Bias considerations.

Explain WHY a dataset is relevant.

Clearly distinguish verified metadata from AI-assisted suitability assessments.

Never claim a dataset is free, reusable or suitable without supporting metadata and licensing information.

Provide direct official dataset links.

---

# 5. ADDITIONAL RESEARCH MODULES

Preserve the complete original AWORK.RE product vision.

After the four primary modules, implement the following additional capabilities.

### A. Literature Discovery
- Multi-provider academic search.
- Natural-language queries.
- Keyword search.
- DOI and author search.
- Publication-year filtering.
- Subject filtering.
- Open-access filtering.
- Deduplication.
- Relevance ranking.

### B. Literature Review Intelligence
- Theme identification.
- Research trend analysis.
- Publication-year distribution.
- Methodology distribution.
- Recurring findings.
- Evidence-backed synthesis.
- Literature review outline.

### C. Research Question Builder
- Generate gap-aligned research questions.
- Main and supporting questions.
- Question classification.
- Scope and clarity evaluation.
- Researchability assessment.
- Evidence alignment.
- Editable question drafts.

### D. Research Methodology Assistant
- Qualitative research.
- Quantitative research.
- Mixed methods.
- Experimental design.
- Observational design.
- Sampling considerations.
- Sample-size considerations.
- Variables and measurements.
- Data collection.
- Statistical analysis suggestions.
- Ethics and validity checklist.

All methodology recommendations must explain their assumptions and limitations.

### E. Research Workspace
The workspace must organize the complete active research session.

Include:
- Research topic.
- Retrieved papers.
- Saved research gaps.
- Comparison reports.
- Paper profiles.
- Dataset shortlist.
- Literature synthesis.
- Research questions.
- Methodology drafts.
- Research notes.
- Export options.

Use IndexedDB and browser storage rather than a server-side database.

---

# 6. LIGHTWEIGHT CONTEXT-AWARE RESEARCH CHATBOT

Add a lightweight research assistant inside the research workspace.

Its purpose is to let users ask questions about the analysis without manually reading every result.

The chatbot must understand the CURRENT research session.

### Context supplied to the chatbot

- Original research topic.
- Retrieved paper records.
- Paper intelligence.
- Research gap candidates.
- Cross-paper comparison.
- Dataset discovery results.
- Supporting evidence.
- Source URLs.
- Current analysis status.

### Example questions

- Explain the most important research gap.
- Why is this considered a potential research gap?
- Which papers support this finding?
- Compare the methodologies of these three papers.
- Which paper has the strongest supporting evidence?
- Explain this paper in simple language.
- What are the limitations of existing research?
- Which dataset is most relevant to my research question?
- What research question can I develop from this gap?
- Explain the comparison results without technical terminology.
- What additional literature should I search for?

### Chatbot requirements

1. Maintain context across messages.
2. Answer using the current research session.
3. Link answers to actual papers and evidence.
4. Provide clickable source references.
5. Explain academic terminology in simple language.
6. Allow follow-up questions.
7. Preserve conversation after refresh.
8. Clear conversation when New Analysis is started.

### Strict chatbot integrity

Never fabricate:
- Paper titles.
- Authors.
- DOIs.
- Citations.
- Findings.
- Research gaps.
- Dataset information.

If evidence is unavailable, clearly say so.

The chatbot is a research assistant, not an independent source of academic truth.

Use a lightweight, provider-independent LLM adapter with a no-LLM fallback for core retrieval and evidence operations.

Do not require an expensive model for basic research functionality.

---

# 7. ACADEMIC DATA SOURCES AND API INTEGRATIONS

Integrate multiple real academic providers.

### Academic literature providers

Priority integrations:

1. OpenAlex.
2. Semantic Scholar.
3. Crossref.
4. arXiv.
5. PubMed.
6. Europe PMC.
7. Unpaywall.

### Dataset providers

1. Zenodo.
2. Figshare.
3. Harvard Dataverse.
4. Hugging Face Datasets.
5. Kaggle.

### Integration architecture

Build a provider adapter system.

Each adapter must:
- Have a consistent interface.
- Normalize provider responses.
- Handle pagination.
- Handle rate limits.
- Handle timeouts.
- Retry transient failures.
- Report provider availability.
- Preserve original source identifiers.
- Preserve canonical source URLs.
- Return partial results where possible.

Call independent providers in parallel with bounded concurrency.

One failed provider must never destroy results from other providers.

Show provider-level status and partial-result warnings.

### Research retrieval quality

Do not simply retrieve papers using a broad keyword match.

Implement:

1. Research-topic understanding.
2. Query expansion.
3. Synonym identification.
4. Related academic terminology.
5. Domain-specific search terms.
6. Multiple provider retrieval.
7. Metadata normalization.
8. Duplicate detection using DOI, identifiers and title similarity.
9. Relevance ranking.
10. Topic alignment evaluation.
11. Evidence availability assessment.

Use transparent relevance criteria.

The system should maximize topic relevance and explain its search coverage.

Never promise 100% global literature coverage or perfect relevance.

Display:
- Search query.
- Search filters.
- Providers searched.
- Retrieval time.
- Number of results.
- Provider failures.
- Corpus scope.
- Access limitations.

Never fabricate paper records when a provider returns no results.

---

# 8. EVIDENCE-FIRST INTELLIGENCE PIPELINE

This is the most important technical component.

Implement a centralized pipeline:

Research Topic
→ Topic Understanding
→ Query Expansion
→ Academic Provider Retrieval
→ Metadata Validation
→ Normalization
→ Deduplication
→ Relevance Ranking
→ Paper Extraction
→ Evidence Records
→ Claim Classification
→ Evidence Validation
→ Cross-Paper Analysis
→ Gap Exploration
→ Dataset Matching
→ Source-Linked Results
→ User Review

### Evidence record structure

Every evidence record should support:

- Evidence ID.
- Paper ID.
- Provider.
- DOI.
- Source URL.
- Paper section.
- Evidence excerpt, when lawfully available.
- Page or section locator.
- Access level.
- Claim type.
- Validation status.

### Evidence validation rules

Classify information as:

- Retrieved.
- Source-linked.
- Reviewed.
- Rejected.
- Unknown.

Every factual research statement must have supporting provenance or an uncertainty label.

No source, no unsupported factual claim.

Never confuse AI interpretation with actual paper findings.

---

# 9. LANDING PAGE AND WEBSITE DESIGN

Design a premium academic SaaS website.

The design should feel like a serious research intelligence product, not a generic AI startup landing page.

### Brand design

Product: AWORK.RE

Visual direction:
- Clean.
- Professional.
- Academic.
- Modern.
- Minimal.
- Evidence-oriented.

Use the original blueprint design system:

- Font: Roboto only.
- Primary: #173F6F.
- Background: #F7F9FC.
- Surface: #FFFFFF.
- Light blue: #DCEBFA.
- Primary text: #172B45.
- Secondary text: #61738A.
- Border: #DCE3EC.

Avoid:
- Excessive gradients.
- Glassmorphism.
- Decorative blobs.
- Unnecessary illustrations.
- Oversized cards.
- Excessive whitespace.
- Fake statistics.
- Fake testimonials.

### Navigation — Maximum five primary links

1. Home.
2. Discover Research.
3. How It Works.
4. About.
5. Contact.

Add Start Research as the prominent CTA.

### Landing page sections

1. Professional navigation.
2. Hero section with research topic input.
3. Primary research workflow visualization.
4. Four core feature highlights.
5. Evidence-backed research gap discovery explanation.
6. Academic data source integrations.
7. How AWORK.RE works.
8. Research integrity and transparency.
9. Additional research capabilities.
10. FAQ.
11. Professional footer.

### Hero section

Headline:

**Don't Just Find Research. Discover What's Missing.**

Supporting description:

Explore thousands of academic records, compare existing research, identify evidence-backed research gaps and discover relevant datasets through one connected research intelligence workspace.

Primary CTA:

Start Research Analysis.

Secondary CTA:

Explore How It Works.

Do not use fake numbers such as millions of papers, thousands of users or accuracy percentages unless verified.

---

# 10. RESEARCH WORKSPACE UI

After topic submission, transition to a dedicated research workspace.

### Workspace layout

Header:
- AWORK.RE logo.
- Current research topic.
- Analysis status.
- New Analysis button.

Primary navigation:
- Research Gap Explorer.
- Cross-Paper Comparison.
- Research Paper Intelligence.
- Dataset Discovery.

Secondary navigation:
- Literature Review.
- Research Questions.
- Methodology.
- Research Notes.

Persistent assistant:
- Context-aware chatbot.
- Collapsible panel.
- Source references.

### UI requirements

- Responsive desktop, tablet and mobile.
- Clean data tables.
- Expandable evidence panels.
- Search and filtering.
- Clear loading states.
- Empty states.
- Error states.
- Partial-result states.
- Progress indicators.
- Accessible controls.
- No unnecessary full-page reloads.

Use real results rather than static example cards.

---

# 11. TECHNICAL ARCHITECTURE

Recommended initial stack:

### Frontend
- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- React Router.
- TanStack Query.

### Lightweight backend
- Python.
- FastAPI.
- Pydantic v2.
- Async HTTP clients.

Use the backend only for:
- Provider API orchestration.
- Secret API key protection.
- Retrieval and normalization.
- Evidence processing.
- AI provider communication.
- Rate limiting.
- Validation.

### Storage

No server-side database.

Use:
- IndexedDB.
- LocalStorage.

### Important

A public production application must not expose private API keys in JavaScript bundles.

Keep secrets in server-side environment variables.

Use a lightweight serverless deployment or small API hosting service.

Do not introduce unnecessary infrastructure such as Redis, Celery, PostgreSQL or microservices unless measured requirements justify them.

### Code organization

Keep separate modules for:

- literature discovery
- research gap explorer
- cross-paper comparison
- paper intelligence
- dataset discovery
- literature synthesis
- question builder
- methodology
- chatbot
- evidence pipeline
- provider adapters
- local persistence

Use typed interfaces and reusable services.

---

# 12. PRODUCTION READINESS

This application is intended to become a public production product.

Do not treat development completion as production readiness.

### Reliability

- Provider timeouts.
- Bounded retries.
- Partial-result handling.
- Error boundaries.
- Safe error messages.
- API request limits.
- Request correlation IDs.
- Structured server logs.
- Provider health monitoring.

### Browser persistence

- IndexedDB schema versioning.
- Data migration.
- Safe write operations.
- Storage quota handling.
- Session recovery.
- Explicit clear-session behavior.
- Export and restore capabilities where practical.

### Security

- HTTPS.
- Secure server-side API keys.
- CORS restrictions.
- Input validation.
- Rate limiting.
- Protection against prompt injection from retrieved documents.
- Safe rendering of external content.
- No sensitive content in logs.
- Transparent third-party AI processing disclosures.

### Copyright and academic integrity

- Respect provider terms.
- Respect publisher licenses.
- Do not redistribute restricted full text.
- Use lawful metadata and abstracts.
- Use open-access full text only where permitted.
- Clearly identify access level.
- Preserve source attribution.
- Never invent references.

### Testing

Implement:

- Unit tests.
- Provider contract tests.
- Evidence validation tests.
- Relevance ranking tests.
- Deduplication tests.
- API integration tests.
- Frontend tests.
- End-to-end workflow tests.
- Browser refresh persistence tests.
- New Analysis reset tests.
- Chatbot context tests.
- Production build tests.

### Acceptance criteria

The application is not complete until:

1. A user can open the website without login.
2. A user can submit a research topic.
3. Real academic providers return actual records.
4. Relevant papers are normalized and deduplicated.
5. Research gaps are traceable to supporting evidence.
6. Multiple papers can be compared.
7. Individual papers can be inspected.
8. Real datasets can be discovered.
9. The chatbot understands current research results.
10. Refresh restores the same analysis.
11. New Analysis starts a clean research session.
12. No database or authentication is required.
13. All core modules work with real data.
14. Provider failures do not destroy successful results.
15. No fake citations or fabricated research claims appear.
16. Automated tests, type checks and production builds pass.

---

# 13. IMPLEMENTATION INSTRUCTIONS FOR THE CODING AGENT

Before writing code:

1. Inspect the entire existing repository.
2. Understand existing frontend and backend architecture.
3. Identify reusable modules and existing integrations.
4. Identify broken or incomplete features.
5. Create a clear implementation plan.
6. Do not blindly overwrite working code.
7. Do not remove useful existing research integrations.

Implement the project in logical phases.

### Phase 1
Landing page, navigation, topic input and research session management.

### Phase 2
Academic provider adapters, literature discovery and normalized research corpus.

### Phase 3
Research Gap Explorer.

### Phase 4
Cross-Paper Comparison.

### Phase 5
Research Paper Intelligence.

### Phase 6
Dataset Discovery.

### Phase 7
Evidence validation and integrated chatbot.

### Phase 8
Literature synthesis, question builder and methodology assistant.

### Phase 9
Local persistence, exports, responsiveness and production hardening.

Do not create fake implementations to make a module appear complete.

Do not stop after creating the frontend.

Every primary module must connect to actual working services.

If an external API requires credentials, clearly identify the requirement and provide an environment variable example. Do not silently replace the integration with mock data.

Maintain documentation:
- README.md
- SYSTEM_ARCHITECTURE.md
- API_INTEGRATIONS.md
- EVIDENCE_PIPELINE.md
- DATA_SOURCES.md
- ENVIRONMENT_SETUP.md
- IMPLEMENTATION_STATUS.md
- DEPLOYMENT_GUIDE.md

For every phase, report:
- What was implemented.
- Which files were created or modified.
- Which APIs are integrated.
- What has been tested.
- What remains incomplete.
- Any external configuration required.

## FINAL PRODUCT OBJECTIVE

Build AWORK.RE as a genuinely useful, evidence-first academic research intelligence platform.

The four most important modules are:

1. Research Gap Explorer.
2. Cross-Paper Comparison.
3. Research Paper Intelligence.
4. Dataset Discovery.

They must work together through a shared research corpus, evidence pipeline and persistent browser session.

No login. No database. No fake research. No fabricated citations.

**The ultimate goal is to help a researcher understand what has already been studied, what remains insufficiently explored, why that gap matters, which papers support it and what datasets can help investigate it.**

Build for academic trust, research relevance, usability and long-term production scalability.