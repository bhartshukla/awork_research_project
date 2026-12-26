import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  FolderKanban,
  FolderPlus,
  LayoutGrid,
  List,
  Plus,
  Search,
} from 'lucide-react';
import type { ResearchProject } from '../../../types/workspace';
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
  ConfirmDialog,
  EmptyState,
  PageHeader,
} from '../components/WorkspaceUi';
import { ProjectCard, type ProjectStats } from '../components/ProjectCard';
import { ProjectFormModal } from '../components/ProjectFormModal';

const STATUS_FILTERS = [
  'All statuses',
  'Planning',
  'Literature Review',
  'Research in Progress',
  'Analysis',
  'Completed',
  'Archived',
];

type SortKey = 'updated' | 'title' | 'progress';

export function ProjectsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { setRightPanel } = useWorkspaceOutlet();
  const {
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    workspaces,
    deleteProject,
    updateProject,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [sort, setSort] = useState<SortKey>('updated');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchProject | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ResearchProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResearchProject | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const statsByProject = useMemo(() => {
    const map: Record<string, ProjectStats> = {};
    for (const project of projects) {
      const ws = workspaces[project.id];
      const progress = computeResearchProgress(
        project,
        papers,
        gapAnalyses,
        notes,
        reports,
        ws
      );
      const analyses = projectAnalyses(project.id, gapAnalyses);
      const gapCount = analyses.reduce((sum, analysis) => sum + (analysis.gaps?.length ?? 0), 0);
      const tasks = ws?.tasks ?? [];
      map[project.id] = {
        papers: projectPapers(project.id, papers).length,
        gaps: gapCount,
        questions:
          project.research_questions.length + (ws?.selected_questions.length ?? 0),
        tasksDone: tasks.filter((task) => task.status === 'done').length,
        tasksTotal: tasks.length,
        progress: progress.percent,
      };
    }
    return map;
  }, [projects, papers, gapAnalyses, notes, reports, workspaces]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { All: projects.length };
    for (const project of projects) {
      counts[project.status] = (counts[project.status] ?? 0) + 1;
    }
    return counts;
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((project) => {
      if (status !== 'All statuses' && project.status !== status) return false;
      if (!q) return true;
      const haystack = [
        project.title,
        project.description,
        project.research_objective ?? '',
        project.research_domain,
        project.academic_discipline ?? '',
        ...project.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'progress') {
        return (statsByProject[b.id]?.progress ?? 0) - (statsByProject[a.id]?.progress ?? 0);
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [projects, query, status, sort, statsByProject]);

  useEffect(() => {
    setRightPanel(
      <div className="ws-right-section">
        <div className="ws-eyebrow">Project portfolio</div>
        <h2 className="mt-1.5 text-sm font-bold text-[var(--ws-ink)]">Status overview</h2>
        <div className="mt-3 space-y-2 text-xs text-[var(--ws-ink-soft)]">
          {STATUS_FILTERS.slice(1).map((label) => (
            <div key={label} className="flex items-center justify-between gap-2">
              <span>{label}</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">
                {statusCounts[label] ?? 0}
              </strong>
            </div>
          ))}
        </div>
      </div>
    );
    return () => setRightPanel(null);
  }, [setRightPanel, statusCounts]);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const confirmArchive = async () => {
    if (!archiveTarget) return;
    setBusy(true);
    setError(null);
    try {
      await updateProject(archiveTarget.id, {
        status: 'Archived',
        research_stage: 'Archived',
      });
      setNotice(`Archived “${archiveTarget.title}”. You can restore it by changing its status.`);
      setArchiveTarget(null);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The project could not be archived.'));
      setArchiveTarget(null);
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    setError(null);
    try {
      const title = deleteTarget.title;
      await deleteProject(deleteTarget.id);
      setNotice(`Deleted “${title}”. Saved papers remain in your Reference Library without this project link.`);
      setDeleteTarget(null);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The project could not be deleted.'));
      setDeleteTarget(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={<><FolderKanban className="h-3.5 w-3.5" aria-hidden="true" /> Project portfolio</>}
        title="My Research Projects"
        description="Create research projects, link literature and evidence, and continue each project in a dedicated workspace."
        actions={
          <button type="button" className="ws-btn ws-btn-primary" onClick={openCreate}>
            <Plus aria-hidden="true" /> New research project
          </button>
        }
      />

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

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Start your first research project"
          description="A project keeps your literature, evidence, potential gaps, questions, methodology, datasets and plan connected and persisted to your workspace."
          action={
            <button type="button" className="ws-btn ws-btn-primary" onClick={openCreate}>
              <FolderPlus aria-hidden="true" /> Create research project
            </button>
          }
        />
      ) : (
        <>
          <section className="ws-card ws-card-pad ws-toolbar" aria-label="Project filters">
            <div className="ws-toolbar-grid">
              <div>
                <label className="ws-label" htmlFor="project-search">
                  Search projects
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="project-search"
                    className="ws-input pl-9"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Title, objective, keyword…"
                  />
                </div>
              </div>
              <div>
                <label className="ws-label" htmlFor="project-status-filter">
                  Status
                </label>
                <select
                  id="project-status-filter"
                  className="ws-select"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  {STATUS_FILTERS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ws-label" htmlFor="project-sort">
                  Sort by
                </label>
                <select
                  id="project-sort"
                  className="ws-select"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                >
                  <option value="updated">Recently updated</option>
                  <option value="title">Title A–Z</option>
                  <option value="progress">Progress</option>
                </select>
              </div>
              <div>
                <span className="ws-label">View</span>
                <div className="flex gap-1" role="group" aria-label="Project view">
                  <button
                    type="button"
                    className={`ws-btn ws-btn-sm ${view === 'grid' ? 'ws-btn-dark' : 'ws-btn-outline'} flex-1`}
                    onClick={() => setView('grid')}
                    aria-pressed={view === 'grid'}
                  >
                    <LayoutGrid aria-hidden="true" /> Grid
                  </button>
                  <button
                    type="button"
                    className={`ws-btn ws-btn-sm ${view === 'list' ? 'ws-btn-dark' : 'ws-btn-outline'} flex-1`}
                    onClick={() => setView('list')}
                    aria-pressed={view === 'list'}
                  >
                    <List aria-hidden="true" /> List
                  </button>
                </div>
              </div>
            </div>
            <div className="ws-toolbar-foot">
              <p role="status">
                Showing {filtered.length} of {projects.length} project
                {projects.length === 1 ? '' : 's'}
                {query.trim() ? ` matching “${query.trim()}”` : ''}.
              </p>
              <span>Sorted by {sort === 'updated' ? 'recent activity' : sort === 'title' ? 'title' : 'stage progress'}</span>
            </div>
          </section>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No projects match these filters"
              description="Try a different search term or status filter to see your projects."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-outline"
                  onClick={() => {
                    setQuery('');
                    setStatus('All statuses');
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : view === 'grid' ? (
            <div className="ws-projects-grid">
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  stats={statsByProject[project.id]}
                  view="grid"
                  onEdit={(item) => {
                    setEditing(item);
                    setFormOpen(true);
                  }}
                  onArchive={setArchiveTarget}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          ) : (
            <div className="ws-projects-list">
              {filtered.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  stats={statsByProject[project.id]}
                  view="list"
                  onEdit={(item) => {
                    setEditing(item);
                    setFormOpen(true);
                  }}
                  onArchive={setArchiveTarget}
                  onDelete={setDeleteTarget}
                />
              ))}
            </div>
          )}

          <p className="ws-footnote">
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              Archiving keeps a project and its workspace data. Deleting permanently removes the
              project and its workspace record after confirmation.
            </span>
          </p>
        </>
      )}

      {formOpen && (
        <ProjectFormModal
          project={editing}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={(saved) => {
            setFormOpen(false);
            const wasEditing = Boolean(editing);
            setEditing(null);
            if (wasEditing) {
              setNotice(`Updated “${saved.title}”.`);
            } else {
              navigate(`/projects/${saved.id}`);
            }
          }}
        />
      )}

      {archiveTarget && (
        <ConfirmDialog
          title="Archive this research project?"
          message={
            <>
              <strong>{archiveTarget.title}</strong> will be marked Archived. Its literature links,
              notes, evidence and workspace plan are kept and can be restored by editing the
              project status.
            </>
          }
          confirmLabel="Archive project"
          tone="primary"
          loading={busy}
          onCancel={() => setArchiveTarget(null)}
          onConfirm={() => void confirmArchive()}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this research project?"
          message={
            <>
              This permanently deletes <strong>{deleteTarget.title}</strong> and its workspace
              data (methodology, tasks, milestones, saved decisions and selected questions).
              Saved papers remain in the Reference Library but lose this project link. This
              cannot be undone.
            </>
          }
          confirmLabel="Delete permanently"
          loading={busy}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </>
  );
}
