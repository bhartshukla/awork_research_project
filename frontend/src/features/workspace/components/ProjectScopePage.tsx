import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, FolderKanban, Plus } from 'lucide-react';
import type { ResearchProject } from '../../../types/workspace';
import { useWorkspace } from '../useWorkspace';
import {
  computeResearchProgress,
  projectAnalyses,
  projectPapers,
} from '../workspaceMetrics';
import { Badge, EmptyState, PageHeader, ProgressBar } from './WorkspaceUi';

export function ProjectScopePage({
  eyebrow,
  title,
  description,
  workspaceTab,
  render,
}: {
  eyebrow: ReactNode;
  title: string;
  description: string;
  workspaceTab?: string;
  render: (project: ResearchProject) => ReactNode;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { projects, papers, notes, reports, gapAnalyses, workspaces } = useWorkspace();

  const requested = searchParams.get('project');
  const sorted = [...projects].sort((a, b) => {
    const archivedA = a.status === 'Archived' ? 1 : 0;
    const archivedB = b.status === 'Archived' ? 1 : 0;
    if (archivedA !== archivedB) return archivedA - archivedB;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
  const project =
    sorted.find((item) => item.id === requested) ?? sorted[0] ?? null;

  const selectProject = (id: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('project', id);
    setSearchParams(next, { replace: true });
  };

  if (!project) {
    return (
      <>
        <PageHeader eyebrow={eyebrow} title={title} description={description} />
        <EmptyState
          icon={FolderKanban}
          title="Create a research project first"
          description="This tool is project-aware: evidence, questions, methodology, datasets and plans are stored in a project workspace. Create a project to begin."
          action={
            <Link to="/projects?new=1" className="ws-btn ws-btn-primary ws-btn-sm">
              <Plus aria-hidden="true" /> Create research project
            </Link>
          }
        />
      </>
    );
  }

  const workspace = workspaces[project.id];
  const progress = computeResearchProgress(
    project,
    papers,
    gapAnalyses,
    notes,
    reports,
    workspace
  );
  const linkedPapers = projectPapers(project.id, papers).length;
  const linkedAnalyses = projectAnalyses(project.id, gapAnalyses).length;

  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Link
            to={`/projects/${project.id}${workspaceTab ? `?tab=${workspaceTab}` : ''}`}
            className="ws-btn ws-btn-primary"
          >
            Open project workspace <ArrowUpRight aria-hidden="true" />
          </Link>
        }
      />

      <div className="ws-scope-band">
        <div className="ws-scope-lead">
          <label className="ws-label" htmlFor="scope-project">
            Active research project
          </label>
          <select
            id="scope-project"
            className="ws-select"
            value={project.id}
            onChange={(event) => selectProject(event.target.value)}
          >
            {sorted.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title} ({item.status})
              </option>
            ))}
          </select>
          <div className="ws-scope-facts">
            <Badge tone={project.status === 'Archived' ? 'slate' : 'blue'}>
              {project.status}
            </Badge>
            <span>{linkedPapers} linked paper(s)</span>
            <span aria-hidden="true">·</span>
            <span>{linkedAnalyses} gap analysis/es</span>
            <Link
              to={`/projects/${project.id}`}
              className="ws-link ml-auto text-[11.5px]"
            >
              Project overview
            </Link>
          </div>
        </div>
        <div className="ws-scope-meter">
          <div className="ws-scope-meter-head">
            <span>
              {progress.completed}/{progress.total} research stages evidenced
            </span>
            <strong>{progress.percent}%</strong>
          </div>
          <ProgressBar percent={progress.percent} label={`${project.title} progress`} />
        </div>
        {project.research_objective && (
          <p className="ws-scope-objective">
            <strong>Objective:</strong> {project.research_objective}
          </p>
        )}
      </div>

      {render(project)}
    </>
  );
}
