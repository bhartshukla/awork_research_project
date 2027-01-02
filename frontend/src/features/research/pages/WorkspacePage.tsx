import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { ErrorBoundary } from '../../../components/feedback/ErrorBoundary';
import { RetryNotice } from '../../../components/feedback/RetryNotice';
import { SessionErrorBanner } from '../../../components/feedback/SessionErrorBanner';
import { SiteHeader } from '../../../components/layout/SiteHeader';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Icon } from '../../../components/ui/Icon';
import { GapExplorer, PaperIntelligence } from '../components/CoreAnalysis';
import { Comparison } from '../components/Comparison';
import { DatasetDiscovery } from '../components/DatasetDiscovery';
import { ResearchAssistant } from '../components/ResearchAssistant';
import { WorkspaceOverview } from '../components/WorkspaceOverview';
import { SharedCorpusSection } from '../components/SharedCorpusSection';
import type { AnalysisUpdate } from '../components/analysisHelpers';
import { activeSessionHasWork, useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';
import { workspacePath } from '../workspacePath';

const views = [
  { id: 'overview', label: 'Overview', title: 'Research overview', icon: 'layout-grid-line' },
  { id: 'gaps', label: 'Research gaps', title: 'Research gaps', icon: 'focus-3-line' },
  { id: 'compare', label: 'Compare', title: 'Compare papers', icon: 'scales-3-line' },
  { id: 'papers', label: 'Papers', title: 'Research papers', icon: 'file-list-3-line' },
  { id: 'datasets', label: 'Datasets', title: 'Find datasets', icon: 'database-2-line' },
  { id: 'assistant', label: 'Assistant', title: 'Research assistant', icon: 'chat-3-line' },
] as const;

const legacyViews: Record<string, string> = {
  'research-corpus': 'papers', 'gap-explorer': 'gaps', 'cross-paper-comparison': 'compare',
  'paper-intelligence': 'papers', 'dataset-discovery': 'datasets',
};

export function WorkspacePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { ready, activeSession, preferences, updateAnalysis, startNewAnalysis, openSession } = useSession();
  const [confirmNew, setConfirmNew] = useState(false);
  const [resetting, setResetting] = useState(false);
  const resettingRef = useRef(false);
  const [restoreError, setRestoreError] = useState<{ sessionId: string; message: string } | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const session = useMemo(() => activeSession ? activeTopicResults(activeSession) : null, [activeSession]);
  const mainRef = useRef<HTMLElement>(null);
  const params = new URLSearchParams(location.search);
  const requestedSessionId = params.get('session');
  const activeId = activeSession?.id;
  const restoringLink = Boolean(requestedSessionId && requestedSessionId !== activeId);
  const current = params.get('view') ?? legacyViews[location.hash.slice(1)];
  const view = views.find(({ id }) => id === current) ?? views[0];
  const previousView = useRef(view.id);

  useEffect(() => {
    if (!ready || resettingRef.current || !requestedSessionId || requestedSessionId === activeId) return;
    const controller = new AbortController();
    setRestoreError(null);
    void openSession(requestedSessionId, controller.signal).then((restored) => {
      if (!controller.signal.aborted && !restored) {
        setRestoreError({ sessionId: requestedSessionId, message: 'This session is no longer available in this browser.' });
      }
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setRestoreError({
        sessionId: requestedSessionId,
        message: failure instanceof Error ? failure.message : 'Could not open this research session.',
      });
    });
    return () => controller.abort();
  }, [ready, requestedSessionId, activeId, openSession, restoreAttempt, resetting]);

  useEffect(() => {
    if (previousView.current === view.id) return;
    previousView.current = view.id;
    mainRef.current?.focus({ preventScroll: true });
  }, [view.id]);

  if (!ready || restoringLink || (resetting && !session?.input.topic)) return <div className="workspace-shell">
    <SiteHeader />
    <main className="container-page py-12">
      {restoringLink && restoreError?.sessionId === requestedSessionId ? <>
        <h1>Research session unavailable</h1>
        <RetryNotice message={restoreError.message} onRetry={() => setRestoreAttempt((attempt) => attempt + 1)} />
        <Link to="/discover" className="see-more-link mt-4">Browse saved research</Link>
      </> : <p className="text-muted" role="status">{resetting ? 'Starting a new analysis…' : 'Restoring your research session…'}</p>}
    </main>
  </div>;
  if (!session || !activeSession || !session.input.topic.trim()) return <Navigate to="/research/new" replace />;

  const update: AnalysisUpdate = (change) => updateAnalysis(activeSession.id, (stored) => change(activeTopicResults(stored)), activeSession.corpus);
  const updateSources: AnalysisUpdate = (change, corpus = activeSession.corpus) => updateAnalysis(activeSession.id, change, corpus);
  const retrieving = session.status === 'retrieving';
  const sourceCount = activeSession.corpus?.papers.length ?? 0;
  const partial = activeSession.corpus?.partial || activeSession.status === 'partial';
  const focusedCount = session.corpus?.papers.length ?? 0;
  const legacySearch = Boolean(activeSession.corpus?.papers.length &&
    activeSession.corpus.papers.every(({ relevance }) => relevance.topicMatch === undefined));
  const workspaceLinks = views.map((option) => <Link key={option.id} to={workspacePath(session.id, { view: option.id })}
    aria-current={view.id === option.id ? 'page' : undefined}>
    <Icon name={option.icon} /> {option.label}
  </Link>);

  async function newAnalysis() {
    if (resettingRef.current) return;
    resettingRef.current = true;
    setResetting(true);
    try {
      await startNewAnalysis();
      setConfirmNew(false);
      navigate('/research/new');
    } catch {
      // The session error banner contains the recovery message.
    } finally {
      resettingRef.current = false;
      setResetting(false);
    }
  }

  return <div className="workspace-shell">
    <SiteHeader />
    <SessionErrorBanner wide />
    <div className="workspace-topic">
      <div className="workspace-boundary">
        <div className="workspace-topic-toolbar">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-primary"><Icon name="book-open-line" /> Research workspace</span>
          <div className="workspace-topic-actions">
            <Link to="/discover" className="inline-flex items-center gap-1.5 text-primary hover:underline">
              <Icon name="history-line" /> Saved research
            </Link>
            <button className="btn-secondary gap-2" type="button" disabled={resetting}
              onClick={() => activeSessionHasWork(activeSession) ? setConfirmNew(true) : void newAnalysis()}>
              <Icon name="add-line" /> New analysis
            </button>
          </div>
        </div>
        <h1>{session.input.topic}</h1>
        {session.input.objective && <p>{session.input.objective}</p>}
        {(session.input.domain || session.input.keywords || session.input.context) && <details className="see-more workspace-context">
          <summary>Research context <Icon name="arrow-down-s-line" /></summary>
          <dl className="search-source-list mt-2">
            {session.input.domain && <div><dt>Discipline</dt><dd>{session.input.domain}</dd></div>}
            {session.input.keywords && <div><dt>Keywords</dt><dd>{session.input.keywords}</dd></div>}
            {session.input.context && <div><dt>Notes for this search</dt><dd>{session.input.context}</dd></div>}
          </dl>
        </details>}
      </div>
    </div>

    <div className="workspace-boundary workspace-layout">
      <nav className="workspace-nav" aria-label="Research workspace">
        {workspaceLinks}
      </nav>

      <main ref={mainRef} tabIndex={-1} className="workspace-content" aria-labelledby="results-heading">
        <h2 className="workspace-heading" id="results-heading">{view.title}</h2>
        {partial && !retrieving && view.id !== 'overview' && view.id !== 'papers' &&
          <div className="research-inline-status">
            <p>Some academic sources were unavailable. This view uses the results already retrieved.</p>
            <Link className="see-more-link" to={workspacePath(session.id)}>Check search coverage</Link>
          </div>}
        {(view.id === 'overview' || view.id === 'papers' || retrieving || (!session.corpus && view.id !== 'datasets')) && <ErrorBoundary region="Literature search"><SharedCorpusSection /></ErrorBoundary>}
        <ErrorBoundary key={`${session.id}:${view.id}`} region={view.title}>
        {view.id === 'overview' && <WorkspaceOverview session={session} retrievedCount={sourceCount} />}
        {view.id === 'papers' && session.corpus && <div className="result-rule">
          <p className="workspace-description">{legacySearch ? `${sourceCount} papers in this saved analysis.` :
            `${focusedCount} of ${sourceCount} retrieved papers match your topic in their title or abstract.`}</p>
          <PaperIntelligence key={session.id} session={session} update={update} paperId={params.get('paper')} />
        </div>}
        {view.id === 'gaps' && <GapExplorer key={session.id} session={session} update={updateSources} />}
        {view.id === 'compare' && <Comparison key={activeSession.id} session={activeSession} update={updateSources} />}
        {view.id === 'assistant' && <ResearchAssistant key={session.id} session={session} update={updateSources} />}
        </ErrorBoundary>
        <div hidden={view.id !== 'datasets'}>{(session.corpus || view.id === 'datasets') &&
          <ErrorBoundary key={`${session.id}:${session.corpus?.corpusId ?? ''}`} region="Dataset discovery">
            <DatasetDiscovery session={session} update={update} />
          </ErrorBoundary>}</div>
      </main>
    </div>
    <ConfirmDialog open={confirmNew} title="Start a new analysis?"
      description={preferences.keepSessionHistory ? 'Your current results will remain in saved research.' : 'Session history is off. Starting a new analysis will remove these results from this browser.'}
      confirmLabel={resetting ? 'Resetting…' : 'Start new analysis'} cancelLabel="Keep current analysis"
      busy={resetting} onConfirm={() => void newAnalysis()} onCancel={() => setConfirmNew(false)} />
  </div>;
}
