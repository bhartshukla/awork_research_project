import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Database,
  FileText,
  Gavel,
  History,
  ListChecks,
  MessageCircleQuestion,
  Target,
} from 'lucide-react';
import type { GapEvidenceExcerpt, GapCoverage } from '../../../types';
import type {
  GapAnalysisRecord,
  ResearchProject,
  ResearchReportRecord,
} from '../../../types/workspace';
import { useWorkspace } from '../useWorkspace';
import {
  activityMeta,
  computeResearchProgress,
  formatDate,
  formatRelative,
  nextRecommendedAction,
  projectAnalyses,
  projectNotes,
  projectPapers,
  projectReports,
  truncateText,
} from '../workspaceMetrics';
import { STAGE_ICONS } from '../workspaceNav';
import { Badge, SectionCard, type BadgeTone } from './WorkspaceUi';
import { ResearchMetrics, type MetricItem } from './ResearchMetrics';

const TAB_LABELS: Record<string, string> = {
  overview: 'Overview',
  literature: 'Literature',
  evidence: 'Evidence',
  gaps: 'Gap Explorer',
  questions: 'Research Questions',
  methodology: 'Methodology',
  datasets: 'Datasets',
  plan: 'Research Plan',
  copilot: 'AI Copilot',
};

function decisionStatusLabel(status: string): string {
  if (status === 'suggested') return 'Pending approval';
  if (status === 'accepted') return 'Accepted';
  if (status === 'rejected') return 'Rejected';
  return 'Saved';
}

function decisionStatusTone(status: string): BadgeTone {
  if (status === 'accepted') return 'green';
  if (status === 'rejected') return 'slate';
  if (status === 'suggested') return 'amber';
  return 'blue';
}

function decisionSourceLabel(source: string): string {
  if (source === 'ai_copilot') return 'AI suggestion · not evidence';
  if (source === 'gap_analysis') return 'From gap analysis';
  return 'Researcher';
}

function collectEvidenceSummary(analyses: GapAnalysisRecord[]): {
  total: number;
  fullText: number;
  needsVerification: number;
} {
  const map = new Map<string, GapEvidenceExcerpt>();
  const addMany = (items: GapEvidenceExcerpt[] | undefined) => {
    for (const item of items ?? []) {
      if (item?.id && !map.has(item.id)) map.set(item.id, item);
    }
  };
  for (const analysis of analyses) {
    addMany(analysis.evidence);
    addMany(analysis.limitations);
    addMany(analysis.future_work);
    for (const gap of analysis.gaps ?? []) {
      addMany(gap.evidence);
      for (const contrary of gap.contradictory_evidence ?? []) {
        addMany(contrary.evidence ? [contrary.evidence] : []);
      }
    }
    for (const question of analysis.questions ?? []) addMany(question.evidence);
  }
  const all = Array.from(map.values());
  return {
    total: all.length,
    fullText: all.filter((item) => item.access_level === 'full_text').length,
    needsVerification: all.filter(
      (item) => item.truncated || item.access_level !== 'full_text'
    ).length,
  };
}

function coverageSummary(coverage: GapCoverage | undefined): string {
  if (!coverage) return 'Coverage not reported';
  return `${coverage.corpus_size} retrieved paper(s) · ${coverage.papers_full_text_retrieved} full-text · ${coverage.papers_abstract_only} abstract-only · ${coverage.papers_metadata_only} metadata-only`;
}

