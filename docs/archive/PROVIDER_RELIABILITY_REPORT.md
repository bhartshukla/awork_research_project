# Stage 1 provider reliability

## Inspection and implementation plan

The existing provider clients already isolate repositories, cache identical GET responses and honor explicit rate-limit cooldowns. Preserve those paths. The current stage is limited to request reliability and how outcomes are reported.

1. Check each configured adapter against its actual endpoint. Record configuration, authentication behavior, result shape, metadata, timeout and pagination observations separately. Use a small public query and avoid downloads.
2. Repair the common transport. Add bounded jitter and open a provider-local circuit after repeated exhausted transient requests. Allow one recovery probe while the rest fail fast. Test the transition, cancellation and provider isolation without depending on live outages.
3. Preserve the first catalog response when a supplemental query fails and report that outcome as partial. Expose provider diagnostics additively and keep the saved workspace compatible with prior payloads.
4. Re-run the application suites, review the real responses, and record the gate decision. Stage 2 depends on the live-provider gate from the programme.

The code inspection found that multiple requests can enter upstream retry cycles together during a transport failure, that a waiting paced request can miss a cooldown set while it was queued, and that the catalog currently discards supplementary-query failures. Those findings are distinct from service authorization or network availability.

## Live probes

The baseline used the configured adapters directly with retries disabled, a 12-second HTTP timeout and a 16-second outer budget. The scholarly query was `machine learning` with a limit of three and the catalog query was `climate` with a limit of ten. Latencies are elapsed seconds, rounded to two decimal places. Each row is a point-in-time observation from this machine.

| Provider | First probe | Pagination or access observation |
| --- | --- | --- |
| OpenAlex | HTTP 429 in 0.31 s | Upstream supplied a `Retry-After` of 12,166 s. Page two was stopped by the local cooldown. No key was configured. |
| Semantic Scholar | HTTP 429 in 0.94 s | No key was configured. No validated live page. |
| arXiv | 3 records in 0.75 s, all with abstracts and 2 with DOIs | First page verified. |
| PubMed | 3 records in 2.16 s, all with abstracts and DOIs | First page verified. |
| Crossref | 3 records in 2.39 s, 1 with an abstract and all with DOIs | Page two returned 3 records in 1.66 s, all with DOIs and none with abstracts. |
| Europe PMC | 3 records in 1.72 s, 2 with abstracts and all with DOIs | First page verified. |
| Unpaywall | Skipped | No contact email was configured. |
| Zenodo | 10 records in 0.86 s, 8 with descriptions and all with license metadata | Page two returned 10 records in 1.92 s. Nine had descriptions and ten had license metadata. |
| Figshare | 10 records in 0.78 s | Page two returned 10 records in 0.22 s. Neither page provided parsed descriptions or license metadata for these records. |
| Harvard Dataverse | HTTP 429 in 0.92 s | No validated live page. |
| Hugging Face | 10 records in 0.27 s, 7 with descriptions and license metadata | The expanded window returned 10 additional records in 0.27 s, 9 with descriptions and license metadata. |
| DataCite | Search timed out in 12.56 s | The second list request timed out in 12.55 s. A direct lookup for `10.5281/zenodo.19643021` returned HTTP 200 in 0.94 s. |
| Kaggle | Skipped | No API token was configured. |

Seven of eleven configured first calls returned records. This sample measures access from the audit environment for two queries. It does not measure uptime, overall relevance, licensing validity, or the programme's controlled 95% reliability target. Page counts confirm a response at the requested page or window. Record-level pagination completeness was not measured.

## Local implementation and verification

- The shared HTTP client spaces retry attempts with bounded jitter, honors supplied delay information, and pauses repeated transient failures per provider. A single recovery probe tests connectivity after the pause. Authorization and rate limits are distinguishable from valid empty responses.
- Literature diagnostics keep request counts even when a provider is cancelled at the search deadline. Catalog diagnostics show failed supplemental queries as partial and keep the results already retrieved. The provider time budget is shared by the primary and supplemental steps.
- Dataset discovery and the assistant recognize partial results. If a new catalog search fails completely, the workspace retains the earlier results and identifies the failed query. The session migration preserves the additive diagnostics.
- The new regression cases exercise cancellation during provider recovery, a literature deadline after a request starts, a supplemental HTTP 503 after a successful catalog call, and preservation of saved catalog results after a later rate limit. These controlled cases validate failure handling and cannot establish live service reliability.
- All 92 backend tests and 77 frontend tests passed. The production frontend build and `git diff --check` passed. The backend suite retained the pre-existing Starlette TestClient deprecation warning.

