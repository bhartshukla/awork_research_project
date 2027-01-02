import { requestJson } from './literatureApi';
import { readDatasets, readDatasetSearch } from '../session/sessionMigrations';
import type { ResearchSession } from '../session/types';

export async function getFigshareDataset(id: string, signal: AbortSignal) {
  const articleId = /^Figshare:([1-9]\d*)$/.exec(id)?.[1];
  if (!articleId) throw new Error('The Figshare record has no valid article ID.');
  const { body } = await requestJson(`/api/v1/datasets/figshare/${articleId}`, { method: 'GET', signal });
  const [dataset] = readDatasets([body]);
  if (dataset?.id !== id || dataset.repository !== 'Figshare') {
    throw new Error('Figshare returned details for a different dataset.');
  }
  return dataset;
}

export async function searchDatasets(session: ResearchSession, page: number, signal: AbortSignal, gapId?: string, topic = session.input.topic) {
  const gap = session.gaps.find((candidate) => candidate.id === gapId);
  const terms = topic.trim() === session.input.topic.trim() ? [
    ...(session.corpus?.queryPlan.keywords ?? []),
    ...(session.input.objective.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).slice(0, 6),
    ...(gap?.title.toLowerCase().match(/[a-z]{4,}/g) ?? [])
      .filter((term) => !['potential', 'reported', 'limitation', 'future', 'direction'].includes(term)),
  ].slice(0, 20).map((term) => term.slice(0, 60)) : [];
  const { body } = await requestJson('/api/v1/datasets/search', {
    method: 'POST',
    body: { topic: topic.slice(0, 400), page, terms },
    signal,
  });
  const state = readDatasetSearch(body);
  if (!state || typeof body !== 'object' || body === null || !('datasets' in body) || !Array.isArray(body.datasets)) {
    throw new Error('The dataset service returned an unreadable response.');
  }
  return { state: { ...state, topic }, datasets: readDatasets(body.datasets) };
}
