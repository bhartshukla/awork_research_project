# Evidence Pipeline

1. Normalize inputs and expand the topic into documented provider queries.
2. Retrieve scholarly records, normalize metadata and preserve provider identifiers, DOI, abstract provenance and conflicts.
3. Deduplicate by verified identifiers and conservative title matches, then rank by transparent relevance criteria.
4. Extract exact excerpts from an attributable abstract. For an eligible PMCID, a user can request bounded Europe PMC XML sections. The backend verifies article identity and a CC BY or CC0 license before returning excerpts.
5. Classify exact statements and group comparable author-reported limitations and future directions. Opposite wording for the same named association can generate a potential contradiction with counter-evidence.
6. Link every evidence record to the paper, provider, section, DOI and source URL where available. Display explicit access and validation labels.
7. Preserve evidence review, selection, assistant conversation and session metadata in IndexedDB.

Coverage is the number of distinct papers supporting a candidate relative to retrieved papers and papers with usable text. One linked source is a limited signal, two are repeated, and at least three are recurring. These thresholds describe frequency and do not estimate scientific validity.

The rules favor precise extraction over completeness. Common comparative terms and phrasing can evade extraction. Results can also depend on provider summaries. Treat methods, populations, confounders, outcome definitions, geography and source access as checks during human review.

Dataset relevance uses exact topic or selected gap terms found in repository metadata. Quality, suitability, permitted use and coverage require checking the official documentation.

## Live gap review

**Analyze sources** keeps the established topic and asks the configured academic providers for the original search and a review-oriented variant. The workspace adds close matches to the saved corpus and screens up to six eligible articles for reusable full text through PubMed Central, with Europe PMC available as a fallback. Coverage depends on provider access, topic relevance and article licensing. [PubMed Central OAI-PMH API](https://pmc.ncbi.nlm.nih.gov/tools/oai/), [Europe PMC REST API](https://dev.europepmc.org/RestfulWebService).

The same process is available through **Find research gaps** in the assistant. Both views show candidate gaps with exact excerpts and source links. The assistant can also search dataset catalogs. It uses fresh retrieval and saved session material to answer questions, with optional local Ollama evidence ranking.
