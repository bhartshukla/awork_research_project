# Academic Sources, Evidence Provenance & AI Integration

## Academic Sources
- **Primary:** OpenAlex, Semantic Scholar, Crossref
- **Specialist:** PubMed, Europe PMC, arXiv, DOAJ
- **Optional:** CORE, Unpaywall (DOI lookup only; retired search endpoint is never used)

## Evidence Provenance
- Three explicit levels: **Full-text**, **Abstract-only**, **Metadata-only**.
- Every excerpt preserves `paper_id`, source database, DOI/URL, and truncation/verification status.
- Potential gaps are always framed as *"Potential gap in the retrieved literature"*.

## Ollama Local AI Integration
- Runtime: Ollama (`http://localhost:11434`), default model `qwen2.5:1.5b`.
- `PUBLIC_RESEARCH_ALLOW_AI=false` by default.
- Contextual-only in the workspace; all suggestions require explicit user approval (`status: suggested`) and never auto-modify project state.