A second smoke test exercised the updated routes in a separate in-process app against a subset of providers. Both routes returned HTTP 200. For `climate adaptation`, Crossref returned six records, arXiv returned three, and Europe PMC timed out. The response reported that timeout with one recorded request. For `climate`, the dataset route returned 18 records from Zenodo, Figshare and Hugging Face and reported individual counts and timings. These are retrieval counts. Topic relevance and dataset suitability were not scored in this smoke test.

Request limits were checked against the [Semantic Scholar API tutorial](https://webflow.semanticscholar.org/product/api/tutorial), [Zenodo REST API documentation](https://developers.zenodo.org/), and [Figshare REST API documentation](https://docs.figshare.com/v2/). The remaining access issues can be checked against [OpenAlex authentication](https://help.openalex.org/api/authentication/), [Unpaywall API access](https://unpaywall.org/products/api), [Dataverse search](https://guides.dataverse.org/en/4.8/api/search.html), and the [DataCite REST API](https://support.datacite.org/docs/rest-api).

## Gate decision

**PASS WITH LIMITATIONS** for Stage 1. The application passed the implementation audit and regression verification. Provider availability remains limited to the outcomes in the live table. Stage 2 depends on confirming this closure commit on GitHub `main`.

### Application reliability

- The shared HTTP client checks provider cooldowns both before and after pacing. Bounded retries, jitter, transient failure isolation, cancellation, and provider-specific error reporting were reviewed. A single arXiv connection is allowed at a time.
- GET reads and identical Figshare search POSTs coalesce. Distinct page requests remain independent. Partial literature results and the first dataset response survive subsequent provider failures. The browser fixture verified Retry, visible provider errors, and preservation of earlier records.
- The final audit found that a mismatched Figshare article could be cached for the normal read-cache lifetime. Figshare now caches details only if the payload matches the requested article. A regression test confirms that retry can receive the correct record immediately after a mismatched payload. The public article samples confirmed description and file metadata. The documented nonempty licence shape was exercised by a controlled fixture because the inspected live records had null licence values.
- OpenAlex uses its documented bearer header when a key is configured. The credential is absent from request URLs. Kaggle continues using a server-side bearer header, and provider failure logs omit header and response contents. A repository scan checked for token patterns without emitting secret values. New credentials should be provisioned only through the backend environment. [OpenAlex authentication](https://help.openalex.org/api/authentication/)
- The closure run passed **99 backend tests, 78 frontend tests, eight controlled reliability cases, the production frontend build, and `git diff --check`**. The backend emitted the existing Starlette TestClient deprecation warning. The already documented browser verification used the same frontend build assets and simulated failures.

### External provider availability

The full live provider ecosystem and the **95% live availability target have not been demonstrated**. The live table covers all 13 providers and records the latest individually verified outcomes. Anonymous OpenAlex worked for one request after cooldown. Semantic Scholar and Harvard Dataverse remained rate limited, Europe PMC had partial coverage, and DataCite catalog search timed out independently of a successful DOI lookup. Unpaywall and Kaggle remained unconfigured in the verified process. The controlled checks measure application behavior under supplied conditions. They are a separate population from live provider availability.

### Final audit update

The final round began on **2027-01-01 at 13:13 UTC**. It used one attempt per live request. Where a provider is marked carried forward, the prior dated observation above or below is the evidence. The one OpenAlex retest ran at 15:33 UTC after its initial declared 12,166-second cooldown. Effective backend configuration checks found `OPENALEX_API_KEY`, `SEMANTIC_SCHOLAR_API_KEY`, `UNPAYWALL_EMAIL` or its fallback `AWORK_CONTACT_EMAIL`, and `KAGGLE_API_TOKEN` absent. Only presence flags were recorded.

| Provider | Configuration | Live result and duration | Records and coverage | Remaining work |
| --- | --- | --- | --- | --- |
| OpenAlex | Public path only, key absent | PASS for one anonymous first-page request after cooldown. HTTP 200 in 0.81 s. | 1 record with an abstract and DOI | Keyed access, deeper pagination, and sustained operation remain unverified. |
| Crossref | Public | PASS, carried forward HTTP 200 in 3.30 s | 3 DOIs, zero abstracts in that sample. Page two verified separately. | Abstract availability varies by record. |
| Semantic Scholar | Public path only, key absent | RATE LIMITED, one HTTP 429 in 0.83 s. No Retry-After supplied. | 0 | Configure `SEMANTIC_SCHOLAR_API_KEY` before another verification. |
| arXiv | Public | PASS, carried forward HTTP 200 in 0.08 s | 3 abstracts. This sample had zero DOIs. | Only the first-page app path was checked. |
| PubMed | Public | PASS, carried forward HTTP 200 for both ESearch and EFetch in 2.33 s total | 3 abstracts and DOIs | Only the first-page app path was checked. |
| Europe PMC | Public | PARTIAL, narrow PubMed ID query HTTP 200 in 1.08 s | 1 record with abstract and DOI fields. Broader app searches previously timed out. | General search reliability remains open. |
| Unpaywall | Contact email absent | NOT CONFIGURED, no request | — | Set `UNPAYWALL_EMAIL` or `AWORK_CONTACT_EMAIL` and verify one DOI. |
| Zenodo | Public | PASS, carried forward HTTP 200 for both pages in 2.08 s and 0.94 s | 10 + 10 unique across pages. Separate valid empty control succeeded. | Licence metadata is reported as supplied by the repository. |
| Figshare | Public | PASS for public search and article detail. Two HTTP 200 search pages in 1.31 s and 0.30 s. Two HTTP 200 details in 0.34 s and 1.02 s. | 2 + 2 unique across pages. Search includes title, DOI, landing URL and publication date. Detail adds descriptions and file metadata. Both inspected live articles reported a null licence name. | Nonempty licence normalization is covered by a synthetic fixture based on the documented shape. |
| Harvard Dataverse | Public | RATE LIMITED, one HTTP 429 in 0.89 s. No Retry-After supplied. | 0 | Verify one page when upstream allows access. |
| Hugging Face Datasets | Public | PASS, carried forward HTTP 200 for both windows in 0.30 s and 0.25 s | 10 + 10 unique across windows. Descriptions and licences for 7 and 9 records respectively. | Expanding-window pagination reflects the live order. |
| DataCite | Public | TIMEOUT, catalog query hit a read timeout after 8.72 s. Prior direct DOI lookup HTTP 200 in 0.94 s. | 0 from catalog | Reverify the list route. The DOI lookup is independently successful. |
| Kaggle | Bearer token absent | NOT CONFIGURED, no request | — | Set `KAGGLE_API_TOKEN` and verify one authenticated catalog response. |

**Timeout diagnosis.** Europe PMC returned a valid `core` response for `EXT_ID:30049270 AND SRC:MED` with page size 1. That demonstrates reachability and the expected response shape for a narrow query. The earlier broad requests had no response status. The evidence does not isolate the relative contributions of query cost and upstream or network delay. DataCite again timed out before JSON processing on a documented one-record catalog query with the dataset type as a separate filter and facets disabled. The earlier reduced-field query also timed out. The network exception was `ReadTimeout`, distinct from an application deadline, rejected query, or parsing error. A small configured page and a successful direct DOI lookup do not identify the catalog-side cause. No timeout limit was increased. [Europe PMC REST API](https://dev.europepmc.org/RestfulWebService) · [DataCite list API](https://support.datacite.org/reference/get_dois)

**Figshare correction.** The public search returns summaries by design. Opening a Figshare result now requests its numeric article ID from the public details endpoint, through the same paced and cached backend client. The detail parser extracts the public landing URL, publication date, description and `license.name` where supplied. It reads file names, sizes, and `download_url`, reports total size when available and omits external link-only files and restricted or embargoed downloads. Failed details remain retryable while the result summary stays visible. Metadata for unopened rows stays at summary coverage. The new app route returned HTTP 200 in 1.02 s for live article `31812172`. It returned 770 characters of cleaned description, the publication date, DOI, NetCDF format, file size, and six direct file links. The licence remained unknown. [Figshare API v2](https://docs.figshare.com/v2/)

**Controlled reliability population.** The eight deterministic checks specified in the brief all passed. They cover mixed success and timeout, mixed success and rate limit, failed follow-up preservation, GET coalescing, page independence for search POSTs, queued retry delays, cancellation preserving completed results, and malformed response isolation. The denominator is eight behavior expectations. This check has a 100% pass rate. It measures whether the app behaves correctly under controlled conditions, including deliberately failed upstream responses. It provides no estimate of real provider success rates. Live throttles and timeouts, plus two unconfigured providers, are reported separately above.

| Controlled case | Regression test |
| --- | --- |
| Timeout with usable results | `test_provider_timeout_and_deadline_preserve_partial_results` |
| Rate limit with usable results | `test_partial_results_are_preserved_when_a_provider_fails` |
| Failed supplemental query | `test_catalog_retains_first_response_and_reports_supplemental_failure` |
| Duplicate GET | `test_http_client_coalesces_identical_reads_and_records_distinct_attempts` |
| Duplicate and distinct search POST pages | `test_read_only_post_coalesces_identical_bodies_without_merging_distinct_pages` |
| Waiting request observes pause | `test_server_retry_after_stops_an_independent_queued_request` |
| Cancellation | `test_cancellation_keeps_completed_results_and_marks_pending_cancelled` |
| Malformed response | `test_dataset_reports_malformed_catalog_response_while_keeping_other_records` |

**Browser verification.** An isolated local server simulated provider responses. The initial search kept a Figshare record visible despite other catalog failures. The first request for Figshare details returned a simulated 503. Retry showed the simulated description, licence, format, file size and repository file link. A subsequent rate-limited search showed Retry and individual provider diagnostics while the earlier result and its metadata remained visible. No external provider calls or downloads were made in the browser test.

**Pre-closure build and tests.** The full backend suite passed with 98 tests, and the production frontend build succeeded. The final full frontend run for that iteration passed all 78 tests across eight files with one worker. Earlier runs encountered worker startup timeouts and an assistant navigation assertion timed out once. That test passed in isolation and in the final rerun. No test timeouts were changed. `git diff --check` passed. The Stage 0 baseline commit was `9729d36625dff45b03df328cffec55681e97fe8a`.

## Completion audit and controlled live recheck

The Stage 1 tree started uncommitted on `main` at Stage 0 commit `9729d36625dff45b03df328cffec55681e97fe8a`. Compared tracked changes with that commit and read the untracked report. The review covered adapter pacing, response validation, cancellation, deadlines, retry paths, coalescing, diagnostics, persistence, and the workspace and assistant consumers.

The recheck began **2027-01-01 at 13:05 UTC** on the local audit computer. Retries were disabled for the external probes, with an 8-second HTTP timeout and an 11-second outer cap. Academic adapters received `climate adaptation` with a limit of three. Dataset adapters received `climate` with a page size of ten. Reported record counts are normalized adapter records unless stated otherwise. All live rows below identify which observations were rechecked and which were carried forward. The previous OpenAlex cooldown was still in force, and no new requests were made to OpenAlex, Semantic Scholar, or Harvard Dataverse in this run. The unconfigured adapters made zero requests.

| Provider | Configured | Live Request | Records | Status | Remaining Work |
| --- | --- | --- | ---: | --- | --- |
| OpenAlex | Anonymous access only | Prior `/works` HTTP 429, 0.31 s, Retry-After 12,166 s | 0 | RATE LIMITED | Wait through the declared window. Configure the service's own key for sustained verification, then verify the first page and permitted pagination. |
| Crossref | Public access | `/works` HTTP 200, 3.30 s, one attempt | 3 | PASS | Three DOIs, zero abstracts in this sample. Prior page two returned records. |
| Semantic Scholar | Anonymous access only | Prior HTTP 429, 0.94 s | 0 | RATE LIMITED | Configure an approved `x-api-key` via `SEMANTIC_SCHOLAR_API_KEY`. Verify the normal Graph API search once the restriction clears. |
| arXiv | Public access | Atom query HTTP 200, 0.08 s, one attempt | 3 | PASS | All abstracts parsed. DOI was absent on all three in this sample. The app verified its first-page path. |
| PubMed | Public access | ESearch and EFetch both HTTP 200, 2.33 s total | 3 | PASS | All abstracts and DOIs parsed. Two distinct HTTP operations make up one search. |
| Europe PMC | Public access | `/search` core request 8.86 s. Exact DOI control 9.53 s. No HTTP response status in either probe. | 0 | TIMEOUT | The same topic timed out in the previous app smoke test. A different search previously returned valid records. Both recheck failures occurred before JSON validation. Confirm stable search and an empty response after service recovers. |
| Unpaywall | No contact email | Skipped | — | NOT CONFIGURED | Set `UNPAYWALL_EMAIL` or `AWORK_CONTACT_EMAIL`. Verify a single DOI enrichment. |
| Zenodo | Public access | HTTP 200 on both pages, 2.08 s and 0.94 s, one attempt each | 10 + 10 | PASS | No record ID overlap. Description coverage 8/10 and 9/10, license metadata 10/10 on both. |
| Figshare | Public access | HTTP 200 on both search POSTs, 0.94 s and 0.39 s, one attempt each | 10 + 10 | PARTIAL | No record ID overlap. These search responses yielded no parsed description or license. The application continues to leave that metadata unconfirmed. |
| Harvard Dataverse | Public access | Prior `/api/search` HTTP 429, 0.92 s | 0 | RATE LIMITED | Adapter uses documented `type=dataset`, `per_page`, and `start`. Recheck one initial page when the endpoint allows requests and only then check the next offset. |
| Hugging Face Datasets | Public access | HTTP 200 on both expanding windows, 0.30 s and 0.25 s, one attempt each | 10 + 10 | PASS | No record ID overlap. Description and license coverage 7/10 and 9/10. |
| DataCite | Public access | Selective `/dois` request timed out in 8.75 s with no HTTP response status, one attempt. Prior direct DOI HTTP 200. | 0 | TIMEOUT | The selective list used `resource-type-id=dataset`, a one-record page, reduced fields, and disabled facets. Neither the regular query nor the reduced response reached parsing. Reverify list access before changing the integration or raising its timeout. |
| Kaggle | No bearer token | Skipped | — | AUTH REQUIRED | Set `KAGGLE_API_TOKEN` and validate one authenticated catalog response. |

The Europe PMC test used the existing JSON `core` request so dropping abstracts could not mask a regression. The DataCite probe isolated the list path from the working single-DOI route and reduced response size to test whether transfer or parsing explained the timeout. Neither result proves the exact network or upstream cause. Academic pagination implemented by the application was live-verified for Crossref in the earlier probe. Provider-native pagination beyond the application's first-page paths was outside these live results.

A separate empty-result control sent one synthetic search term, `aworkverificationemptyqkcmztv`, to Zenodo after the page probes. Its valid catalog response returned HTTP 200 and zero records in 0.94 s. That outcome is distinct from the attempted Europe PMC empty control, which timed out before an HTTP response arrived.

Request shapes and limits were checked against [OpenAlex authentication](https://help.openalex.org/api/authentication/), [Semantic Scholar API tutorial](https://webflow.semanticscholar.org/product/api/tutorial), [Dataverse search](https://guides.dataverse.org/en/6.5/api/search.html), [Europe PMC REST documentation](https://dev.europepmc.org/RestfulWebService), and [DataCite list API parameters](https://support.datacite.org/reference/get_dois).

## Additional corrections and test results

- Separate service-requested HTTP 503 pauses from HTTP 429 rate-limit cooldowns. Both are checked before and after pacing. An already queued request honors a pause declared by another request. Literature retrieval stops sending alternate queries after transport failures or an explicit pause.
- Keep a single in-flight arXiv request with existing three-second spacing. Coalesce identical Figshare read-only POST searches by including method, URL, headers and body in the cache key. Distinct pages still make separate requests, and ordinary POSTs remain uncached. Existing GET coalescing and transient recovery cancellation tests passed. [arXiv API Terms of Use](https://info.arxiv.org/help/api/tou.html)
- **Automated:** 94 backend tests passed, including integration, adapter, bounded retry, malformed response, coalescing, timeout and partial-result cases. 77 frontend tests and the production build passed. The existing Starlette deprecation warning remains. Controlled tests cover valid empty responses, unavailable or malformed repositories, and recovery. The live empty Europe PMC control timed out. This run did not establish a 95% controlled provider-response rate.
- **Browser:** Tested the rebuilt app on a local isolated server with simulated upstream responses. Submitted `Ocean temperature` from Find datasets and saw the Zenodo fixture in the workspace. Submitted `Blocked catalog`, saw the Retry control, and expanded provider diagnostics showing rate limits. The original dataset remained visible. No public APIs were called by the browser test. Separately, the earlier live literature route returned Crossref and arXiv results alongside a Europe PMC timeout.

## Safe configuration and retest

Configure provider values only in the backend process environment. Use the local procedure in [Environment Setup](../development/ENVIRONMENT_SETUP.md). After configuration, allow the full observed cooldown to elapse before testing the affected integration. Retest each newly configured provider serially with one small public request. Record only timestamps, HTTP status, latency, schema validation and record counts. Check a second page only after a successful first page and only where exposed by the adapter. Keep a fresh application process from restarting or bypassing an active provider cooldown. The provider cache, request pacing and diagnostics are process-local, so multiple production instances would require a shared rate-limit budget or coordinated deployment settings.
