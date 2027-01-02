import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from '../App';
import { applyLiteratureResponse } from '../features/research/session/corpusSession';
import {
  getActiveSessionId,
  setActiveSessionId,
} from '../features/research/session/localStorage';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import {
  getStoredSession,
  putStoredSession,
} from '../features/research/session/sessionDb';
import {
  apiErrorResponse,
  DEFAULT_INPUT,
  FIXED_NOW,
  jsonResponse,
  makeCorpus,
  makeProviderInfos,
  makeProviderStatuses,
  makeSamplePapers,
  makeSearchResponse,
} from './fixtures/literature';

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderApp(initialEntries: string[]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <App />
    </MemoryRouter>
  );
}

function providerStatusResponse(): Response {
  return jsonResponse({
    requestId: 'req-status',
    corpusVersion: '2.0',
    providers: makeProviderInfos(),
    generatedAt: FIXED_NOW,
  });
}

type FetchHandler = (
  url: string,
  init: RequestInit
) => Promise<Response> | Response;

function stubApi(handlers: { search: FetchHandler; status?: FetchHandler }) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const requestInit = init ?? {};
    if (url.includes('/api/v1/providers/status')) {
      return handlers.status
        ? handlers.status(url, requestInit)
        : providerStatusResponse();
    }
    if (url.includes('/api/v1/literature/search')) {
      return handlers.search(url, requestInit);
    }
    return apiErrorResponse(404, 'not_found', 'Not found');
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function seedReadySession(input = DEFAULT_INPUT) {
  const session = createSessionFromInput(input, FIXED_NOW);
  await putStoredSession(session);
  setActiveSessionId(session.id);
  return session;
}

async function seedCompletedSession(corpusOverrides: Record<string, unknown> = {}) {
  const session = createSessionFromInput(DEFAULT_INPUT, FIXED_NOW);
  const completed = applyLiteratureResponse(
    session,
    makeSearchResponse(corpusOverrides),
    FIXED_NOW
  );
  await putStoredSession(completed);
  setActiveSessionId(completed.id);
  return completed;
}

function searchCalls(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.filter(([input]) =>
    String(input).includes('/api/v1/literature/search')
  );
}

