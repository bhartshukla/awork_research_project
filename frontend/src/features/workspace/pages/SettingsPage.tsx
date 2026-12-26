import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Download,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
} from 'lucide-react';
import { workspaceApi, workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import {
  Alert,
  Badge,
  ConfirmDialog,
  InlineSpinner,
  PageHeader,
  SectionCard,
} from '../components/WorkspaceUi';
import { AIStatusNotice } from '../components/AIInsightCard';

export function SettingsPage() {
  const { setRightPanel } = useWorkspaceOutlet();
  const {
    identity,
    aiStatus,
    reloadAiStatus,
    resetEverything,
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    workspaces,
  } = useWorkspace();

  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetNotice, setResetNotice] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);
  const [rechecking, setRechecking] = useState(false);
  const [apiBase, setApiBase] = useState('');

  useEffect(() => {
    setRightPanel(
      <>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Workspace session</div>
          <h2 className="mt-1.5 break-words text-sm font-bold text-[var(--ws-ink)]">
            {identity.name}
          </h2>
          <div className="mt-2">
            <Badge tone={identity.mode === 'local-guest' ? 'amber' : 'green'}>
              {identity.mode === 'local-guest' ? 'Local guest session' : 'Configured session'}
            </Badge>
          </div>
          <p className="mt-2 break-all text-[10.5px] text-[var(--ws-muted)]">
            Identity: {identity.uid}
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-ink-soft)]">
            Workspace data is isolated per identity on the backend. In guest mode, this browser
            holds the key to your current identity.
          </p>
        </div>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Export reminder</div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            Export a JSON snapshot before resetting or clearing browser storage. Resetting switches
            you to a fresh identity and the previous session cannot be reopened from this browser.
          </p>
        </div>
      </>
    );
    return () => setRightPanel(null);
  }, [identity, setRightPanel]);

  useEffect(() => {
    try {
      setApiBase(import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1');
    } catch {
      setApiBase('Configured at build time');
    }
  }, []);

  const activeWorkspaces = Object.values(workspaces).filter(
    (workspace) =>
      workspace.methodology.approach.trim() ||
      workspace.datasets.length > 0 ||
      workspace.tasks.length > 0 ||
      workspace.milestones.length > 0 ||
      workspace.decisions.length > 0 ||
      workspace.selected_questions.length > 0 ||
      workspace.copilot_threads.length > 0
  ).length;

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportNotice(null);
    try {
      const data = await workspaceApi.exportWorkspace();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `awork-re-workspace-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setExportNotice(
        `Downloaded workspace export: ${data.projects.length} project(s), ${
          data.papers.length
        } saved paper(s), ${data.notes.length} note(s), ${data.reports.length} report(s), ${
          (data.analyses ?? data.gap_analyses ?? []).length
        } gap analysis record(s), ${
          data.project_workspaces?.length ?? 0
        } workspace document(s), ${data.activity?.length ?? 0} activity record(s).`
      );
    } catch (err) {
      setExportError(workspaceErrorMessage(err, 'The workspace export could not be downloaded.'));
    } finally {
      setExporting(false);
    }
  };

  const confirmReset = async () => {
    setResetting(true);
    setResetError(null);
    setResetNotice(null);
    try {
      await resetEverything();
      setResetOpen(false);
      setResetNotice(
        'Workspace reset complete. A new guest identity was created in this browser and your workspace starts empty. The previous session’s data can no longer be accessed from here.'
      );
    } catch (err) {
      setResetOpen(false);
      setResetError(workspaceErrorMessage(err, 'The workspace could not be reset.'));
    } finally {
      setResetting(false);
    }
  };

  const recheckAi = async () => {
    setRechecking(true);
    await reloadAiStatus();
    setRechecking(false);
  };

  return (
    <>
      <PageHeader
        eyebrow={<><SettingsIcon className="h-3.5 w-3.5" aria-hidden="true" /> Workspace configuration</>}
        title="Settings"
        description="Understand your workspace identity, check local AI availability, export your data, or reset your local guest workspace."
      />

      {resetNotice && (
        <div className="mb-4">
          <Alert tone="success">{resetNotice}</Alert>
        </div>
      )}
      {resetError && (
        <div className="mb-4">
          <Alert tone="error">{resetError}</Alert>
        </div>
      )}

      <div className="space-y-5">
        <SectionCard
          title="Workspace identity and isolation"
          description="Your projects, library, evidence, plans and activity are stored per signed-in identity on the backend."
        >
          <dl className="grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Display name
              </dt>
              <dd className="mt-0.5 font-semibold text-[var(--ws-ink)]">{identity.name}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Session mode
              </dt>
              <dd className="mt-0.5">
                <Badge tone={identity.mode === 'local-guest' ? 'amber' : 'green'}>
                  {identity.mode === 'local-guest'
                    ? 'Local guest session (development)'
                    : 'Configured authenticated session'}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Identity ID
              </dt>
              <dd className="mt-0.5 break-all font-mono text-[11px] text-[var(--ws-ink-soft)]">
                {identity.uid}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Email
              </dt>
              <dd className="mt-0.5 break-all text-[var(--ws-ink-soft)]">
                {identity.email || 'Not provided'}
              </dd>
            </div>
          </dl>

          <div className="mt-4 rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            {identity.mode === 'local-guest' ? (
              <>
                <strong>How guest mode works:</strong> when the backend runs in non-production
                without Firebase configured, the frontend creates a local guest identity stored in
                this browser&apos;s <code>localStorage</code> and authenticates with a development
                token. Records are isolated to this identity in the backend store. Clearing site
                data or using another browser/device creates a different identity and cannot see
                these records. Guest mode is development behaviour, not production authentication.
              </>
            ) : (
              <>
                <strong>Configured session:</strong> your workspace requests use the configured
                authentication token. Data remains isolated per user on the backend.
              </>
            )}
          </div>
        </SectionCard>

        <SectionCard
          title="Local AI availability"
          description="AI is optional and off by default. Evidence search, gap analysis, methodology, datasets, planning and exports all work without it."
        >
          <AIStatusNotice
            available={aiStatus?.available ?? null}
            details={aiStatus?.details}
            onRefresh={() => void recheckAi()}
            refreshing={rechecking}
          />
          <dl className="mt-4 grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Status
              </dt>
              <dd className="mt-0.5 font-semibold text-[var(--ws-ink)]">
                {aiStatus?.available ? 'Available (optional)' : 'Unavailable / not configured'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Model reported by backend
              </dt>
              <dd className="mt-0.5 break-all font-mono text-[11px] text-[var(--ws-ink-soft)]">
                {aiStatus?.model || 'Not reported'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Backend details
              </dt>
              <dd className="mt-0.5 leading-relaxed text-[var(--ws-ink-soft)]">
                {aiStatus?.details || 'No details reported.'}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            When available, AI output is always labelled “AI suggestion · not evidence” and never
            edits decisions, questions, methodology or plans without an explicit researcher action.
            To enable local AI, configure the backend Ollama settings documented in the project
            README (for example model and endpoint environment variables) and click Recheck.
          </p>
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm mt-3"
            onClick={() => void recheckAi()}
            disabled={rechecking}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${rechecking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {rechecking ? 'Checking AI availability…' : 'Recheck AI availability'}
          </button>
        </SectionCard>

        <SectionCard
          title="Export workspace data"
          description="Download a JSON snapshot of everything currently stored for this identity. Export is read-only and does not change your data."
        >
          <div className="flex flex-wrap gap-2">
            <Badge tone="blue">{projects.length} project(s)</Badge>
            <Badge tone="blue">{papers.length} saved paper(s)</Badge>
            <Badge tone="blue">{notes.length} note(s)</Badge>
            <Badge tone="blue">{reports.length} report(s)</Badge>
            <Badge tone="blue">{gapAnalyses.length} gap analysis/es</Badge>
            <Badge tone="blue">{activeWorkspaces} populated workspace(s)</Badge>
          </div>
          {exportNotice && (
            <div className="mt-3">
              <Alert tone="success">{exportNotice}</Alert>
            </div>
          )}
          {exportError && (
            <div className="mt-3">
              <Alert tone="error">{exportError}</Alert>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="ws-btn ws-btn-primary"
              onClick={() => void handleExport()}
              disabled={exporting}
            >
              {exporting ? (
                <InlineSpinner label="Preparing export…" />
              ) : (
                <>
                  <Download aria-hidden="true" /> Download JSON export
                </>
              )}
            </button>
            <Link to="/activity" className="ws-btn ws-btn-outline">
              <Database aria-hidden="true" /> View activity history
            </Link>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            The export includes projects, saved papers, notes, reports, gap analysis records,
            project workspace documents (methodology, datasets, tasks, milestones, decisions,
            selected questions and saved copilot conversations) and activity returned by the
            backend export endpoint.
          </p>
        </SectionCard>

        <SectionCard
          title="Reset workspace"
          description="Permanently clears all data stored for the current identity and switches this browser to a fresh guest identity."
        >
          <div className="rounded-[11px] border border-[#e8c3be] bg-[var(--ws-red-soft)] p-3.5 text-[11.5px] leading-relaxed text-[#7f281f]">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
              <div>
                <strong>This cannot be undone.</strong> Projects, saved papers, notes, reports,
                gap analyses, workspace plans, saved conversations and activity for{' '}
                <span className="break-all font-mono">{identity.uid}</span> will be deleted
                permanently. Download an export first if you need a copy. After resetting, this
                browser receives a new guest identity; the previous session cannot be reopened
                from here.
              </div>
            </div>
          </div>
          <div className="mt-4">
            <button
              type="button"
              className="ws-btn ws-btn-danger"
              onClick={() => setResetOpen(true)}
              disabled={resetting}
            >
              {resetting ? (
                <InlineSpinner label="Resetting workspace…" />
              ) : (
                <>
                  <RotateCcw aria-hidden="true" /> Reset workspace and switch identity…
                </>
              )}
            </button>
          </div>
        </SectionCard>

        <SectionCard
          title="Environment and public research pages"
          description="Technical context for this build and links to the public AWORK.RE pages."
        >
          <dl className="grid gap-x-6 gap-y-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Frontend API base URL
              </dt>
              <dd className="mt-0.5 break-all font-mono text-[11px] text-[var(--ws-ink-soft)]">
                {apiBase || 'Default local backend'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                Frontend mode
              </dt>
              <dd className="mt-0.5 text-[var(--ws-ink-soft)]">
                {import.meta.env.DEV ? 'Development build' : 'Production build'}
              </dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/" className="ws-btn ws-btn-outline ws-btn-sm">
              Landing page <ExternalLink aria-hidden="true" />
            </Link>
            <Link to="/research" className="ws-btn ws-btn-outline ws-btn-sm">
              Public Research workspace <ExternalLink aria-hidden="true" />
            </Link>
            <Link to="/research-limitations" className="ws-btn ws-btn-outline ws-btn-sm">
              <ShieldCheck aria-hidden="true" /> Research limitations
            </Link>
            <Link to="/privacy" className="ws-btn ws-btn-outline ws-btn-sm">
              Privacy policy
            </Link>
            <Link to="/terms" className="ws-btn ws-btn-outline ws-btn-sm">
              Terms of use
            </Link>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            The public Research workspace at <code>/research</code> remains separate and anonymous:
            it uses its own session token and does not read or write your private workspace data.
          </p>
        </SectionCard>
      </div>

      {resetOpen && (
        <ConfirmDialog
          title="Reset the entire workspace for this identity?"
          message={
            <>
              This permanently deletes all projects, saved papers, notes, reports, gap analyses,
              workspace documents and activity for{' '}
              <strong className="break-all">{identity.uid}</strong>. A new guest identity will be
              created in this browser and the workspace will start empty. This cannot be undone.
            </>
          }
          confirmLabel="Reset workspace permanently"
          loading={resetting}
          onCancel={() => setResetOpen(false)}
          onConfirm={() => void confirmReset()}
        />
      )}
    </>
  );
}
