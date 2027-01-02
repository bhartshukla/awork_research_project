import { useState } from 'react';

import { Icon } from '../../../components/ui/Icon';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useSession } from '../session/SessionProvider';
import { CorpusExplorer } from './CorpusExplorer';

export function SharedCorpusSection() {
  const { activeSession: session, retrieval, runRetrieval, cancelRetrieval, refreshProviderInfo } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [exploreAll, setExploreAll] = useState(false);
  if (!session) return null;

  const corpus = session.corpus;
  const running = session.status === 'retrieving' || retrieval.phase === 'starting' || retrieval.phase === 'retrieving';
  const interrupted = session.status === 'cancelled' || session.status === 'failed';
  if (running) return <div className="research-inline-status" role="status">
    <span className="inline-flex items-center gap-2"><Icon name="loader-4-line" className="animate-spin motion-reduce:animate-none" /> Searching for relevant papers…{corpus ? ' Your previous results are still visible.' : ''}</span>
    <button className="see-more-link" type="button" onClick={cancelRetrieval}>Cancel retrieval</button>
  </div>;

  if (!corpus) return <div className="research-inline-status">
    <p>{interrupted ? session.statusMessage : 'This session is ready to search.'}</p>
    <button className="btn-primary gap-2" type="button" onClick={() => void runRetrieval()}>
      <Icon name="search-line" /> {interrupted ? 'Try again' : 'Run literature retrieval'}
    </button>
  </div>;

  const partial = corpus.partial || session.status === 'partial';
  const responded = corpus.providerStatuses.filter(({ role, status }) =>
    role === 'search' && (status === 'ok' || status === 'partial')).length;
  const attempted = corpus.providerStatuses.filter(({ role }) => role === 'search').length;
  return <>
    {interrupted && <div className="research-inline-status">
      <p role="status">{corpus.papers.length ? `${session.status === 'failed' ? 'The search failed.' : 'The search stopped.'} Your previous results are still available.` : session.statusMessage}</p>
      <button className="see-more-link" type="button" onClick={() => void runRetrieval()}>Try again</button>
    </div>}
    {attempted > 0 && <div className="research-inline-status">
      <p role="status">{corpus.totalPapers} papers retrieved · {responded} of {attempted} academic sources responded.
        {partial && ' Some sources were unavailable.'}
      </p>
      {!responded && !interrupted && <button className="see-more-link" type="button" onClick={() => void runRetrieval()}>Try again</button>}
    </div>}
    {responded > 0 && !corpus.totalPapers && <p className="app-empty">The responding sources returned no papers for this topic.</p>}
    <details className="see-more search-details">
      <summary><Icon name="information-line" /> Search details{partial ? ' · Some sources unavailable' : ''} <Icon name="arrow-down-s-line" /></summary>
      <div className="space-y-4 pt-2 text-sm">
        <p className="text-muted">{corpus.totalPapers} unique papers retrieved. Search results are screened against the topic in study titles and abstracts.</p>
        {!responded && corpus.providerStatuses.length > 0 && <p className="font-medium text-primary-dark">No academic provider completed the search. Try again to check for results.</p>}
        {partial && responded > 0 && <p className="font-medium text-primary-dark">{responded} academic sources returned a response. Some others were unavailable.</p>}
        {responded > 0 && corpus.totalPapers === 0 && <p className="text-muted">The responding sources returned no records for these queries.</p>}
        {Boolean(corpus.queryPlan.interpretationNotes?.length) && <ul className="space-y-1 text-muted">
          {corpus.queryPlan.interpretationNotes?.map((note) => <li key={note}>{note}</li>)}
        </ul>}
        <dl className="search-source-list">
          {corpus.providerStatuses.map((source) => <div key={source.provider}>
            <dt>{source.label}</dt>
            <dd>{source.status.replace(/_/g, ' ')} · {source.resultCount} records</dd>
          </div>)}
        </dl>
        <details className="see-more">
          <summary>See more search diagnostics <Icon name="arrow-down-s-line" /></summary>
          <div className="mt-2 space-y-3 text-muted">
            <ul className="space-y-1">{corpus.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
            {interrupted && corpus.papers.length > 0 && <p>{session.statusMessage}</p>}
            {Boolean(corpus.queryPlan.facets?.length) && <div><h3 className="font-bold text-ink">Research context used for search</h3>
              <dl className="mt-1">{corpus.queryPlan.facets?.map((facet) => <div key={`${facet.role}:${facet.text}`}>
                <dt className="inline font-medium capitalize">{facet.role}</dt>{' '}<dd className="inline">{facet.text} · {facet.origin.replace('_', ' ')}</dd>
              </div>)}</dl>
            </div>}
            <div><h3 className="font-bold text-ink">Planned queries</h3>
              <ul className="mt-1 list-disc pl-5">{corpus.queryPlan.queries.map((query) => <li key={query.id}>{query.text}<span className="block text-xs">{query.reason}</span></li>)}</ul>
            </div>
            <button className="btn-secondary" type="button" onClick={() => void refreshProviderInfo()}>Check provider configuration</button>
            {retrieval.providerInfosError && <p role="status">{retrieval.providerInfosError}</p>}
            {retrieval.providerInfos.length > 0 && <ul className="space-y-1">
              {retrieval.providerInfos.map((source) => <li key={source.id}>{source.name} · {source.configured ? source.health : 'Needs configuration'}</li>)}
            </ul>}
          </div>
        </details>
        <div className="flex flex-wrap gap-3">
          <button className="btn-secondary gap-2" type="button" onClick={() => setExploreAll(!exploreAll)} aria-expanded={exploreAll}>
            <Icon name="filter-3-line" /> {exploreAll ? 'Hide all retrieved papers' : 'Explore all retrieved papers'}
          </button>
          <button className="btn-secondary gap-2" type="button" onClick={() => setConfirm(true)}>
            <Icon name="refresh-line" /> Run search again
          </button>
        </div>
        {exploreAll && <section aria-label="All retrieved papers"><CorpusExplorer key={corpus.corpusId} corpus={corpus} openTexts={session.openTexts} /></section>}
      </div>
    </details>
    <ConfirmDialog open={confirm} onCancel={() => setConfirm(false)}
      title="Run this search again?" description="A fresh search may change the papers and their related analysis. The current research stays available if the search fails."
      confirmLabel="Run search again" cancelLabel="Keep current results"
      onConfirm={() => { setConfirm(false); void runRetrieval(); }} />
  </>;
}
