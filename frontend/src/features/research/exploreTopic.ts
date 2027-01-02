import { searchDatasets } from './api/datasetApi';
import { searchLiterature } from './api/literatureApi';
import { datasetProviderResponded, mergeDatasetResults } from './datasetResults';
import { applyLiteratureResponse } from './session/corpusSession';
import { createSessionFromInput } from './session/sessionFactory';
import type { ResearchSession } from './session/types';
import { mergeStudyQuestions, retrieveReviewSources, reviewStudyQuestions } from './sourceReview';

export const explorationOptions = [
  { id: 'papers', label: 'Papers' },
  { id: 'gaps', label: 'Research gaps' },
  { id: 'datasets', label: 'Datasets' },
] as const;

export type ExplorationView = (typeof explorationOptions)[number]['id'];

export interface ExplorationResult {
  session: ResearchSession;
  warnings: Partial<Record<ExplorationView, string>>;
  completed: ExplorationView[];
}

export async function exploreTopic(rawTopic: string, views: ExplorationView[], signal: AbortSignal, previous?: ResearchSession,
  onProgress?: (result: ExplorationResult) => void): Promise<ExplorationResult> {
  const topic = rawTopic;
  if (topic.trim().length < 2 || topic.length > 300 || !views.length) throw new Error('Enter a topic and choose what to find.');
  const draft = previous?.input.topic === topic ? previous : createSessionFromInput({ topic });
  const warnings: Partial<Record<ExplorationView, string>> = {};
  const completed = new Set<ExplorationView>();
  let literatureSession = draft;
  let datasetChanges: Partial<ResearchSession> = {};
  function snapshot(): ExplorationResult {
    const now = new Date().toISOString();
    return {
      session: {
        ...literatureSession, ...datasetChanges,
        ...(literatureSession.status === 'draft' && datasetChanges.datasetSearch
          ? { status: 'completed', completedAt: now, updatedAt: now, statusMessage: 'Dataset search completed.' }
          : {}),
      },
      warnings: { ...warnings },
      completed: [...completed],
    };
  }
  function publish(...finished: ExplorationView[]) {
    if (signal.aborted) return;
    finished.forEach((view) => completed.add(view));
    if (finished.length) onProgress?.(snapshot());
  }
  const literature = async () => {
    const gaps = views.includes('gaps');
    if (!gaps && !views.includes('papers')) return draft;
    try {
      const response = await searchLiterature({ input: draft.input, sessionId: draft.id, signal,
        evidenceFocus: gaps ? 'gaps' : undefined });
      const session = { ...applyLiteratureResponse(draft, response, new Date().toISOString()), chat: draft.chat };
      if (!session.search.providersSearched.length) throw new Error('Academic providers did not complete the search.');
      literatureSession = session;
      if (views.includes('papers')) publish('papers');
      if (!gaps) return session;
      try {
        const review = await retrieveReviewSources(session, signal, 'gaps', response);
        const reviewed = { ...session, ...review.apply(session) };
        literatureSession = reviewed;
        publish('gaps');
        const questions = await reviewStudyQuestions(reviewed, signal);
        return { ...reviewed, gaps: mergeStudyQuestions(reviewed, questions) };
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
      if (!result.state.statuses.some(datasetProviderResponded)) {
        throw new Error('Dataset repositories did not complete this search.');
      }
      return mergeDatasetResults(draft, result);
    } catch (error) {
      signal.throwIfAborted();
      warnings.datasets = error instanceof Error ? error.message : 'Could not search dataset repositories.';
      return {};
    }
  };
  await Promise.all([
    literature().then((session) => {
      literatureSession = session;
      const remaining = views.filter((view) => view !== 'datasets' && !completed.has(view));
      if (remaining.length) publish(...remaining);
      else if (completed.has('gaps') && !signal.aborted) onProgress?.(snapshot());
    }),
    datasets().then((changes) => {
      datasetChanges = changes;
      if (views.includes('datasets')) publish('datasets');
    }),
  ]);
  signal.throwIfAborted();
  return snapshot();
}
