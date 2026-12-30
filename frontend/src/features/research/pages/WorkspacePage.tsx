import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';

import { ErrorBoundary } from '../../../components/feedback/ErrorBoundary';
import { SessionErrorBanner } from '../../../components/feedback/SessionErrorBanner';
import { MobileNavigation } from '../../../components/layout/MobileNavigation';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { Icon } from '../../../components/ui/Icon';
import { Logo } from '../../../components/ui/Logo';
import { Comparison, GapExplorer, PaperIntelligence } from '../components/CoreAnalysis';
import { DatasetDiscovery } from '../components/DatasetDiscovery';
import { LiteratureReview, Methodology, ResearchAssistant, ResearchNotes, ResearchQuestions } from '../components/ResearchTools';
import { WorkspaceOverview } from '../components/WorkspaceOverview';
import { SharedCorpusSection } from '../components/SharedCorpusSection';
import type { AnalysisUpdate } from '../components/analysisHelpers';
import { activeSessionHasWork, useSession } from '../session/SessionProvider';
import { activeTopicResults } from '../session/topicResults';

const views = [
  { id: 'overview', label: 'Overview', title: 'Research overview', icon: 'layout-grid-line' },
  { id: 'papers', label: 'Papers', title: 'Research papers', icon: 'file-list-3-line' },
  { id: 'gaps', label: 'Research gaps', title: 'Research gaps', icon: 'focus-3-line' },
  { id: 'compare', label: 'Compare', title: 'Compare papers', icon: 'scales-3-line' },
  { id: 'datasets', label: 'Datasets', title: 'Find datasets', icon: 'database-2-line' },
  { id: 'tools', label: 'Research tools', title: 'Research tools', icon: 'tools-line' },
  { id: 'assistant', label: 'Assistant', title: 'Research assistant', icon: 'chat-3-line' },
] as const;

const legacyViews: Record<string, string> = {
  'research-corpus': 'papers', 'gap-explorer': 'gaps', 'cross-paper-comparison': 'compare',
  'paper-intelligence': 'papers', 'dataset-discovery': 'datasets', 'literature-review': 'tools',
  'research-questions': 'tools', methodology: 'tools', 'research-notes': 'tools',
};

