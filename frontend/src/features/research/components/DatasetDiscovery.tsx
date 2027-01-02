import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { Icon } from '../../../components/ui/Icon';
import { VirtualList } from '../../../components/ui/VirtualList';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { currentDatasets, datasetProviderResponded, mergeDatasetResults } from '../datasetResults';
import { getFigshareDataset, searchDatasets } from '../api/datasetApi';
import type { DatasetRecord, DatasetSearchState, ResearchSession } from '../session/types';
import { shortExtract, SourceLink } from './CoreAnalysis';
import { externalUrl, type AnalysisUpdate } from './analysisHelpers';

const accessLabels = {
  open: 'Repository reports open access',
  registration_required: 'Registration required',
  restricted: 'Restricted access',
  embargoed: 'Embargoed',
  unknown: 'Access unconfirmed',
};


function DatasetCard({ dataset: summary, saved, onSave }: { dataset: DatasetRecord; saved: boolean; onSave: () => void }) {
  const [details, setDetails] = useState<DatasetRecord>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function loadDetails() {
    if (summary.repository !== 'Figshare' || details || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError('');
    try {
      const result = await getFigshareDataset(summary.id, controller.signal);
      if (!controller.signal.aborted) setDetails(result);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Dataset details are unavailable.');
    } finally {
      if (active.current === controller) {
        active.current = null;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
  }

  const dataset = details ? {
    ...details,
    matchedTerms: summary.matchedTerms,
    missingTopicTerms: summary.missingTopicTerms,
    documentedTopicTerms: summary.documentedTopicTerms,
  } : summary;
  return <article className="result-row">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h3 className="break-words">{externalUrl(dataset.sourceUrl) ? <SourceLink url={dataset.sourceUrl}>{dataset.name}</SourceLink> : dataset.name}</h3>
        <p className="result-meta">{[dataset.repository, dataset.publisher, dataset.publishedAt?.slice(0, 4), accessLabels[dataset.accessStatus ?? 'unknown']].filter(Boolean).join(' · ')}</p>
      </div>
      <button type="button" className="see-more-link" aria-pressed={saved} onClick={onSave}>
        <Icon name={saved ? 'bookmark-fill' : 'bookmark-line'} /> {saved ? 'Saved' : 'Shortlist'}
      </button>
    </div>
    {dataset.description && <p className="text-sm leading-6 text-muted">{shortExtract(dataset.description)}</p>}
    <details className="see-more" onToggle={(event) => {
      if (event.currentTarget.open && !error) void loadDetails();
    }}>
      <summary>See more <Icon name="arrow-down-s-line" /></summary>
      <div className="mt-2 space-y-3 text-sm leading-6">
      {loading && <p role="status">Loading Figshare details…</p>}
      {error && <RetryNotice message={error} onRetry={() => void loadDetails()} disabled={loading} />}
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
          ['Sample size', dataset.documentedFields?.sample_size],
          ['Data type', dataset.documentedFields?.data_type],
          ['Geographical coverage', dataset.documentedFields?.geography],
          ['Collection period', dataset.documentedFields?.collection_period],
          ['Quality control', dataset.documentedFields?.quality],
          ['Missingness', dataset.documentedFields?.missingness],
          ['Documented bias', dataset.documentedFields?.bias],
        ].filter(([, value]) => value != null && value !== '').map(([key, value]) =>
          <div key={key} className="min-w-0 break-words"><dt className="font-medium">{key}</dt><dd className="text-muted">{value}</dd></div>)}
      </dl>
      {Boolean(dataset.matchedTerms?.length) && <p><strong>Topic terms found</strong> {dataset.matchedTerms?.join(', ')}.</p>}
      {dataset.documentedTopicTerms?.length ? <p><strong>Documented in the catalog description</strong> {dataset.documentedTopicTerms.join(', ')}.</p>
        : <p className="text-muted">Check the original documentation for variables, sampling and coverage.</p>}
      {Boolean(dataset.missingTopicTerms?.length) && <p><strong>Terms to check in the full record</strong> {dataset.missingTopicTerms?.join(', ')}.</p>}
      <SourceLink url={dataset.sourceUrl}>Official dataset and documentation <Icon name="external-link-line" /></SourceLink>
      {dataset.accessStatus === 'open' && dataset.downloadUrls?.filter((url) => externalUrl(url)).map((url, index) =>
        <p key={url}><SourceLink url={url}>Repository file {index + 1} <Icon name="download-line" /></SourceLink></p>)}
      </div>
    </details>
  </article>;
}

export function DatasetDiscovery({ session, update }: { session: ResearchSession; update: AnalysisUpdate }) {
  const [params] = useSearchParams();
  const requestedGap = params.get('view') === 'datasets' ? params.get('gap') : null;
  const validRequestedGap = requestedGap && session.gaps.some(({ id, status }) => status !== 'rejected' && id === requestedGap)
    ? requestedGap : null;
  const topicForGap = session.input.topic;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedAttempt, setFailedAttempt] = useState<DatasetSearchState | null>(null);
  const [topic, setTopic] = useState(session.datasetSearch?.topic ?? session.input.topic);
  const sameTopic = topic.trim() === session.input.topic.trim();
  const [gapId, setGapId] = useState(session.datasetSearch?.gapId ?? '');
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [includeBroader, setIncludeBroader] = useState(false);
  const [openOnly, setOpenOnly] = useState(false);
  const [limit, setLimit] = useState(8);
  const active = useRef<AbortController | null>(null);
  const lastPage = useRef(1);
  const corpus = session.corpus;
  useEffect(() => () => active.current?.abort(), [session.id, corpus?.corpusId]);
  useEffect(() => {
    if (!validRequestedGap) return;
    setTopic(topicForGap);
    setGapId(validRequestedGap);
    setLimit(8);
  }, [topicForGap, validRequestedGap]);

  async function search(page: number) {
    const query = topic.trim();
    if (query.length < 2 || active.current) return;
    lastPage.current = page;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError('');
    setFailedAttempt(null);
    try {
      const results = await searchDatasets(session, page, controller.signal, sameTopic ? gapId || undefined : undefined, query);
      if (controller.signal.aborted) return;
      const succeeded = results.state.statuses.some(datasetProviderResponded);
      if (!succeeded) {
        setFailedAttempt(results.state);
        setError('The repositories did not complete this search. Any earlier dataset results are still available.');
      }
      if (succeeded) await update((current) => mergeDatasetResults(current, results,
        sameTopic ? gapId || undefined : undefined));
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
  const diagnostics = failedAttempt ?? state;
  const searchResults = currentDatasets(session);
  const matching = shortlistOnly ? session.datasets.filter(({ id }) => session.datasetShortlist?.includes(id)) :
    searchResults.filter((dataset) => includeBroader || dataset.topicMatch !== false);
  const datasets = openOnly ? matching.filter(({ accessStatus }) => accessStatus === 'open') : matching;
  const reviewedCount = searchResults.filter((dataset) => dataset.topicMatch === false).length;
  const closeCount = searchResults.length - reviewedCount;
  return <div className="space-y-3">
    <p className="text-sm leading-6 text-muted">Search for datasets related to your topic. Open the source to check licensing and what the data covers.</p>
    <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      event.preventDefault(); setLimit(8); void search(1);
    }}>
      <label className="min-w-0 basis-full text-sm font-medium sm:basis-auto sm:grow">Dataset topic
        <input className="field-input mt-1" required minLength={2} maxLength={400} value={topic}
          onChange={(event) => setTopic(event.target.value)} disabled={busy} />
      </label>
      {sameTopic && session.gaps.some(({ status }) => status !== 'rejected') && <label className="text-sm">Gap to investigate
        <select className="field-input mt-1 max-w-72" value={gapId} disabled={busy} onChange={(event) => setGapId(event.target.value)}>
          <option value="">Use topic terms</option>
          {session.gaps.filter(({ status }) => status !== 'rejected').map((gap) => <option value={gap.id} key={gap.id}>{gap.title}</option>)}
        </select>
      </label>}
      <button className="btn-primary gap-2" type="submit" aria-busy={busy} disabled={busy || topic.trim().length < 2 || session.status === 'retrieving'}>
        <Icon name={busy ? 'loader-4-line' : 'search-line'} /> {busy ? 'Searching repositories…' : 'Search datasets'}
      </button>
      {busy && <button className="btn-secondary" type="button" onClick={() => active.current?.abort()}>Cancel</button>}
    </form>
    {error && <RetryNotice message={error} onRetry={() => void search(lastPage.current)} disabled={busy || session.status === 'retrieving'} />}
    {state && <p className="result-meta" role="status">{closeCount} close {closeCount === 1 ? 'match' : 'matches'} found
      {reviewedCount > 0 && ` · ${reviewedCount} broader records`}</p>}
    {diagnostics && <details className="see-more text-sm">
      <summary>{failedAttempt ? 'See why the latest search failed' : 'See more about this search'} <Icon name="arrow-down-s-line" /></summary>
      <ul className="mt-2 space-y-1 text-muted">{diagnostics.statuses.map((status) => <li key={status.repository}>
        {status.repository} · {status.status.replace(/_/g, ' ')} · {status.count} records · {status.message}
        {typeof status.durationMs === 'number' && ` (${(status.durationMs / 1000).toFixed(1)} s)`}
      </li>)}</ul>
      <p className="mt-2 text-xs text-muted">Checked {new Date(diagnostics.retrievedAt).toLocaleString()}.</p>
    </details>}
    {session.datasets.length > 0 && <label className="block text-sm">
      <input type="checkbox" checked={shortlistOnly} onChange={(event) => setShortlistOnly(event.target.checked)} /> Show only shortlisted datasets
    </label>}
    {(searchResults.length > 0 || shortlistOnly) && <label className="block text-sm">
      <input type="checkbox" checked={openOnly} onChange={(event) => { setOpenOnly(event.target.checked); setLimit(8); }} /> Show only records with reported open access
    </label>}
    {reviewedCount > 0 && (closeCount > 0 || includeBroader) && !shortlistOnly && <label className="block text-sm">
      <input type="checkbox" checked={includeBroader} onChange={(event) => { setIncludeBroader(event.target.checked); setLimit(8); }} /> Include broader results ({reviewedCount})
    </label>}
    {state && !datasets.length && <div className="result-rule">
      <h3 className="font-bold">{openOnly ? 'No results with reported open access' : shortlistOnly ? 'Nothing is shortlisted yet' : 'No close catalog matches'}</h3>
      {!shortlistOnly && <p className="workspace-description">Search for the data you need, such as a benchmark, population, sensor, or measured outcome.</p>}
      {!shortlistOnly && reviewedCount > 0 && !includeBroader && <button type="button" className="see-more-link"
        onClick={() => setIncludeBroader(true)}>Review broader records <Icon name="arrow-down-s-line" /></button>}
    </div>}
    <VirtualList items={datasets.slice(0, limit)} itemKey={(dataset) => dataset.id} estimate={170} label="Dataset results">
    {(dataset) => <DatasetCard dataset={dataset}
      saved={session.datasetShortlist?.includes(dataset.id) ?? false}
      onSave={() => void update((current) => {
        const ids = current.datasetShortlist ?? [];
        return { datasetShortlist: ids.includes(dataset.id) ? ids.filter((id) => id !== dataset.id) : [...ids, dataset.id] };
      })} />}
    </VirtualList>
    {datasets.length > limit && <button className="btn-secondary" type="button" onClick={() => setLimit(limit + 8)}>See more datasets</button>}
    {datasets.length <= limit && state && state.page < 5 && state.statuses.some(({ hasMore }) => hasMore) && (state.gapId ?? '') === (sameTopic ? gapId : '') && (state.topic ?? session.input.topic).trim() === topic.trim() &&
      <button className="btn-secondary" type="button" disabled={busy || session.status === 'retrieving'}
        onClick={() => void search(state.page + 1)}>Load more datasets</button>}
  </div>;
}
