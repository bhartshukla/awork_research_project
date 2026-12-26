import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CircleDot,
  Flag,
  ListChecks,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
  Trash2,
  Edit3,
  Gavel,
} from 'lucide-react';
import type {
  DecisionRecord,
  ProjectWorkspaceData,
  WorkspaceMilestone,
  WorkspaceTask,
} from '../../../types/workspace';
import {
  workspaceApi,
  workspaceErrorMessage,
  emptyWorkspaceData,
} from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import {
  computeResearchProgress,
  formatRelative,
  newId,
  projectAnalyses,
  projectPapers,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorPanel,
  Field,
  InlineSpinner,
  Modal,
  ProgressBar,
  SectionCard,
  type BadgeTone,
} from './WorkspaceUi';
import { AIInsightCard, AIStatusNotice } from './AIInsightCard';
import { ResearchTimeline, type TimelineItem } from './ResearchTimeline';

const STAGE_NAMES = [
  'Topic selection',
  'Literature discovery',
  'Literature review',
  'Gap identification',
  'Research question',
  'Methodology',
  'Dataset',
  'Research planning',
];

const PRIORITY_OPTIONS = ['low', 'medium', 'high'] as const;
const TASK_STATUS_OPTIONS = ['todo', 'in_progress', 'done'] as const;

function priorityLabel(priority: string): string {
  if (priority === 'high') return 'High priority';
  if (priority === 'low') return 'Low priority';
  return 'Medium priority';
}

function priorityTone(priority: string): BadgeTone {
  if (priority === 'high') return 'red';
  if (priority === 'low') return 'slate';
  return 'amber';
}

function taskStatusLabel(status: string): string {
  if (status === 'done') return 'Done';
  if (status === 'in_progress') return 'In progress';
  return 'To do';
}

function taskStatusTone(status: string): BadgeTone {
  if (status === 'done') return 'green';
  if (status === 'in_progress') return 'blue';
  return 'slate';
}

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

function decisionSourceLabel(record: DecisionRecord): string {
  if (record.source === 'ai_copilot') return 'AI suggestion · not evidence';
  if (record.source === 'gap_analysis') return 'From gap analysis';
  return 'Researcher';
}

function decisionSourceTone(record: DecisionRecord): BadgeTone {
  if (record.source === 'ai_copilot') return 'purple';
  if (record.source === 'gap_analysis') return 'blue';
  return 'slate';
}

function parseDueDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const date = new Date(`${trimmed}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return trimmed;
}

function startOfToday(): number {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function dueDateState(dueDate: string | null, done: boolean): 'done' | 'overdue' | 'today' | 'open' {
  if (done) return 'done';
  const parsed = parseDueDate(dueDate ?? '');
  if (!parsed) return 'open';
  const time = new Date(`${parsed}T00:00:00`).getTime();
  const today = startOfToday();
  if (time < today) return 'overdue';
  if (time === today) return 'today';
  return 'open';
}

function formatDueDate(value: string | null): string {
  const parsed = parseDueDate(value ?? '');
  if (!parsed) return 'No due date';
  return new Date(`${parsed}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function createsCycle(taskId: string, deps: string[], tasks: WorkspaceTask[]): boolean {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const stack = [...deps];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop() as string;
    if (id === taskId) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    const dependency = byId.get(id);
    if (dependency?.depends_on) stack.push(...dependency.depends_on);
  }
  return false;
}

function parsePlanSuggestions(text: string): string[] {
  const items: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const match = line.match(/^(?:\d+[.)]|[-*•])\s+(.+)$/);
    if (!match) continue;
    const cleaned = match[1]
      .replace(/^\*\*|\*\*$/g, '')
      .replace(/^["'“]|["'”]$/g, '')
      .trim();
    if (cleaned.length >= 4) items.push(cleaned.slice(0, 280));
    if (items.length >= 12) break;
  }
  return items;
}

type TaskModalState =
  | { mode: 'create' }
  | { mode: 'edit'; task: WorkspaceTask }
  | null;

type MilestoneModalState =
  | { mode: 'create' }
  | { mode: 'edit'; milestone: WorkspaceMilestone }
  | null;

