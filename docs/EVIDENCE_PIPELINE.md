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

The same process is available through **Find research gaps** in the assistant. Both views show candidate gaps with exact excerpts and source links. During a source review, a configured Ollama model can suggest up to two testable study questions from a shortlist of the retrieved excerpts. The response uses a structured schema. Each question needs references to at least two distinct supplied studies, and the interface shows the underlying excerpts for verification. A model-proposed question stays separate from the evidence that authors explicitly reported a gap. The source review remains available if the model times out, is busy, or finds insufficient support.

The review uses scoped, source-linked evidence as described in the [Campbell guidance for evidence and gap maps](https://doi.org/10.1002/cl2.1125). Ollama submissions follow its [structured output guide](https://docs.ollama.com/capabilities/structured-outputs). Citation validation verifies where the excerpts came from. Novelty and full interpretation require reviewing the original studies and checking current coverage.

Gap confidence describes the review's support. Multiple linked author reports with at least one licensed full-text excerpt have stronger support. Single-study and inferred questions remain preliminary unless additional supporting text is available. The estimate of effort describes the kind of follow-up the cited work calls for. **Find data for this gap** opens the dataset search with the chosen gap as context.

The comparison starts with distinct papers that have citable methods, findings or limitations. A paper with evidence in the same fields gets preference when relevance is similar. Each field points to its retrieved excerpt. When a field is empty, the workspace distinguishes missing publication metadata, unavailable source text and details absent from the text available to the app.

Dataset discovery distinguishes scope, repository-reported access, and licensing. A license alone does not confirm access. The open-access filter uses explicit repository assertions. File links are provider-supplied URLs and their availability may change. For local language-model benchmarks, an explicitly identified model up to 4 billion parameters can support the small-model facet. This is a search heuristic for documented benchmark records.

The local default remains Qwen3 4B Instruct. In a two-case check using SLM deployment excerpts and a synthetic urban canopy fixture, the 4B model chose more specific comparisons and better-matched citations. It took about 12 to 22 seconds per case on the test machine, compared with about 6 to 11 seconds for Qwen3 1.7B. These checks guide the local configuration and do not replace a broader evaluation.
