import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Compass,
  FilePlus2,
  FileText,
  History,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  GapEvidenceExcerpt,
  GapFinding,
  GapQuestion,
} from '../../../types';
import type {
  GapAnalysisRecord,
  GapAnalysisRequestPayload,
} from '../../../types/workspace';
import { workspaceApi, workspaceErrorMessage, emptyWorkspaceData } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import {
  formatDate,
  formatRelative,
  newId,
  splitCommaList,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  EmptyState,
  Field,
  InlineSpinner,
  Modal,
  SectionCard,
} from './WorkspaceUi';
import { GapCard } from './GapCard';
import { CrossPaperIntelligenceSection } from './CrossPaperIntelligenceSection';
import { ResearchQuestionBuilder } from './ResearchQuestionBuilder';
import { gapStatusLabel, gapTone } from '../workspaceHelpers';
import { EvidenceDrawer } from './EvidenceDrawer';

interface HealthProvider {
  id: string;
  name: string;
  description?: string;
  configured: boolean;
  state: string;
  state_label: string;
  message?: string;
}

function analysisStatusTone(status: string): 'green' | 'amber' | 'red' | 'blue' | 'slate' {
  if (status === 'completed') return 'green';
  if (status === 'partial') return 'amber';
  if (status === 'failed') return 'red';
  if (status === 'running') return 'blue';
  return 'slate';
}

function projectIdOf(analysis: GapAnalysisRecord): string | null {
  return analysis.request?.project_id ?? null;
}