describe('Literature retrieval workflow', () => {
  it('reports an unavailable search as failed even when the API returned a diagnostic corpus', async () => {
    const user = userEvent.setup();
    const session = await seedReadySession();
    const response = makeSearchResponse();
    const corpus = {
      ...response.corpus,
      papers: [],
      totalPapers: 0,
      partial: true,
      providerStatuses: response.corpus.providerStatuses.map((source) => ({
        ...source, status: 'timeout', resultCount: 0,
      })),
    };
    const fetchMock = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('providers/status') ? jsonResponse({ providers: [] }) : jsonResponse({ ...response, corpus }));
    vi.stubGlobal('fetch', fetchMock);
    renderApp(['/research/workspace']);
    await user.click(await screen.findByRole('button', { name: 'Run literature retrieval' }));
    expect(await screen.findByText('No academic sources returned results.', { exact: false })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect((await getStoredSession(session.id))?.status).toBe('failed');
  });

  it('triggers real retrieval on submit, shows progress and persists one shared corpus', async () => {
    const user = userEvent.setup();
    const gate = deferred<Response>();
    const requests: Array<{ url: string; init: RequestInit }> = [];
    const fetchMock = stubApi({
      search: async (url, init) => {
        requests.push({ url, init });
        return gate.promise;
      },
    });

    const view = renderApp(['/research/new']);
    const submit = screen.getByRole('button', { name: 'Start Research Analysis' });
    await waitFor(() => expect(submit).toBeEnabled());
    await user.type(
      screen.getByLabelText(/Research topic/),
      'Artificial intelligence in healthcare'
    );
    await user.click(screen.getByText('See more search options'));
    await user.type(screen.getByLabelText(/Research domain/), 'India');
    await user.type(screen.getByLabelText(/Keywords/), 'diagnosis');
    await user.click(submit);

    expect(
      await screen.findByText(/Searching for relevant papers/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cancel retrieval' })
    ).toBeInTheDocument();
    await waitFor(() => expect(requests).toHaveLength(1));
    const payload = JSON.parse(String(requests[0].init.body)) as Record<
      string,
      unknown
    >;
    const activeId = getActiveSessionId() as string;
    expect(payload).toMatchObject({
      topic: 'Artificial intelligence in healthcare',
      domain: 'India',
      keywords: 'diagnosis',
      sessionId: activeId,
    });
    expect((await getStoredSession(activeId))?.status).toBe('retrieving');

    gate.resolve(jsonResponse(makeSearchResponse()));

    expect(await screen.findByRole('heading', { name: 'Papers to start with' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Comparison matrix' })).not.toBeInTheDocument();
    await user.click(screen.getByText(/^Search details/, { selector: 'summary' }));
    expect(screen.getByText(/8 unique papers retrieved/)).toBeVisible();
    await user.click(screen.getByText(/See more search diagnostics/));
    expect(screen.getByText('Planned queries')).toBeVisible();

    const stored = await getStoredSession(activeId);
    expect(stored?.schemaVersion).toBe(2);
    expect(stored?.status).toBe('completed');
    expect(stored?.corpus?.corpusVersion).toBe('2.0');
    expect(stored?.corpus?.corpusId).toBe('corpus_test_1234567890abcdef');
    expect(stored?.corpus?.queryPlan.originalTopic).toBe(
      'Artificial intelligence in healthcare'
    );
    expect(stored?.corpus?.dedupSummary.uniquePapers).toBe(8);
    expect(stored?.corpus?.providerStatuses).toHaveLength(7);
    expect(stored?.corpus?.fullTextRetrieved).toBe(false);
    expect(stored?.corpus?.papers[0].relevance.explanation).toContain(
      'Title matches'
    );
    expect(stored?.papers).toHaveLength(8);
    expect(stored?.paperIntelligence).toHaveLength(8);
    expect(stored?.evidence).toEqual([]);
    expect(stored?.search.query).toBe('Artificial intelligence in healthcare');
    expect(stored?.search.retrievedAt).toBe(FIXED_NOW);
    expect(stored?.search.providerWarnings).toEqual([]);
    expect(stored?.search.providersSearched).toEqual(
      expect.arrayContaining(['openalex', 'unpaywall'])
    );

    // Refresh restores the same corpus without requests.
    const callsBeforeRefresh = fetchMock.mock.calls.length;
    expect(searchCalls(fetchMock)).toHaveLength(1);
    view.unmount();

    renderApp(['/research/workspace']);
    expect(
      await screen.findByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Papers to start with' })).toBeInTheDocument();
    expect(fetchMock.mock.calls.length).toBe(callsBeforeRefresh);
    expect(searchCalls(fetchMock)).toHaveLength(1);

    const restored = await getStoredSession(activeId);
    expect(restored?.corpus?.corpusId).toBe(stored?.corpus?.corpusId);
    expect(restored?.updatedAt).toBe(stored?.updatedAt);
  });

  it('shows partial provider failures honestly while preserving collected records', async () => {
    const session = await seedReadySession();
    const partialResponse = makeSearchResponse({
      partial: true,
      warnings: [
        'OpenAlex timed out before completing the request.',
        'Crossref was rate limited (HTTP 429).',
      ],
      providerStatuses: makeProviderStatuses({
        openalex: {
          status: 'timeout',
          resultCount: 0,
          message: 'Request timed out after 12s.',
        },
        crossref: {
          status: 'rate_limited',
          rateLimited: true,
          retryAfterSeconds: 30,
          resultCount: 0,
          message: 'Too many requests (HTTP 429).',
        },
      }),
    });
    const fetchMock = stubApi({
      search: async () => jsonResponse(partialResponse),
    });

    renderApp(['/research/workspace']);
    const run = await screen.findByRole('button', { name: 'Run literature retrieval' });
    expect(searchCalls(fetchMock)).toHaveLength(0);
    await userEvent.click(run);

    await userEvent.click(await screen.findByText(/Search details.*Some sources unavailable/));
    expect(screen.getByText(/academic sources returned a response\. Some others were unavailable\./)).toBeVisible();
    await userEvent.click(screen.getByText(/See more search diagnostics/));
    expect(screen.getByText(/OpenAlex timed out before completing the request/)).toBeVisible();
    expect(screen.getByText(/Crossref was rate limited/)).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    expect(searchCalls(fetchMock)).toHaveLength(1);

    const stored = await getStoredSession(session.id);
    expect(stored?.status).toBe('partial');
    expect(stored?.corpus?.partial).toBe(true);
    expect(stored?.corpus?.warnings).toHaveLength(2);
    const statuses = Object.fromEntries(
      (stored?.corpus?.providerStatuses ?? []).map((status) => [
        status.provider,
        status,
      ])
    );
    expect(statuses.openalex.status).toBe('timeout');
    expect(statuses.crossref.status).toBe('rate_limited');
    expect(statuses.crossref.rateLimited).toBe(true);
    expect(statuses.crossref.retryAfterSeconds).toBe(30);
    expect(stored?.corpus?.totalPapers).toBe(8);
  });

  it('keeps the existing corpus across a failed re-retrieval and adds a new paper after retry', async () => {
    const user = userEvent.setup();
    const original = await seedCompletedSession();
    const papers = makeSamplePapers();
    const retryPaper = { ...papers[6], id: 'newly-retrieved-paper', title: 'New evidence from healthcare in India',
      doi: '10.5555/corpus-retry-fixture', pmid: null, pmcid: null, arxivId: null, openalexId: null,
      semanticScholarId: null, providerRecords: [], relevance: { ...papers[6].relevance, score: 100, topicMatch: true } };
    let attempt = 0;
    const fetchMock = stubApi({
      search: async () => {
        attempt += 1;
        if (attempt === 1) {
          return apiErrorResponse(
            500,
            'internal_error',
            'An unexpected server error occurred. No partial or fabricated data was returned.'
          );
        }
        return jsonResponse(
          makeSearchResponse({
            corpusId: 'corpus_test_retry_0001',
            updatedAt: '2026-02-02T10:00:00.000Z',
            papers: [retryPaper],
          })
        );
      },
    });

    renderApp(['/research/workspace']);

    expect(
      await screen.findByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    expect(searchCalls(fetchMock)).toHaveLength(0);

    await user.click(screen.getByText(/^Search details/, { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Run search again' }));
    const confirmDialog = screen.getByRole('dialog');
    expect(confirmDialog).toHaveTextContent('Run this search again?');
    await user.click(
      within(confirmDialog).getByRole('button', { name: 'Run search again' })
    );

    expect(await screen.findByText('The search failed. Your previous results are still available.')).toBeVisible();
    const details = screen.getByText(/^Search details/, { selector: 'summary' });
    if (!details.parentElement?.hasAttribute('open')) await user.click(details);
    await user.click(screen.getByText(/See more search diagnostics/));
    expect(screen.getByText(/request ID: req-test-error-1/)).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();

    const failedStored = await getStoredSession(original.id);
    expect(failedStored?.status).toBe('failed');
    expect(failedStored?.corpus?.corpusId).toBe(original.corpus?.corpusId);
    expect(failedStored?.corpus?.papers).toHaveLength(8);
    expect(failedStored?.papers).toHaveLength(8);
    expect(failedStored?.corpus?.fullTextRetrieved).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', {
        level: 4,
        name: retryPaper.title,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    const retried = await getStoredSession(original.id);
    expect(retried?.status).toBe('completed');
    expect(retried?.corpus?.corpusId).toBe(original.corpus?.corpusId);
    expect(retried?.corpus?.totalPapers).toBe(9);
    expect(retried?.papers).toHaveLength(9);
    expect(searchCalls(fetchMock)).toHaveLength(2);
  });

  it('cancels an in-flight re-retrieval and keeps the existing corpus unchanged', async () => {
    const user = userEvent.setup();
    const original = await seedCompletedSession();
    const fetchMock = stubApi({
      search: (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init.signal;
          if (signal?.aborted) {
            reject(new DOMException('Aborted', 'AbortError'));
            return;
          }
          signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    });

    renderApp(['/research/workspace']);
    await screen.findByRole('heading', {
      level: 4,
      name: 'Artificial intelligence in healthcare: evidence from India',
    });
    await user.click(screen.getByText(/^Search details/, { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Run search again' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Run search again',
      })
    );

    expect(
      await screen.findByText(/Searching for relevant papers/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Your previous results are still visible/)).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel retrieval' }));

    expect(
      await screen.findByText('The search stopped. Your previous results are still available.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    const stored = await getStoredSession(original.id);
    expect(stored?.status).toBe('cancelled');
    expect(stored?.corpus?.corpusId).toBe(original.corpus?.corpusId);
    expect(stored?.corpus?.papers).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(searchCalls(fetchMock)).toHaveLength(1);
  });

  it('cancelling the first retrieval stores no corpus and does not auto-retry', async () => {
    const user = userEvent.setup();
    const session = await seedReadySession();
    stubApi({
      search: (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    });

    renderApp(['/research/workspace']);
    await user.click(await screen.findByRole('button', { name: 'Run literature retrieval' }));
    expect(
      await screen.findByText(/Searching for relevant papers/)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel retrieval' }));

    expect(
      await screen.findByText(/Literature retrieval was cancelled before completion/)
    ).toBeInTheDocument();
    const stored = await getStoredSession(session.id);
    expect(stored?.status).toBe('cancelled');
    expect(stored?.corpus).toBeNull();
    expect(stored?.papers).toEqual([]);
  });

  it('settles an interrupted retrieval to cancelled on restore without rerunning or dropping the corpus', async () => {
    const session = createSessionFromInput(DEFAULT_INPUT, FIXED_NOW);
    const corpus = makeCorpus();
    session.status = 'retrieving';
    session.statusMessage = 'Retrieving literature…';
    session.analysisStartedAt = FIXED_NOW;
    session.corpus = corpus;
    session.papers = corpus.papers.map((paper) => ({
      id: paper.id,
      title: paper.title,
      authors: paper.authors.map((author) => author.name),
      year: paper.year,
      venue: paper.venue,
      doi: paper.doi,
      abstract: paper.abstract,
      sourceUrl: paper.access.landingPageUrl,
      providers: paper.providers,
      accessLevel: paper.access.accessLevel,
      openAccess: paper.access.verifiedOpenAccess,
    }));
    await putStoredSession(session);
    setActiveSessionId(session.id);
    const fetchMock = vi.fn(async () => {
      throw new Error('Restoring a session must not call the network.');
    });
    vi.stubGlobal('fetch', fetchMock);

    renderApp(['/research/workspace']);

    expect(
      await screen.findByText('The search stopped. Your previous results are still available.')
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText(/^Search details/, { selector: 'summary' }));
    await userEvent.click(screen.getByText(/See more search diagnostics/));
    expect(screen.getByText(/Literature retrieval was interrupted before completion/)).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Artificial intelligence in healthcare: evidence from India',
      })
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await waitFor(async () => {
      const stored = await getStoredSession(session.id);
      expect(stored?.status).toBe('cancelled');
      expect(stored?.corpus?.corpusId).toBe(corpus.corpusId);
    });
  });
});

describe('shared corpus explorer', () => {
  it('supports searching, provider/relevance/access filters, sorting and pagination', async () => {
    const user = userEvent.setup();
    await seedCompletedSession();
    const fetchMock = vi.fn(async () => {
      throw new Error('A stored corpus must not trigger a new search.');
    });
    vi.stubGlobal('fetch', fetchMock);
    const papers = makeSamplePapers();

    renderApp(['/research/workspace']);
    await user.click(await screen.findByText(/^Search details/, { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Explore all retrieved papers' }));
    expect(
      await screen.findByText(
        'Showing 1–5 of 8 matching papers (8 in corpus).'
      )
    ).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })).toHaveLength(5);
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[0].title })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { level: 4, name: papers[5].title })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Next page' }));
    expect(
      screen.getByText('Showing 6–8 of 8 matching papers (8 in corpus).')
    ).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })).toHaveLength(3);
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[5].title })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Next page' })
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Previous page' }));

    const search = screen.getByLabelText('Search corpus');
    await user.type(search, 'tuberculosis');
    expect(
      screen.getByText('Showing 1–1 of 1 matching papers (8 in corpus).')
    ).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[1].title })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Clear search and filters' })
    );
    expect(search).toHaveValue('');
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })).toHaveLength(5);

    await user.selectOptions(screen.getByLabelText('Provider'), 'arxiv');
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })).toHaveLength(1);
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[6].title })
    ).toBeInTheDocument();
    expect(screen.getByText('Preprint')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Clear search and filters' })
    );

    await user.selectOptions(screen.getByLabelText('Relevance'), 'highly_relevant');
    expect(
      screen.getByText('Showing 1–2 of 2 matching papers (8 in corpus).')
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[0].title })
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[4].title })
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Clear search and filters' })
    );

    await user.selectOptions(screen.getByLabelText('Access status'), 'metadata_only');
    expect(
      screen.getByText('Showing 1–2 of 2 matching papers (8 in corpus).')
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[3].title })
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getByRole('heading', { level: 4, name: papers[7].title })
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Clear search and filters' })
    );

    const sort = screen.getByLabelText('Sort by');
    await user.selectOptions(sort, 'year_desc');
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })[0]
    ).toHaveTextContent(papers[4].title);
    await user.selectOptions(sort, 'citations_desc');
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })[0]
    ).toHaveTextContent(papers[2].title);
    await user.selectOptions(sort, 'year_asc');
    expect(
      within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })[0]
    ).toHaveTextContent(papers[7].title);
    await user.click(
      screen.getByRole('button', { name: 'Clear search and filters' })
    );
    expect(within(screen.getByRole('region', { name: 'All retrieved papers' })).getAllByRole('heading', { level: 4 })[0]).toHaveTextContent(
      papers[0].title
    );

    await user.selectOptions(screen.getByLabelText('Per page'), '10');
    expect(
      screen.getByText('Showing 1–8 of 8 matching papers (8 in corpus).')
    ).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Corpus pagination' })).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows paper details with provenance, preserved conflicts and honest access states', async () => {
    const user = userEvent.setup();
    await seedCompletedSession();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('A stored corpus must not trigger a new search.');
      })
    );
    const papers = makeSamplePapers();

    renderApp(['/research/workspace']);
    await user.click(await screen.findByText(/^Search details/, { selector: 'summary' }));
    await user.click(screen.getByRole('button', { name: 'Explore all retrieved papers' }));
    await screen.findByText('Showing 1–5 of 8 matching papers (8 in corpus).');

    await user.click(
      screen.getByRole('button', { name: `View details for ${papers[0].title}` })
    );
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: papers[0].title })
    ).toBeInTheDocument();

    expect(
      within(dialog).getByRole('link', { name: 'Landing page (provider-reported)' })
    ).toHaveAttribute('href', 'https://example.org/landing/ai-india');
    expect(
      within(dialog).getByRole('link', { name: 'PDF link (as reported)' })
    ).toHaveAttribute('href', 'https://example.org/oa/ai-india.pdf');
    expect(
      within(dialog).getByRole('link', { name: 'DOI resolver' })
    ).toHaveAttribute('href', 'https://doi.org/10.1000/aihealth');
    expect(within(dialog).getAllByRole('link', { name: 'Provider record' })).toHaveLength(3);
    expect(
      within(dialog).getByRole('link', { name: 'Landing page (provider-reported)' })
    ).toHaveAttribute('target', '_blank');
    expect(
      within(dialog).getByRole('link', { name: 'Landing page (provider-reported)' })
    ).toHaveAttribute('rel', 'noopener noreferrer');

    expect(within(dialog).getAllByText('Verified open access').length).toBeGreaterThan(0);
    expect(
      within(dialog).getByText('No full-text excerpts available in this view')
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Provider open-access claims/)
    ).toBeInTheDocument();
    expect(
      within(dialog).getAllByText(/Europe PMC isOpenAccess=N/).length
    ).toBeGreaterThan(0);
    expect(
      within(dialog).getAllByText(/OpenAlex open_access\.is_oa=true/).length
    ).toBeGreaterThan(0);

    expect(
      within(dialog).getByText('Metadata conflicts preserved (2)')
    ).toBeInTheDocument();
    expect(
      within(dialog).getAllByText('Journal of AI Medicine (print)').length
    ).toBeGreaterThan(0);
    expect(
      within(dialog).getByRole('heading', { name: 'Provider provenance (3 records)' })
    ).toBeInTheDocument();
    expect(within(dialog).getByText(papers[0].relevance.explanation)).toBeInTheDocument();
    expect(within(dialog).getByText(/Title coverage/)).toBeInTheDocument();
    expect(
      within(dialog).getByText('Retrieval queries that returned this paper')
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Yes — 6 records from 5 providers')
    ).toBeInTheDocument();
    expect(within(dialog).getByText('doi, pmid')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close paper details' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: `View details for ${papers[3].title}` })
    );
    const metadataDialog = await screen.findByRole('dialog');
    expect(
      within(metadataDialog).getByText(
        'No abstract was returned by the retrieved providers. The paper record exists, but an abstract is not available.'
      )
    ).toBeInTheDocument();
    expect(within(metadataDialog).getAllByText('Metadata only').length).toBeGreaterThan(0);
    expect(within(metadataDialog).getByText('Landing page not reported')).toBeInTheDocument();
    expect(within(metadataDialog).getByText('PDF link not reported')).toBeInTheDocument();
    expect(within(metadataDialog).getByText('DOI not reported')).toBeInTheDocument();
    expect(
      within(metadataDialog).queryByRole('link', { name: 'DOI resolver' })
    ).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
