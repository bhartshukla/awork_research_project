import { analyzeCorpus } from '../evidence';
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
  const corpus = response.corpus;
  const partial = response.partial || corpus.partial;
  if (session.corpus?.papers.length && !corpus.papers.length && partial) {
    return {
      ...session,
      status: 'partial',
      updatedAt: now,
      completedAt: now,
      statusMessage: 'The latest search returned no papers and had provider failures. The previous corpus was kept.',
      search: { ...session.search, providerWarnings: corpus.warnings },
    };
  }
  const papers = projectCorpusPapers(corpus);
  const successfulProviders = corpus.providerStatuses.filter(
    (status) =>
      status.resultCount > 0 || status.status === 'ok' || status.status === 'partial'
  );
  const unavailable = !corpus.papers.length
    && !successfulProviders.some(({ role }) => role === 'search');
  const status = unavailable ? 'failed' : partial ? 'partial' : 'completed';
  const statusMessage = unavailable ? 'No academic sources returned results. Check search details and try again.' : partial
    ? `Shared corpus partially retrieved: ${corpus.totalPapers} unique papers preserved from the providers that responded. Review provider status before relying on coverage.`
    : `Shared corpus retrieved: ${corpus.totalPapers} unique papers.`;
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
    papers,
    ...analyzeCorpus(corpus),
    openTexts: undefined,
    comparisons: [],
    selectedPaperIds: undefined,
    savedGapIds: [],
    datasets: session.datasets,
    datasetSearch: session.datasetSearch,
    datasetShortlist: session.datasetShortlist,
    chat: [],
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
