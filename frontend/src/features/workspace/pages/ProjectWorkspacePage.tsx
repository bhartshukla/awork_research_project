import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  BookOpen,
  BrainCircuit,
  Compass,
  Database,
  FileSearch,
  FlaskConical,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  MessageCircleQuestion,
  Pencil,
  ShieldCheck,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import {
  computeResearchProgress,
  projectAnalyses,
  projectPapers,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  ConfirmDialog,
  ErrorPanel,
  PageHeader,
  ProgressBar,
} from '../components/WorkspaceUi';
import { ProjectFormModal } from '../components/ProjectFormModal';
import { ProjectOverviewTab } from '../components/ProjectOverviewTab';
import { ProjectEvidenceTab } from '../components/ProjectEvidenceTab';
import { GapExplorerPanel } from '../components/GapExplorerPanel';
import { QuestionsPanel } from '../components/QuestionsPanel';
import { MethodologyPanel } from '../components/MethodologyPanel';
import { DatasetsPanel } from '../components/DatasetsPanel';
import { PlanningPanel } from '../components/PlanningPanel';
import { CopilotPanel } from '../components/CopilotPanel';
import { LiteraturePage } from './LiteraturePage';

const TABS: { key: string; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: '01 Overview', icon: LayoutDashboard },
  { key: 'literature', label: '02 Literature', icon: BookOpen },
  { key: 'evidence', label: '03 Evidence', icon: FileSearch },
  { key: 'gaps', label: '04 Research Gaps', icon: Compass },
  { key: 'questions', label: '05 Research Questions', icon: MessageCircleQuestion },
  { key: 'methodology', label: '06 Methodology', icon: FlaskConical },
  { key: 'datasets', label: '07 Datasets', icon: Database },
  { key: 'plan', label: '08 Research Plan', icon: ListChecks },
];

const VALID_TABS = new Set(TABS.map((tab) => tab.key));

