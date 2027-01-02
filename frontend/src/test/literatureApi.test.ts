import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  fetchProviderStatuses,
  LiteratureApiError,
  requestJson,
  searchLiterature,
} from '../features/research/api/literatureApi';
import {
  apiErrorResponse,
  DEFAULT_INPUT,
  FIXED_NOW,
  jsonResponse,
  makeProviderInfos,
  makeSearchResponse,
} from './fixtures/literature';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('literature API client', () => {
  it('times out even when response headers arrive before a stalled body', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => ({
      json: () => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort',
        () => reject(init.signal?.reason), { once: true })),
    })));

    await expect(requestJson('/api/v1/literature/search', { method: 'POST', timeoutMs: 10 }))
      .rejects.toMatchObject({ code: 'client_timeout' });
  });
  it('posts camelCase input with a request id and parses the normalized response', async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calls.push({ url: String(input), init: init ?? {} });
        return jsonResponse(makeSearchResponse());
      })
    );

    const response = await searchLiterature({
      input: {
        ...DEFAULT_INPUT,
        objective: 'Assess diagnostic accuracy',
        context: 'Primary care',
      },
      sessionId: 'session_abc',
      perProviderLimit: 4,
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('/api/v1/literature/search');
    expect(calls[0].init.method).toBe('POST');
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['X-Request-ID']).toMatch(/^web-/);
    const body = JSON.parse(String(calls[0].init.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      topic: 'Artificial intelligence in healthcare',
      domain: 'India',
      keywords: 'diagnosis',
      objective: 'Assess diagnostic accuracy',
      context: 'Primary care',
      sessionId: 'session_abc',
      perProviderLimit: 4,
    });
    expect(body.providers).toBeUndefined();

    expect(response.requestId).toBe('req-test-fixture-1');
    expect(response.corpus.corpusVersion).toBe('2.0');
    expect(response.corpus.totalPapers).toBe(8);
    expect(response.corpus.fullTextRetrieved).toBe(false);
    expect(response.corpus.papers).toHaveLength(8);
    expect(response.queryPlan.originalTopic).toBe(
      'Artificial intelligence in healthcare'
    );
    expect(response.partial).toBe(false);
  });

  it('maps a typed API error envelope to LiteratureApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        apiErrorResponse(422, 'invalid_request', 'The request could not be validated.', [
          { field: 'body.topic', message: 'Research topic must not be empty.' },
        ])
      )
    );

    await expect(
      searchLiterature({ input: DEFAULT_INPUT })
    ).rejects.toMatchObject({
      name: 'LiteratureApiError',
      code: 'invalid_request',
      status: 422,
      requestId: 'req-test-error-1',
      details: [
        { field: 'body.topic', message: 'Research topic must not be empty.' },
      ],
    });
  });

  it('maps network failures and invalid payloads to safe typed errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );
    await expect(searchLiterature({ input: DEFAULT_INPUT })).rejects.toMatchObject({
      code: 'network_unavailable',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ requestId: 'req-x', corpus: { nonsense: true } }))
    );
    await expect(searchLiterature({ input: DEFAULT_INPUT })).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('propagates caller cancellation as an AbortError without wrapping it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        return jsonResponse(makeSearchResponse());
      })
    );
    const controller = new AbortController();
    controller.abort();
    const error = await searchLiterature({
      input: DEFAULT_INPUT,
      signal: controller.signal,
    }).catch((caught: unknown) => caught);
    expect(error).not.toBeInstanceOf(LiteratureApiError);
    expect((error as Error).name).toBe('AbortError');
  });

  it('fetches and normalizes provider configuration status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          requestId: 'req-status',
          corpusVersion: '2.0',
          providers: makeProviderInfos(),
          generatedAt: FIXED_NOW,
        })
      )
    );
    const providers = await fetchProviderStatuses();
    expect(providers).toHaveLength(7);
    expect(providers.map((provider) => provider.id)).toEqual([
      'openalex',
      'crossref',
      'semantic_scholar',
      'arxiv',
      'pubmed',
      'europe_pmc',
      'unpaywall',
    ]);
    expect(providers[6].role).toBe('doi_enrichment');
    expect(providers[0].configured).toBe(true);
    expect(providers[0].health).toBe('unknown');
  });

  it('surfaces an error when provider status cannot be read', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        apiErrorResponse(503, 'service_unavailable', 'Provider status unavailable.')
      )
    );
    await expect(fetchProviderStatuses()).rejects.toMatchObject({
      code: 'service_unavailable',
      status: 503,
    });
  });
});