export function GapExplorerPanel({
  projectId,
  projectTitle,
}: {
  projectId?: string;
  projectTitle?: string;
}) {
  const [searchParams] = useSearchParams();
  const {
    projects,
    gapAnalyses,
    workspaces,
    aiStatus,
    runGapAnalysis,
    refreshGapAnalysis,
    saveGapFindings,
    createReportFromGap,
    saveWorkspace,
  } = useWorkspace();

  const scopedAnalyses = useMemo(() => {
    const list = projectId
      ? gapAnalyses.filter((analysis) => projectIdOf(analysis) === projectId)
      : gapAnalyses;
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [gapAnalyses, projectId]);

  const [topic, setTopic] = useState(() => {
    if (projectId) return projectTitle ?? '';
    return searchParams.get('topic') ?? '';
  });
  const [researchQuestion, setResearchQuestion] = useState('');
  const [keywords, setKeywords] = useState('');
  const [domain, setDomain] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [maxPapers, setMaxPapers] = useState('12');
  const [includeFullText, setIncludeFullText] = useState(true);
  const [useAi, setUseAi] = useState(false);
  const [linkProject, setLinkProject] = useState(projectId ?? '');
  const [selectedProviders, setSelectedProviders] = useState<string[]>([]);
  const [providers, setProviders] = useState<HealthProvider[]>([]);
  const [providersNote, setProvidersNote] = useState<string>('');
  const [providersLoading, setProvidersLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(() => scopedAnalyses.length === 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [noteBusy, setNoteBusy] = useState(false);
  const [reportBusy, setReportBusy] = useState(false);
  const [questionSavingId, setQuestionSavingId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [inspectGap, setInspectGap] = useState<GapFinding | null>(null);
  const [excerpt, setExcerpt] = useState<GapEvidenceExcerpt | null>(null);

  useEffect(() => {
    let alive = true;
    setProvidersLoading(true);
    workspaceApi
      .providerHealth(false)
      .then((health) => {
        if (!alive) return;
        setProviders(health.providers as HealthProvider[]);
        setProvidersNote(health.note || '');
      })
      .catch((err) => {
        if (!alive) return;
        setProviders([]);
        setProvidersNote(
          workspaceErrorMessage(err, 'Provider health could not be checked. Default providers will be used.')
        );
      })
      .finally(() => {
        if (alive) setProvidersLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const activeProjects = useMemo(
    () => projects.filter((project) => project.status !== 'Archived'),
    [projects]
  );

  const selected = useMemo(() => {
    if (selectedId) {
      const match = scopedAnalyses.find((analysis) => analysis.id === selectedId);
      if (match) return match;
    }
    return scopedAnalyses[0] ?? null;
  }, [scopedAnalyses, selectedId]);

  const linkedProjectId = selected ? projectIdOf(selected) : null;
  const linkedProject = projects.find((project) => project.id === linkedProjectId);

  const questionBuilderProps = useMemo(() => {
    if (!selected) return null;
    const validatedGap = (selected.validated_gaps ?? []).find(
      (gap) => (gap.supporting_excerpts?.length ?? 0) > 0
    );
    if (!validatedGap) return null;
    const gapPaperIds = new Set(
      validatedGap.supporting_papers?.map((p) => p.paper_id) ??
        validatedGap.supporting_excerpts?.map((e) => e.paper_id) ??
        []
    );
    const supportingPapers = (selected.papers ?? []).filter((p) => gapPaperIds.has(p.id));
    const supportingExcerpts = (selected.evidence ?? []).filter((e) =>
      gapPaperIds.has(e.paper_id)
    );
    return {
      validatedGap,
      supportingPapers,
      supportingExcerpts,
      comparisons: selected.paper_comparisons ?? [],
      contradictions: selected.contradictions ?? [],
    };
  }, [selected]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setActionError(null);
    setActionMessage(null);
    if (topic.trim().length < 3) {
      setFormError('Enter a research topic of at least 3 characters.');
      return;
    }
    const from = yearFrom.trim() ? Number(yearFrom) : null;
    const to = yearTo.trim() ? Number(yearTo) : null;
    if (from !== null && (!Number.isInteger(from) || from < 1800 || from > 2100)) {
      setFormError('Year from must be a whole year between 1800 and 2100.');
      return;
    }
    if (to !== null && (!Number.isInteger(to) || to < 1800 || to > 2100)) {
      setFormError('Year to must be a whole year between 1800 and 2100.');
      return;
    }
    if (from !== null && to !== null && from > to) {
      setFormError('Year from cannot be later than year to.');
      return;
    }
    const papersCount = Number(maxPapers);
    if (!Number.isInteger(papersCount) || papersCount < 1 || papersCount > 25) {
      setFormError('Maximum papers must be a whole number between 1 and 25.');
      return;
    }
    const resolvedProject = projectId || linkProject || null;
    if (projectId && selectedProviders.length > 0) {
      // provider selection is valid in both global and project contexts
    }
    const payload: GapAnalysisRequestPayload = {
      topic: topic.trim(),
      research_question: researchQuestion.trim() || null,
      keywords: splitCommaList(keywords),
      domain: domain.trim() || null,
      year_from: from,
      year_to: to,
      max_papers: papersCount,
      providers: selectedProviders.length > 0 ? selectedProviders : null,
      include_full_text: includeFullText,
      use_ai: useAi && Boolean(aiStatus?.available),
      project_id: resolvedProject,
    };
    setRunning(true);
    try {
      const record = await runGapAnalysis(payload);
      setSelectedId(record.id);
      setFormOpen(false);
      if (record.status === 'failed') {
        setActionError(
          'The analysis failed before findings could be produced. Provider errors are shown with the record.'
        );
      } else if (record.gap_status === 'insufficient_evidence') {
        setActionMessage(
          'Analysis finished, but the retrieved corpus did not support evidence-backed gap claims. Review the coverage below.'
        );
      } else {
        setActionMessage(
          `Analysis completed: ${record.gaps?.length ?? 0} potential gap candidate(s) from ${record.papers?.length ?? 0} retrieved paper(s).`
        );
      }
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'The gap analysis could not be completed.'));
    } finally {
      setRunning(false);
    }
  };

  const handleRefresh = async () => {
    if (!selected) return;
    setRefreshing(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const updated = await refreshGapAnalysis(selected.id);
      setSelectedId(updated.id);
      setActionMessage(
        `Refreshed from the live sources: ${updated.papers?.length ?? 0} paper(s), ${updated.gaps?.length ?? 0} gap candidate(s).`
      );
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'The analysis could not be refreshed.'));
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveFindings = async () => {
    if (!selected) return;
    setNoteBusy(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const gapIds = (selected.gaps ?? []).map((gap) => gap.id);
      await saveGapFindings(selected.id, {
        finding_ids: gapIds,
        include_questions: false,
        title: `Gap analysis findings: ${selected.request.topic}`,
        project_id: linkedProjectId ?? projectId ?? null,
      });
      setActionMessage(
        `Saved ${gapIds.length} gap finding${gapIds.length === 1 ? '' : 's'} as a research note with source excerpts.`
      );
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'Findings could not be saved as a note.'));
    } finally {
      setNoteBusy(false);
    }
  };

  const handleCreateReport = async () => {
    if (!selected) return;
    setReportBusy(true);
    setActionError(null);
    setActionMessage(null);
    try {
      const report = await createReportFromGap(selected.id, {
        finding_ids: (selected.gaps ?? []).map((gap) => gap.id),
        include_questions: false,
        title: `Gap analysis report: ${selected.request.topic}`,
        project_id: linkedProjectId ?? projectId ?? null,
      });
      setActionMessage(
        `Created report “${report.title}”. ${
          report.project_id
            ? 'It is linked to the project workspace.'
            : 'It is saved in your workspace reports.'
        }`
      );
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'The report could not be created.'));
    } finally {
      setReportBusy(false);
    }
  };

  const handleSaveQuestion = async (question: GapQuestion) => {
    if (!selected) return;
    const targetProject = linkedProjectId ?? projectId ?? null;
    if (!targetProject) {
      setActionError('Link this analysis to a research project before saving a question to a workspace.');
      return;
    }
    setQuestionSavingId(question.id);
    setActionError(null);
    setActionMessage(null);
    try {
      const current = workspaces[targetProject] ?? emptyWorkspaceData();
      if (
        current.selected_questions.some(
          (item) => item.question.trim().toLowerCase() === question.question.trim().toLowerCase()
        )
      ) {
        setActionMessage('This question is already saved in the project workspace.');
        return;
      }
      await saveWorkspace(targetProject, {
        ...current,
        selected_questions: [
          ...current.selected_questions,
          {
            id: newId('sq'),
            question: question.question,
            rationale: question.rationale,
            gap_id: question.gap_id ?? null,
            gap_title: question.gap_title ?? '',
            reason_for_selection:
              'Suggested by the Gap Explorer from evidence excerpts; saved by the researcher.',
            evidence_ids: (question.evidence ?? []).map((item) => item.id),
            paper_ids: question.paper_ids ?? [],
            ai_assisted: Boolean(question.ai_assisted),
            created_at: new Date().toISOString(),
          },
        ],
      });
      setActionMessage('Saved the evidence-linked question to the project workspace.');
    } catch (err) {
      setActionError(workspaceErrorMessage(err, 'The question could not be saved to the project.'));
    } finally {
      setQuestionSavingId(null);
    }
  };

  const evidenceAll = selected?.evidence ?? [];
  const limitations = selected?.limitations ?? [];
  const futureWork = selected?.future_work ?? [];
  const gaps = selected?.gaps ?? [];
  const questions = selected?.questions ?? [];
  const coverage = selected?.coverage;

  const toggleProvider = (id: string) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-5">
      {actionMessage && (
        <Alert tone="success">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{actionMessage}</span>
            {linkedProjectId && reportBusy === false && actionMessage.startsWith('Created report') && (
              <Link to={`/projects/${linkedProjectId}?tab=overview`} className="ws-btn ws-btn-outline ws-btn-sm">
                Open project workspace
              </Link>
            )}
          </div>
        </Alert>
      )}
      {actionError && <Alert tone="error">{actionError}</Alert>}

      <SectionCard
        title={
          projectId
            ? 'Gap analysis for this project'
            : 'Evidence-backed gap exploration'
        }
        description={
          projectId
            ? 'Retrieve papers for this project and identify potential gaps supported by author-reported limitations or future work.'
            : 'Retrieve real papers, extract author-reported limitations and future-work statements, and flag potential gaps only where excerpts support them.'
        }
        action={
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm"
            onClick={() => setFormOpen((prev) => !prev)}
            aria-expanded={formOpen}
          >
            {formOpen ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
            {formOpen ? 'Hide form' : scopedAnalyses.length > 0 ? 'New analysis' : 'Show form'}
          </button>
        }
      >
        {formOpen ? (
          <form onSubmit={submit} noValidate>
            {formError && (
              <div className="mb-3">
                <Alert tone="error">{formError}</Alert>
              </div>
            )}
            <div className="ws-grid ws-grid-2">
              <Field label="Research topic" htmlFor="gap-topic" required>
                <input
                  id="gap-topic"
                  className="ws-input"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                  maxLength={300}
                  placeholder="e.g. Evidence access and research gap verification"
                />
              </Field>
              <Field
                label="Research question (optional)"
                htmlFor="gap-question"
                hint="Used to scope retrieval and interpretation; it is not treated as evidence."
              >
                <input
                  id="gap-question"
                  className="ws-input"
                  value={researchQuestion}
                  onChange={(event) => setResearchQuestion(event.target.value)}
                  maxLength={1000}
                  placeholder="Optional guiding question"
                />
              </Field>
            </div>

            <div className="ws-grid ws-grid-3 mt-3">
              <Field label="Keywords (comma separated)" htmlFor="gap-keywords">
                <input
                  id="gap-keywords"
                  className="ws-input"
                  value={keywords}
                  onChange={(event) => setKeywords(event.target.value)}
                  placeholder="open access, limitations"
                />
              </Field>
              <Field label="Domain / field" htmlFor="gap-domain">
                <input
                  id="gap-domain"
                  className="ws-input"
                  value={domain}
                  onChange={(event) => setDomain(event.target.value)}
                  placeholder="e.g. Information Science"
                />
              </Field>
              <Field label="Maximum papers (1–25)" htmlFor="gap-max-papers">
                <input
                  id="gap-max-papers"
                  className="ws-input"
                  type="number"
                  min={1}
                  max={25}
                  value={maxPapers}
                  onChange={(event) => setMaxPapers(event.target.value)}
                />
              </Field>
            </div>

            <div className="ws-grid ws-grid-3 mt-3">
              <Field label="Year from" htmlFor="gap-year-from">
                <input
                  id="gap-year-from"
                  className="ws-input"
                  type="number"
                  min={1800}
                  max={2100}
                  value={yearFrom}
                  onChange={(event) => setYearFrom(event.target.value)}
                  placeholder="Any"
                />
              </Field>
              <Field label="Year to" htmlFor="gap-year-to">
                <input
                  id="gap-year-to"
                  className="ws-input"
                  type="number"
                  min={1800}
                  max={2100}
                  value={yearTo}
                  onChange={(event) => setYearTo(event.target.value)}
                  placeholder="Any"
                />
              </Field>
              <Field
                label={projectId ? 'Project' : 'Link analysis to project'}
                htmlFor="gap-project"
                hint={
                  projectId
                    ? 'This analysis is scoped to the open project workspace.'
                    : 'Optional. Enables saving questions, notes and reports into that project.'
                }
              >
                <select
                  id="gap-project"
                  className="ws-select"
                  value={projectId ?? linkProject}
                  onChange={(event) => setLinkProject(event.target.value)}
                  disabled={Boolean(projectId)}
                >
                  {!projectId && <option value="">No project (workspace only)</option>}
                  {projectId && (
                    <option value={projectId}>{projectTitle ?? 'Current project'}</option>
                  )}
                  {!projectId &&
                    activeProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.title}
                      </option>
                    ))}
                </select>
              </Field>
            </div>

            <fieldset className="mt-4">
              <legend className="ws-label">Academic sources</legend>
              {providersLoading ? (
                <p className="text-xs text-[var(--ws-muted)]">Checking provider configuration…</p>
              ) : providers.length === 0 ? (
                <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
                  {providersNote || 'No provider status was returned. The analysis will use defaults.'}
                </p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {providers.map((provider) => {
                    const unavailable = !provider.configured;
                    const checked = selectedProviders.includes(provider.id);
                    return (
                      <label
                        key={provider.id}
                        className="flex cursor-pointer items-start gap-2 rounded-[10px] border border-[var(--ws-line)] bg-white px-3 py-2.5 text-xs"
                        title={provider.description || provider.message}
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 accent-[var(--ws-accent)]"
                          checked={checked}
                          onChange={() => toggleProvider(provider.id)}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5 font-semibold text-[var(--ws-ink)]">
                            {provider.name}
                            <Badge tone={unavailable ? 'slate' : 'green'}>
                              {provider.state_label || (unavailable ? 'Not configured' : 'Available')}
                            </Badge>
                          </span>
                          {provider.message && (
                            <span className="mt-0.5 block text-[10.5px] leading-snug text-[var(--ws-muted)]">
                              {provider.message}
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              <p className="ws-help">
                Leave all unchecked to use the default available providers. Provider failures are
                recorded with the analysis instead of silently replaced.
              </p>
            </fieldset>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ws-ink-soft)]">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--ws-accent)]"
                  checked={includeFullText}
                  onChange={(event) => setIncludeFullText(event.target.checked)}
                />
                Retrieve open-access full text where available
              </label>
              <label
                className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ws-ink-soft)]"
                title={
                  aiStatus?.available
                    ? 'Optional local AI interpretation; suggestions are never evidence.'
                    : 'Local AI is not available.'
                }
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[var(--ws-accent)]"
                  checked={useAi && Boolean(aiStatus?.available)}
                  onChange={(event) => setUseAi(event.target.checked)}
                  disabled={!aiStatus?.available}
                />
                <Sparkles className="h-3.5 w-3.5 text-[var(--ws-purple)]" aria-hidden="true" />
                Optional AI interpretation{' '}
                {aiStatus?.available ? '' : '(local AI offline — unavailable)'}
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--ws-line)] pt-4">
              <button type="submit" className="ws-btn ws-btn-primary" disabled={running}>
                {running ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Retrieving evidence and analysing…
                  </>
                ) : (
                  <>
                    <Compass aria-hidden="true" /> Run gap analysis
                  </>
                )}
              </button>
              {running && (
                <span className="text-[11.5px] text-[var(--ws-muted)]" role="status">
                  This can take a little while: papers are retrieved and full text is checked where
                  available. Keep this page open.
                </span>
              )}
            </div>
          </form>
        ) : (
          <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
            Analysis form hidden. Choose “New analysis” above to run a new evidence-backed review.
          </p>
        )}
      </SectionCard>

      {scopedAnalyses.length > 0 && (
        <SectionCard
          title={projectId ? 'Project analyses' : 'Saved analyses'}
          description="Every analysis is stored for your workspace identity with its retrieved corpus and evidence."
        >
          <div className="grid gap-2.5 md:grid-cols-2">
            {scopedAnalyses.map((analysis) => {
              const active = selected?.id === analysis.id;
              return (
                <button
                  key={analysis.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(analysis.id);
                    setActionError(null);
                    setActionMessage(null);
                  }}
                  className={`rounded-[11px] border p-3 text-left transition-colors ${
                    active
                      ? 'border-[var(--ws-accent)] bg-[var(--ws-accent-soft)]'
                      : 'border-[var(--ws-line)] bg-white hover:bg-[var(--ws-panel-soft)]'
                  }`}
                  aria-pressed={active}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={analysisStatusTone(analysis.status)}>{analysis.status}</Badge>
                    <Badge tone={analysis.gap_status === 'supported' ? 'green' : 'amber'}>
                      {analysis.gap_status === 'supported' ? 'Gaps supported in corpus' : 'Insufficient evidence'}
                    </Badge>
                    <span className="text-[10.5px] text-[var(--ws-muted)]">
                      {formatRelative(analysis.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                    {analysis.request?.topic ?? 'Untitled analysis'}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ws-muted)]">
                    {analysis.papers?.length ?? 0} paper(s) · {analysis.evidence?.length ?? 0} excerpt(s) ·{' '}
                    {analysis.gaps?.length ?? 0} gap candidate(s) · {analysis.questions?.length ?? 0} question(s)
                    {analysis.request?.project_id ? ' · project-linked' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>
      )}

      {running && (
        <SectionCard>
          <div className="flex items-center gap-2 text-xs text-[var(--ws-muted)]" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Running analysis… results will appear here with their evidence coverage.
          </div>
        </SectionCard>
      )}

      {!running && scopedAnalyses.length === 0 && !formOpen && (
        <EmptyState
          icon={Compass}
          title="No gap analyses yet"
          description="Run an analysis to retrieve real papers and extract author-reported limitations and future work. Potential gaps appear only when supporting excerpts are found."
        />
      )}

      {selected && (
        <>
          <SectionCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone={analysisStatusTone(selected.status)}>
                    {selected.status === 'completed'
                      ? 'Completed'
                      : selected.status === 'partial'
                        ? 'Partial results'
                        : selected.status}
                  </Badge>
                  <Badge tone={selected.gap_status === 'supported' ? 'green' : 'amber'}>
                    {selected.gap_status === 'supported'
                      ? 'Potential gaps supported in retrieved corpus'
                      : 'Insufficient evidence for gap claims'}
                  </Badge>
                  {selected.ai?.requested ? (
                    <Badge tone={selected.ai.used ? 'purple' : 'slate'}>
                      AI {selected.ai.used ? 'assisted' : selected.ai.available ? 'available, not used' : 'unavailable'}
                    </Badge>
                  ) : (
                    <Badge tone="slate">AI off</Badge>
                  )}
                  {selected.request?.project_id && linkedProject && (
                    <Link
                      to={`/projects/${linkedProject.id}?tab=gaps`}
                      className="ws-link text-[11px]"
                    >
                      Project: {linkedProject.title}
                    </Link>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-bold leading-snug tracking-[-0.02em] text-[var(--ws-ink)]">
                  {selected.request?.topic}
                </h2>
                {selected.request?.research_question && (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                    <strong>Guiding question:</strong> {selected.request.research_question}
                  </p>
                )}
                <p className="mt-1.5 text-[11px] text-[var(--ws-muted)]">
                  Retrieved {formatDate(selected.retrieved_at ?? selected.createdAt)} · analysis{' '}
                  {selected.id.slice(0, 12)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => void handleRefresh()}
                  disabled={refreshing || running || selected.status === 'running'}
                >
                  {refreshing ? (
                    <InlineSpinner label="Refreshing…" />
                  ) : (
                    <>
                      <RefreshCw aria-hidden="true" /> Refresh from sources
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <SummaryStat label="Retrieved papers" value={selected.papers?.length ?? 0} />
              <SummaryStat label="Evidence excerpts" value={evidenceAll.length} />
              <SummaryStat
                label="Full-text excerpts"
                value={coverage?.evidence_full_text ?? 0}
              />
              <SummaryStat label="Gap candidates" value={gaps.length} />
              <SummaryStat label="Question suggestions" value={questions.length} />
            </div>

            {selected.overview && (
              <p className="mt-4 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                {selected.overview}
              </p>
            )}

            {selected.evidence_status_message && (
              <div className="mt-3">
                <Alert tone={selected.gap_status === 'supported' ? 'info' : 'warn'}>
                  <strong>
                    {selected.gap_status === 'supported'
                      ? 'Evidence status: '
                      : 'Insufficient evidence: '}
                  </strong>
                  {selected.evidence_status_message}
                </Alert>
              </div>
            )}

            {selected.status === 'failed' && (
              <div className="mt-3">
                <Alert tone="error">
                  This analysis failed before findings could be produced. No gaps were generated.
                  {selected.provider_errors?.length > 0 && (
                    <ul className="mt-1 list-disc pl-4">
                      {selected.provider_errors.map((providerError, index) => (
                        <li key={`${providerError.provider}-${index}`}>
                          {providerError.provider}: {providerError.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </Alert>
              </div>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
              {selected.corpus_note}
            </p>

            {gaps.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-[var(--ws-line)] pt-4">
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => void handleSaveFindings()}
                  disabled={noteBusy}
                >
                  {noteBusy ? <InlineSpinner label="Saving…" /> : <><Save aria-hidden="true" /> Save findings as note</>}
                </button>
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => void handleCreateReport()}
                  disabled={reportBusy}
                >
                  {reportBusy ? <InlineSpinner label="Creating…" /> : <><FilePlus2 aria-hidden="true" /> Create report from findings</>}
                </button>
                {!selected.request?.project_id && !projectId && (
                  <span className="self-center text-[11px] text-[var(--ws-muted)]">
                    Notes and reports are saved to your workspace. Link a project to connect them
                    to a workspace view.
                  </span>
                )}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Potential research gaps"
            description="Candidate gaps are grounded in the retrieved corpus only. Inspect the evidence and contrary evidence before relying on any finding."
          >
            {gaps.length === 0 ? (
              <EmptyState
                icon={Compass}
                title={
                  selected.gap_status === 'supported'
                    ? 'No gap candidates met the evidence threshold'
                    : 'Insufficient evidence to suggest gaps'
                }
                description={
                  selected.evidence_status_message ||
                  'No author-reported limitation or future-work excerpt in the retrieved papers supported a gap claim. This does not mean no gap exists in the wider literature.'
                }
                action={
                  <button
                    type="button"
                    className="ws-btn ws-btn-outline ws-btn-sm"
                    onClick={() => setFormOpen(true)}
                  >
                    Adjust the analysis
                  </button>
                }
              />
            ) : (
              <div className="space-y-3.5">
                {gaps.map((gap) => (
                  <GapCard
                    key={gap.id}
                    gap={gap}
                    onInspect={setInspectGap}
                    onOpenEvidence={setExcerpt}
                    onSaveNote={() => {
                      void (async () => {
                        if (!selected) return;
                        setNoteBusy(true);
                        setActionError(null);
                        setActionMessage(null);
                        try {
                          await saveGapFindings(selected.id, {
                            finding_ids: [gap.id],
                            include_questions: false,
                            title: `Gap finding: ${gap.title.slice(0, 120)}`,
                            project_id: linkedProjectId ?? projectId ?? null,
                          });
                          setActionMessage('Saved the gap finding and its excerpts as a research note.');
                        } catch (err) {
                          setActionError(
                            workspaceErrorMessage(err, 'The finding could not be saved as a note.')
                          );
                        } finally {
                          setNoteBusy(false);
                        }
                      })();
                    }}
                  />
                ))}
              </div>
            )}
          </SectionCard>

          <CrossPaperIntelligenceSection
            key={selected.id}
            comparisons={selected.paper_comparisons}
            contradictions={selected.contradictions}
            rejected={selected.rejected_contradiction_candidates}
            validations={selected.gap_validations}
            validatedGaps={selected.validated_gaps}
            summary={selected.cross_paper_summary}
            note={selected.cross_paper_note}
            methodNote={selected.cross_paper_method_note}
            aiInterpretations={selected.ai_cross_paper_interpretations}
            onOpenEvidence={setExcerpt}
            onSaveQuestion={(question) => {
              void handleSaveQuestion(question);
            }}
            questionSavingId={questionSavingId}
            canSaveQuestions={Boolean(linkedProjectId ?? projectId)}
          />

          {questionBuilderProps && (
            <ResearchQuestionBuilder
              validatedGap={questionBuilderProps.validatedGap}
              supportingPapers={questionBuilderProps.supportingPapers}
              supportingExcerpts={questionBuilderProps.supportingExcerpts}
              comparisons={questionBuilderProps.comparisons}
              contradictions={questionBuilderProps.contradictions}
              onOpenEvidence={setExcerpt}
              projectId={linkedProjectId ?? projectId ?? null}
              aiAvailable
            />
          )}

          <div className="ws-grid ws-grid-2 items-start">
            <SectionCard
              title="Suggested research questions"
              description="Generated only from evidence-supported gaps. Suggestions are not saved until you approve them."
            >
              {questions.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
                  No questions are suggested because no query-ready gap was supported by the
                  retrieved evidence. The system does not invent questions from insufficient
                  evidence.
                </p>
              ) : (
                <ul className="space-y-3">
                  {questions.map((question) => (
                    <li
                      key={question.id}
                      className="rounded-[11px] border border-[var(--ws-line)] bg-white p-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="blue">Evidence-linked suggestion</Badge>
                        {question.ai_assisted && <Badge tone="purple">AI suggestion - not evidence</Badge>}
                        {question.gap_title && (
                          <span className="text-[10.5px] text-[var(--ws-muted)]">
                            From gap: {question.gap_title}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
                        {question.question}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                        {question.rationale}
                      </p>
                      {question.why_it_matters && (
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                          <span className="font-semibold">Why it matters:</span>{' '}
                          {question.why_it_matters}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="text-[10.5px] text-[var(--ws-muted)]">
                          {question.evidence?.length ?? 0} supporting excerpt(s) ·{' '}
                          {question.paper_ids?.length ?? 0} paper(s)
                        </span>
                        {(question.evidence ?? []).slice(0, 2).map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className="ws-link inline-flex items-center gap-1 text-[10.5px]"
                            onClick={() => setExcerpt(item)}
                          >
                            <FileText className="h-3 w-3" aria-hidden="true" />
                            {item.paper_title.slice(0, 36)}
                            {item.paper_title.length > 36 ? '…' : ''}
                          </button>
                        ))}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="ws-btn ws-btn-primary ws-btn-sm"
                          onClick={() => void handleSaveQuestion(question)}
                          disabled={questionSavingId === question.id || !(linkedProjectId ?? projectId)}
                          title={
                            linkedProjectId ?? projectId
                              ? 'Save this question to the project workspace'
                              : 'Link the analysis to a project to save questions'
                          }
                        >
                          {questionSavingId === question.id ? (
                            <InlineSpinner label="Saving…" />
                          ) : (
                            <>
                              <BookmarkPlus aria-hidden="true" /> Save question to project
                            </>
                          )}
                        </button>
                        {!(linkedProjectId ?? projectId) && (
                          <span className="text-[11px] text-[var(--ws-muted)]">
                            Link a project to enable saving.
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                        {question.disclaimer}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              title="Coverage and provenance"
              description="What the analysis actually retrieved and read. Coverage is limited to this corpus."
            >
              {coverage ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-[11.5px] font-semibold text-[var(--ws-ink-soft)]">
                      <span>Full text retrieved</span>
                      <span className="tabular-nums">
                        {coverage.papers_full_text_retrieved}/{coverage.corpus_size} papers
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-[#e6dfcd]">
                      <div
                        className="h-full rounded-full bg-[var(--ws-green)]"
                        style={{
                          width: `${
                            coverage.corpus_size > 0
                              ? Math.round(
                                  (coverage.papers_full_text_retrieved / coverage.corpus_size) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11.5px] text-[var(--ws-ink-soft)]">
                      <CoverageRow label="Full-text papers" value={coverage.papers_full_text_retrieved} />
                      <CoverageRow label="Abstract-only" value={coverage.papers_abstract_only} />
                      <CoverageRow label="Metadata-only" value={coverage.papers_metadata_only} />
                      <CoverageRow label="Open access" value={coverage.open_access_papers} />
                      <CoverageRow label="Full-text excerpts" value={coverage.evidence_full_text} />
                      <CoverageRow label="Abstract excerpts" value={coverage.evidence_abstract} />
                      <CoverageRow label="Limitation excerpts" value={coverage.limitation_excerpts} />
                      <CoverageRow label="Future-work excerpts" value={coverage.future_work_excerpts} />
                    </div>
                    <p className="mt-2 text-[10.5px] text-[var(--ws-muted)]">
                      Years: {coverage.years_min ?? 'not reported'} – {coverage.years_max ?? 'not reported'}
                      {' · '}
                      Full text requested: {coverage.full_text_requested ? 'yes' : 'no'}
                    </p>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
                    {coverage.note}
                  </p>
                  {selected.provider_statuses?.length > 0 && (
                    <div>
                      <h3 className="ws-h3">Source status at retrieval</h3>
                      <ul className="mt-2 space-y-1.5">
                        {selected.provider_statuses.map((providerStatus) => (
                          <li
                            key={providerStatus.id}
                            className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--ws-ink-soft)]"
                          >
                            <span>{providerStatus.name}</span>
                            <Badge
                              tone={
                                providerStatus.state === 'available' ||
                                providerStatus.state === 'no_results'
                                  ? 'green'
                                  : providerStatus.state === 'not_configured'
                                    ? 'slate'
                                    : 'amber'
                              }
                            >
                              {providerStatus.state_label}
                              {typeof providerStatus.result_count === 'number'
                                ? ` · ${providerStatus.result_count} result(s)`
                                : ''}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {selected.provider_errors?.length > 0 && (
                    <div>
                      <h3 className="ws-h3">Provider errors</h3>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] text-[#7f281f]">
                        {selected.provider_errors.map((providerError, index) => (
                          <li key={`${providerError.provider}-${index}`}>
                            {providerError.provider}: {providerError.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
                    <strong>Topics observed:</strong>{' '}
                    {selected.themes?.length
                      ? selected.themes
                          .slice(0, 8)
                          .map((theme) => `${theme.label} (${theme.paper_count})`)
                          .join(' · ')
                      : 'No recurring themes were observed.'}
                    <br />
                    <strong>Limitations extracted:</strong> {limitations.length} ·{' '}
                    <strong>Future work extracted:</strong> {futureWork.length}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[var(--ws-muted)]">Coverage data was not reported.</p>
              )}
            </SectionCard>
          </div>

          {evidenceAll.length > 0 && (
            <SectionCard
              title="Retrieved evidence excerpts"
              description="Verbatim author-reported statements with their source paper and access level. Truncated or non-full-text excerpts are marked Needs verification."
            >
              <div className="space-y-2.5">
                {evidenceAll.slice(0, 12).map((item) => (
                  <article
                    key={item.id}
                    className="rounded-[11px] border border-[var(--ws-line)] p-3"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={item.access_level === 'full_text' ? 'green' : item.access_level === 'abstract' ? 'amber' : 'slate'}>
                        {item.access_level.replace('_', ' ')}
                      </Badge>
                      <span className="text-[11px] font-semibold text-[var(--ws-ink-soft)]">
                        {item.section}
                        {item.page_number ? ` · p. ${item.page_number}` : ''}
                      </span>
                      <span className="text-[10.5px] text-[var(--ws-muted)]">
                        {item.paper_title.slice(0, 70)}
                        {item.paper_title.length > 70 ? '…' : ''} ({item.year ?? 'year not reported'})
                      </span>
                      {item.truncated && <Badge tone="amber">Needs verification · truncated</Badge>}
                    </div>
                    <blockquote className="mt-2 text-[12px] leading-relaxed text-[var(--ws-ink-soft)]">
                      “{item.excerpt}”
                    </blockquote>
                    <button
                      type="button"
                      className="ws-link mt-2 text-[11px]"
                      onClick={() => setExcerpt(item)}
                    >
                      Inspect provenance and source
                    </button>
                  </article>
                ))}
              </div>
              {evidenceAll.length > 12 && (
                <p className="mt-3 text-[11px] text-[var(--ws-muted)]">
                  Showing the first 12 of {evidenceAll.length} excerpts. The complete evidence set is
                  saved with the analysis and used for notes and reports.
                </p>
              )}
            </SectionCard>
          )}

          {selected.papers?.length > 0 && (
            <SectionCard
              title="Retrieved papers"
              description={`${selected.papers.length} paper(s) retrieved for this analysis.`}
            >
              <div className="ws-table-wrap">
                <table className="ws-table">
                  <thead>
                    <tr>
                      <th>Paper</th>
                      <th>Year</th>
                      <th>Analysis level</th>
                      <th>Full-text status</th>
                      <th>Excerpts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selected.papers.map((paper) => (
                      <tr key={paper.id}>
                        <td>
                          <div className="font-semibold text-[var(--ws-ink)]">{paper.title}</div>
                          <div className="mt-0.5 text-[11px] text-[var(--ws-muted)]">
                            {paper.authors?.slice(0, 3).join(', ') || 'Authors not reported'}
                            {paper.authors?.length > 3 ? ' et al.' : ''} · {paper.source}
                            {paper.doi ? ` · DOI ${paper.doi}` : ''}
                          </div>
                        </td>
                        <td>{paper.publication_year ?? '—'}</td>
                        <td>
                          <Badge
                            tone={
                              paper.analysis_level === 'full_text'
                                ? 'green'
                                : paper.analysis_level === 'abstract'
                                  ? 'amber'
                                  : 'slate'
                            }
                          >
                            {paper.analysis_level.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="text-[11px]">
                          {paper.full_text_status}
                          {paper.full_text_error ? ` — ${paper.full_text_error}` : ''}
                        </td>
                        <td>{paper.evidence_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}
        </>
      )}

      <EvidenceDrawer
        excerpt={excerpt}
        onClose={() => setExcerpt(null)}
        contextNote="Evidence excerpt from gap analysis. Compare access level and truncation status with the original source before quoting."
      />

      {inspectGap && (
        <Modal
          title={`Evidence for: ${inspectGap.title}`}
          description={`${gapStatusLabel(inspectGap)} · scoped to the retrieved corpus`}
          onClose={() => setInspectGap(null)}
          wide
          footer={
            <button
              type="button"
              className="ws-btn ws-btn-outline"
              onClick={() => setInspectGap(null)}
            >
              <X aria-hidden="true" /> Close
            </button>
          }
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={gapTone(inspectGap)}>{gapStatusLabel(inspectGap)}</Badge>
              {inspectGap.gap_type_label && <Badge tone="slate">{inspectGap.gap_type_label}</Badge>}
              {inspectGap.ai_assisted && (
                <Badge tone="purple">{inspectGap.ai_label || 'AI suggestion - not evidence'}</Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">
              {inspectGap.description}
            </p>
            {inspectGap.gap_class_note && (
              <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
                {inspectGap.gap_class_note}
              </p>
            )}
            {inspectGap.evidence_coverage && (
              <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                <strong>{inspectGap.evidence_coverage.coverage_label}</strong> —{' '}
                {inspectGap.evidence_coverage.note}
              </div>
            )}
            <div>
              <h3 className="ws-h3">
                Supporting excerpts ({inspectGap.evidence?.length ?? 0})
              </h3>
              <ul className="mt-2 space-y-2.5">
                {(inspectGap.evidence ?? []).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-[10px] border border-[var(--ws-line)] p-3"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        tone={
                          item.access_level === 'full_text'
                            ? 'green'
                            : item.access_level === 'abstract'
                              ? 'amber'
                              : 'slate'
                        }
                      >
                        {item.access_level.replace('_', ' ')}
                      </Badge>
                      <span className="text-[11px] font-semibold text-[var(--ws-ink-soft)]">
                        {item.paper_title} ({item.year ?? 'year not reported'})
                      </span>
                      {item.truncated && <Badge tone="amber">Needs verification</Badge>}
                    </div>
                    <blockquote className="mt-2 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                      “{item.excerpt}”
                    </blockquote>
                    <button
                      type="button"
                      className="ws-link mt-2 text-[11px]"
                      onClick={() => setExcerpt(item)}
                    >
                      Inspect provenance
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            {(inspectGap.contradictory_evidence?.length ?? 0) > 0 && (
              <div>
                <h3 className="ws-h3 flex items-center gap-1.5 text-[#7f281f]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Contrary evidence (
                  {(inspectGap.contradictory_evidence ?? []).length})
                </h3>
                <ul className="mt-2 space-y-2">
                  {(inspectGap.contradictory_evidence ?? []).map((item, index) => (
                    <li
                      key={`${item.evidence.id}-${index}`}
                      className="rounded-[10px] border border-[#e8c3be] bg-[var(--ws-red-soft)] p-3"
                    >
                      <blockquote className="text-xs leading-relaxed text-[#7f281f]">
                        “{item.evidence.excerpt}”
                      </blockquote>
                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#7f281f]">
                        {item.evidence.paper_title} ({item.evidence.year ?? 'year not reported'}) —{' '}
                        {item.note || item.reason}
                      </p>
                      <button
                        type="button"
                        className="ws-link mt-1.5 text-[11px]"
                        onClick={() => setExcerpt(item.evidence)}
                      >
                        Inspect provenance
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {(inspectGap.supporting_papers?.length ?? 0) > 0 && (
              <div>
                <h3 className="ws-h3">Supporting papers</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11.5px] text-[var(--ws-ink-soft)]">
                  {(inspectGap.supporting_papers ?? []).map((paper) => (
                    <li key={paper.paper_id}>
                      {paper.paper_title} ({paper.year ?? 'year not reported'}) —{' '}
                      {paper.evidence_ids.length} excerpt(s), access:{' '}
                      {paper.access_levels.join(', ') || 'not reported'}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
              {inspectGap.disclaimer}
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3 py-2.5">
      <div className="text-[10px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
        {label}
      </div>
      <div className="mt-1 text-lg font-bold leading-none tabular-nums text-[var(--ws-ink)]">
        {value}
      </div>
    </div>
  );
}

function CoverageRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-dotted border-[var(--ws-line-strong)] pb-1">
      <span>{label}</span>
      <strong className="tabular-nums">{value}</strong>
    </div>
  );
}

export function GapExplorerPage() {
  return (
    <>
      <div className="ws-page-header">
        <div className="min-w-0">
          <div className="ws-eyebrow">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Evidence-first gap discovery
          </div>
          <h1 className="ws-h1">Research Gap Explorer</h1>
          <div className="ws-subtitle">
            Identify potential gaps backed by author-reported limitations and future-work excerpts
            in a retrieved corpus — never proof that a research gap exists across all literature.
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/landscape" className="ws-btn ws-btn-outline">
            <History aria-hidden="true" /> View landscape
          </Link>
        </div>
      </div>
      <GapExplorerPanel />
    </>
  );
}
