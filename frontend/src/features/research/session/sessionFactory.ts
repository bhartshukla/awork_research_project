import {
  SESSION_SCHEMA_VERSION,
  type ResearchInput,
  type ResearchSession,
  type SessionHistorySummary,
} from './types';

const EMPTY_INPUT: ResearchInput = {
  topic: '',
  domain: '',
  objective: '',
  keywords: '',
  context: '',
};

export function createLocalId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`;
}

export function normalizeResearchInput(
  input: Partial<ResearchInput> | ResearchInput
): ResearchInput {
  return {
    topic: (input.topic ?? '').trim(),
    domain: (input.domain ?? '').trim(),
    objective: (input.objective ?? '').trim(),
    keywords: (input.keywords ?? '').trim(),
    context: (input.context ?? '').trim(),
  };
}

export function createDraftSession(
  now: string = new Date().toISOString()
): ResearchSession {
  return {
    schemaVersion: SESSION_SCHEMA_VERSION,
    id: createLocalId('session'),
    status: 'draft',
    statusMessage: 'Enter a research topic to begin.',
    input: { ...EMPTY_INPUT },
    createdAt: now,
    updatedAt: now,
    analysisStartedAt: null,
    completedAt: null,
    search: {
      query: '',
      filters: {},
      providersSearched: [],
      providerWarnings: [],
      retrievedAt: null,
    },
    corpus: null,
    papers: [],
    evidence: [],
    paperIntelligence: [],
    gaps: [],
    comparisons: [],
    datasets: [],
    chat: [],
    notes: '',
  };
}

export function applyInputToDraft(
  session: ResearchSession,
  input: Partial<ResearchInput> | ResearchInput,
  now: string = new Date().toISOString()
): ResearchSession {
  const normalized = normalizeResearchInput(input);
  return {
    ...session,
    status: 'ready_for_retrieval',
    statusMessage:
      'Research session saved locally. Run retrieval to build the shared research corpus.',
    input: normalized,
    updatedAt: now,
    analysisStartedAt: null,
    completedAt: null,
  };
}

export function createSessionFromInput(
  input: Partial<ResearchInput> | ResearchInput,
  now: string = new Date().toISOString()
): ResearchSession {
  const draft = createDraftSession(now);
  return applyInputToDraft(draft, input, now);
}

export function hasResearchWork(session: ResearchSession | null): boolean {
  if (!session) return false;
  return (
    session.status !== 'draft' ||
    session.input.topic.trim().length > 0 ||
    session.papers.length > 0 ||
    session.evidence.length > 0 ||
    session.gaps.length > 0 ||
    session.chat.length > 0
  );
}

export function isHistoryEligible(session: ResearchSession): boolean {
  return session.status !== 'draft' && session.input.topic.trim().length > 0;
}

export function summarizeSession(session: ResearchSession): SessionHistorySummary {
  return {
    id: session.id,
    topic: session.input.topic,
    status: session.status,
    updatedAt: session.updatedAt,
    papersCount: session.corpus?.totalPapers ?? session.papers.length,
    gapsCount: session.gaps.length,
  };
}
