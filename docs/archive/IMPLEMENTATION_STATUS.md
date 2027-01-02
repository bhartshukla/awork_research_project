# Implementation Status

The initial release is implemented in the existing Desktop workspace. This report distinguishes code coverage, local verification and production configuration.

| Phase | Implementation and principal files | Verification and configuration |
| --- | --- | --- |
| 1 | Unified landing page, branded assets, student audiences, contact form, responsive navigation and local sessions | Frontend workflow tests and browser checks of the desktop and mobile layouts |
| 2 | Provider adapters, one normalized corpus, exact DOI queries, deduplication, relevance ranking and year, subject, access and provider filters in `backend/app/providers`, `backend/app/services` and `CorpusExplorer.tsx` | Existing backend contract and integration tests. A live crop-yield browser search returned 71 deduplicated papers. Semantic Scholar was rate-limited and Unpaywall lacked a contact email |
| 3 | Source-linked limitations, future work, open questions, design coverage, potential contradictions and review controls in `evidence.ts` and `CoreAnalysis.tsx` | Unit tests cover source provenance, legacy saved abstracts and grouping. Live browser review surfaced a linked excerpt on the cooling effects of street trees |
| 4 | Selectable 16-dimension matrix, year and relevance controls, unknown values, comparisons saved in the session and CSV export in `CoreAnalysis.tsx` | Browser matrix and frontend retrieval workflow exercised |
| 5 | Per-paper structured excerpts, existing bibliographic details and licensed Europe PMC sections in `CoreAnalysis.tsx` and `backend/app/api/routes/open_text.py` | Contract tests verify article identity and licensing. Full-text extraction covers bounded supported Europe PMC XML, with no arbitrary PDF or user-document ingestion |
| 6 | DataCite, Zenodo, Figshare, Harvard Dataverse, Hugging Face and Kaggle search and pagination in `backend/app/services/datasets.py` and `DatasetDiscovery.tsx` | See the [live benchmark](RESEARCH_BENCHMARK.md) for results and provider coverage. Population, variables, license and access details depend on the repository record |
| 7 | Session-grounded assistant with a chat interface and optional native Ollama evidence ranking in `assistant.ts`, `ResearchTools.tsx` and `backend/app/api/routes/assistant.py` | Browser verified the source-linked fallback. Contract tests validate Ollama responses against allowed evidence IDs. A live model run requires the runtime and model files |
| 8 | Publication and study-design distributions, evidence-linked review outline, gap-aligned question drafts, methodology templates and notes in `ResearchTools.tsx` | Workspace controls rendered in browser. Question and methodology guidance are draft aids and require researcher review |
| 9 | Imports, exports, request ceilings, safe source links, correlation IDs, same-origin production serving and deployment instructions | Browser verified saved papers, datasets and chat on reload and a clean New Analysis. Public release requires deployment, HTTPS and validation from the hosting environment |

The prototype supports ordinary current browser versions and reasonable sized research corpora. Production availability depends on upstream rate limits, access terms, coverage and the host's network. See the [deployment guide](../operations/DEPLOYMENT_GUIDE.md) for release checks.

The landing page puts the main search first, follows with a short workflow and audience-specific examples, and closes with a compact contact form. The design references cover primary-action hierarchy, concise section structure and responsive navigation. [UiChemy landing-page design](https://uichemy.com/design-skills/landing-page-design/), [Zima landing-page guide](https://shop.zimaspace.com/blogs/tech-ai-hub/top-10-ai-skills-for-building-high-converting-landing-pages), [U.S. Web Design System on GitHub](https://github.com/uswds/uswds) and [USWDS landing-page template](https://designsystem.digital.gov/templates/landing-page/).

In the live browser, **Analyze sources** surfaced the abstract's call for more detailed understanding of green infrastructure cooling effects for the topic “Urban trees and heat exposure.” The original article contains the highlighted excerpt. [Scientific Reports article](https://www.nature.com/articles/s41598-024-51921-y).

## Editorial landing page

The page opens with a centered topic search and a compact row of academic sources. A split product overview leads to the five-stage workflow, an evidence section with a conceptual diagram, student use cases, the contact form, and the footer. The evidence section describes what the retrieved papers support and reminds researchers that a broader search can surface additional findings.

`LandingPage.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`, and `AssistantLauncher.tsx` use the existing React components and shared accessibility styles. `landing.css` owns the page-specific type scale, spacing, and layouts. The redesign uses Roboto and the existing navy, blue, white, and canvas palette. Secondary copy uses the stronger contrast token where needed. The decorative hero grid and boxed evidence diagram were removed. The assistant entry point remains available, with recurring hints limited to the research workspace.

Browser verification covered 1440, 1280, 1024, 768, 390, and 360 CSS-pixel viewports. The local test confirmed keyboard topic prefill, mobile menu focus return, contact receipt, live literature retrieval, a comparison matrix, linked gap candidates, an assistant citation, dataset shortlisting after reload, and access through Discover Research. Search providers can return partial results. The test workspace included source-availability information.
