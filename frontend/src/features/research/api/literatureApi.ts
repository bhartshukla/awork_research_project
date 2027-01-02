import {
  readCorpus,
  readProviderInfo,
} from '../session/sessionMigrations';
import type {
  LiteratureSearchResponse,
  ProviderInfo,
  ResearchInput,
} from '../session/types';

const DEFAULT_TIMEOUT_MS = 65_000;
const STATUS_TIMEOUT_MS = 15_000;

const configuredBase = (
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env as Record<string, string | undefined>).VITE_API_BASE_URL ??
  ''
)
  .trim()
  .replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${configuredBase}${path}`;
}

export class LiteratureApiError extends Error {
  readonly code: string;
  readonly status: number | null;
  readonly requestId: string | null;
  readonly details: Array<{ field?: string; message?: string }> | null;

  constructor(options: {
    message: string;
    code: string;
    status?: number | null;
    requestId?: string | null;
    details?: Array<{ field?: string; message?: string }> | null;
  }) {
    super(options.message);
    this.name = 'LiteratureApiError';
    this.code = options.code;
    this.status = options.status ?? null;
    this.requestId = options.requestId ?? null;
    this.details = options.details ?? null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

function makeClientRequestId(): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : Math.random().toString(36).slice(2, 12);
  return `web-${Date.now().toString(36)}-${random}`;
}

interface RequestOptions {
  method: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function requestJson(
  path: string,
  options: RequestOptions
): Promise<{ body: unknown; requestId: string }> {
  const controller = new AbortController();
  let timedOut = false;
  const external = options.signal;
  const onAbort = () => controller.abort();
  if (external) {
    if (external.aborted) controller.abort();
    else external.addEventListener('abort', onAbort, { once: true });
  }
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const clientRequestId = makeClientRequestId();
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(apiUrl(path), {
      method: options.method,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'X-Request-ID': clientRequestId,
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
    try {
      body = await response.json();
      if (controller.signal.aborted) throw new DOMException('The request was cancelled.', 'AbortError');
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) throw error;
      body = null;
    }
  } catch (error) {
    if (timedOut) {
      throw new LiteratureApiError({
        code: 'client_timeout',
        message:
          'AWORK.RE did not respond in time. Try again when the service is responsive.',
        requestId: clientRequestId,
      });
    }
    if ((external && external.aborted) || (isAbortError(error) && !timedOut)) {
      const abortError = new DOMException('The request was cancelled.', 'AbortError');
      throw abortError;
    }
    throw new LiteratureApiError({
      code: 'network_unavailable',
      message:
        'Could not reach the AWORK.RE API. Check that the backend service is running and reachable, then try again.',
      requestId: clientRequestId,
    });
  } finally {
    clearTimeout(timer);
    if (external) external.removeEventListener('abort', onAbort);
  }

  const headerRequestId = response.headers.get('x-request-id');
  if (!response.ok) {
    const errorRecord =
      isRecord(body) && isRecord(body.error) ? body.error : null;
    const code =
      errorRecord && typeof errorRecord.code === 'string'
        ? errorRecord.code
        : `http_${response.status}`;
    const message =
      errorRecord && typeof errorRecord.message === 'string'
        ? errorRecord.message
        : 'The AWORK.RE API returned an error response.';
    const requestId =
      errorRecord && typeof errorRecord.requestId === 'string'
        ? errorRecord.requestId
        : headerRequestId ?? clientRequestId;
    const details =
      errorRecord && Array.isArray(errorRecord.details)
        ? errorRecord.details.filter(isRecord).map((item) => ({
            field: typeof item.field === 'string' ? item.field : undefined,
            message: typeof item.message === 'string' ? item.message : undefined,
          }))
        : null;
    throw new LiteratureApiError({
      code,
      message,
      status: response.status,
      requestId,
      details,
    });
  }

  const requestId =
    isRecord(body) && typeof body.requestId === 'string'
      ? body.requestId
      : headerRequestId ?? clientRequestId;
  return { body, requestId };
}

export interface LiteratureSearchParams {
  input: ResearchInput;
  sessionId?: string;
  perProviderLimit?: number;
  evidenceFocus?: 'gaps';
  evidenceTerms?: string;
  providers?: string[];
  signal?: AbortSignal;
}

export async function searchLiterature(
  params: LiteratureSearchParams
): Promise<LiteratureSearchResponse> {
  const payload: Record<string, unknown> = {
    topic: params.input.topic,
    domain: params.input.domain || undefined,
    objective: params.input.objective || undefined,
    keywords: params.input.keywords || undefined,
    context: params.input.context || undefined,
    sessionId: params.sessionId || undefined,
    perProviderLimit: params.perProviderLimit,
    evidenceFocus: params.evidenceFocus,
    evidenceTerms: params.evidenceTerms,
    providers: params.providers,
  };
  const { body, requestId } = await requestJson('/api/v1/literature/search', {
    method: 'POST',
    body: payload,
    signal: params.signal,
  });
  const raw = isRecord(body) ? body : {};
  const corpusSource = isRecord(raw.corpus) ? raw.corpus : raw;
  const corpus = readCorpus(corpusSource, params.input);
  if (!corpus) {
    throw new LiteratureApiError({
      code: 'invalid_response',
      message:
        'The AWORK.RE API returned an unexpected response that did not contain a valid corpus.',
      requestId,
    });
  }
  return {
    requestId:
      typeof raw.requestId === 'string' ? raw.requestId : requestId,
    corpus,
    providerStatuses: corpus.providerStatuses,
    queryPlan: corpus.queryPlan,
    partial: corpus.partial,
    warnings: corpus.warnings,
    generatedAt:
      typeof raw.generatedAt === 'string'
        ? raw.generatedAt
        : corpus.updatedAt,
  };
}

export async function fetchProviderStatuses(
  signal?: AbortSignal
): Promise<ProviderInfo[]> {
  const { body } = await requestJson('/api/v1/providers/status', {
    method: 'GET',
    signal,
    timeoutMs: STATUS_TIMEOUT_MS,
  });
  if (!isRecord(body) || !Array.isArray(body.providers)) {
    throw new LiteratureApiError({
      code: 'invalid_response',
      message: 'The provider status response could not be read.',
    });
  }
  return body.providers.flatMap((item) => {
    const info = readProviderInfo(item);
    return info ? [info] : [];
  });
}

export { isAbortError };