export function ProjectWorkspacePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setRightPanel } = useWorkspaceOutlet();
  const {
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    workspaces,
    updateProject,
    deleteProject,
  } = useWorkspace();

  const rawTab = searchParams.get('tab') ?? 'overview';
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : 'overview';
  const activeTabLabel = TABS.find((tab) => tab.key === activeTab)?.label ?? '01 Overview';

  const [editing, setEditing] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(() => rawTab === 'copilot');
  const [actionBusy, setActionBusy] = useState<'archive' | 'delete' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const project = projectId
    ? projects.find((item) => item.id === projectId) ?? null
    : null;
  const ws = project ? workspaces[project.id] : undefined;

  useEffect(() => {
    setEditing(false);
    setArchiveOpen(false);
    setDeleteOpen(false);
    setAssistantOpen(rawTab === 'copilot');
    setNotice(null);
    setError(null);
  }, [projectId, rawTab]);

  const contextSummary = useMemo(() => {
    if (!project) return null;
    const progress = computeResearchProgress(
      project,
      papers,
      gapAnalyses,
      notes,
      reports,
      ws
    );
    const workspace = ws;
    return {
      percent: progress.percent,
      completed: progress.completed,
      total: progress.total,
      papers: projectPapers(project.id, papers).length,
      analyses: projectAnalyses(project.id, gapAnalyses).length,
      selectedQuestions: workspace?.selected_questions.length ?? 0,
      tasksOpen: workspace?.tasks.filter((task) => task.status !== 'done').length ?? 0,
      tasksTotal: workspace?.tasks.length ?? 0,
      datasetsActive:
        workspace?.datasets.filter((dataset) => dataset.status !== 'rejected').length ?? 0,
      decisionsPending:
        workspace?.decisions.filter((decision) => decision.status === 'suggested').length ?? 0,
    };
  }, [project, papers, gapAnalyses, notes, reports, ws]);

  useEffect(() => {
    if (!project || !contextSummary) {
      setRightPanel(null);
      return;
    }
    setRightPanel(
      <>
        <div className="ws-folio-head">
          <span className="ws-folio-tab">Project folio</span>
          <h2 className="ws-folio-title">{project.title}</h2>
      <p>
        Viewing <strong>{activeTabLabel}</strong>. All eight tabs share this project&apos;s
        saved records.
      </p>
        </div>

        <div className="ws-right-section">
          <div className="ws-eyebrow">Project context</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone={project.status === 'Archived' ? 'slate' : 'blue'}>
              {project.status}
            </Badge>
            <Badge tone="slate">{project.research_stage || 'Stage not recorded'}</Badge>
          </div>
        </div>

        <div className="ws-right-section">
          <div className="ws-eyebrow">Research progress</div>
          <div className="mt-2 flex items-center justify-between text-[11.5px] text-[var(--ws-ink-soft)]">
            <span>Stages evidenced</span>
            <strong className="tabular-nums text-[var(--ws-ink)]">
              {contextSummary.completed}/{contextSummary.total}
            </strong>
          </div>
          <div className="mt-2">
            <ProgressBar
              percent={contextSummary.percent}
              label={`${project.title} research progress`}
            />
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
            Stages count recorded project evidence only; they do not measure research quality.
          </p>
        </div>

        <div className="ws-right-section">
          <div className="ws-eyebrow">Linked records</div>
          <div className="mt-2.5 space-y-1.5 text-xs text-[var(--ws-ink-soft)]">
            <SideCount label="Linked papers" value={contextSummary.papers} />
            <SideCount label="Gap analyses" value={contextSummary.analyses} />
            <SideCount label="Selected questions" value={contextSummary.selectedQuestions} />
            <SideCount
              label="Tasks (open / total)"
              value={`${contextSummary.tasksOpen} / ${contextSummary.tasksTotal}`}
            />
            <SideCount label="Dataset candidates" value={contextSummary.datasetsActive} />
            <SideCount
              label="Decisions pending approval"
              value={contextSummary.decisionsPending}
            />
          </div>
          {contextSummary.decisionsPending > 0 && (
            <p className="mt-2.5 rounded-lg border border-[#e4d2b4] bg-[#fffbf4] px-2.5 py-2 text-[10.5px] leading-relaxed text-[#8a5a12]">
              {contextSummary.decisionsPending} AI or suggested decision
              {contextSummary.decisionsPending === 1 ? '' : 's'} await your approval. Nothing has
              been applied automatically.
            </p>
          )}
        </div>

        <div className="ws-right-section">
          <div className="ws-alert">
            <ShieldCheck aria-hidden="true" />
            <div>
              <strong>Evidence scope</strong>
              <p className="mt-0.5 text-[11px] leading-relaxed">
                Gap candidates, evidence excerpts and questions are scoped to the retrieved corpus
                for this project. Absence from the corpus is not proof that no research exists.
              </p>
            </div>
          </div>
        </div>
      </>
    );
    return () => setRightPanel(null);
  }, [project, contextSummary, activeTabLabel, setRightPanel]);

  if (!project) {
    return (
      <>
        <PageHeader
          eyebrow={<><FolderKanban className="h-3.5 w-3.5" aria-hidden="true" /> Project workspace</>}
          title="Project not found"
          description="This project is not available in your workspace identity."
        />
        <ErrorPanel
          title="This research project could not be loaded"
          message="The project may have been deleted, or it belongs to a different workspace identity. Projects and their workspaces are isolated per identity and cannot be opened from another session."
        />
        <div className="mt-4">
          <Link to="/projects" className="ws-btn ws-btn-primary ws-btn-sm">
            <ArrowLeft aria-hidden="true" /> Back to My Research Projects
          </Link>
        </div>
      </>
    );
  }

  const setTab = (key: string) => {
    if (!VALID_TABS.has(key) || key === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', key);
    setSearchParams(next, { replace: true });
  };

  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = TABS.findIndex((tab) => tab.key === activeTab);
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex < 0) return;
    event.preventDefault();
    const nextKey = TABS[nextIndex].key;
    setTab(nextKey);
    window.requestAnimationFrame(() => {
      document.getElementById(`project-tab-${nextKey}`)?.focus();
    });
  };

  const confirmArchive = async () => {
    setActionBusy('archive');
    setError(null);
    setNotice(null);
    try {
      await updateProject(project.id, { status: 'Archived' });
      setArchiveOpen(false);
      setNotice(
        'Project archived. Its papers, evidence, workspace and plan are preserved, and it is excluded from active project pickers.'
      );
    } catch (err) {
      setArchiveOpen(false);
      setError(workspaceErrorMessage(err, 'The project could not be archived.'));
    } finally {
      setActionBusy(null);
    }
  };

  const confirmDelete = async () => {
    setActionBusy('delete');
    setError(null);
    setNotice(null);
    try {
      await deleteProject(project.id);
      setDeleteOpen(false);
      navigate('/projects', { replace: true });
    } catch (err) {
      setDeleteOpen(false);
      setError(workspaceErrorMessage(err, 'The project could not be deleted.'));
    } finally {
      setActionBusy(null);
    }
  };

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'literature':
        return <LiteraturePage defaultProjectId={project.id} embedded />;
      case 'evidence':
        return <ProjectEvidenceTab projectId={project.id} projectTitle={project.title} />;
      case 'gaps':
        return <GapExplorerPanel projectId={project.id} projectTitle={project.title} />;
      case 'questions':
        return <QuestionsPanel projectId={project.id} />;
      case 'methodology':
        return <MethodologyPanel projectId={project.id} />;
      case 'datasets':
        return <DatasetsPanel projectId={project.id} />;
      case 'plan':
        return <PlanningPanel projectId={project.id} />;
      case 'copilot':
        return <CopilotPanel projectId={project.id} />;
      case 'overview':
      default:
        return <ProjectOverviewTab project={project} onOpenTab={setTab} />;
    }
  };

  return (
    <>
      <header className="ws-project-cover">
        <div className="ws-project-cover-main">
          <div className="ws-eyebrow">
            <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" /> Project workspace ·{' '}
            {project.research_stage || 'Stage not recorded'}
          </div>
          <h1 className="ws-project-title">{project.title}</h1>
          <p className="ws-project-objective">
            {project.research_objective?.trim() ||
              project.description?.trim() ||
              'No research objective is recorded yet. Edit the project to add a concise objective so literature, evidence and gap checks stay scoped.'}
          </p>
          <div className="ws-project-meta">
            <Badge tone={project.status === 'Archived' ? 'slate' : 'blue'}>
              {project.status}
            </Badge>
            <Badge tone="slate">{project.research_stage || 'Stage not recorded'}</Badge>
            {project.research_domain?.trim() && (
              <Badge tone="slate">{project.research_domain.trim()}</Badge>
            )}
            {project.academic_discipline?.trim() && (
              <Badge tone="slate">{project.academic_discipline.trim()}</Badge>
            )}
            <span className="ws-project-meta-note">
              {contextSummary?.completed}/{contextSummary?.total} research stages evidenced ·{' '}
              {contextSummary?.percent}%
            </span>
          </div>
        </div>

        <div className="ws-project-cover-side">
          <div className="ws-cover-progress">
            <div className="ws-cover-progress-head">
              <span>Stages evidenced</span>
              <strong>{contextSummary?.percent ?? 0}%</strong>
            </div>
            <ProgressBar
              percent={contextSummary?.percent ?? 0}
              label={`${project.title} research progress`}
            />
            <p className="ws-cover-progress-note">
              Counts recorded project evidence only — not a measure of research quality.
            </p>
          </div>

          <div className="ws-project-actions">
            <Link
              to="/projects"
              className="ws-btn ws-btn-outline ws-btn-sm"
              title="Back to My Projects"
            >
              <ArrowLeft aria-hidden="true" /> Projects
            </Link>
            <button
              type="button"
              className="ws-btn ws-btn-outline ws-btn-sm"
              aria-expanded={assistantOpen}
              onClick={() => setAssistantOpen((prev) => !prev)}
            >
              <BrainCircuit aria-hidden="true" /> {assistantOpen ? 'Hide AI Assistant' : 'AI Assistant'}
            </button>
            <button
              type="button"
              className="ws-btn ws-btn-outline ws-btn-sm"
              onClick={() => setEditing(true)}
            >
              <Pencil aria-hidden="true" /> Edit project
            </button>
            {project.status !== 'Archived' && (
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                onClick={() => setArchiveOpen(true)}
              >
                <Archive aria-hidden="true" /> Archive
              </button>
            )}
            <button
              type="button"
              className="ws-btn ws-btn-danger-outline ws-btn-sm"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 aria-hidden="true" /> Delete
            </button>
          </div>
        </div>
      </header>

      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      <div className="ws-project-bar">
        <span>
          All nine sections share this project&apos;s saved records: papers, evidence, gap
          analyses, questions, methodology, dataset candidates, plan and decision log.
        </span>
        <span role="status">Updated {new Date(project.updatedAt).toLocaleString()}</span>
      </div>

      <div
        className="ws-tablist"
        role="tablist"
        aria-label="Project workspace sections"
        onKeyDown={onTabListKeyDown}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              id={`project-tab-${tab.key}`}
              type="button"
              role="tab"
              className="ws-tab"
              aria-selected={selected}
              aria-controls={`project-panel-${tab.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setTab(tab.key)}
            >
              <span className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {assistantOpen && (
        <div className="mb-5 rounded-xl border border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--ws-accent)]">
              Contextual AI Research Assistant
            </div>
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={() => setAssistantOpen(false)}
            >
              Close
            </button>
          </div>
          <CopilotPanel projectId={project.id} />
        </div>
      )}

      <div
        key={project.id}
        id={`project-panel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`project-tab-${activeTab}`}
        tabIndex={0}
        className="ws-project-panel focus:outline-none"
      >
        {renderActiveTab()}
      </div>

      {editing && (
        <ProjectFormModal
          project={project}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            setNotice('Project details saved.');
          }}
        />
      )}

      {archiveOpen && (
        <ConfirmDialog
          title="Archive this research project?"
          message={
            <>
              <strong>{project.title}</strong> will be marked as Archived. Its papers, evidence,
              workspace, plan and decision log are preserved, but it will be excluded from active
              project pickers and default selection until you change its status back. You can
              still open it from My Research Projects.
            </>
          }
          confirmLabel="Archive project"
          loading={actionBusy === 'archive'}
          onCancel={() => setArchiveOpen(false)}
          onConfirm={() => void confirmArchive()}
        />
      )}

      {deleteOpen && (
        <ConfirmDialog
          title="Permanently delete this research project?"
          message={
            <>
              <strong>{project.title}</strong> and its workspace (methodology, dataset candidates,
              tasks, milestones, selected evidence-linked questions, decision log and saved
              copilot conversations) will be deleted. Saved papers stay in your Reference Library
              but are unlinked from this project. Gap analyses keep their own records but are no
              longer linked to this project. This cannot be undone.
            </>
          }
          confirmLabel="Delete project permanently"
          loading={actionBusy === 'delete'}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </>
  );
}

function SideCount({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-dotted border-[var(--ws-line-strong)] pb-1">
      <span>{label}</span>
      <strong className="tabular-nums text-[var(--ws-ink)]">{value}</strong>
    </div>
  );
}
