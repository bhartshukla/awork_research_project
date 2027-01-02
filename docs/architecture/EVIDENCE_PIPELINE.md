# Evidence Pipeline

1. Normalize inputs and expand the topic into documented provider queries.
2. Retrieve scholarly records, normalize metadata and preserve provider identifiers, DOI, abstract provenance and conflicts.
3. Deduplicate by verified identifiers and conservative title matches, then rank by transparent relevance criteria.
4. Extract exact excerpts from an attributable abstract. For an eligible PMCID, a user can request bounded Europe PMC XML sections. The backend verifies article identity and a CC BY or CC0 license before returning excerpts.
5. Validate exact author statements and assess comparable omissions and potential disagreement only where reported study circumstances support comparison.
6. Link every evidence record to the paper, provider, section, DOI and source URL where available. Display explicit access and validation labels.
7. Preserve evidence review, selection, assistant conversation and session metadata in IndexedDB.

Research Gap Explorer reports provenance, scope, source coverage and review decisions for the retrieved corpus. See [Research Gap Explorer](RESEARCH_GAP_EXPLORER.md) for classification, corroboration, confidence, optional questions and acceptance.

The comparison starts with distinct papers that have citable methods, findings or limitations. A paper with evidence in the same fields gets preference when relevance is similar. Each field points to its retrieved excerpt. When a field is empty, the workspace distinguishes missing publication metadata, unavailable source text and details absent from the text available to the app.

Dataset discovery distinguishes scope, repository-reported access, and licensing. A license alone does not confirm access. The open-access filter uses explicit repository assertions. File links are provider-supplied URLs and their availability may change. For local language-model benchmarks, an explicitly identified model up to 4 billion parameters can support the small-model facet. This is a search heuristic for documented benchmark records.

The local default remains Qwen3 4B Instruct. In a two-case check using SLM deployment excerpts and a synthetic urban canopy fixture, the 4B model chose more specific comparisons and better-matched citations. It took about 12 to 22 seconds per case on the test machine, compared with about 6 to 11 seconds for Qwen3 1.7B. These checks guide the local configuration and do not replace a broader evaluation.
