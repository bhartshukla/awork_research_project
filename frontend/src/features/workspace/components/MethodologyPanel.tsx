import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FlaskConical,
  Save,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type { MethodologyPlan } from '../../../types/workspace';
import {
  workspaceApi,
  workspaceErrorMessage,
  emptyWorkspaceData,
} from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import {
  computeResearchProgress,
  formatDate,
  projectAnalyses,
  projectPapers,
} from '../workspaceMetrics';
import {
  Alert,
  Badge,
  ErrorPanel,
  Field,
  InlineSpinner,
  SectionCard,
} from './WorkspaceUi';
import { AIInsightCard, AIStatusNotice } from './AIInsightCard';

const APPROACHES = [
  { value: '', label: 'Not decided yet' },
  { value: 'qualitative', label: 'Qualitative' },
  { value: 'quantitative', label: 'Quantitative' },
  { value: 'mixed', label: 'Mixed methods' },
  { value: 'undecided', label: 'Undecided — comparing options' },
];

function approachLabel(value: string): string {
  return APPROACHES.find((option) => option.value === value)?.label ?? value ?? 'Not recorded';
}

function hasAnyContent(plan: MethodologyPlan): boolean {
  return Object.values(plan).some((value) => value.trim().length > 0);
}

export function MethodologyPanel({ projectId }: { projectId: string }) {
  const {
    projects,
    papers,
    gapAnalyses,
    workspaces,
    aiStatus,
    saveWorkspace,
    reloadAiStatus,
  } = useWorkspace();
  const project = projects.find((item) => item.id === projectId);
  const ws = workspaces[projectId] ?? emptyWorkspaceData();
  const saved = ws.methodology;

  const [draft, setDraft] = useState<MethodologyPlan>(saved);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiModel, setAiModel] = useState('');
  const [rechecking, setRechecking] = useState(false);

  useEffect(() => {
    setDraft(workspaces[projectId]?.methodology ?? { ...saved });
    setAiAdvice(null);
    setAiError(null);
    setNotice(null);
    setError(null);
    // Reset the local draft only when switching projects.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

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

  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const linkedPapers = projectPapers(projectId, papers);
  const progress = computeResearchProgress(
    project,
    papers,
    gapAnalyses,
    [],
    [],
    ws
  );
  const methodologyStage = progress.stages.find((stage) => stage.key === 'methodology');
  const stageComplete = Boolean(methodologyStage?.done);
  const selectedQuestionCount = ws.selected_questions.length;
  const projectQuestionCount = project.research_questions.length;

  const setField = (key: keyof MethodologyPlan, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (notice) setNotice(null);
  };

  const save = async () => {
    setError(null);
    setNotice(null);
    if (!hasAnyContent(draft)) {
      setError('Record at least one methodology element before saving.');
      return;
    }
    setSaving(true);
    try {
      const normalized = await saveWorkspace(projectId, {
        ...ws,
        methodology: {
          approach: draft.approach,
          design: draft.design.trim(),
          variables: draft.variables.trim(),
          population: draft.population.trim(),
          sampling: draft.sampling.trim(),
          data_collection: draft.data_collection.trim(),
          analysis: draft.analysis.trim(),
          feasibility_notes: draft.feasibility_notes.trim(),
        },
      });
      setDraft(normalized.methodology);
      setNotice('Methodology saved to the project workspace.');
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The methodology could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const askAi = async () => {
    setAiError(null);
    if (!aiStatus?.available) {
      setAiError('Local AI is unavailable or off by default. No request was sent. You can continue planning the methodology manually.');
      return;
    }
    setAiBusy(true);
    try {
      const contextLines = [
        `Project: ${project.title}`,
        `Field: ${project.research_domain || 'not stated'} | Discipline: ${project.academic_discipline || 'not stated'}`,
        `Objective: ${project.research_objective || project.description || 'not stated'}`,
        `Project questions: ${project.research_questions.join(' | ') || 'none saved'}`,
        `Selected evidence-backed questions: ${ws.selected_questions.map((item) => item.question).join(' | ') || 'none'}`,
        `Saved literature (${linkedPapers.length} linked of ${papers.length} workspace papers): ${
          linkedPapers
            .slice(0, 8)
            .map(
              (paper) =>
                `${paper.title} (${paper.publication_year ?? 'year not reported'}, access: ${
                  paper.is_open_access === true
                    ? 'reported open access'
                    : paper.is_open_access === false
                      ? 'reported not open access'
                      : 'not reported'
                })`
            )
            .join(' | ') || 'none linked yet'
        }`,
        `Gap analyses for project: ${analyses.length}. Retrieved papers: ${analyses.reduce(
          (sum, analysis) => sum + (analysis.papers?.length ?? 0),
          0
        )}. Evidence excerpts: ${analyses.reduce(
          (sum, analysis) => sum + (analysis.evidence?.length ?? 0),
          0
        )}.`,
        `Potential gaps (corpus-scoped, not verified absence): ${
          analyses
            .flatMap((analysis) => analysis.gaps ?? [])
            .slice(0, 6)
            .map(
              (gap) =>
                `${gap.title} [${gap.evidence_strength}; contrary excerpts: ${
                  gap.contradictory_evidence?.length ?? 0
                }]`
            )
            .join(' | ') || 'none'
        }`,
        `Current methodology draft: approach=${draft.approach || 'undecided'}; design=${draft.design || 'not entered'}; population=${draft.population || 'not entered'}; sampling=${draft.sampling || 'not entered'}; data collection=${draft.data_collection || 'not entered'}; analysis=${draft.analysis || 'not entered'}; feasibility notes=${draft.feasibility_notes || 'not entered'}.`,
      ];
      const response = await workspaceApi.aiChat({
        messages: [
          {
            role: 'user',
            content:
              'Provide methodological considerations for this research project. Suggest possible designs or adjustments, trade-offs, sampling/data-collection/analysis considerations, and feasibility or ethics checks. Ground your advice only in the provided project context. Clearly mark anything you are unsure about as needing verification. Do not claim evidence that is not in the context. Keep the response structured and concise.',
          },
        ],
        context_text: contextLines.join('\n').slice(0, 8000),
        paper_title: project.title,
        task_type: 'methodology_advice',
      });
      if (response.available && response.content.trim()) {
        setAiAdvice(response.content.trim());
        setAiModel(response.model);
      } else {
        setAiError(
          response.error ||
            'Local AI returned no suggestion. Your saved methodology was not changed.'
        );
      }
    } catch (err) {
      setAiError(workspaceErrorMessage(err, 'The AI request could not be completed.'));
    } finally {
      setAiBusy(false);
    }
  };

  const recheck = async () => {
    setRechecking(true);
    await reloadAiStatus();
    setRechecking(false);
  };

  const completeness: { label: string; done: boolean; hint: string }[] = [
    {
      label: 'Research approach',
      done: Boolean(draft.approach.trim()),
      hint: 'Qualitative, quantitative, mixed methods or explicitly undecided.',
    },
    {
      label: 'Research design',
      done: Boolean(draft.design.trim()),
      hint: 'e.g. survey, case study, experiment, document analysis, sequential design.',
    },
    {
      label: 'Variables or concepts',
      done: Boolean(draft.variables.trim()),
      hint: 'What you will measure, compare or interpret.',
    },
    {
      label: 'Population and sampling',
      done: Boolean(draft.population.trim() || draft.sampling.trim()),
      hint: 'Who or what the study covers, and how participants/records are selected.',
    },
    {
      label: 'Data collection',
      done: Boolean(draft.data_collection.trim()),
      hint: 'Instruments, datasets, procedures and access.',
    },
    {
      label: 'Analysis plan',
      done: Boolean(draft.analysis.trim()),
      hint: 'How data will be analysed and how quality will be checked.',
    },
    {
      label: 'Feasibility notes',
      done: Boolean(draft.feasibility_notes.trim()),
      hint: 'Ethics, access, time, cost or other constraints.',
    },
  ];

  return (
    <div className="space-y-5">
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <SectionCard
        title="Methodology plan"
        description="Design the study that follows from your question and evidence. This is saved to the project workspace and remains your decision."
        action={
          dirty ? <Badge tone="amber">Unsaved changes</Badge> : <Badge tone="slate">Saved</Badge>
        }
      >
        <div className="ws-grid ws-grid-2">
          <Field label="Research approach" htmlFor="method-approach">
            <select
              id="method-approach"
              className="ws-select"
              value={draft.approach}
              onChange={(event) => setField('approach', event.target.value)}
            >
              {APPROACHES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Research design"
            htmlFor="method-design"
            hint="e.g. cross-sectional survey, multiple case study, quasi-experiment, systematic review."
          >
            <input
              id="method-design"
              className="ws-input"
              value={draft.design}
              onChange={(event) => setField('design', event.target.value)}
              placeholder="Describe the study design"
            />
          </Field>
        </div>

        <div className="mt-3">
          <Field
            label="Variables, concepts or constructs"
            htmlFor="method-variables"
            hint="Independent/dependent variables for quantitative work, or key concepts and dimensions for qualitative work."
          >
            <textarea
              id="method-variables"
              className="ws-textarea"
              value={draft.variables}
              onChange={(event) => setField('variables', event.target.value)}
              placeholder="What will you measure, compare or interpret?"
            />
          </Field>
        </div>

        <div className="ws-grid ws-grid-3 mt-3">
          <Field label="Population / setting" htmlFor="method-population">
            <input
              id="method-population"
              className="ws-input"
              value={draft.population}
              onChange={(event) => setField('population', event.target.value)}
              placeholder="e.g. postgraduate researchers in Kenya"
            />
          </Field>
          <Field label="Sampling strategy" htmlFor="method-sampling">
            <input
              id="method-sampling"
              className="ws-input"
              value={draft.sampling}
              onChange={(event) => setField('sampling', event.target.value)}
              placeholder="e.g. purposive, stratified random"
            />
          </Field>
          <Field label="Feasibility and ethics notes" htmlFor="method-feasibility">
            <input
              id="method-feasibility"
              className="ws-input"
              value={draft.feasibility_notes}
              onChange={(event) => setField('feasibility_notes', event.target.value)}
              placeholder="Ethics approval, access, time, cost…"
            />
          </Field>
        </div>

        <div className="ws-grid ws-grid-2 mt-3">
          <Field
            label="Data collection"
            htmlFor="method-data-collection"
            hint="Instruments, datasets, interview protocols, document sources, and how you will obtain access."
          >
            <textarea
              id="method-data-collection"
              className="ws-textarea"
              value={draft.data_collection}
              onChange={(event) => setField('data_collection', event.target.value)}
              placeholder="How will the data be collected or obtained?"
            />
          </Field>
          <Field
            label="Analysis plan"
            htmlFor="method-analysis"
            hint="Analysis techniques, software if known, validity/reliability or trustworthiness checks."
          >
            <textarea
              id="method-analysis"
              className="ws-textarea"
              value={draft.analysis}
              onChange={(event) => setField('analysis', event.target.value)}
              placeholder="How will you analyse the data?"
            />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--ws-line)] pt-4">
          <button
            type="button"
            className="ws-btn ws-btn-primary"
            onClick={() => void save()}
            disabled={saving || !dirty}
          >
            {saving ? <InlineSpinner label="Saving…" /> : <><Save aria-hidden="true" /> Save methodology</>}
          </button>
          <button
            type="button"
            className="ws-btn ws-btn-outline"
            onClick={() => {
              setDraft(saved);
              setError(null);
              setNotice(null);
            }}
            disabled={!dirty || saving}
          >
            <Undo2 aria-hidden="true" /> Discard unsaved changes
          </button>
          {!dirty && hasAnyContent(saved) && (
            <span className="text-[11px] text-[var(--ws-muted)]">
              Last saved plan matches the form.
            </span>
          )}
        </div>
      </SectionCard>

      <div className="ws-grid ws-grid-2 items-start">
        <SectionCard
          title="Methodology completeness"
          description="The project stage is marked complete when approach, design, and data collection or analysis are recorded."
          action={
            <Badge tone={stageComplete ? 'green' : 'amber'}>
              {stageComplete ? 'Stage evidenced' : 'Stage incomplete'}
            </Badge>
          }
        >
          <ul className="space-y-2">
            {completeness.map((item) => (
              <li
                key={item.label}
                className="flex items-start gap-2 rounded-[10px] border border-[var(--ws-line)] px-3 py-2"
              >
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
                    item.done ? 'text-[var(--ws-green)]' : 'text-[#c5c1b5]'
                  }`}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-xs font-semibold text-[var(--ws-ink)]">
                    {item.label}{' '}
                    <span className="font-normal text-[var(--ws-muted)]">
                      — {item.done ? 'recorded' : 'not yet recorded'}
                    </span>
                  </div>
                  <div className="text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
                    {item.hint}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            <strong>Evidence and question context:</strong> {linkedPapers.length} linked paper(s),{' '}
            {analyses.length} gap analysis/es,{' '}
            {projectQuestionCount + selectedQuestionCount} saved question(s) (
            {selectedQuestionCount} evidence-backed). Analysis last retrieved{' '}
            {formatDate(
              analyses
                .map((analysis) => analysis.retrieved_at ?? analysis.createdAt)
                .sort()
                .reverse()[0] ?? null
            )}
            .
          </div>
          {!stageComplete && (
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
              Record approach <em>and</em> design <em>and</em> either data collection or analysis
              to complete the methodology stage. {approachLabel(draft.approach)} is currently
              selected.
            </p>
          )}
        </SectionCard>

        <div className="space-y-4">
          <AIStatusNotice
            available={aiStatus?.available ?? null}
            details={aiStatus?.details}
            onRefresh={() => void recheck()}
            refreshing={rechecking}
          />
          <SectionCard
            title="Optional AI methodology advice"
            description="If local AI is available, ask for methodological considerations. Advice is never applied or saved automatically."
          >
            {aiStatus?.available ? (
              <p className="text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                Local AI ({aiStatus.model || 'configured model'}) is available. The request shares
                only this project&apos;s context with your local AI service.
              </p>
            ) : (
              <Alert tone="info">
                Local AI is unavailable or off by default. No AI advice can be generated right
                now; the methodology form and all evidence tools work without it.
              </Alert>
            )}
            <div className="mt-3">
              <button
                type="button"
                className="ws-btn ws-btn-outline"
                onClick={() => void askAi()}
                disabled={aiBusy || !aiStatus?.available}
              >
                {aiBusy ? (
                  <InlineSpinner label="Requesting advice…" />
                ) : (
                  <>
                    <Sparkles aria-hidden="true" /> Ask for methodology considerations
                  </>
                )}
              </button>
            </div>
            {aiError && (
              <div className="mt-3">
                <Alert tone="warn">{aiError}</Alert>
              </div>
            )}
            {aiAdvice && (
              <div className="mt-3">
                <AIInsightCard
                  title={`AI methodology considerations${aiModel ? ` · ${aiModel}` : ''}`}
                  aiAvailable
                  footer={
                    <button
                      type="button"
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                      onClick={() => setAiAdvice(null)}
                    >
                      Dismiss advice
                    </button>
                  }
                >
                  <div className="whitespace-pre-wrap text-xs leading-relaxed">{aiAdvice}</div>
                  <p className="mt-3 text-[10.5px] text-[var(--ws-muted)]">
                    Not applied to your methodology automatically. Edit the form above and choose
                    “Save methodology” only if you adopt any suggestion.
                  </p>
                </AIInsightCard>
              </div>
            )}
          </SectionCard>
          <Link to={`/projects/${projectId}?tab=questions`} className="ws-btn ws-btn-ghost ws-btn-sm">
            <FlaskConical aria-hidden="true" /> Review research questions first
          </Link>
        </div>
      </div>
    </div>
  );
}
