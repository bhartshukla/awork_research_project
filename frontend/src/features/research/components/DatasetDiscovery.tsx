import { useEffect, useRef, useState } from 'react';

import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { searchDatasets } from '../api/datasetApi';
import type { DatasetRecord, ResearchSession } from '../session/types';
import { shortExtract, SourceLink } from './CoreAnalysis';
import type { AnalysisUpdate } from './analysisHelpers';

function DatasetCard({ dataset, saved, onSave }: { dataset: DatasetRecord; saved: boolean; onSave: () => void }) {
  return <article className="result-row">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="break-words"><SourceLink url={dataset.sourceUrl}>{dataset.name}</SourceLink>{!dataset.sourceUrl && dataset.name}</h3>
        <p className="result-meta">{[dataset.repository, dataset.publisher, dataset.publishedAt?.slice(0, 4), dataset.license || 'License unreported'].filter(Boolean).join(' · ')}</p>
      </div>
      <button type="button" className="see-more-link" aria-pressed={saved} onClick={onSave}>
        <Icon name={saved ? 'bookmark-fill' : 'bookmark-line'} /> {saved ? 'Saved' : 'Shortlist'}
      </button>
    </div>
    {dataset.description && <p className="text-sm leading-6 text-muted">{shortExtract(dataset.description)}</p>}
    <details className="see-more">
      <summary>See more <Icon name="arrow-down-s-line" /></summary>
      <div className="mt-2 space-y-3 text-sm leading-6">
      {dataset.description && <p>{dataset.description}</p>}
      <dl className="grid gap-2 sm:grid-cols-2">
        {[
          ['Creators', dataset.creators?.join(', ')],
          ['Published', dataset.publishedAt],
          ['Last updated', dataset.updatedAt],
          ['Subjects', dataset.subjects?.join(', ')],
          ['Formats', dataset.formats?.join(', ')],
          ['Size', dataset.sizeBytes == null ? null : `${dataset.sizeBytes.toLocaleString()} bytes`],
          ['Access conditions', dataset.restrictions],
          ['License', dataset.license],
          ['DOI', dataset.doi],
          ['Citation', dataset.citation],
          ['Variables and features', dataset.documentedFields?.variables],
          ['Population', dataset.documentedFields?.population],
          ['Geographical coverage', dataset.documentedFields?.geography],
          ['Collection period', dataset.documentedFields?.collection_period],
          ['Quality control', dataset.documentedFields?.quality],
          ['Missingness', dataset.documentedFields?.missingness],
          ['Documented bias', dataset.documentedFields?.bias],
        ].filter(([, value]) => value != null && value !== '').map(([key, value]) =>
          <div key={key} className="min-w-0 break-words"><dt className="font-medium">{key}</dt><dd className="text-muted">{value}</dd></div>)}
      </dl>
      {Boolean(dataset.matchedTerms?.length) && <p><strong>Topic terms found</strong> {dataset.matchedTerms?.join(', ')}.</p>}
      {Boolean(dataset.missingTopicTerms?.length) && <p><strong>Terms to check in the full record</strong> {dataset.missingTopicTerms?.join(', ')}.</p>}
      <SourceLink url={dataset.sourceUrl}>Official dataset and documentation <Icon name="external-link-line" /></SourceLink>
      </div>
    </details>
  </article>;
}

