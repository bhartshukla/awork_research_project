import { searchDatasets } from './api/datasetApi';
import { searchLiterature } from './api/literatureApi';
import { mergeDatasetResults } from './datasetResults';
import { applyLiteratureResponse } from './session/corpusSession';
import { createSessionFromInput } from './session/sessionFactory';
import type { ResearchSession } from './session/types';
import { retrieveReviewSources } from './sourceReview';

export const explorationOptions = [
  { id: 'papers', label: 'Papers' },
  { id: 'gaps', label: 'Research gaps' },
  { id: 'datasets', label: 'Datasets' },
] as const;

export type ExplorationView = (typeof explorationOptions)[number]['id'];

export async function exploreTopic(rawTopic: string, views: ExplorationView[], signal: AbortSignal, previous?: ResearchSession) {
  const topic = rawTopic.trim();
  if (topic.length < 2 || topic.length > 300 || !views.length) throw new Error('Enter a topic and choose what to find.');
  const draft = previous?.input.topic === topic ? previous : createSessionFromInput({ topic });
  const warnings: Partial<Record<ExplorationView, string>> = {};
  const literature = async () => {
    const gaps = views.includes('gaps');
    if (!gaps && !views.includes('papers')) return draft;
    try {
      const response = await searchLiterature({ input: draft.input, sessionId: draft.id, signal,
        evidenceFocus: gaps ? 'gaps' : undefined });
      const session = { ...applyLiteratureResponse(draft, response, new Date().toISOString()), chat: draft.chat };
      if (!session.search.providersSearched.length) throw new Error('Academic providers did not complete the search.');
      if (!gaps) return session;
      try {
        const review = await retrieveReviewSources(session, signal, 'gaps', response);
        return { ...session, ...review.apply(session) };
      } catch {
        signal.throwIfAborted();
        warnings.gaps = 'The full source review could not finish. You can retry while keeping the retrieved papers.';
        return session;
      }
    } catch (error) {
      signal.throwIfAborted();
      const message = error instanceof Error ? error.message : 'Could not search academic providers.';
      if (gaps) warnings.gaps = message;
      if (views.includes('papers')) warnings.papers = message;
      return draft;
    }
  };
  const datasets = async () => {
    if (!views.includes('datasets')) return {};
    try {
      const result = await searchDatasets(draft, 1, signal);
      if (!result.state.statuses.some(({ status }) => status === 'ok')) {
        throw new Error('Dataset repositories did not complete this search.');
      }
      return mergeDatasetResults(draft, result);
    } catch (error) {
      signal.throwIfAborted();
      warnings.datasets = error instanceof Error ? error.message : 'Could not search dataset repositories.';
      return {};
    }
  };
  const [session, datasetChanges] = await Promise.all([literature(), datasets()]);
  signal.throwIfAborted();
  const now = new Date().toISOString();
  return {
    session: {
      ...session, ...datasetChanges,
      ...(session.status === 'draft' && 'datasetSearch' in datasetChanges
        ? { status: 'completed' as const, completedAt: now, updatedAt: now, statusMessage: 'Dataset search completed.' }
        : {}),
    },
    warnings,
  };
}
