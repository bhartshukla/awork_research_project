import type {
  GapAnalysisRecord,
  ProjectWorkspaceData,
  ResearchNote,
  ResearchProject,
  ResearchReportRecord,
  SavedPaper,
} from '../../types/workspace';

export interface StageResult {
  key: string;
  label: string;
  done: boolean;
  detail: string;
}

export const RESEARCH_STAGES: { key: string; label: string; description: string }[] = [
  {
    key: 'topic',
    label: 'Topic selection',
    description: 'Project title plus a research objective or description.',
  },
  {
    key: 'literature_discovery',
    label: 'Literature discovery',
    description: 'At least one saved paper linked to the project.',
  },
  {
    key: 'literature_review',
    label: 'Literature review',
    description: 'A linked paper marked as read, or a project note/report created.',
  },
  {
    key: 'gap_identification',
    label: 'Gap identification',
    description: 'A completed gap analysis linked to the project.',
  },
  {
    key: 'research_question',
    label: 'Research question',
    description: 'A saved project question or selected evidence-linked question.',
  },
  {
    key: 'methodology',
    label: 'Methodology',
    description: 'Approach, design, and either data collection or analysis recorded.',
  },
  {
    key: 'dataset',
    label: 'Dataset',
    description: 'At least one dataset candidate added (not rejected).',
  },
  {
    key: 'research_planning',
    label: 'Research planning',
    description: 'At least one task or milestone saved.',
  },
];

export function projectPapers(projectId: string, papers: SavedPaper[]): SavedPaper[] {
  return papers.filter((paper) => paper.project_ids?.includes(projectId));
}

export function projectAnalyses(
  projectId: string,
  analyses: GapAnalysisRecord[]
): GapAnalysisRecord[] {
  return analyses.filter((analysis) => analysis.request?.project_id === projectId);
}

export function projectNotes(projectId: string, notes: ResearchNote[]): ResearchNote[] {
  return notes.filter((note) => note.project_id === projectId);
}

export function projectReports(
  projectId: string,
  reports: ResearchReportRecord[]
): ResearchReportRecord[] {
  return reports.filter((report) => report.project_id === projectId);
}

export function emptyWorkspace(): ProjectWorkspaceData {
  return {
    methodology: {
      approach: '',
      design: '',
      variables: '',
      population: '',
      sampling: '',
      data_collection: '',
      analysis: '',
      feasibility_notes: '',
    },
    datasets: [],
    tasks: [],
    milestones: [],
    decisions: [],
    selected_questions: [],
    copilot_threads: [],
  };
}

export function computeResearchProgress(
  project: ResearchProject,
  papers: SavedPaper[],
  analyses: GapAnalysisRecord[],
  notes: ResearchNote[],
  reports: ResearchReportRecord[],
  workspace: ProjectWorkspaceData | undefined
): { stages: StageResult[]; completed: number; total: number; percent: number } {
  const ws = workspace ?? emptyWorkspace();
  const linkedPapers = projectPapers(project.id, papers);
  const linkedAnalyses = projectAnalyses(project.id, analyses);
  const linkedNotes = projectNotes(project.id, notes);
  const linkedReports = projectReports(project.id, reports);
  const methodology = ws.methodology;
  const activeDatasets = ws.datasets.filter((dataset) => dataset.status !== 'rejected');
  const completedAnalysis = linkedAnalyses.find((analysis) =>
    ['completed', 'partial', 'no_results'].includes(analysis.status)
  );

  const stages: StageResult[] = [
    {
      key: 'topic',
      label: 'Topic selection',
      done: Boolean(
        project.title.trim() &&
          (project.research_objective?.trim() || project.description?.trim())
      ),
      detail:
        project.research_objective?.trim() || project.description?.trim()
          ? 'Research objective recorded'
          : 'Add a research objective',
    },
    {
      key: 'literature_discovery',
      label: 'Literature discovery',
      done: linkedPapers.length > 0,
      detail:
        linkedPapers.length > 0
          ? `${linkedPapers.length} saved paper${linkedPapers.length === 1 ? '' : 's'} linked`
          : 'No linked papers yet',
    },
    {
      key: 'literature_review',
      label: 'Literature review',
      done:
        linkedPapers.some((paper) => paper.is_read) ||
        linkedNotes.length > 0 ||
        linkedReports.length > 0,
      detail:
        linkedPapers.some((paper) => paper.is_read)
          ? `${linkedPapers.filter((paper) => paper.is_read).length} paper(s) marked read`
          : linkedNotes.length > 0
            ? `${linkedNotes.length} project note(s)`
            : linkedReports.length > 0
              ? `${linkedReports.length} report(s)`
              : 'Mark a paper read or add a note',
    },
    {
      key: 'gap_identification',
      label: 'Gap identification',
      done: Boolean(completedAnalysis),
      detail: completedAnalysis
        ? `${completedAnalysis.gaps?.length ?? 0} candidate gap(s) from ${completedAnalysis.papers?.length ?? 0} paper(s)`
        : linkedAnalyses.length > 0
          ? 'Analysis has not completed yet'
          : 'Run a gap analysis for this project',
    },
    {
      key: 'research_question',
      label: 'Research question',
      done:
        project.research_questions.length > 0 || ws.selected_questions.length > 0,
      detail:
        project.research_questions.length > 0
          ? `${project.research_questions.length} project question(s)`
          : ws.selected_questions.length > 0
            ? `${ws.selected_questions.length} selected evidence-linked question(s)`
            : 'Save or select a research question',
    },
    {
      key: 'methodology',
      label: 'Methodology',
      done: Boolean(
        methodology.approach.trim() &&
          methodology.design.trim() &&
          (methodology.analysis.trim() || methodology.data_collection.trim())
      ),
      detail:
        methodology.approach.trim() && methodology.design.trim()
          ? `${methodology.approach} · ${methodology.design}`
          : 'Record approach, design and analysis/data collection',
    },
    {
      key: 'dataset',
      label: 'Dataset',
      done: activeDatasets.length > 0,
      detail:
        activeDatasets.length > 0
          ? `${activeDatasets.length} dataset candidate(s) or verified source(s)`
          : 'Add a dataset candidate with access and suitability notes',
    },
    {
      key: 'research_planning',
      label: 'Research planning',
      done: ws.tasks.length > 0 || ws.milestones.length > 0,
      detail:
        ws.tasks.length > 0 || ws.milestones.length > 0
          ? `${ws.tasks.length} task(s) · ${ws.milestones.length} milestone(s)`
          : 'Add tasks and milestones',
    },
  ];

  const completed = stages.filter((stage) => stage.done).length;
  return {
    stages,
    completed,
    total: stages.length,
    percent: Math.round((completed / stages.length) * 100),
  };
}

