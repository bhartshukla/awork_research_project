# Research Gap Explorer

The Gap Explorer works on the browser's shared research corpus. A candidate describes the sources inspected for that session. Broader literature and expert review are needed to establish novelty.

## Evidence and origin

| Origin | What the workspace can report |
| --- | --- |
| Author-reported limitation | A concrete limitation attributed to the authors of the linked paper. |
| Author-reported future direction or uncertainty | A specific follow-up recommendation or stated unresolved issue in a source. |
| Corpus-observed pattern | More than one publication reports a comparable omission under the same stated conditions. |
| Inferred research opportunity | A possible disagreement across comparable reports, or an explicit follow-up question built from a source by the local rules. |
| AI-suggested research question | A model-generated proposal that passed citation and scope checks and still requires review. |

An excerpt must belong to a paper in the current session and be recoverable from an attributable provider snapshot or a validated licensed section. The validator checks the URL scheme, provider, available record identifier, text, and reported section or locator. Licensed text must match the paper’s PMCID and the established license allowlist. Reviewed text appears in full in the evidence details, with provider metadata and available retrieval time. Unsupported links, unmatched text, headings, background-only mentions, generic limitation statements and rejected excerpts do not count as support. Retrieved papers explicitly marked as weak topical context do not generate a gap.

## Corroboration, counter-evidence and confidence

- Matching eligible omissions requires the same action, target and explicit conditions, with bounded normalization for known paraphrases such as “measure” and “quantify”. Incompatible reported study dimensions, separate target variables and repeated wording do not qualify.
- Only provider-asserted version links collapse publication family accounting. Candidate version or shared-study relationships make the affected pair ineligible for corpus corroboration until independently resolved. The UI reports publication records, known linked families and possible relationships. It does not derive an independent cohort count from DOI or paper IDs.
- Potentially conflicting association findings require the same explicit exposure and outcome, opposite association wording, and matching reported population, setting, design and measurement. Available comparator, follow-up, adjustment and uncertainty fields must also match. Missing or mismatched core context causes abstention. A null or non-significant finding is not evidence of equivalence. Compatible evidence that another paper performed an omitted measurement appears as a counter-example, with separate source IDs.
- Ranking uses evidence categories and support, never a numerical probability. An exact author statement can be confirmed as an attributed observation. A compatible pattern can be reviewed as a pattern within the corpus. Conflicting or unsupported candidates and generated questions cannot be confirmed as findings through the confirmation action.

## Coverage and follow-up questions

**What was searched** shows dated provider outcomes, attempted and responding source counts, missing abstracts, traceable excerpts by access level and known caps. A follow-up uses the existing paced retrieval and merges close results into the same session. It adds up to 48 close papers and attempts up to six licensed records, in batches of three. Search failures preserve earlier results. Unavailable full text, a disabled provider and an empty search are different situations and do not imply that no research exists.

The optional local model receives only a bounded set of attributable author statements for the question task. The server constrains question shape, source indices, duplicate references, numbers and novelty claims. The browser checks against current evidence IDs and excerpts before presenting or saving a question. Citation checks establish provenance and limited wording alignment. They cannot establish semantic entailment or novelty. Without usable model output, a deterministic template can propose a question from a concrete omission or explicit follow-up action. It abstains if it cannot anchor a testable question.

## Review and persistence

A reviewer can save candidates, mark them under review, add notes, confirm a supported finding within the corpus, reject, or reopen. Human decisions carry a snapshot of the accepted evidence, scope, and visible relationship state. Reanalysis preserves an unchanged decision and stable gap ID. Material changes, changed evidence admission or a conflicting excerpt require review again. Superseded saved reviews keep their notes. Optional fields decode beside legacy session data, and storage schema remains unchanged. Guarded IndexedDB writes reject competing session edits. Reopen the latest session from Saved research to resolve a conflict.

## Controlled evaluation

Run from `frontend`:

```sh
npm test -- --maxWorkers=1 src/test/gapEvaluation.test.ts src/test/evidencePipeline.test.ts src/test/exploration.test.ts src/test/App.test.tsx
```

The cases in `src/test/gapEvaluation.test.ts` include IDs, topics, disciplines, expected types, support and counter-excerpts, relationship controls, abstentions, and rationales. The suite prints measured precision, recall, coverage and negative-control false positives. Companion tests cover model output references, migration, source review and the human decision flow. Evidence is synthetic. The records and excerpts are test fixtures, with no claim to live scholarly accuracy.

| Controlled measure | Observed result |
| --- | --- |
| Gap-origin classification | 28 of 28 expected classifications returned across 24 cases. Precision, recall and F1 were 100%. |
| Excerpt attribution | 30 of 30 expected support references traced to the fixture's original excerpt; 2 of 2 expected counter-references retained separately. |
| Corroboration and identity | Both expected compatible recurring patterns were retained. The four explicit relationship controls avoided treating linked or possibly linked records as independent corroboration or disagreement. The repeated-wording control also remained separate. |
| Abstention and coverage | 8 of 8 negative cases returned no candidate (0 false positives). The remaining 16 of 24 emitted candidates (66.7% coverage); abstention was 33.3%. |
| Questions and review | Source-reference and assumption guards, the deterministic fallback, confirmation retention, evidence-change invalidation, and reject/reopen behavior passed the regression tests. |

The full backend suite passed 121 tests. The frontend suite includes 116 cases. Type checking and the production build passed. In Chrome, the production build handled a simulated partial scholarly response and displayed opposing evidence separately. Enter opened the evidence disclosure, and Tab reached its next interactive control. Confirmation with notes, reload, rejection and reopening worked. A follow-up retained notes and produced a locally suggested, source-linked question with the model disabled. Document-width checks passed at 360, 390, 768, 1024, 1280 and 1440 CSS pixels. The controlled browser run used fixture responses and did not make live scholarly requests.

The implementation is deliberately conservative. Matching currently works best on explicit English-language descriptions and a limited set of structured study dimensions. Some other author statements are extractable, but substantive paraphrase, cross-language corroboration, undocumented cohorts, and general natural-language entailment require independent evaluation. **90% remains a target** on a separately scoped held-out scholarly set. No paid model or dataset is required.
