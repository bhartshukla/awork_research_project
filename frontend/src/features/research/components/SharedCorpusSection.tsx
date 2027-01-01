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
  return <>
    {interrupted && <div className="research-inline-status">
      <p role="status">{session.status === 'failed' ? 'The search failed.' : 'The search stopped.'} Your previous results are still available.</p>
      <button className="see-more-link" type="button" onClick={() => void runRetrieval()}>Try again</button>
    </div>}
    <details className="see-more search-details">
      <summary><Icon name="information-line" /> Search details{partial ? ' · Some sources unavailable' : ''} <Icon name="arrow-down-s-line" /></summary>
      <div className="space-y-4 pt-2 text-sm">
        <p className="text-muted">{corpus.totalPapers} unique papers retrieved. Search results are screened against the topic in study titles and abstracts.</p>
        {partial && <p className="font-medium text-primary-dark">Results are available from the sources that responded.</p>}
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
            {interrupted && <p>{session.statusMessage}</p>}
            <div><h3 className="font-bold text-ink">Queries searched</h3>
              <ul className="mt-1 list-disc pl-5">{corpus.queryPlan.queries.map((query) => <li key={query.id}>{query.text}</li>)}</ul>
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
