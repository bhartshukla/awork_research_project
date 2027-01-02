import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { Icon } from '../../../components/ui/Icon';
import { currentDatasets } from '../datasetResults';
import { describeGap, gapHeading } from '../gapPresentation';
import { createEvidenceContext } from '../gapEvidence';
import { explorationOptions, exploreTopic, type ExplorationView } from '../exploreTopic';
import { useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import type { ResearchSession } from '../session/types';
import { workspacePath } from '../workspacePath';
import { paperUrl } from './analysisHelpers';
import { shortExtract, SourceLink } from './CoreAnalysis';
import { ResearchAssistant } from './ResearchAssistant';

type Result = Awaited<ReturnType<typeof exploreTopic>>;

function ResultSummary({ session, view }: { session: ResearchSession; view: ExplorationView }) {
  const papers = session.corpus?.papers ?? [];
  const context = createEvidenceContext(session.corpus, session.openTexts);
  const gaps = session.gaps.filter((gap) => gap.status !== 'rejected')
    .map((gap) => ({ gap, details: describeGap(gap, session.evidence, context) }))
    .filter(({ details }) => details.studies.length > 0)
    .sort((a, b) => Number(b.details.main) - Number(a.details.main));
  const datasets = currentDatasets(session).filter(({ topicMatch }) => topicMatch !== false);
  const count = view === 'papers' ? papers.length : view === 'gaps' ? gaps.length : datasets.length;
  const heading = view === 'papers' ? 'Close papers' : view === 'gaps' ? 'Gaps and study questions' : 'Close datasets';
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
          {details.question && 'Study question · '}{heading} · <SourceLink url={study.sourceUrl}>Read supporting study</SourceLink>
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
  const [step, setStep] = useState<'topic' | 'options'>('topic');
  const [choices, setChoices] = useState<ExplorationView[]>(view ? [view] : []);
  const [queried, setQueried] = useState<ExplorationView[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState<ExplorationView | null>(null);
  const [error, setError] = useState('');
  const [followUp, setFollowUp] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [failedOpen, setFailedOpen] = useState<ExplorationView | null>(null);
  const stepId = useId();
  const topicInput = useRef<HTMLInputElement>(null);
  const optionHeading = useRef<HTMLSpanElement>(null);
  const focusStep = useRef(false);
  const request = useRef<AbortController | null>(null);
  const openingResult = useRef(false);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!focusStep.current) return;
    focusStep.current = false;
    (step === 'topic' ? topicInput.current : optionHeading.current)?.focus();
  }, [step]);

  function goToStep(next: typeof step) {
    focusStep.current = true;
    setStep(next);
  }

  async function show(session: ResearchSession, selected: ExplorationView) {
    if (openingResult.current) return;
    openingResult.current = true;
    setOpening(selected);
    setFailedOpen(null);
    setError('');
    try {
      await saveExploration(session);
      navigate(workspacePath(session.id, { view: selected }));
      onNavigate?.();
    } catch (failure) {
      setFailedOpen(selected);
      setError(failure instanceof Error ? failure.message : 'Could not open these results.');
    } finally {
      openingResult.current = false;
      setOpening(null);
    }
  }

  async function search(retry?: ExplorationView) {
    const selected = retry ? [retry] : choices;
    const previous = retry && result?.session.input.topic === topic ? result : null;
    if (request.current || opening || topic.trim().length < 2 || !selected.length) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setCancelled(false);
    if (!previous) {
      setFollowUp(false);
    }
    setError('');
    function receive(next: Result) {
      if (controller.signal.aborted) return;
      if (previous) {
        const warnings = { ...previous.warnings };
        if (retry && next.completed.includes(retry)) delete warnings[retry];
        setResult({
          ...next,
          warnings: { ...warnings, ...next.warnings },
          completed: [...new Set([...previous.completed, ...next.completed])],
        });
      } else {
        setQueried(selected);
        setResult(next);
      }
    }
    try {
      const next = await exploreTopic(topic, selected, controller.signal, previous?.session, view ? undefined : receive);
      if (controller.signal.aborted) return;
      receive(next);
      if (view && !next.warnings[view]) await show(next.session, view);
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not complete this search.');
    } finally {
      if (request.current === controller) request.current = null;
      setBusy(false);
    }
  }

  const available = result && activeTopicResults(result.session);
  const options = !view && step === 'options';
  const validTopic = topic.trim().length >= 2;
  return <div className="space-y-3 pb-3">
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      if (!view && !options) {
        if (validTopic) goToStep('options');
      } else void search();
    }}>
      {!options && !view && <p className="result-meta">Step 1 of 2</p>}
      {!options && <label className="block text-sm font-medium">Research topic
        <input ref={topicInput} className="field-input mt-1" value={topic} onChange={(event) => setTopic(event.target.value)}
          placeholder="e.g. Urban trees and heat islands" required minLength={2} maxLength={300} disabled={busy || Boolean(opening)} />
      </label>}
      {options && <fieldset disabled={busy || Boolean(opening)} aria-describedby={stepId}>
        <legend className="font-medium"><span ref={optionHeading} tabIndex={-1}>What would you like to explore about your topic?</span></legend>
        <p id={stepId} className="result-meta mb-2 break-words">Step 2 of 2 · {topic.trim()}</p>
        <div className="grid gap-2 text-sm">{explorationOptions.map(({ id, label }) =>
          <label key={id} className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={choices.includes(id)} onChange={() => setChoices((current) =>
              current.includes(id) ? current.filter((item) => item !== id) : [...current, id])} />{id === 'papers' ? 'Research papers' : label}
          </label>)}</div>
      </fieldset>}
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary gap-2" type="submit" aria-busy={busy} disabled={busy || Boolean(opening) || !validTopic || Boolean((view || options) && !choices.length)}>
          <Icon name={busy ? 'loader-4-line' : 'search-line'} />
          {busy ? 'Searching sources…' : view === 'gaps' ? 'Find research gaps' : view === 'datasets' ? 'Find datasets' : options ? 'Search' : 'Continue'}
        </button>
        {options && !busy && !opening && <button className="btn-secondary" type="button" onClick={() => goToStep('topic')}>Edit topic</button>}
        {busy && !opening && <button className="btn-secondary" type="button" onClick={() => {
          request.current?.abort();
          setCancelled(true);
        }}>Cancel</button>}
        {!view && <Link to="/research/new" className="see-more-link" onClick={onNavigate}>Start research</Link>}
      </div>
    </form>
    <p className={busy || cancelled ? 'result-meta' : 'sr-only'} role="status" aria-atomic="true">
      {opening ? 'Opening the workspace…' : busy ? 'Searching public sources and checking topic relevance.'
        : cancelled ? 'Search cancelled.' : available ? 'Search results are available.' : ''}
    </p>
    {error && <RetryNotice message={error} disabled={busy || Boolean(opening)} onRetry={() => {
      if (result && failedOpen) void show(result.session, failedOpen);
      else void search();
    }} />}
    {available && <div className="space-y-2">
      {!view && <p className="font-medium">{available.input.topic}</p>}
      {queried.filter((selected) => result.completed.includes(selected)).map((selected) => result.warnings[selected]
        ? <section key={selected} className="pt-2">
          {!view && <h3 className="text-sm font-bold">{selected === 'papers' ? 'Research papers'
            : explorationOptions.find(({ id }) => id === selected)?.label}</h3>}
          <RetryNotice message={result.warnings[selected]!} disabled={busy || Boolean(opening) || result.session.input.topic !== topic} onRetry={() => void search(selected)} />
        </section>
        : <div key={selected}>
          {!view && <ResultSummary session={available} view={selected} />}
          <button type="button" className="see-more-link" disabled={busy || Boolean(opening)}
            onClick={() => void show(result.session, selected)}>See more {selected === 'gaps' ? 'research gaps' : selected}
            <Icon name="arrow-right-line" /></button>
        </div>)}
      {!view && !busy && result.completed.some((selected) => !result.warnings[selected]) &&
        <details key={available.id} className="see-more" onToggle={(event) => setFollowUp(event.currentTarget.open)}>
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