export function ProjectOverviewTab({
  project,
  onOpenTab,
}: {
  project: ResearchProject;
  onOpenTab: (tab: string) => void;
}) {
  const { papers, notes, reports, gapAnalyses, workspaces, activities } = useWorkspace();
  const ws = workspaces[project.id];

  const linkedPapers = useMemo(
    () => projectPapers(project.id, papers),
    [project.id, papers]
  );
  const linkedAnalyses = useMemo(
    () => projectAnalyses(project.id, gapAnalyses),
    [project.id, gapAnalyses]
  );
  const linkedNotes = useMemo(
    () => projectNotes(project.id, notes),
    [project.id, notes]
  );
  const linkedReports = useMemo(
    () => projectReports(project.id, reports),
    [project.id, reports]
  );

  const progress = computeResearchProgress(
    project,
    papers,
    gapAnalyses,
    notes,
    reports,
    ws
  );
  const nextAction = nextRecommendedAction(
    project,
    papers,
    gapAnalyses,
    notes,
    reports,
    ws
  );

  const evidence = useMemo(
    () => collectEvidenceSummary(linkedAnalyses),
    [linkedAnalyses]
  );

  const projectActivities = useMemo(
    () =>
      activities
        .filter((activity) => activity.entityId === project.id)
        .sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        .slice(0, 5),
    [activities, project.id]
  );

  if (!ws) {
    return (
      <SectionCard>
        <div className="flex items-center gap-2 text-xs text-[var(--ws-muted)]" role="status">
          Loading the project workspace…
        </div>
      </SectionCard>
    );
  }

  const readPapers = linkedPapers.filter((paper) => paper.is_read).length;
  const completedAnalyses = linkedAnalyses.filter((analysis) =>
    ['completed', 'partial', 'no_results'].includes(analysis.status)
  ).length;
  const completedGapAnalyses = linkedAnalyses.filter((analysis) =>
    ['completed', 'partial'].includes(analysis.status)
  ).length;
  const pendingGapAnalyses = linkedAnalyses.length - completedGapAnalyses;
  const activeDatasets = ws.datasets.filter((dataset) => dataset.status !== 'rejected');
  const verifiedDatasets = ws.datasets.filter((dataset) => dataset.status === 'verified');
  const doneTasks = ws.tasks.filter((task) => task.status === 'done').length;
  const openTasks = ws.tasks.length - doneTasks;
  const pendingDecisions = ws.decisions.filter(
    (decision) => decision.status === 'suggested'
  ).length;
  const selectedQuestions = ws.selected_questions;
  const methodology = ws.methodology;

  const metrics: MetricItem[] = [
    {
      label: 'Linked papers',
      value: linkedPapers.length,
      note: `${readPapers} marked read`,
      icon: BookOpen,
      tone: 'blue',
    },
    {
      label: 'Gap analyses',
      value: linkedAnalyses.length,
      note: `${completedAnalyses} completed`,
      icon: Compass,
      tone: 'purple',
    },
    {
      label: 'Evidence excerpts',
      value: evidence.total,
      note: `${evidence.fullText} full-text · ${evidence.needsVerification} need verification`,
      icon: FileText,
      tone: evidence.total === 0 ? 'blue' : evidence.needsVerification > 0 ? 'amber' : 'green',
    },
    {
      label: 'Selected questions',
      value: selectedQuestions.length,
      note: `${project.research_questions.length} project-level question(s) recorded`,
      icon: MessageCircleQuestion,
      tone: 'purple',
    },
    {
      label: 'Tasks done',
      value: `${doneTasks}/${ws.tasks.length}`,
      note: openTasks > 0 ? `${openTasks} open task(s)` : 'No open tasks',
      icon: ListChecks,
      tone: 'blue',
    },
    {
      label: 'Dataset candidates',
      value: activeDatasets.length,
      note: `${verifiedDatasets.length} verified by researcher`,
      icon: Database,
      tone: 'green',
    },
    {
      label: 'Decisions pending approval',
      value: pendingDecisions,
      note: `${ws.decisions.length} decision record(s) in the log`,
      icon: Gavel,
      tone: pendingDecisions > 0 ? 'amber' : 'blue',
    },
    {
      label: 'Research stages',
      value: `${progress.completed}/${progress.total}`,
      note: `${progress.percent}% evidenced`,
      icon: Target,
      tone: 'green',
    },
  ];

  const sortedDecisions = [...ws.decisions].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return (
    <div className="space-y-5">
      {project.status === 'Archived' && (
        <div className="ws-alert ws-alert--info" role="status">
          <AlertTriangle aria-hidden="true" />
          <div>
            <strong>This project is archived.</strong> Its papers, evidence, decisions and plans
            are preserved, but it is excluded from active project pickers and default selection.
            Use “Edit project” to change its status.
          </div>
        </div>
      )}

      <ResearchMetrics items={metrics} />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <SectionCard
            title="Next recommended action"
            description="Reflects the first research stage that lacks recorded evidence in this project. It suggests a step; it never creates data or claims research progress without evidence."
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="ws-eyebrow">Suggested next step</div>
                <h3 className="mt-1 text-[15px] font-bold leading-snug text-[var(--ws-ink)]">
                  {nextAction.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                  {nextAction.description}
                </p>
              </div>
              {nextAction.tab !== 'overview' ? (
                <button
                  type="button"
                  className="ws-btn ws-btn-primary"
                  onClick={() => onOpenTab(nextAction.tab)}
                >
                  Open {TAB_LABELS[nextAction.tab] ?? nextAction.tab}{' '}
                  <ArrowRight aria-hidden="true" />
                </button>
              ) : (
                <span className="rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3 py-2 text-[11.5px] text-[var(--ws-muted)]">
                  Use “Edit project” at the top of this page to record the objective.
                </span>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Research stage checklist"
            description="Each stage is marked evidenced only when matching project records exist. Stages do not measure research quality."
          >
            <ol className="space-y-2.5">
              {progress.stages.map((stage) => {
                const Icon = STAGE_ICONS[stage.key] ?? Circle;
                return (
                  <li
                    key={stage.key}
                    className={`flex items-start gap-3 rounded-[11px] border px-3.5 py-3 ${
                      stage.done
                        ? 'border-[var(--ws-line)] bg-[var(--ws-panel-soft)]'
                        : 'border-[var(--ws-line)] bg-white'
                    }`}
                  >
                    <span
                      className={`mt-0.5 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg ${
                        stage.done
                          ? 'bg-[var(--ws-green-soft)] text-[var(--ws-green)]'
                          : 'bg-[#e9e2d2] text-[var(--ws-muted)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                          {stage.label}
                        </h3>
                        <Badge tone={stage.done ? 'green' : 'slate'}>
                          {stage.done ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Evidence
                              recorded
                            </>
                          ) : (
                            'No evidence yet'
                          )}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                        {stage.detail}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </SectionCard>

          <SectionCard
            title="Selected evidence-linked questions"
            description="Questions you reviewed and selected from gap-analysis evidence. Each keeps its selection reason, linked gap and excerpt links."
            action={
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                onClick={() => onOpenTab('questions')}
              >
                Open Question Builder
              </button>
            }
          >
            {selectedQuestions.length === 0 ? (
              <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
                No evidence-linked questions selected yet. Nothing is auto-selected: review gap
                evidence in the Question Builder and save a question with your reason for choosing
                it. Insufficient evidence is not a reason to invent a question.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {selectedQuestions.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="blue">Researcher-approved question</Badge>
                      {item.ai_assisted && <Badge tone="purple">AI-assisted wording</Badge>}
                      <Badge tone="slate">
                        {item.evidence_ids.length} linked excerpt
                        {item.evidence_ids.length === 1 ? '' : 's'}
                      </Badge>
                      <span className="ml-auto text-[10.5px] text-[var(--ws-muted)]">
                        Selected {formatDate(item.created_at)}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                      {item.question}
                    </p>
                    {item.gap_title && (
                      <p className="mt-1 text-[11px] text-[var(--ws-muted)]">
                        Derived from gap candidate: {item.gap_title}
                      </p>
                    )}
                    {item.reason_for_selection && (
                      <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                        <strong>Why selected:</strong> {item.reason_for_selection}
                      </p>
                    )}
                    {item.rationale && (
                      <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                        <strong>Evidence rationale:</strong> {item.rationale}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Decision log"
            description="Recommendations and decisions recorded in this project, each with its source and approval status. AI recommendations remain pending until you accept or reject them."
            action={
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                onClick={() => onOpenTab('plan')}
              >
                Open Research Plan
              </button>
            }
          >
            {sortedDecisions.length === 0 ? (
              <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
                No decisions recorded yet. Log a decision or save an AI recommendation as pending
                approval from the Research Plan and AI Copilot tabs.
              </p>
            ) : (
              <>
                {pendingDecisions > 0 && (
                  <p className="mb-2.5 flex items-start gap-2 rounded-lg border border-[#e4d2b4] bg-[#fffbf4] px-3 py-2 text-[11.5px] leading-relaxed text-[#8a5a12]">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
                    <span>
                      {pendingDecisions} suggestion{pendingDecisions === 1 ? '' : 's'} awaiting your
                      approval. Pending suggestions are not applied to your project.
                    </span>
                  </p>
                )}
                <ul className="space-y-2.5">
                  {sortedDecisions.slice(0, 4).map((record) => (
                    <li
                      key={record.id}
                      className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={decisionStatusTone(record.status)}>
                          {decisionStatusLabel(record.status)}
                        </Badge>
                        <Badge tone={record.source === 'ai_copilot' ? 'purple' : 'slate'}>
                          {decisionSourceLabel(record.source)}
                        </Badge>
                        <span className="ml-auto text-[10.5px] text-[var(--ws-muted)]">
                          {formatRelative(record.created_at)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12.5px] font-bold leading-snug text-[var(--ws-ink)]">
                        {record.recommendation}
                      </p>
                      {record.reasoning && (
                        <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                          {truncateText(record.reasoning, 220)}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
                {sortedDecisions.length > 4 && (
                  <p className="mt-2.5 text-[11px] text-[var(--ws-muted)]">
                    Showing the 4 most recent of {sortedDecisions.length} decision records.
                  </p>
                )}
              </>
            )}
          </SectionCard>
        </div>

        <div className="space-y-5">
          <SectionCard
            title="Project brief"
            description="Saved project metadata. Edit the project to change any field."
          >
            <dl className="space-y-3 text-xs">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                  Research objective
                </dt>
                <dd className="mt-1 leading-relaxed text-[var(--ws-ink-soft)]">
                  {project.research_objective?.trim() || (
                    <span className="italic text-[var(--ws-muted)]">
                      Not recorded. Add a concise objective so literature, evidence and gap checks
                      stay scoped.
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                  Description / scope notes
                </dt>
                <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-[var(--ws-ink-soft)]">
                  {project.description?.trim() || (
                    <span className="italic text-[var(--ws-muted)]">Not recorded</span>
                  )}
                </dd>
              </div>
              <div className="ws-grid ws-grid-2 gap-3">
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Status
                  </dt>
                  <dd className="mt-1">
                    <Badge tone={project.status === 'Archived' ? 'slate' : 'blue'}>
                      {project.status}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Research stage
                  </dt>
                  <dd className="mt-1">
                    <Badge tone="slate">{project.research_stage || 'Not recorded'}</Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Field / domain
                  </dt>
                  <dd className="mt-1 text-[var(--ws-ink-soft)]">
                    {project.research_domain?.trim() || 'Not recorded'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Academic discipline
                  </dt>
                  <dd className="mt-1 text-[var(--ws-ink-soft)]">
                    {project.academic_discipline?.trim() || 'Not recorded'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Publication years of interest
                  </dt>
                  <dd className="mt-1 text-[var(--ws-ink-soft)]">
                    {project.year_from || project.year_to
                      ? `${project.year_from ?? 'any'} – ${project.year_to ?? 'any'}`
                      : 'Not restricted'}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                    Project dates
                  </dt>
                  <dd className="mt-1 text-[var(--ws-ink-soft)]">
                    Created {formatDate(project.createdAt)}
                    <br />
                    Updated {formatRelative(project.updatedAt)}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
                  Keywords
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {project.keywords.length > 0 ? (
                    project.keywords.map((keyword) => (
                      <Badge key={keyword} tone="slate">
                        {keyword}
                      </Badge>
                    ))
                  ) : (
                    <span className="italic text-[var(--ws-muted)]">None recorded</span>
                  )}
                </dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            title="Project questions"
            description="Questions entered on the project record. Evidence-linked questions you select are shown separately."
            action={
              <button
                type="button"
                className="ws-btn ws-btn-outline ws-btn-sm"
                onClick={() => onOpenTab('questions')}
              >
                Question Builder
              </button>
            }
          >
            {project.research_questions.length === 0 ? (
              <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
                No project-level questions recorded. Add them via “Edit project” or select an
                evidence-linked question you have reviewed.
              </p>
            ) : (
              <ol className="list-decimal space-y-2 pl-5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                {project.research_questions.map((question, index) => (
                  <li key={`${question}-${index}`}>{question}</li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard
            title="Methodology snapshot"
            description="Researcher-entered plan fields. A blank field means not yet decided."
            action={
              <button
                type="button"
                className="ws-btn ws-btn-ghost ws-btn-sm"
                onClick={() => onOpenTab('methodology')}
              >
                Open
              </button>
            }
          >
            <dl className="space-y-2 text-[11.5px]">
              <BriefRow label="Approach" value={methodology.approach} />
              <BriefRow label="Design" value={methodology.design} />
              <BriefRow label="Population" value={methodology.population} />
              <BriefRow label="Sampling" value={methodology.sampling} />
              <BriefRow label="Data collection" value={methodology.data_collection} />
              <BriefRow label="Analysis" value={methodology.analysis} />
              <BriefRow label="Feasibility / ethics" value={methodology.feasibility_notes} />
            </dl>
          </SectionCard>
        </div>
      </div>

      <div className="ws-grid ws-grid-2 items-start">
        <SectionCard
          title="Project notes"
          description={`${linkedNotes.length} note${linkedNotes.length === 1 ? '' : 's'} linked to this project. Notes capture evidence findings; they are not proof of a gap.`}
          action={
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={() => onOpenTab('gaps')}
            >
              Gap Explorer
            </button>
          }
        >
          {linkedNotes.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
              No project notes yet. Save gap-analysis findings as a note in the Gap Explorer to
              keep the evidence rationale with this project.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {linkedNotes.slice(0, 5).map((note) => (
                <li
                  key={note.id}
                  className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="blue">Note</Badge>
                    <span className="text-[10.5px] text-[var(--ws-muted)]">
                      {formatDate(note.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-[12.5px] font-bold leading-snug text-[var(--ws-ink)]">
                    {note.title}
                  </h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                    {truncateText(note.content, 200)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {linkedNotes.length > 5 && (
            <p className="mt-2.5 text-[11px] text-[var(--ws-muted)]">
              Showing the 5 most recent of {linkedNotes.length} project notes.
            </p>
          )}
        </SectionCard>

        <SectionCard
          title="Project reports"
          description={`${linkedReports.length} report${linkedReports.length === 1 ? '' : 's'} linked to this project.`}
          action={
            <button
              type="button"
              className="ws-btn ws-btn-ghost ws-btn-sm"
              onClick={() => onOpenTab('gaps')}
            >
              Gap Explorer
            </button>
          }
        >
          {linkedReports.length === 0 ? (
            <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
              No project reports yet. Create a report from a completed gap analysis to keep
              selected findings and their supporting excerpts together.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {linkedReports.slice(0, 5).map((report: ResearchReportRecord) => {
                const aiSections = report.sections.filter((section) => section.is_ai_draft).length;
                return (
                  <li
                    key={report.id}
                    className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="blue">Report</Badge>
                      <Badge tone="slate">{report.paper_ids.length} paper(s)</Badge>
                      {aiSections > 0 && (
                        <Badge tone="purple">{aiSections} AI-drafted section(s)</Badge>
                      )}
                      <span className="ml-auto text-[10.5px] text-[var(--ws-muted)]">
                        {formatDate(report.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[12.5px] font-bold leading-snug text-[var(--ws-ink)]">
                      {report.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-[var(--ws-muted)]">
                      {report.sections.length} section(s) recorded
                      {aiSections > 0
                        ? ' · AI-drafted sections need verification before use'
                        : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
          {linkedReports.length > 5 && (
            <p className="mt-2.5 text-[11px] text-[var(--ws-muted)]">
              Showing the 5 most recent of {linkedReports.length} project reports.
            </p>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Recent project activity"
        description="Recorded actions tied to this project. Activity is a chronological trail of actions, not an audit of research quality."
        action={
          <Link to="/activity" className="ws-btn ws-btn-outline ws-btn-sm">
            <History aria-hidden="true" /> All activity
          </Link>
        }
      >
        {projectActivities.length === 0 ? (
          <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
            No recorded activity for this project yet. Editing the project or saving workspace
            changes will appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {projectActivities.map((activity) => {
              const meta = activityMeta(activity.type);
              return (
                <li
                  key={activity.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ws-line)] pb-2 text-[11.5px] last:border-b-0 last:pb-0"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Badge
                      tone={
                        meta.tone === 'green' ||
                        meta.tone === 'amber' ||
                        meta.tone === 'blue' ||
                        meta.tone === 'purple' ||
                        meta.tone === 'red'
                          ? meta.tone
                          : 'slate'
                      }
                    >
                      {meta.label}
                    </Badge>
                    <span className="truncate text-[var(--ws-ink-soft)]">{activity.title}</span>
                  </span>
                  <span className="text-[10.5px] text-[var(--ws-muted)]">
                    {formatRelative(activity.createdAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <p className="flex items-start gap-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
        <Circle className="mt-0.5 h-3 w-3 flex-shrink-0" aria-hidden="true" />
        <span>
          Corpus coverage for linked analyses:{' '}
          {linkedAnalyses.length === 0
            ? 'no linked analyses yet.'
            : linkedAnalyses
                .map((analysis) => coverageSummary(analysis.coverage))
                .join(' | ')}
          . Retrieval coverage is not a claim of completeness: {evidence.needsVerification}{' '}
          excerpt{evidence.needsVerification === 1 ? '' : 's'} currently marked or requiring
          verification ({evidence.total} unique).
        </span>
      </p>

      {pendingGapAnalyses > 0 && (
        <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
          {pendingGapAnalyses} linked gap analysis record{pendingGapAnalyses === 1 ? '' : 'es'} is
          not in a completed state; their evidence may still be updating.
        </p>
      )}
    </div>
  );
}

function BriefRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2">
      <dt className="w-[110px] flex-shrink-0 font-semibold text-[var(--ws-muted)]">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-[var(--ws-ink-soft)]">
        {value.trim() || <span className="italic text-[var(--ws-muted)]">Not decided</span>}
      </dd>
    </div>
  );
}
