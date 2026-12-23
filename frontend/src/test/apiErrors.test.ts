import { describe, expect, it } from 'vitest';
import { extractApiError, isApiNotFound } from '../services/api';

function fakeAxiosError(options: { status?: number; data?: unknown } = {}) {
  return {
    isAxiosError: true,
    message: 'Request failed with status code',
    response:
      options.status !== undefined
        ? { status: options.status, data: options.data }
        : undefined,
  };
}

describe('api error helpers', () => {
  it('extracts backend error messages and validation detail arrays', () => {
    expect(
      extractApiError(
        fakeAxiosError({ status: 400, data: { error: { message: 'Unknown academic provider' } } })
      )
    ).toBe('Unknown academic provider');
    expect(
      extractApiError(fakeAxiosError({ status: 422, data: { detail: 'Bad input' } }))
    ).toBe('Bad input');
    expect(
      extractApiError(
        fakeAxiosError({
          status: 422,
          data: { detail: [{ msg: 'topic too short' }, { msg: 'year invalid' }] },
        })
      )
    ).toBe('topic too short; year invalid');
  });

  it('reports friendly network and rate-limit messages without leaking internals', () => {
    expect(extractApiError(fakeAxiosError())).toBe(
      'Unable to reach the research service. Check your connection and try again.'
    );
    expect(extractApiError(fakeAxiosError({ status: 429, data: {} }))).toBe(
      'Too many requests right now. Please wait briefly and try again.'
    );
    expect(extractApiError(new Error('safe message'))).toBe('safe message');
    expect(extractApiError(null, 'fallback')).toBe('fallback');
  });

  it('detects expired or missing public sessions', () => {
    expect(isApiNotFound(fakeAxiosError({ status: 404 }))).toBe(true);
    expect(isApiNotFound(fakeAxiosError({ status: 400 }))).toBe(false);
    expect(isApiNotFound(new Error('nope'))).toBe(false);
  });
});
