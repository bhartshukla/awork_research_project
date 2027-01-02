import { analyzeCorpusForReview } from '../sourceReview';
import { mergeCorpusPapers } from './corpusMerge';
import { projectCorpusPapers } from './sessionMigrations';
import type {
  LiteratureSearchResponse,
  ResearchSession,
} from './types';

export function markSessionRetrieving(
  session: ResearchSession,
  now: string
): ResearchSession {
  return {
    ...session,
    status: 'retrieving',
    statusMessage:
      'Retrieving literature from configured academic providers and building the shared corpus…',
    updatedAt: now,
    analysisStartedAt: now,
    completedAt: null,
  };
}

export function applyLiteratureResponse(
  session: ResearchSession,
  response: LiteratureSearchResponse,
  now: string
): ResearchSession {
  const incoming = response.corpus;
  const partial = response.partial || incoming.partial;
  const successfulProviders = incoming.providerStatuses.filter(
    (status) =>
      status.resultCount > 0 || status.status === 'ok' || status.status === 'partial'
  );
  const unavailable = !incoming.papers.length
    && !successfulProviders.some(({ role }) => role === 'search');
  const previous = session.corpus;
  const merged = mergeCorpusPapers(previous, incoming);
  const corpus = {
    ...incoming,
    corpusId: previous?.corpusId ?? incoming.corpusId,
    createdAt: previous?.createdAt ?? incoming.createdAt,
    papers: merged,
    totalPapers: merged.length,
    fullTextRetrieved: Boolean(Object.keys(session.openTexts ?? {}).length),
  };
  const status = unavailable ? 'failed' : partial ? 'partial' : 'completed';
  const statusMessage = previous?.papers.length && !incoming.papers.length
    ? 'The latest search returned no new papers. The previous corpus was kept. Review the latest provider outcomes in search details.'
    : unavailable ? 'No academic sources returned results. Check search details and try again.' : partial
    ? `Shared corpus partially retrieved: ${corpus.totalPapers} unique papers preserved from the providers that responded. Review provider status before relying on coverage.`
    : `Shared corpus retrieved: ${corpus.totalPapers} unique papers.`;
  const analysis = analyzeCorpusForReview({ ...session, corpus });
  return {
    ...session,
    status,
    statusMessage,
    updatedAt: now,
    completedAt: now,
    search: {
      query: corpus.queryPlan.originalTopic || session.input.topic,
      filters: {},
      providersSearched: successfulProviders.map((status) => status.provider),
      providerWarnings: corpus.warnings,
      retrievedAt: corpus.updatedAt,
    },
    corpus,
    papers: projectCorpusPapers(corpus),
    ...analysis,
  };
}

export function markSessionFailed(
  session: ResearchSession,
  reason: string,
  now: string
): ResearchSession {
  return {
    ...session,
    status: 'failed',
    statusMessage: `Literature retrieval failed: ${reason}`,
    updatedAt: now,
  };
}

export function markSessionCancelled(
  session: ResearchSession,
  now: string
): ResearchSession {
  return {
    ...session,
    status: 'cancelled',
    statusMessage:
      'Literature retrieval was cancelled before completion. Any existing corpus was kept unchanged.',
    updatedAt: now,
  };
}

export function settleInterruptedRetrieval(
  session: ResearchSession,
  now: string
): { session: ResearchSession; changed: boolean } {
  if (session.status !== 'retrieving') {
    return { session, changed: false };
  }
  return {
    changed: true,
    session: {
      ...session,
      status: 'cancelled',
      statusMessage:
        'Literature retrieval was interrupted before completion. Any existing corpus was kept unchanged. Run retrieval again when you are ready.',
      updatedAt: now,
    },
  };
}
