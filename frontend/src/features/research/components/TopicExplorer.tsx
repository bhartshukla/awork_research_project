import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { Icon } from '../../../components/ui/Icon';
import { currentDatasets } from '../datasetResults';
import { describeGap, gapHeading } from '../gapPresentation';
import { explorationOptions, exploreTopic, type ExplorationView } from '../exploreTopic';
import { useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import type { ResearchSession } from '../session/types';
import { paperUrl } from './analysisHelpers';
import { shortExtract, SourceLink } from './CoreAnalysis';
import { ResearchAssistant } from './ResearchAssistant';

type Result = Awaited<ReturnType<typeof exploreTopic>>;

function ResultSummary({ session, view }: { session: ResearchSession; view: ExplorationView }) {
  const papers = session.corpus?.papers ?? [];
  const gaps = session.gaps.filter((gap) => gap.status !== 'rejected')
    .map((gap) => ({ gap, details: describeGap(gap, session.evidence) }))
    .filter(({ details }) => details.studies.length > 0)
    .sort((a, b) => Number(b.details.main) - Number(a.details.main));
  const datasets = currentDatasets(session).filter(({ topicMatch }) => topicMatch !== false);
  const count = view === 'papers' ? papers.length : view === 'gaps' ? gaps.length : datasets.length;
  const heading = view === 'papers' ? 'Close papers' : view === 'gaps' ? 'Source-linked gap candidates' : 'Close datasets';
  return <section className="result-row">
    <h3>{heading} ({count})</h3>
    {!count && <p className="result-meta">No close matches in this search. Try a more specific population, method, or setting.</p>}
    <ul className="mt-2 space-y-2 text-sm">
      {view === 'papers' && papers.slice(0, 3).map((paper) => <li key={paper.id}>
        {paperUrl(paper) ? <SourceLink url={paperUrl(paper)}>{paper.title}</SourceLink> : paper.title}
      </li>)}
      {view === 'gaps' && gaps.slice(0, 3).map(({ gap, details }) => {
        const study = details.studies[0];
        const heading = gapHeading(gap, study.excerpt);
        const duplicate = study.excerpt?.replace(/[.!?]$/, '').toLowerCase() === heading.toLowerCase();
        return <li key={gap.id}>
          {heading} · <SourceLink url={study.sourceUrl}>Read supporting study</SourceLink>
          {!duplicate && <p className="result-meta">{shortExtract(study.excerpt ?? gap.description, 180)}</p>}
        </li>;
      })}
      {view === 'datasets' && datasets.slice(0, 3).map((dataset) => <li key={dataset.id}>
        {dataset.sourceUrl ? <SourceLink url={dataset.sourceUrl}>{dataset.name}</SourceLink> : dataset.name} · {dataset.repository}
      </li>)}
    </ul>
  </section>;
}

export function TopicExplorer({ view, onNavigate }: { view?: ExplorationView; onNavigate?: () => void }) {
  const { saveExploration } = useSession();
  const navigate = useNavigate();
  const [topic, setTopic] = useState('');
  const [choices, setChoices] = useState<ExplorationView[]>(view ? [view] : ['papers']);
  const [queried, setQueried] = useState<ExplorationView[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<ExplorationView | null>(null);
  const [error, setError] = useState('');
  const [followUp, setFollowUp] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function show(session: ResearchSession, selected: ExplorationView) {
    setOpening(selected);
    setError('');
    try {
      await saveExploration(session);
      navigate(`/research/workspace?view=${selected}`);
      onNavigate?.();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not open these results.');
    } finally {
      setOpening(null);
    }
  }

  async function search() {
    if (request.current || opening || topic.trim().length < 2 || !choices.length) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setResult(null);
    setFollowUp(false);
    setError('');
    setQueried(choices);
    try {
      const next = await exploreTopic(topic, choices, controller.signal);
      if (controller.signal.aborted) return;
      setResult(next);
      if (view && !next.warnings[view]) await show(next.session, view);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not complete this search.');
    } finally {
      if (request.current === controller) request.current = null;
      setBusy(false);
    }
  }

  const available = result && activeTopicResults(result.session);
  return <div className="space-y-3 pb-3">
    {!view && <p className="text-sm text-muted">Enter a topic and choose what you’d like to find.</p>}
    <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); void search(); }}>
      <label className="block text-sm font-medium">Research topic
        <input className="field-input mt-1" value={topic} onChange={(event) => setTopic(event.target.value)}
          placeholder="e.g. Urban trees and heat islands" required minLength={2} maxLength={300} disabled={busy || Boolean(opening)} />
      </label>
      {!view && <fieldset disabled={busy || Boolean(opening)}>
        <legend className="sr-only">What would you like to find?</legend>
        <div className="flex flex-wrap gap-3 text-sm">{explorationOptions.map(({ id, label }) =>
          <label key={id} className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={choices.includes(id)} onChange={() => setChoices((current) =>
              current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} />{label}
          </label>)}</div>
      </fieldset>}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary gap-2" type="submit" aria-busy={busy} disabled={busy || Boolean(opening) || topic.trim().length < 2 || !choices.length}>
          <Icon name={busy ? 'loader-4-line' : 'search-line'} />
          {busy ? 'Searching sources…' : view === 'gaps' ? 'Find research gaps' : view === 'datasets' ? 'Find datasets' : 'Search'}
        </button>
        {busy && !opening && <button className="btn-secondary" type="button" onClick={() => request.current?.abort()}>Cancel</button>}
        {!view && <Link to="/research/new" className="see-more-link" onClick={onNavigate}>Start research</Link>}
      </div>
    </form>
    {busy && <p className="result-meta" role="status">{opening ? 'Opening the workspace…' : 'Searching public sources and checking topic relevance.'}</p>}
    {error && <RetryNotice message={error} disabled={busy || Boolean(opening)} onRetry={() => {
      if (result && view && !result.warnings[view]) void show(result.session, view);
      else void search();
    }} />}
    {available && <div aria-live="polite" className="space-y-2">
      {!view && <p className="font-medium">{available.input.topic}</p>}
      {queried.map((selected) => result.warnings[selected]
        ? <RetryNotice key={selected} message={result.warnings[selected]!} disabled={busy || Boolean(opening)} onRetry={() => void search()} />
        : <div key={selected}>
          {!view && <ResultSummary session={available} view={selected} />}
          <button type="button" className="see-more-link" disabled={Boolean(opening)}
            onClick={() => void show(result.session, selected)}>See more {selected === 'gaps' ? 'research gaps' : selected}
            <Icon name="arrow-right-line" /></button>
        </div>)}
      {!view && queried.some((selected) => !result.warnings[selected]) &&
        <details className="see-more" onToggle={(event) => setFollowUp(event.currentTarget.open)}>
          <summary>Ask a follow-up <Icon name="arrow-down-s-line" /></summary>
          {followUp && <ResearchAssistant key={available.id} session={available} update={async (change) => {
            setResult((current) => current?.session.id === available.id
              ? { ...current, session: { ...current.session, ...change(current.session) } } : current);
            return true;
          }} />}
        </details>}
    </div>}
  </div>;
}
