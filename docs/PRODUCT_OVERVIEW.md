# AWORK.RE — Product Overview

**Product name:** AWORK.RE  
**Tagline:** Research Smarter. Discover Deeper. Create Better.  
**Category:** Public Academic Research Intelligence Platform

## What AWORK.RE is

AWORK.RE is a public, account-free research intelligence platform whose central promise is **evidence-backed research gap discovery**. A visitor enters a research topic and receives a structured report built from real retrieved academic literature:

- Overview and corpus coverage (how many records were retrieved, how many had full text, abstract only, or metadata only, and which providers failed or were unavailable)
- Literature Landscape (retrieved papers and corpus-scoped facets)
- Research Themes (deterministic recurring themes from retrieved metadata)
- Research Limitations and Future Directions (verbatim author-reported excerpts with provenance)
- Potential Research Gaps — the flagship section, labeled **“Potential gap in the retrieved literature”**, expandable to show supporting excerpts, coverage, confidence explanation and contradictory/contrast cues
- Suggested Research Questions linked to evidence
- Supporting Evidence excerpts and References built only from retrieved paper metadata
- Export as Markdown, JSON, or print/save as PDF in the browser

## Who it is for

- Students exploring a topic and looking for evidence-backed open questions
- PhD scholars doing preliminary literature scoping and framing contributions
- Academic researchers checking what retrieved literature reports as limitations and future work

## Operating model

- **Public and account-free:** no registration, login, profile, dashboard, projects, library, notes, workspace or saved history.
- **Temporary sessions:** each public analysis is an in-memory backend job keyed by `analysis_id` and a one-time session token; it expires automatically and is never written to a user workspace or database.
- **No paid APIs required** for retrieval or analysis. Public academic providers (OpenAlex, Semantic Scholar, Crossref, arXiv, Europe PMC, PubMed, DOAJ; optional CORE and Unpaywall) work without paid keys.
- **AI is optional and local only:** public analyses default to `use_ai: false`, and `PUBLIC_RESEARCH_ALLOW_AI` can disable AI entirely. When unavailable or disabled, deterministic analysis proceeds and AI status is shown explicitly.

## Scientific and evidence rules

1. Never fabricate references, excerpts, statistics, papers or progress percentages.
2. Label every candidate gap **“Potential gap in the retrieved literature”**; never claim global novelty or that research is absent.
3. Separate deterministic observations from AI-assisted interpretations (AI is optional, validated against cited excerpts, and clearly labeled).
4. Show corpus coverage and provider failures honestly; support partial results and explicit insufficient-evidence states.
5. Excerpts are verbatim with paper ID, DOI (when available), provider(s), canonical URL, year, section, access level, extraction timestamp and extraction method.
6. Coverage, confidence and contradictions describe only the retrieved corpus and are not proof.

## Current codebase scope

- **Frontend (public):** `/` landing page and `/research` research workspace only. No account, auth, guest workspace, dashboard or legacy feature routes remain.
- **Backend (public):** `/api/v1/research-intelligence/*` (unauthenticated, rate-limited, session-scoped, temporary in-memory jobs).
- **Backend (legacy internal):** authenticated `/api/v1/gap-explorer/*`, auth, projects, papers, PDF, AI, notes, reports, citations, evidence and workspace endpoints remain in the codebase for backward compatibility but are not used by or linked from the public frontend.

## What this document is not

This overview summarizes the current product state. For architecture details see `docs/SYSTEM_ARCHITECTURE.md`; for endpoint contracts see `docs/API_DOCUMENTATION.md`.