export function nextRecommendedAction(
  project: ResearchProject,
  papers: SavedPaper[],
  analyses: GapAnalysisRecord[],
  notes: ResearchNote[],
  reports: ResearchReportRecord[],
  workspace: ProjectWorkspaceData | undefined
): { title: string; description: string; tab: string } {
  const ws = workspace ?? emptyWorkspace();
  const progress = computeResearchProgress(project, papers, analyses, notes, reports, ws);
  const incomplete = progress.stages.find((stage) => !stage.done);
  if (!incomplete) {
    return {
      title: 'Review decisions and prepare your report',
      description:
        'All eight tracked stages have recorded evidence. Review the decision log, verify evidence, and export a report.',
      tab: 'overview',
    };
  }
  switch (incomplete.key) {
    case 'topic':
      return {
        title: 'Clarify the research objective',
        description: 'Add a concise objective so literature and gap checks stay scoped.',
        tab: 'overview',
      };
    case 'literature_discovery':
      return {
        title: 'Collect literature for this project',
        description: 'Search academic sources and save relevant papers into this project.',
        tab: 'literature',
      };
    case 'literature_review': {
      const linked = projectPapers(project.id, papers);
      return {
        title: 'Review saved literature',
        description:
          linked.length > 0
            ? 'Read saved papers, mark relevant ones as read, or capture notes with their limitations.'
            : 'Save papers first, then mark them read and capture notes.',
        tab: 'literature',
      };
    }
    case 'gap_identification':
      return {
        title: 'Run an evidence-backed gap analysis',
        description:
          'Retrieve papers for this project and inspect author-reported limitations, gaps and coverage.',
        tab: 'gaps',
      };
    case 'research_question':
      return {
        title: 'Turn verified evidence into a research question',
        description:
          'Review evidence-linked question suggestions, then save and justify the one you choose.',
        tab: 'questions',
      };
    case 'methodology':
      return {
        title: 'Draft a methodology that fits your question',
        description:
          'Choose an approach, design and data/analysis plan consistent with your saved evidence.',
        tab: 'methodology',
      };
    case 'dataset':
      return {
        title: 'Identify dataset candidates',
        description:
          'Add candidate datasets with source, access requirements, licensing and suitability.',
        tab: 'datasets',
      };
    default:
      return {
        title: 'Create a research plan',
        description: 'Break the work into tasks and milestones, then track progress.',
        tab: 'plan',
      };
  }
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} d ago`;
  return formatDate(value);
}

export function statusTone(status: string): string {
  if (status === 'Archived') return 'ws-toneslate';
  if (status === 'Completed') return 'ws-tonegreen';
  if (status === 'Analysis') return 'ws-tonepurple';
  if (status === 'Research in Progress') return 'ws-toneblue';
  if (status === 'Literature Review') return 'ws-toneyellow';
  return 'ws-toneslate';
}

export function activityMeta(type: string): { label: string; tone: string } {
  switch (type) {
    case 'project_created':
      return { label: 'Project created', tone: 'blue' };
    case 'project_updated':
      return { label: 'Project updated', tone: 'slate' };
    case 'paper_saved':
      return { label: 'Paper added', tone: 'green' };
    case 'paper_analyzed':
      return { label: 'Paper analyzed', tone: 'purple' };
    case 'workspace_updated':
      return { label: 'Workspace saved', tone: 'amber' };
    default:
      return { label: 'Activity', tone: 'slate' };
  }
}

export function splitCommaList(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function splitLineList(value: string): string[] {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function newId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function truncateText(value: string, max = 240): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trimEnd()}…`;
}

export function gapPriority(finding: {
  gap_class?: string;
  evidence_strength?: string;
  contradictory_evidence?: unknown[];
}): { label: string; tone: string } {
  if (
    finding.gap_class === 'unverified_candidate' ||
    finding.evidence_strength === 'limited'
  ) {
    return { label: 'Needs verification', tone: 'amber' };
  }
  if ((finding.contradictory_evidence?.length ?? 0) > 0) {
    return { label: 'Has counter-evidence', tone: 'red' };
  }
  return { label: 'Supported in corpus', tone: 'green' };
}