export function WorkspacePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { ready, activeSession, preferences, updateAnalysis, startNewAnalysis } = useSession();
  const [confirmNew, setConfirmNew] = useState(false);
  const [resetting, setResetting] = useState(false);
  const session = useMemo(() => activeSession ? activeTopicResults(activeSession) : null, [activeSession]);
  const mainRef = useRef<HTMLElement>(null);
  const params = new URLSearchParams(location.search);
  const current = params.get('view') ?? legacyViews[location.hash.slice(1)];
  const view = views.find(({ id }) => id === current) ?? views[0];
  const previousView = useRef(view.id);

  useEffect(() => {
    if (previousView.current === view.id) return;
    previousView.current = view.id;
    mainRef.current?.focus({ preventScroll: true });
  }, [view.id]);

  if (!ready) return <p className="container-page py-12 text-muted" role="status">Restoring your research session…</p>;
  if (!session || !activeSession || !session.input.topic.trim()) return <Navigate to="/research/new" replace />;

  const update: AnalysisUpdate = (change) => updateAnalysis(activeSession.id, (stored) => change(activeTopicResults(stored)), activeSession.corpus);
  const updateSources: AnalysisUpdate = (change) => updateAnalysis(activeSession.id, change, activeSession.corpus);
  const retrieving = session.status === 'retrieving';
  const sourceCount = activeSession.corpus?.papers.length ?? 0;
  const focusedCount = session.corpus?.papers.length ?? 0;
  const legacySearch = Boolean(activeSession.corpus?.papers.length &&
    activeSession.corpus.papers.every(({ relevance }) => relevance.topicMatch === undefined));
  const workspaceLinks = views.map((option) => <Link key={option.id} to={option.id === 'overview' ? '/research/workspace' : `?view=${option.id}`}
    aria-current={view.id === option.id ? 'page' : undefined}>
    <Icon name={option.icon} /> {option.label}
  </Link>);

  async function newAnalysis() {
    setResetting(true);
    try {
      await startNewAnalysis();
      setConfirmNew(false);
      navigate('/research/new', { replace: true });
    } catch {
      // The session error banner contains the recovery message.
    } finally {
      setResetting(false);
    }
  }

  return <div className="workspace-shell">
    <header className="workspace-top">
      <div className="workspace-boundary workspace-top-row">
        <div className="flex min-w-0 items-center gap-2">
          <MobileNavigation className="workspace-drawer-trigger">{workspaceLinks}</MobileNavigation>
          <Logo compact />
        </div>
        <div className="workspace-top-actions">
          <Link to="/discover" aria-label="Saved research" className="inline-flex items-center gap-1.5 text-primary hover:underline">
            <Icon name="history-line" /><span className="workspace-history-label">Saved research</span>
          </Link>
          <button className="btn-primary gap-2" type="button" disabled={resetting}
            onClick={() => activeSessionHasWork(activeSession) ? setConfirmNew(true) : void newAnalysis()}>
            <Icon name="add-line" /> New analysis
          </button>
        </div>
      </div>
    </header>
    <SessionErrorBanner wide />
    <div className="workspace-topic">
      <div className="workspace-boundary">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-primary"><Icon name="book-open-line" /> Research workspace</span>
        <h1>{session.input.topic}</h1>
        {session.input.objective && <p>{session.input.objective}</p>}
      </div>
    </div>

    <div className="workspace-boundary workspace-layout">
      <nav className="workspace-nav" aria-label="Research workspace">
        {workspaceLinks}
      </nav>

      <main ref={mainRef} tabIndex={-1} className="workspace-content" aria-labelledby="results-heading">
        <h2 className="workspace-heading" id="results-heading">{view.title}</h2>
        {(view.id === 'overview' || view.id === 'papers' || retrieving || !session.corpus) && <ErrorBoundary region="Literature search"><SharedCorpusSection /></ErrorBoundary>}
        <ErrorBoundary key={view.id} region={view.title}>
        {view.id === 'overview' && <WorkspaceOverview session={session} retrievedCount={sourceCount} />}
        {view.id === 'papers' && session.corpus && <div className="result-rule">
          <p className="workspace-description">{legacySearch ? `${sourceCount} papers in this saved analysis.` :
            `${focusedCount} of ${sourceCount} retrieved papers match your topic in their title or abstract.`}</p>
          <PaperIntelligence key={session.id} session={session} update={update} paperId={params.get('paper')} />
        </div>}
        {view.id === 'gaps' && <GapExplorer key={session.id} session={session} update={updateSources} />}
        {view.id === 'compare' && <Comparison session={session} update={update} />}
        {view.id === 'tools' && <div className="result-list">
          {([
            ['Literature review', LiteratureReview, 'bar-chart-2-line'],
            ['Research questions', ResearchQuestions, 'question-line'],
            ['Methodology', Methodology, 'flow-chart'],
            ['Notes and export', ResearchNotes, 'edit-2-line'],
          ] as const).map(([label, Component, icon], index) => <details className="result-row see-more" key={label} open={index === 0 || undefined}>
            <summary><Icon name={icon} /> {label} <Icon name="arrow-down-s-line" /></summary>
            <div className="mt-3"><Component key={session.id} session={session} update={update} /></div>
          </details>)}
        </div>}
        {view.id === 'assistant' && <ResearchAssistant key={session.id} session={session} update={updateSources} />}
        </ErrorBoundary>
        <div hidden={view.id !== 'datasets'}>{session.corpus &&
          <ErrorBoundary key={`${session.id}:${session.corpus.corpusId}`} region="Dataset discovery">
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
