# Shared Research Corpus

## Publication identity and source evidence

FastAPI normalizes provider records and builds canonical publication records. One browser-owned research session stores the resulting corpus. All four modules read that corpus or a filtered view of it. Dataset repository results remain separate resources attached to the same session, and their records do not serve as paper evidence.

Deduplication prioritizes normalized DOI, PMID, PMCID and arXiv identifiers, then scoped provider identifiers. A conflicting strong identifier on any cluster member blocks the merge. The title fallback requires a sufficiently specific name, compatible dates and author overlap. Near titles require additional author agreement. Merge method, confidence, matched fields and provider snapshots remain inspectable. Strong identifiers confirm a bibliographic match within retrieved metadata. They do not prove study independence.

Crossref DOI relationships are provider assertions. A matching preprint and published article keep separate paper IDs and provenance. A matching title, author and nearby dates across distinct publication stages can produce a possible version. A shared trial registration reported in both abstracts can produce a possible shared study. Those candidates need review. Only deposited publication-version links are used to avoid counting known versions twice by the existing evidence UI. Unlinked records remain of unknown independence. Source URLs, record IDs and relationship signals accompany each link. The scope is the retained search results plus provider-deposited target DOIs.

An abstract-derived excerpt is grounded in the original normalized provider snapshot and links to that provider's record, landing page or recorded DOI. The evidence carries the provider identifier and retrieval time where available. Licensed PMC/Europe PMC excerpts keep license and PMCID attribution. An unavailable abstract, source URL or licensed section does not become a factual excerpt. See [Crossref’s posted-content guidance](https://support.crossref.org/hc/en-us/articles/213126346-Posted-content-includes-preprints) and [REST request limits](https://www.crossref.org/documentation/retrieve-metadata/rest-api/access-and-authentication).

## Relevance and operating bounds

The supplied topic remains intact for the primary search. Existing deterministic concept and facet scoring assesses title and abstract alignment. Metadata and incidental context can inform ranking, but context without direct title or investigation wording receives weaker support. Missing explicitly stated context is disclosed as information unavailable in the retrieved text. The application does not infer a population, intervention or finding from matching keywords alone.

The current registry, paced transport, coalescing, provider cooldown, retry, cancellation and per-search deadlines remain in effect. Pagination stays bounded to the existing adapter-specific follow-up policy. A partially responding provider is reported as degraded. Configuration and cached process observations do not guarantee current upstream availability. Search details report provider outcomes for the latest run; deduplication counts describe that retrieved set before the result cap. The session corpus may include earlier papers whose sources remain visible on each paper. We did not raise request budgets, add an external request, require new credentials or change licensing behavior.

## Session updates and compatibility

Follow-up retrieval and source review use one conservative merge. Matching records keep their saved publication IDs; ambiguous matches and conflicting records remain separate. Updates preserve selections, comparisons, notes, dataset work, and previously attributable excerpts. Review decisions are reapplied only when the same source and excerpt are retained. IndexedDB read/write transactions reject a stale guarded write against a changed saved session. A tab with a conflict can reopen the newer research from Saved research.

Older saved sessions decode through the existing migration reader. Browser upgrades leave unrecognized rows intact. An unsupported row is retained in IndexedDB and is not shown as compatible research. The application cannot recover rows already removed by an earlier version, and there is no cloud backup. Corpus changes are additive and require no database schema bump.

## Evaluation

Run from `backend` with the installed project environment:

```sh
python -m scripts.evaluate_shared_corpus
```

The evaluator is deterministic, does not make network requests and does not read or rewrite private reviewer material. Its metadata and relevance judgments are synthetic development controls. Four disciplines supply 64 ranked candidates, 44 labeled relevant, with one deliberately difficult paraphrase per discipline. The ranking returned 40 true positives at 10 per topic. Macro Precision@10 was **100%**, recall **90.9%**, F1 **95.2%**, and top-ten coverage **62.5%**. The scorer labeled 16 of 64 records as having insufficient text signals. The 24 unreturned candidates are a top-k cutoff count, not an abstention estimate.

Nine identity pairs include two same-publication matches, two version links (one explicitly deposited and one candidate), one shared-registration candidate, and four separation controls. Precision, recall and F1 were 100% in each of the three positive classes, with respective support of 2, 2 and 1. Four of nine pairs received no link. A shared-registration candidate measures candidate detection, not a verified match of independent-study identities.

These checks protect known development behavior. Their small, deliberately labeled samples cannot establish performance in uncontrolled searches. **90% remains a target** for the separately scoped, independently judged set. Live provider availability, cross-domain precision/recall, independent-study identity outside structured signals and held-out results remain unverified.

A controlled Chrome run used the production frontend and FastAPI with fixture-backed Crossref responses and deliberate failures for the other scholarly sources. It verified topic submission, partial-provider reporting, separate linked publications, persisted source attribution, navigation across the four modules, and restoration of the same paper IDs on reload. This verifies the integration paths with reproducible inputs. It does not measure scholarly discovery or current provider availability.
