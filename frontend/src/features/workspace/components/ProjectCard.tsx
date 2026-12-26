import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Edit3,
  Trash2,
} from 'lucide-react';
import type { ResearchProject } from '../../../types/workspace';
import { formatDate } from '../workspaceMetrics';
import { Badge, ProgressBar } from './WorkspaceUi';

export interface ProjectStats {
  papers: number;
  gaps: number;
  questions: number;
  tasksDone: number;
  tasksTotal: number;
  progress: number;
}

export function ProjectCard({
  project,
  stats,
  view = 'grid',
  onEdit,
  onArchive,
  onDelete,
  onOpen,
}: {
  project: ResearchProject;
  stats: ProjectStats;
  view?: 'grid' | 'list';
  onEdit?: (project: ResearchProject) => void;
  onArchive?: (project: ResearchProject) => void;
  onDelete?: (project: ResearchProject) => void;
  onOpen?: (project: ResearchProject) => void;
}) {
  const heading = (
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={toneFromStatus(project.status)}>{project.status}</Badge>
        {project.research_domain && (
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ws-muted)]">
            {project.research_domain}
          </span>
        )}
      </div>
      <h3 className="ws-project-card-title">
        <Link to={`/projects/${project.id}`} onClick={() => onOpen?.(project)}>
          {project.title}
        </Link>
      </h3>
      {(project.research_objective || project.description) && (
        <p className="ws-project-card-objective line-clamp-2">
          {project.research_objective || project.description}
        </p>
      )}
    </div>
  );

  const progress = (
    <div className="ws-project-card-progress">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ws-muted)]">
        <span>Stages evidenced</span>
        <span className="text-[12px] tabular-nums tracking-normal text-[var(--ws-ink)]">
          {stats.progress}%
        </span>
      </div>
      <ProgressBar percent={stats.progress} label={`${project.title} progress`} />
    </div>
  );

  const meta = (
    <div className="ws-project-card-meta">
      <span className="inline-flex items-center gap-1">
        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
        {stats.papers} paper{stats.papers === 1 ? '' : 's'}
      </span>
      <span>
        {stats.gaps} gap candidate{stats.gaps === 1 ? '' : 's'}
      </span>
      <span>
        {stats.questions} question{stats.questions === 1 ? '' : 's'}
      </span>
      <span>
        {stats.tasksDone}/{stats.tasksTotal} tasks done
      </span>
      <span className="inline-flex items-center gap-1">
        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
        Updated {formatDate(project.updatedAt)}
      </span>
    </div>
  );

  const actions = (
    <div className="ws-project-card-actions">
      <Link
        to={`/projects/${project.id}`}
        className="ws-btn ws-btn-primary ws-btn-sm"
        aria-label={`Open project ${project.title}`}
      >
        Open
        <ArrowUpRight aria-hidden="true" />
      </Link>
      {onEdit && (
        <button
          type="button"
          className="ws-icon-btn ws-icon-btn--light"
          onClick={() => onEdit(project)}
          aria-label={`Edit project ${project.title}`}
          title="Edit project"
        >
          <Edit3 className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {onArchive && project.status !== 'Archived' && (
        <button
          type="button"
          className="ws-icon-btn ws-icon-btn--light"
          onClick={() => onArchive(project)}
          aria-label={`Archive project ${project.title}`}
          title="Archive project"
        >
          <Archive className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          className="ws-icon-btn ws-icon-btn--light"
          onClick={() => onDelete(project)}
          aria-label={`Delete project ${project.title}`}
          title="Delete project"
        >
          <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const stage = (
    <span className="ws-project-card-stage">
      Stage: {project.research_stage || (project.status === 'Archived' ? 'Archived' : 'Active')}
    </span>
  );

  if (view === 'list') {
    return (
      <article className="ws-card ws-project-card ws-project-card--list">
        {heading}
        <div className="w-full md:w-48">{progress}</div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {stage}
          {actions}
        </div>
      </article>
    );
  }

  return (
    <article className="ws-card ws-project-card">
      {heading}
      {progress}
      {meta}
      <div className="ws-project-card-foot">
        {stage}
        {actions}
      </div>
    </article>
  );
}

function toneFromStatus(status: string): 'blue' | 'green' | 'amber' | 'purple' | 'slate' {
  if (status === 'Completed') return 'green';
  if (status === 'Analysis') return 'purple';
  if (status === 'Research in Progress') return 'blue';
  if (status === 'Literature Review') return 'amber';
  if (status === 'Archived') return 'slate';
  return 'blue';
}

export function ProjectActionsMenu({ children }: { children?: ReactNode }) {
  return <div className="flex items-center gap-1">{children}</div>;
}