export function PlanningPanel({ projectId }: { projectId: string }) {
  const {
    projects,
    papers,
    notes,
    reports,
    gapAnalyses,
    workspaces,
    aiStatus,
    saveWorkspace,
    reloadAiStatus,
  } = useWorkspace();
  const project = projects.find((item) => item.id === projectId);
  const ws = workspaces[projectId] ?? emptyWorkspaceData();
  const tasks = ws.tasks;
  const milestones = ws.milestones;
  const decisions = ws.decisions;

  const [taskModal, setTaskModal] = useState<TaskModalState>(null);
  const [milestoneModal, setMilestoneModal] = useState<MilestoneModalState>(null);
  const [deleteTask, setDeleteTask] = useState<WorkspaceTask | null>(null);
  const [deleteMilestone, setDeleteMilestone] = useState<WorkspaceMilestone | null>(null);
  const [deleteDecision, setDeleteDecision] = useState<DecisionRecord | null>(null);
  const [decisionModal, setDecisionModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiPlanText, setAiPlanText] = useState<string | null>(null);
  const [aiPlanModel, setAiPlanModel] = useState('');
  const [aiPlanError, setAiPlanError] = useState<string | null>(null);
  const [aiPlanBusy, setAiPlanBusy] = useState(false);
  const [selectedSteps, setSelectedSteps] = useState<string[]>([]);
  const [rechecking, setRechecking] = useState(false);

  useEffect(() => {
    setTaskModal(null);
    setMilestoneModal(null);
    setDeleteTask(null);
    setDeleteMilestone(null);
    setDeleteDecision(null);
    setDecisionModal(false);
    setNotice(null);
    setError(null);
    setAiPlanText(null);
    setAiPlanError(null);
    setSelectedSteps([]);
  }, [projectId]);

  const linkedPapers = useMemo(
    () => projectPapers(projectId, papers),
    [projectId, papers]
  );
  const analyses = useMemo(
    () => projectAnalyses(projectId, gapAnalyses),
    [projectId, gapAnalyses]
  );

  if (!project) {
    return (
      <ErrorPanel
        title="Project not found"
        message="This research project could not be loaded. It may have been deleted."
      />
    );
  }

  const progress = computeResearchProgress(
    project,
    papers,
    gapAnalyses,
    notes,
    reports,
    ws
  );

  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const openTasks = tasks.filter((task) => task.status !== 'done').length;
  const doneTasks = tasks.filter((task) => task.status === 'done').length;
  const overdueTasks = tasks.filter(
    (task) => dueDateState(task.due_date, task.status === 'done') === 'overdue'
  ).length;
  const pendingDecisions = decisions.filter((record) => record.status === 'suggested').length;

  const timeline: TimelineItem[] = [
    ...milestones
      .filter((milestone) => Boolean(parseDueDate(milestone.due_date ?? '')))
      .map((milestone) => {
        const done = milestone.status === 'done';
        const state = dueDateState(milestone.due_date, done);
        return {
          id: `milestone-${milestone.id}`,
          title: `Milestone: ${milestone.title}`,
          date: `${milestone.due_date}T00:00:00`,
          meta: `Milestone · ${done ? 'reached' : 'open'}`,
          description: milestone.description || undefined,
          status: state,
        } satisfies TimelineItem;
      }),
    ...tasks
      .filter((task) => Boolean(parseDueDate(task.due_date ?? '')))
      .map((task) => {
        const done = task.status === 'done';
        const state = dueDateState(task.due_date, done);
        return {
          id: `task-${task.id}`,
          title: task.title,
          date: `${task.due_date}T00:00:00`,
          meta: `Task · ${taskStatusLabel(task.status)} · ${priorityLabel(task.priority)}`,
          status: state,
        } satisfies TimelineItem;
      }),
  ];

  const aiSteps = aiPlanText ? parsePlanSuggestions(aiPlanText) : [];

  const mutate = async (
    key: string,
    updater: (current: ProjectWorkspaceData) => ProjectWorkspaceData,
    successMessage: string
  ) => {
    setBusyId(key);
    setNotice(null);
    setError(null);
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, updater(current));
      setNotice(successMessage);
      return true;
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The research plan could not be updated.'));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const cycleTaskStatus = async (task: WorkspaceTask) => {
    const nextStatus =
      task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
    await mutate(
      task.id,
      (current) => ({
        ...current,
        tasks: current.tasks.map((item) =>
          item.id === task.id
            ? { ...item, status: nextStatus, updated_at: new Date().toISOString() }
            : item
        ),
      }),
      nextStatus === 'done'
        ? `Marked “${task.title}” as done.`
        : nextStatus === 'in_progress'
          ? `Started “${task.title}”.`
          : `Reopened “${task.title}”.`
    );
  };

  const setMilestoneStatus = async (milestone: WorkspaceMilestone, status: string) => {
    await mutate(
      milestone.id,
      (current) => ({
        ...current,
        milestones: current.milestones.map((item) =>
          item.id === milestone.id ? { ...item, status } : item
        ),
      }),
      status === 'done'
        ? `Marked milestone “${milestone.title}” as reached.`
        : `Reopened milestone “${milestone.title}”.`
    );
  };

  const confirmDeleteTask = async () => {
    if (!deleteTask) return;
    const target = deleteTask;
    const dependentTitles = tasks
      .filter((task) => task.depends_on?.includes(target.id))
      .map((task) => task.title);
    const ok = await mutate(
      target.id,
      (current) => ({
        ...current,
        tasks: current.tasks
          .filter((task) => task.id !== target.id)
          .map((task) => ({
            ...task,
            depends_on: (task.depends_on ?? []).filter((id) => id !== target.id),
          })),
      }),
      dependentTitles.length > 0
        ? `Deleted “${target.title}” and cleared it as a prerequisite from ${dependentTitles.length} dependent task(s): ${dependentTitles.join('; ')}.`
        : `Deleted task “${target.title}”.`
    );
    if (ok) setDeleteTask(null);
  };

  const confirmDeleteMilestone = async () => {
    if (!deleteMilestone) return;
    const target = deleteMilestone;
    const ok = await mutate(
      target.id,
      (current) => ({
        ...current,
        milestones: current.milestones.filter((item) => item.id !== target.id),
        tasks: current.tasks.map((task) =>
          task.milestone_id === target.id ? { ...task, milestone_id: null } : task
        ),
      }),
      `Deleted milestone “${target.title}”.`
    );
    if (ok) setDeleteMilestone(null);
  };

  const setDecisionStatus = async (record: DecisionRecord, status: string) => {
    await mutate(
      record.id,
      (current) => ({
        ...current,
        decisions: current.decisions.map((item) =>
          item.id === record.id ? { ...item, status } : item
        ),
      }),
      status === 'accepted'
        ? 'Accepted the decision. It is now recorded as your researcher decision.'
        : status === 'rejected'
          ? 'Rejected the decision. It stays in the decision log for transparency.'
          : 'Updated the decision status.'
    );
  };

  const deleteDecisionRecord = async (record: DecisionRecord) => {
    await mutate(
      record.id,
      (current) => ({
        ...current,
        decisions: current.decisions.filter((item) => item.id !== record.id),
      }),
      'Removed the decision record.'
    );
  };

  const requestAiPlan = async () => {
    setAiPlanError(null);
    setNotice(null);
    if (!aiStatus?.available) {
      setAiPlanError('Local AI is unavailable or off by default. No request was sent.');
      return;
    }
    setAiPlanBusy(true);
    try {
      const context = [
        `Project: ${project.title}`,
        `Objective: ${project.research_objective || project.description || 'not stated'}`,
        `Stage progress: ${progress.completed}/${progress.total} stages evidenced`,
        `Linked papers: ${linkedPapers.length}`,
        `Gap analyses: ${analyses.length}; corpus-scoped gap candidates: ${analyses.reduce(
          (sum, analysis) => sum + (analysis.gaps?.length ?? 0),
          0
        )}`,
        `Project questions: ${project.research_questions.join(' | ') || 'none'}`,
        `Selected evidence-backed questions: ${
          ws.selected_questions.map((item) => item.question).join(' | ') || 'none'
        }`,
        `Methodology recorded: approach=${ws.methodology.approach || 'undecided'}; design=${
          ws.methodology.design || 'not entered'
        }; data collection=${ws.methodology.data_collection || 'not entered'}; analysis=${
          ws.methodology.analysis || 'not entered'
        }`,
        `Dataset candidates: ${ws.datasets.filter((item) => item.status !== 'rejected').length}`,
        `Existing tasks: ${tasks.map((task) => `${task.title} [${task.status}]`).join(' | ') || 'none'}`,
        `Existing milestones: ${
          milestones.map((item) => `${item.title} [${item.status}]`).join(' | ') || 'none'
        }`,
      ].join('\n');
      const response = await workspaceApi.aiChat({
        messages: [
          {
            role: 'user',
            content:
              'Propose a concise research plan as a numbered list of 5 to 8 concrete, actionable tasks (one task per line, starting with "1.", "2.", etc.). Sequence them logically from evidence review to data collection, analysis and write-up. Do not invent papers, citations, datasets or findings that are not in the context; where a step depends on missing information say so in the task wording. Do not include due dates.',
          },
        ],
        context_text: context.slice(0, 8000),
        paper_title: project.title,
        task_type: 'research_plan',
      });
      if (response.available && response.content.trim()) {
        setAiPlanText(response.content.trim());
        setAiPlanModel(response.model);
        setSelectedSteps(parsePlanSuggestions(response.content.trim()));
      } else {
        setAiPlanText(null);
        setAiPlanError(
          response.error ||
            'Local AI returned no plan suggestion. Your saved plan was not changed.'
        );
      }
    } catch (err) {
      setAiPlanError(workspaceErrorMessage(err, 'The AI plan request could not be completed.'));
    } finally {
      setAiPlanBusy(false);
    }
  };

  const approveAiSteps = async () => {
    if (!aiPlanText || selectedSteps.length === 0) return;
    const now = new Date().toISOString();
    const newTasks: WorkspaceTask[] = selectedSteps.map((title) => ({
      id: newId('task'),
      title,
      description: '',
      stage: 'Research planning',
      priority: 'medium',
      status: 'todo',
      due_date: null,
      notes: `AI-suggested plan step. Approved by the researcher before saving.${
        aiPlanModel ? ` Suggested by local model: ${aiPlanModel}.` : ''
      }`,
      depends_on: [],
      milestone_id: null,
      created_at: now,
      updated_at: now,
    }));
    const ok = await mutate(
      'ai-plan-approval',
      (current) => ({ ...current, tasks: [...current.tasks, ...newTasks] }),
      `Approved and added ${newTasks.length} AI-suggested task(s) as ordinary editable tasks.`
    );
    if (ok) {
      setAiPlanText(null);
      setSelectedSteps([]);
    }
  };

  const recheckAi = async () => {
    setRechecking(true);
    await reloadAiStatus();
    setRechecking(false);
  };

  return (
    <div className="space-y-5">
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <SectionCard>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PlanStat label="Tasks done" value={`${doneTasks}/${tasks.length}`} />
          <PlanStat label="Open tasks" value={String(openTasks)} />
          <PlanStat label="Overdue tasks" value={String(overdueTasks)} tone={overdueTasks > 0 ? 'red' : undefined} />
          <PlanStat label="Decisions pending approval" value={String(pendingDecisions)} tone={pendingDecisions > 0 ? 'amber' : undefined} />
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--ws-muted)]">
            <span>
              Overall research progress: {progress.completed}/{progress.total} stages evidenced
            </span>
            <strong className="tabular-nums text-[var(--ws-ink)]">{progress.percent}%</strong>
          </div>
          <ProgressBar percent={progress.percent} label="Project research progress" />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          The timeline and counts come only from tasks, milestones and decisions saved in this
          project workspace. No dates or progress are generated automatically.
        </p>
      </SectionCard>

      <SectionCard
        title="Milestones"
        description="Track key checkpoints. Milestones are markers you define, not claims that work is complete."
        action={
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm"
            onClick={() => setMilestoneModal({ mode: 'create' })}
          >
            <Plus aria-hidden="true" /> Add milestone
          </button>
        }
      >
        {milestones.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
            No milestones yet. Add a checkpoint such as “Literature search complete” with a real
            due date if you have one.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {milestones.map((milestone) => {
              const done = milestone.status === 'done';
              const state = dueDateState(milestone.due_date, done);
              const busy = busyId === milestone.id;
              return (
                <li
                  key={milestone.id}
                  className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={done ? 'green' : state === 'overdue' ? 'red' : 'blue'}>
                          {done ? 'Reached' : state === 'overdue' ? 'Overdue' : 'Open'}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ws-muted)]">
                          <CalendarDays className="h-3 w-3" aria-hidden="true" />
                          {formatDueDate(milestone.due_date)}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
                        {milestone.title}
                      </h3>
                      {milestone.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                          {milestone.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => void setMilestoneStatus(milestone, done ? 'open' : 'done')}
                        disabled={busy}
                      >
                        {done ? (
                          <><RefreshCw aria-hidden="true" /> Reopen</>
                        ) : (
                          <><CheckCircle2 aria-hidden="true" /> Mark reached</>
                        )}
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() => setMilestoneModal({ mode: 'edit', milestone })}
                        disabled={busy}
                        aria-label={`Edit milestone ${milestone.title}`}
                        title="Edit milestone"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() => setDeleteMilestone(milestone)}
                        disabled={busy}
                        aria-label={`Delete milestone ${milestone.title}`}
                        title="Delete milestone"
                      >
                        <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Tasks"
        description="Break the research into actionable tasks with priority, due dates, notes and optional prerequisites."
        action={
          <button
            type="button"
            className="ws-btn ws-btn-primary ws-btn-sm"
            onClick={() => setTaskModal({ mode: 'create' })}
          >
            <Plus aria-hidden="true" /> Add task
          </button>
        }
      >
        {tasks.length === 0 ? (
          <EmptyState
            icon={ListChecks}
            title="No tasks yet"
            description="Add your first task to start tracking the work. Each task can carry a stage, priority, due date and prerequisite links."
            action={
              <button
                type="button"
                className="ws-btn ws-btn-primary ws-btn-sm"
                onClick={() => setTaskModal({ mode: 'create' })}
              >
                <Plus aria-hidden="true" /> Add task
              </button>
            }
          />
        ) : (
          <ul className="space-y-2.5">
            {tasks.map((task) => {
              const busy = busyId === task.id;
              const done = task.status === 'done';
              const state = dueDateState(task.due_date, done);
              const dependencyTasks = (task.depends_on ?? [])
                .map((id) => tasksById.get(id))
                .filter((item): item is WorkspaceTask => Boolean(item));
              const incompleteDeps = dependencyTasks.filter((item) => item.status !== 'done');
              const milestone = task.milestone_id
                ? milestones.find((item) => item.id === task.milestone_id)
                : null;
              return (
                <li
                  key={task.id}
                  className={`rounded-[11px] border p-3.5 ${
                    done
                      ? 'border-[var(--ws-line)] bg-[var(--ws-panel-soft)]'
                      : 'border-[var(--ws-line)] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={taskStatusTone(task.status)}>
                          {taskStatusLabel(task.status)}
                        </Badge>
                        <Badge tone={priorityTone(task.priority)}>
                          <Flag className="h-3 w-3" aria-hidden="true" />
                          {priorityLabel(task.priority)}
                        </Badge>
                        <Badge tone="slate">{task.stage}</Badge>
                        {state === 'overdue' && <Badge tone="red">Overdue</Badge>}
                        {state === 'today' && <Badge tone="amber">Due today</Badge>}
                        {incompleteDeps.length > 0 && !done && (
                          <Badge tone="amber">
                            Waiting on {incompleteDeps.length} prerequisite
                            {incompleteDeps.length === 1 ? '' : 's'}
                          </Badge>
                        )}
                        {incompleteDeps.length > 0 && done && (
                          <Badge tone="amber">Done with unfinished prerequisite(s)</Badge>
                        )}
                      </div>
                      <h3
                        className={`mt-1.5 text-[13.5px] font-bold leading-snug ${
                          done
                            ? 'text-[var(--ws-ink-soft)] line-through'
                            : 'text-[var(--ws-ink)]'
                        }`}
                      >
                        {task.title}
                      </h3>
                      {task.description && (
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                          {task.description}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--ws-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" aria-hidden="true" />
                          {formatDueDate(task.due_date)}
                        </span>
                        {milestone && <span>· Milestone: {milestone.title}</span>}
                        {dependencyTasks.length > 0 && (
                          <span>
                            · Prerequisites:{' '}
                            {dependencyTasks
                              .map(
                                (item) => `${item.title} (${taskStatusLabel(item.status)})`
                              )
                              .join('; ')}
                          </span>
                        )}
                      </div>
                      {task.notes && (
                        <p className="mt-2 rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-2.5 py-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                          <strong>Notes:</strong> {task.notes}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => void cycleTaskStatus(task)}
                        disabled={busy}
                      >
                        {busy ? (
                          <InlineSpinner label="Saving…" />
                        ) : task.status === 'todo' ? (
                          <><CircleDot aria-hidden="true" /> Start task</>
                        ) : task.status === 'in_progress' ? (
                          <><CheckCircle2 aria-hidden="true" /> Mark done</>
                        ) : (
                          <><RefreshCw aria-hidden="true" /> Reopen</>
                        )}
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() => setTaskModal({ mode: 'edit', task })}
                        disabled={busy}
                        aria-label={`Edit task ${task.title}`}
                        title="Edit task"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() => setDeleteTask(task)}
                        disabled={busy}
                        aria-label={`Delete task ${task.title}`}
                        title="Delete task"
                      >
                        <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <div className="ws-grid ws-grid-2 items-start">
        <SectionCard
          title="Research timeline"
          description="Milestones and dated tasks, sorted by due date. Undated items are not placed on the timeline."
          action={<Target className="h-4 w-4 text-[var(--ws-muted)]" aria-hidden="true" />}
        >
          <ResearchTimeline
            items={timeline}
            emptyLabel="No milestone or task has a due date yet. Add due dates to see them on the timeline."
          />
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
            Overdue is calculated from today&apos;s local date for items not marked done. Dates
            are your planned dates, not evidence of progress.
          </p>
        </SectionCard>

        <SectionCard
          title="AI plan suggestion (optional)"
          description="Local AI may propose candidate steps from your project context. Nothing is added to your plan until you approve selected steps."
        >
          <AIStatusNotice
            available={aiStatus?.available ?? null}
            details={aiStatus?.details}
            onRefresh={() => void recheckAi()}
            refreshing={rechecking}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="ws-btn ws-btn-outline ws-btn-sm"
              onClick={() => void requestAiPlan()}
              disabled={aiPlanBusy || !aiStatus?.available}
            >
              {aiPlanBusy ? (
                <InlineSpinner label="Requesting suggestion…" />
              ) : (
                <><Sparkles aria-hidden="true" /> Suggest plan steps</>
              )}
            </button>
            {!aiStatus?.available && (
              <span className="text-[11px] text-[var(--ws-muted)]">
                Local AI is unavailable — no request will be sent. You can still add tasks and
                milestones manually.
              </span>
            )}
          </div>
          {aiPlanError && (
            <div className="mt-3">
              <Alert tone="warn">{aiPlanError}</Alert>
            </div>
          )}
          {aiPlanText && (
            <div className="mt-3">
              <AIInsightCard
                title={`AI-suggested plan steps${aiPlanModel ? ` · ${aiPlanModel}` : ''}`}
                origin="ai"
                footer={
                  <>
                    {aiSteps.length > 0 && (
                      <button
                        type="button"
                        className="ws-btn ws-btn-primary ws-btn-sm"
                        onClick={() => void approveAiSteps()}
                        disabled={selectedSteps.length === 0 || busyId === 'ai-plan-approval'}
                      >
                        {busyId === 'ai-plan-approval' ? (
                          <InlineSpinner label="Saving…" />
                        ) : (
                          <>
                            <CheckCircle2 aria-hidden="true" /> Approve and add{' '}
                            {selectedSteps.length} selected task
                            {selectedSteps.length === 1 ? '' : 's'}
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                      onClick={() => {
                        setAiPlanText(null);
                        setSelectedSteps([]);
                      }}
                    >
                      Dismiss suggestion
                    </button>
                  </>
                }
              >
                {aiSteps.length > 0 ? (
                  <>
                    <p className="text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                      These candidate tasks are an AI suggestion, not evidence and not part of your
                      plan. Tick the steps you want, then approve. Approved steps are saved as
                      ordinary editable tasks with a note recording their AI origin.
                    </p>
                    <ul className="mt-2.5 space-y-2">
                      {aiSteps.map((step) => (
                        <li key={step}>
                          <label className="flex cursor-pointer items-start gap-2 rounded-[10px] border border-[var(--ws-line)] bg-white px-3 py-2 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                            <input
                              type="checkbox"
                              className="mt-0.5 h-4 w-4 accent-[var(--ws-accent)]"
                              checked={selectedSteps.includes(step)}
                              onChange={() =>
                                setSelectedSteps((prev) =>
                                  prev.includes(step)
                                    ? prev.filter((item) => item !== step)
                                    : [...prev, step]
                                )
                              }
                            />
                            <span>{step}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <p className="mb-2 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
                      The AI response was not a numbered or bulleted list, so no steps can be
                      approved automatically. Read it below and add any useful items manually.
                    </p>
                    <div className="whitespace-pre-wrap rounded-[10px] border border-[var(--ws-line)] bg-white p-3 text-xs leading-relaxed">
                      {aiPlanText}
                    </div>
                  </>
                )}
              </AIInsightCard>
            </div>
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Decision log"
        description="Recommendations, accepted decisions and rejected suggestions — each keeps its source and status. AI suggestions stay pending until you accept or reject them."
        action={
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm"
            onClick={() => setDecisionModal(true)}
          >
            <Gavel aria-hidden="true" /> Log a decision
          </button>
        }
      >
        {decisions.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
            No decisions recorded yet. Decisions you log here, and AI recommendations you choose
            to save as pending, will appear with their source and approval status.
          </p>
        ) : (
          <ul className="space-y-3">
            {decisions.map((record) => {
              const busy = busyId === record.id;
              const pending = record.status === 'suggested';
              return (
                <li
                  key={record.id}
                  className={`rounded-[12px] border p-4 ${
                    pending
                      ? 'border-[#e4d2b4] bg-[#fffbf4]'
                      : 'border-[var(--ws-line)] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={decisionStatusTone(record.status)}>
                      {decisionStatusLabel(record.status)}
                    </Badge>
                    <Badge tone={decisionSourceTone(record)}>{decisionSourceLabel(record)}</Badge>
                    {pending && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#8a5a12]">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        Not applied to your project — awaiting your approval
                      </span>
                    )}
                    <span className="ml-auto text-[10.5px] text-[var(--ws-muted)]">
                      {formatRelative(record.created_at)}
                    </span>
                  </div>
                  <p className="mt-2 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                    {record.recommendation}
                  </p>
                  <dl className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                    {record.reasoning && <DecisionField label="Reasoning" value={record.reasoning} />}
                    {record.evidence.length > 0 && (
                      <div>
                        <dt className="inline font-semibold">Evidence basis stated: </dt>
                        <dd className="inline">{record.evidence.join(' · ')}</dd>
                      </div>
                    )}
                    {record.alternatives && <DecisionField label="Alternatives considered" value={record.alternatives} />}
                    {record.benefits && <DecisionField label="Benefits" value={record.benefits} />}
                    {record.limitations && <DecisionField label="Limitations / risks" value={record.limitations} />}
                    {record.confidence_explanation && (
                      <DecisionField label="Confidence and basis" value={record.confidence_explanation} />
                    )}
                    {record.unverified && (
                      <DecisionField label="Unverified / needs checking" value={record.unverified} />
                    )}
                    {record.suggested_next_action && (
                      <DecisionField label="Suggested next action" value={record.suggested_next_action} />
                    )}
                  </dl>
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ws-line)] pt-3">
                    {record.status !== 'accepted' && (
                      <button
                        type="button"
                        className="ws-btn ws-btn-primary ws-btn-sm"
                        onClick={() => void setDecisionStatus(record, 'accepted')}
                        disabled={busy}
                      >
                        <CheckCircle2 aria-hidden="true" /> Accept as my decision
                      </button>
                    )}
                    {record.status !== 'rejected' && (
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => void setDecisionStatus(record, 'rejected')}
                        disabled={busy}
                      >
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                      onClick={() => void setDecisionStatus(record, 'saved')}
                      disabled={busy || record.status === 'saved'}
                      title="Keep the record but clear any accept/reject decision"
                    >
                      Reset to saved
                    </button>
                    <button
                      type="button"
                      className="ws-icon-btn ws-icon-btn--light ml-auto"
                      onClick={() => setDeleteDecision(record)}
                      disabled={busy}
                      aria-label="Delete decision record"
                      title="Delete decision record"
                    >
                      <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
        Planning is stored in this project&apos;s workspace only. To turn reviewed evidence into a
        report, visit the project&apos;s evidence sections or your{' '}
        <Link to={`/projects/${projectId}?tab=overview`} className="ws-link">
          project overview
        </Link>
        .
      </p>

      {taskModal && (
        <TaskModal
          projectId={projectId}
          task={taskModal.mode === 'edit' ? taskModal.task : null}
          tasks={tasks}
          milestones={milestones}
          onClose={() => setTaskModal(null)}
        />
      )}
      {milestoneModal && (
        <MilestoneModal
          projectId={projectId}
          milestone={milestoneModal.mode === 'edit' ? milestoneModal.milestone : null}
          onClose={() => setMilestoneModal(null)}
        />
      )}
      {decisionModal && (
        <DecisionModal projectId={projectId} onClose={() => setDecisionModal(false)} />
      )}

      {deleteTask && (
        <ConfirmDialog
          title="Delete this task?"
          message={
            <>
              <strong>{deleteTask.title}</strong> will be deleted from the plan. Any tasks that
              list it as a prerequisite will keep their other prerequisites, but this dependency
              will be removed. This cannot be undone.
            </>
          }
          confirmLabel="Delete task"
          loading={busyId === deleteTask.id}
          onCancel={() => setDeleteTask(null)}
          onConfirm={() => void confirmDeleteTask()}
        />
      )}
      {deleteMilestone && (
        <ConfirmDialog
          title="Delete this milestone?"
          message={
            <>
              <strong>{deleteMilestone.title}</strong> will be removed. Tasks linked to it keep
              their existing status and are simply unlinked from the milestone.
            </>
          }
          confirmLabel="Delete milestone"
          loading={busyId === deleteMilestone.id}
          onCancel={() => setDeleteMilestone(null)}
          onConfirm={() => void confirmDeleteMilestone()}
        />
      )}
      {deleteDecision && (
        <ConfirmDialog
          title="Delete this decision record?"
          message={
            <>
              <strong>{deleteDecision.recommendation}</strong> will be removed from the project
              decision log. This does not change your tasks, questions or other project records,
              and cannot be undone.
            </>
          }
          confirmLabel="Delete decision record"
          loading={busyId === deleteDecision.id}
          onCancel={() => setDeleteDecision(null)}
          onConfirm={() => {
            const target = deleteDecision;
            void deleteDecisionRecord(target).then(() => setDeleteDecision(null));
          }}
        />
      )}
    </div>
  );
}

function PlanStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'red' | 'amber';
}) {
  return (
    <div className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3.5 py-3">
      <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
        {label}
      </div>
      <div
        className="mt-1 text-xl font-bold leading-none tabular-nums"
        style={{
          color:
            tone === 'red'
              ? 'var(--ws-red)'
              : tone === 'amber'
                ? '#8a5a12'
                : 'var(--ws-ink)',
        }}
      >
        {value}
      </div>
    </div>
  );
}

function DecisionField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="inline font-semibold">{label}: </dt>
      <dd className="inline">{value}</dd>
    </div>
  );
}

function TaskModal({
  projectId,
  task,
  tasks,
  milestones,
  onClose,
}: {
  projectId: string;
  task: WorkspaceTask | null;
  tasks: WorkspaceTask[];
  milestones: WorkspaceMilestone[];
  onClose: () => void;
}) {
  const { workspaces, saveWorkspace } = useWorkspace();
  const [draftId] = useState(() => task?.id ?? newId('task'));
  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [stage, setStage] = useState(task?.stage ?? 'Literature discovery');
  const [priority, setPriority] = useState(task?.priority ?? 'medium');
  const [status, setStatus] = useState(task?.status ?? 'todo');
  const [dueDate, setDueDate] = useState(task?.due_date ?? '');
  const [notes, setNotes] = useState(task?.notes ?? '');
  const [dependsOn, setDependsOn] = useState<string[]>(task?.depends_on ?? []);
  const [milestoneId, setMilestoneId] = useState(task?.milestone_id ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const otherTasks = tasks.filter((item) => item.id !== draftId);

  const toggleDependency = (id: string) => {
    setDependsOn((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (error) setError(null);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a task title.');
      return;
    }
    if (cleanTitle.length > 300) {
      setError('Task title must be 300 characters or fewer.');
      return;
    }
    if (dueDate.trim() && !parseDueDate(dueDate)) {
      setError('Enter a valid due date or leave it blank.');
      return;
    }
    if (draftId && dependsOn.includes(draftId)) {
      setError('A task cannot depend on itself.');
      return;
    }
    if (createsCycle(draftId, dependsOn, tasks)) {
      setError(
        'Those prerequisites would create a circular dependency. Remove the conflicting prerequisite.'
      );
      return;
    }
    setSaving(true);
    const now = new Date().toISOString();
    const cleaned: WorkspaceTask = {
      id: draftId,
      title: cleanTitle,
      description: description.trim(),
      stage,
      priority,
      status,
      due_date: parseDueDate(dueDate),
      notes: notes.trim(),
      depends_on: dependsOn,
      milestone_id: milestoneId || null,
      created_at: task?.created_at ?? now,
      updated_at: now,
    };
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, {
        ...current,
        tasks: task
          ? current.tasks.map((item) => (item.id === task.id ? cleaned : item))
          : [...current.tasks, cleaned],
      });
      onClose();
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The task could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={task ? 'Edit task' : 'Add task'}
      description="Tasks are yours to define. Leave due dates blank rather than inventing deadlines."
      onClose={saving ? () => undefined : onClose}
      wide
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="task-form" className="ws-btn ws-btn-primary" disabled={saving}>
            {saving ? <InlineSpinner label="Saving…" /> : task ? 'Save changes' : 'Add task'}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <form id="task-form" onSubmit={(event) => void submit(event)} noValidate>
        <Field label="Task title" htmlFor="task-title" required>
          <input
            id="task-title"
            className="ws-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={300}
            placeholder="e.g. Screen saved papers and record author-reported limitations"
          />
        </Field>
        <div className="mt-3">
          <Field label="Description (optional)" htmlFor="task-description">
            <textarea
              id="task-description"
              className="ws-textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What exactly needs to be done?"
            />
          </Field>
        </div>
        <div className="ws-grid ws-grid-3 mt-3">
          <Field label="Research stage" htmlFor="task-stage">
            <select
              id="task-stage"
              className="ws-select"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              {STAGE_NAMES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Priority" htmlFor="task-priority">
            <select
              id="task-priority"
              className="ws-select"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {priorityLabel(option)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Status" htmlFor="task-status">
            <select
              id="task-status"
              className="ws-select"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {TASK_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {taskStatusLabel(option)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Due date (optional)" htmlFor="task-due">
            <input
              id="task-due"
              type="date"
              className="ws-input"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </Field>
          <Field label="Linked milestone (optional)" htmlFor="task-milestone">
            <select
              id="task-milestone"
              className="ws-select"
              value={milestoneId}
              onChange={(event) => setMilestoneId(event.target.value)}
            >
              <option value="">No milestone</option>
              {milestones.map((milestone) => (
                <option key={milestone.id} value={milestone.id}>
                  {milestone.title}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Notes (optional)" htmlFor="task-notes">
            <textarea
              id="task-notes"
              className="ws-textarea"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Context, links to evidence, blockers…"
            />
          </Field>
        </div>
        <fieldset className="mt-3">
          <legend className="ws-label">Depends on (optional)</legend>
          {otherTasks.length === 0 ? (
            <p className="ws-help">No other tasks exist yet.</p>
          ) : (
            <div className="grid max-h-52 gap-2 overflow-y-auto rounded-[10px] border border-[var(--ws-line)] p-2.5 sm:grid-cols-2">
              {otherTasks.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1 text-xs leading-snug text-[var(--ws-ink-soft)] hover:bg-[var(--ws-panel-soft)]"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 accent-[var(--ws-accent)]"
                    checked={dependsOn.includes(item.id)}
                    onChange={() => toggleDependency(item.id)}
                  />
                  <span>
                    {item.title}
                    <span className="block text-[10.5px] text-[var(--ws-muted)]">
                      {taskStatusLabel(item.status)} · {priorityLabel(item.priority)}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
          <p className="ws-help">
            A prerequisite should be finished before this task is considered unblocked. Circular
            dependencies are rejected.
          </p>
        </fieldset>
      </form>
    </Modal>
  );
}

function MilestoneModal({
  projectId,
  milestone,
  onClose,
}: {
  projectId: string;
  milestone: WorkspaceMilestone | null;
  onClose: () => void;
}) {
  const { workspaces, saveWorkspace } = useWorkspace();
  const [title, setTitle] = useState(milestone?.title ?? '');
  const [dueDate, setDueDate] = useState(milestone?.due_date ?? '');
  const [status, setStatus] = useState(milestone?.status ?? 'open');
  const [description, setDescription] = useState(milestone?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a milestone title.');
      return;
    }
    if (cleanTitle.length > 300) {
      setError('Milestone title must be 300 characters or fewer.');
      return;
    }
    if (dueDate.trim() && !parseDueDate(dueDate)) {
      setError('Enter a valid due date or leave it blank.');
      return;
    }
    setSaving(true);
    const cleaned: WorkspaceMilestone = {
      id: milestone?.id ?? newId('ms'),
      title: cleanTitle,
      due_date: parseDueDate(dueDate),
      status,
      description: description.trim(),
      created_at: milestone?.created_at ?? new Date().toISOString(),
    };
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, {
        ...current,
        milestones: milestone
          ? current.milestones.map((item) => (item.id === milestone.id ? cleaned : item))
          : [...current.milestones, cleaned],
      });
      onClose();
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The milestone could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={milestone ? 'Edit milestone' : 'Add milestone'}
      description="Milestones are checkpoints you define. Only add dates you actually plan to meet."
      onClose={saving ? () => undefined : onClose}
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="milestone-form" className="ws-btn ws-btn-primary" disabled={saving}>
            {saving ? <InlineSpinner label="Saving…" /> : milestone ? 'Save changes' : 'Add milestone'}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <form id="milestone-form" onSubmit={(event) => void submit(event)} noValidate>
        <Field label="Milestone title" htmlFor="milestone-title" required>
          <input
            id="milestone-title"
            className="ws-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={300}
            placeholder="e.g. Literature screening complete"
          />
        </Field>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Due date (optional)" htmlFor="milestone-due">
            <input
              id="milestone-due"
              type="date"
              className="ws-input"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
            />
          </Field>
          <Field label="Status" htmlFor="milestone-status">
            <select
              id="milestone-status"
              className="ws-select"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="open">Open</option>
              <option value="done">Reached</option>
            </select>
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Description (optional)" htmlFor="milestone-description">
            <textarea
              id="milestone-description"
              className="ws-textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What will be true when this milestone is reached?"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

function DecisionModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const { workspaces, saveWorkspace } = useWorkspace();
  const [recommendation, setRecommendation] = useState('');
  const [reasoning, setReasoning] = useState('');
  const [evidence, setEvidence] = useState('');
  const [alternatives, setAlternatives] = useState('');
  const [benefits, setBenefits] = useState('');
  const [limitations, setLimitations] = useState('');
  const [confidence, setConfidence] = useState('');
  const [unverified, setUnverified] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const clean = recommendation.trim();
    if (!clean) {
      setError('Describe the recommendation or decision.');
      return;
    }
    if (clean.length > 2000) {
      setError('Recommendation must be 2000 characters or fewer.');
      return;
    }
    setSaving(true);
    const record: DecisionRecord = {
      id: newId('dec'),
      recommendation: clean,
      evidence: evidence
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 30),
      reasoning: reasoning.trim(),
      alternatives: alternatives.trim(),
      benefits: benefits.trim(),
      limitations: limitations.trim(),
      confidence_explanation: confidence.trim(),
      unverified: unverified.trim(),
      suggested_next_action: nextAction.trim(),
      status: 'saved',
      source: 'user',
      related_gap_id: null,
      related_question_id: null,
      created_at: new Date().toISOString(),
    };
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, {
        ...current,
        decisions: [...current.decisions, record],
      });
      onClose();
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The decision could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Log a decision"
      description="Record a decision you have made, with its reasoning, evidence basis and what remains unverified."
      onClose={saving ? () => undefined : onClose}
      wide
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="decision-form" className="ws-btn ws-btn-primary" disabled={saving}>
            {saving ? <InlineSpinner label="Saving…" /> : 'Save decision'}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <form id="decision-form" onSubmit={(event) => void submit(event)} noValidate>
        <Field label="Recommendation or decision" htmlFor="decision-recommendation" required>
          <textarea
            id="decision-recommendation"
            className="ws-textarea"
            value={recommendation}
            onChange={(event) => setRecommendation(event.target.value)}
            maxLength={2000}
            placeholder="e.g. Focus the study on full-text access effects in open-access education journals."
          />
        </Field>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Reasoning" htmlFor="decision-reasoning">
            <textarea
              id="decision-reasoning"
              className="ws-textarea"
              value={reasoning}
              onChange={(event) => setReasoning(event.target.value)}
              placeholder="Why this is the right choice for the project."
            />
          </Field>
          <Field
            label="Evidence basis (one per line)"
            htmlFor="decision-evidence"
            hint="Reference evidence you actually inspected, e.g. analysis ID and excerpt count — not claims you have not checked."
          >
            <textarea
              id="decision-evidence"
              className="ws-textarea"
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              placeholder="e.g. Gap analysis 12ab… — 3 full-text excerpts on limitations"
            />
          </Field>
        </div>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Alternatives considered" htmlFor="decision-alternatives">
            <textarea
              id="decision-alternatives"
              className="ws-textarea"
              value={alternatives}
              onChange={(event) => setAlternatives(event.target.value)}
            />
          </Field>
          <Field label="Benefits" htmlFor="decision-benefits">
            <textarea
              id="decision-benefits"
              className="ws-textarea"
              value={benefits}
              onChange={(event) => setBenefits(event.target.value)}
            />
          </Field>
        </div>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Limitations / risks" htmlFor="decision-limitations">
            <textarea
              id="decision-limitations"
              className="ws-textarea"
              value={limitations}
              onChange={(event) => setLimitations(event.target.value)}
            />
          </Field>
          <Field label="Confidence and why" htmlFor="decision-confidence">
            <textarea
              id="decision-confidence"
              className="ws-textarea"
              value={confidence}
              onChange={(event) => setConfidence(event.target.value)}
              placeholder="What makes you confident, and how confident are you?"
            />
          </Field>
        </div>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Unverified / needs checking" htmlFor="decision-unverified">
            <textarea
              id="decision-unverified"
              className="ws-textarea"
              value={unverified}
              onChange={(event) => setUnverified(event.target.value)}
            />
          </Field>
          <Field label="Suggested next action" htmlFor="decision-next">
            <textarea
              id="decision-next"
              className="ws-textarea"
              value={nextAction}
              onChange={(event) => setNextAction(event.target.value)}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