export function DatasetDiscovery({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [gapId, setGapId] = useState(session.datasetSearch?.gapId ?? '');
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [includeBroader, setIncludeBroader] = useState(false);
  const [limit, setLimit] = useState(8);
  const active = useRef<AbortController | null>(null);
  const lastPage = useRef(1);
  const corpus = session.corpus;
  useEffect(() => () => active.current?.abort(), [session.id, corpus?.corpusId]);

  async function search(page: number) {
    if (!corpus || busy) return;
    lastPage.current = page;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    try {
      const results = await searchDatasets(session, page, controller.signal, gapId || undefined);
      if (controller.signal.aborted) return;
      const succeeded = results.state.statuses.some((status) => status.status === 'ok');
      if (!succeeded) {
        setError('The repositories did not complete this search. Any earlier dataset results are still available.');
      }
      await update((current) => {
        if (!succeeded && page > 1) return {};
        const citedIds = new Set([...current.chat.flatMap(({ sourceIds }) => sourceIds), ...(current.datasetShortlist ?? [])]);
        const prior = new Map(current.datasets.map((dataset) => [dataset.doi ?? dataset.id, dataset]));
        const retained = page > 1 || results.state.statuses.some((status) => status.status !== 'ok')
          ? current.datasets : current.datasets.filter(({ id }) => citedIds.has(id));
        const merged = new Map(retained.map((dataset) => [dataset.doi ?? dataset.id, dataset]));
        for (const dataset of results.datasets) {
          const key = dataset.doi ?? dataset.id;
          const existing = prior.get(key);
          merged.set(key, existing && citedIds.has(existing.id) ? { ...existing, matchedTerms: dataset.matchedTerms, topicMatch: dataset.topicMatch } : dataset);
        }
        return {
          datasets: [...merged.values()].sort((a, b) => Number(b.topicMatch === true) - Number(a.topicMatch === true) ||
            (b.matchedTerms?.length ?? 0) - (a.matchedTerms?.length ?? 0)),
          datasetSearch: { ...results.state, gapId: gapId || undefined },
        };
      });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Dataset search failed.');
    } finally {
      if (active.current === controller) {
        active.current = null;
        setBusy(false);
      }
    }
  }

  const state = session.datasetSearch;
  const datasets = session.datasets.filter((dataset) =>
    shortlistOnly ? session.datasetShortlist?.includes(dataset.id) : includeBroader || dataset.topicMatch !== false);
  const reviewedCount = session.datasets.filter((dataset) => dataset.topicMatch === false).length;
  return <div className="space-y-3">
    <p className="text-sm leading-6 text-muted">Search for datasets related to your topic. Open the source to check licensing and what the data covers.</p>
    {corpus && <div className="flex flex-wrap items-end gap-3">
      {session.gaps.some(({ status }) => status !== 'rejected') && <label className="text-sm">Gap to investigate
        <select className="field-input mt-1 max-w-72" value={gapId} disabled={busy} onChange={(event) => setGapId(event.target.value)}>
          <option value="">Use topic terms</option>
          {session.gaps.filter(({ status }) => status !== 'rejected').map((gap) => <option value={gap.id} key={gap.id}>{gap.title}</option>)}
        </select>
      </label>}
      <button className="btn-primary gap-2" type="button" aria-busy={busy} onClick={() => { setLimit(8); void search(1); }} disabled={busy || session.status === 'retrieving'}>
        <Icon name={busy ? 'loader-4-line' : 'search-line'} /> {busy ? 'Searching repositories…' : 'Search datasets'}
      </button>
      {busy && <button className="btn-secondary" type="button" onClick={() => active.current?.abort()}>Cancel</button>}
    </div>}
    {error && <RetryNotice message={error} onRetry={() => void search(lastPage.current)} disabled={busy || session.status === 'retrieving'} />}
    {!corpus && <p className="text-sm text-muted">Run literature retrieval to begin dataset discovery for this session.</p>}
    {state && <details className="see-more text-sm">
      <summary>See more about this search <Icon name="arrow-down-s-line" /></summary>
      <ul className="mt-2 space-y-1 text-muted">{state.statuses.map((status) => <li key={status.repository}>
        {status.repository} · {status.status.replace('_', ' ')} · {status.count} records · {status.message}
      </li>)}</ul>
      <p className="mt-2 text-xs text-muted">Retrieved {new Date(state.retrievedAt).toLocaleString()}. Later pages reflect sources that still have records.</p>
    </details>}
    {session.datasets.length > 0 && <label className="block text-sm">
      <input type="checkbox" checked={shortlistOnly} onChange={(event) => setShortlistOnly(event.target.checked)} /> Show only shortlisted datasets
    </label>}
    {reviewedCount > 0 && !shortlistOnly && <label className="block text-sm">
      <input type="checkbox" checked={includeBroader} onChange={(event) => { setIncludeBroader(event.target.checked); setLimit(8); }} /> Include broader results ({reviewedCount})
    </label>}
    {state && !datasets.length && <p className="app-empty">{shortlistOnly ? 'Nothing is shortlisted yet.' : 'No close dataset matches were found on the pages searched.'}</p>}
    <VirtualList items={datasets.slice(0, limit)} itemKey={(dataset) => dataset.id} estimate={170} label="Dataset results">
    {(dataset) => <DatasetCard dataset={dataset}
      saved={session.datasetShortlist?.includes(dataset.id) ?? false}
      onSave={() => void update((current) => {
        const ids = current.datasetShortlist ?? [];
        return { datasetShortlist: ids.includes(dataset.id) ? ids.filter((id) => id !== dataset.id) : [...ids, dataset.id] };
      })} />}
    </VirtualList>
    {datasets.length > limit && <button className="btn-secondary" type="button" onClick={() => setLimit(limit + 8)}>See more datasets</button>}
    {datasets.length <= limit && state && state.page < 5 && state.statuses.some(({ hasMore }) => hasMore) && (state.gapId ?? '') === gapId &&
      <button className="btn-secondary" type="button" disabled={busy || session.status === 'retrieving'}
        onClick={() => void search(state.page + 1)}>Load more datasets</button>}
  </div>;
}
