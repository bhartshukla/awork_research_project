import type { searchDatasets } from './api/datasetApi';
import type { ResearchSession } from './session/types';

export function datasetProviderResponded({ status }: { status: string }) {
  return status === 'ok' || status === 'partial';
}

export function currentDatasets(session: ResearchSession) {
  const resultIds = session.datasetSearch?.resultIds;
  const ids = resultIds ? new Set(resultIds) : null;
  const unique = new Map<string, ResearchSession['datasets'][number]>();
  for (const dataset of session.datasets) {
    if (ids && !ids.has(dataset.id)) continue;
    const key = dataset.versionFamily ?? dataset.doi ?? dataset.id;
    if (!unique.has(key)) unique.set(key, dataset);
  }
  return [...unique.values()];
}

export function mergeDatasetResults(session: ResearchSession, results: Awaited<ReturnType<typeof searchDatasets>>, gapId?: string) {
  const { state, datasets } = results;
  const retainedIds = new Set([...(session.datasetShortlist ?? []), ...session.chat.flatMap(({ sourceIds }) => sourceIds)]);
  const previous = new Map(session.datasets.map((dataset) => [dataset.doi ?? dataset.id, dataset]));
  const matchingPage = state.page > 1 && state.topic?.trim() === (session.datasetSearch?.topic ?? session.input.topic).trim()
    && gapId === session.datasetSearch?.gapId;
  const resultIds = new Set(matchingPage ? currentDatasets(session).map(({ id }) => id) : []);
  const merged = new Map([...previous].filter(([, { id }]) => retainedIds.has(id) || resultIds.has(id)));
  for (const dataset of datasets) {
    const key = dataset.doi ?? dataset.id;
    const prior = previous.get(key);
    const id = prior?.id ?? dataset.id;
    merged.set(key, { ...dataset, id });
    resultIds.add(id);
  }
  return {
    datasets: [...merged.values()].sort((a, b) => Number(b.topicMatch === true) - Number(a.topicMatch === true)
      || (b.matchedTerms?.length ?? 0) - (a.matchedTerms?.length ?? 0)),
    datasetSearch: { ...state, gapId, resultIds: [...resultIds] },
  };
}
