import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit2,
  Eye,
  FileText,
  Plus,
  Save,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  GapEvidenceExcerpt,
  GapPaperRecord,
  QuestionBuilderRequest,
  QuestionRefinementAction,
  QuestionRefinementRequest,
  ResearchQuestion,
  SavedQuestionCreate,
  SavedQuestionResponse,
} from '../../../types';
import {
  Badge,
  SectionCard,
  Alert,
  EmptyState,
  ErrorPanel,
  InlineSpinner,
} from './WorkspaceUi';
import { workspaceApi } from '../../../services/workspaceApi';

function toneFor(status: string): 'blue' | 'green' | 'amber' | 'red' | 'slate' {
  switch (status) {
    case 'validated_in_corpus':
      return 'green';
    case 'contested':
      return 'red';
    case 'insufficient':
      return 'slate';
    case 'weak_evidence':
      return 'amber';
    default:
      return 'slate';
  }
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatScope(scope: string): string {
  switch (scope) {
    case 'too_broad':
      return 'Too broad';
    case 'too_narrow':
      return 'Too narrow';
    case 'appropriate':
      return 'Appropriate';
    default:
      return capitalise(scope.replace(/_/g, ' '));
  }
}

export function ResearchQuestionBuilder({
  validatedGap,
  supportingPapers = [],
  supportingExcerpts = [],
  comparisons = [],
  contradictions = [],
  onOpenEvidence,
  projectId,
  aiAvailable = false,
}: {
  validatedGap: any | null;
  supportingPapers?: GapPaperRecord[];
  supportingExcerpts?: GapEvidenceExcerpt[];
  comparisons?: any[];
  contradictions?: any[];
  onOpenEvidence?: (excerpt: GapEvidenceExcerpt) => void;
  projectId?: string | null;
  aiAvailable?: boolean;
}) {
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<ResearchQuestion[]>([]);
  const [refiningId, setRefiningId] = useState<string | null>(null);
  const [refinementError, setRefinementError] = useState<string | null>(null);
  const [refinementType, setRefinementType] = useState<QuestionRefinementAction>('improve');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<string>('');
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestionResponse[]>([]);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedLoaded, setSavedLoaded] = useState(false);

  const gap = validatedGap;
  const hasGap = !!gap;

  const loadSaved = useCallback(async () => {
    if (!projectId) {
      setSavedLoaded(true);
      return;
    }
    try {
      const saved = await workspaceApi.listSavedQuestions();
      setSavedQuestions(saved.filter((q) => q.gap_id === (gap?.id ?? '')));
    } catch {
      setSavedQuestions([]);
    } finally {
      setSavedLoaded(true);
    }
  }, [projectId, gap?.id]);

  useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const canSave = projectId ? true : false;

  const handleGenerate = useCallback(async () => {
    if (!gap) return;
    setGenerating(true);
    setGenerationError(null);
    try {
      const payload: QuestionBuilderRequest = {
        validated_gap_id: gap.id,
        gap_title: gap.title,
        gap_description: gap.explanation || '',
        gap_kind: gap.ai_label || gap.kind || 'limitation',
        gap_terms: gap.terms ?? [],
        supporting_papers: supportingPapers,
        supporting_excerpts: supportingExcerpts.map((e) => ({
          paper_id: e.paper_id,
          excerpt: e.excerpt,
          section: e.section,
          access_level: e.access_level,
        })),
        comparisons,
        contradictions,
        max_questions: 5,
      };
      const data = await workspaceApi.buildQuestions(payload);
      setQuestions(data.questions ?? []);
    } catch (error: any) {
      setGenerationError(
        error?.response?.data?.detail || error?.message || 'Could not generate questions.'
      );
    } finally {
      setGenerating(false);
    }
  }, [gap, supportingPapers, supportingExcerpts, comparisons, contradictions]);

  const handleEvaluate = useCallback(
    async (question: ResearchQuestion) => {
      try {
        const evaluation = await workspaceApi.evaluateQuestion(question);
        setQuestions((current) =>
          current.map((q) =>
            q.id === question.id ? { ...q, evaluation } : q
          )
        );
      } catch (error: any) {
        setRefinementError(
          error?.response?.data?.detail || error?.message || 'Could not evaluate question.'
        );
      }
    },
    []
  );

  const handleRefine = useCallback(async (question: ResearchQuestion) => {
    setRefiningId(question.id);
    setRefinementError(null);
    try {
      const payload: QuestionRefinementRequest = {
        question_id: question.id,
        current_question: question.question,
        gap_id: question.gap_id,
        gap_title: question.gap_title,
        refinement_type: refinementType,
      };
      const data = await workspaceApi.refineQuestion(payload, aiAvailable);
      setQuestions((current) =>
        current.map((q) =>
          q.id === question.id
            ? {
                ...q,
                question: data.refined_question,
                ai_assisted: data.ai_assisted ?? q.ai_assisted,
                ai_disclaimer_shown: true,
              }
            : q
        )
      );
    } catch (error: any) {
      setRefinementError(
        error?.response?.data?.detail || error?.message || 'Could not refine question.'
      );
    } finally {
      setRefiningId(null);
    }
  }, [refinementType, aiAvailable]);

  const handleSave = useCallback(async (question: ResearchQuestion) => {
    if (!projectId || !gap) return;
    setSavingId(question.id);
    try {
      const payload: SavedQuestionCreate = {
        project_id: projectId,
        gap_id: question.gap_id,
        gap_title: question.gap_title,
        question: question.question,
        rationale: question.rationale,
        why_it_matters: question.why_it_matters,
        origin: question.ai_assisted ? 'ai_improved' : 'user_created',
        ai_assisted: question.ai_assisted ?? false,
        paper_ids: question.paper_ids,
        evidence_ids: (question.evidence ?? []).map((e: any) => e.paper_id),
        variables: question.variables ?? [],
        context: question.context ?? null,
        framework: question.framework,
        research_direction: question.research_direction,
        known_limitations: question.known_limitations ?? [],
        unanswered_details: question.unanswered_details ?? [],
        evaluation: question.evaluation ?? null,
      };
      const data = await workspaceApi.saveQuestion(payload);
      const now = new Date().toISOString();
      const saved: SavedQuestionResponse = {
        ...payload,
        id: data.id,
        saved_at: now,
        updated_at: now,
      };
      setQuestions((current) =>
        current.map((q) =>
          q.id === question.id ? { ...q, saved: true, saved_id: data.id } : q
        )
      );
      setSavedQuestions((prev) => [...prev, saved]);
    } catch (error: any) {
      setRefinementError(
        error?.response?.data?.detail || error?.message || 'Could not save question.'
      );
    } finally {
      setSavingId(null);
    }
  }, [projectId, gap]);

  const handleUpdate = useCallback(
    async (saved: SavedQuestionResponse) => {
      setSavingId(saved.id);
      try {
        await workspaceApi.updateQuestion(saved.id, {
          ...saved,
          project_id: saved.project_id ?? null,
        });
        setSavedQuestions((prev) =>
          prev.map((q) => (q.id === saved.id ? saved : q))
        );
        setEditingId(null);
      } catch (error: any) {
        setRefinementError(
          error?.response?.data?.detail || error?.message || 'Could not update question.'
        );
      } finally {
        setSavingId(null);
      }
    },
    []
  );

  const handleDelete = useCallback(async (id: string) => {
    setSavingId(id);
    try {
      await workspaceApi.deleteQuestion(id);
      setSavedQuestions((prev) => prev.filter((q) => q.id !== id));
      setQuestions((current) =>
        current.map((q) =>
          q.saved_id === id ? { ...q, saved: false, saved_id: null } : q
        )
      );
    } catch (error: any) {
      setRefinementError(
        error?.response?.data?.detail || error?.message || 'Could not delete question.'
      );
    } finally {
      setSavingId(null);
    }
  }, []);



  if (!hasGap) {
    return (
      <SectionCard
        title="Research Question Builder"
        description="Select a validated potential research gap to generate evidence-backed research questions."
      >
        <EmptyState
          icon={FileText}
          title="No gap selected"
          description="Open a validated potential research gap from the Cross-Paper Intelligence view to build questions linked to its evidence."
        />
      </SectionCard>
    );
  }

  if (generationError && questions.length === 0 && !savedLoaded) {
    return (
      <SectionCard
        title="Research Question Builder"
        description={`Building questions for "${gap.title}"`}
      >
        <ErrorPanel
          title="Could not generate questions"
          message={generationError}
          onRetry={handleGenerate}
        />
      </SectionCard>
    );
  }

  return (
    <SectionCard
      title="Research Question Builder"
      description={`Evidence-backed questions for "${gap.title}"`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={toneFor(gap.validation?.validation_status ?? 'weak_evidence')}>
            {capitalise(gap.validation?.validation_status ?? 'weak_evidence')}
          </Badge>
          <Badge tone="blue">{gap.evidence_strength} evidence</Badge>
          <Badge tone="slate">{gap.supporting_papers?.length ?? 0} paper(s)</Badge>
        </div>
        <button
          type="button"
          disabled={generating}
          className="ws-btn ws-btn-sm flex items-center gap-2"
          onClick={handleGenerate}
          aria-label="Generate research questions"
        >
          {generating ? (
            <>
              <InlineSpinner size="sm" /> Generating
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" /> Generate questions
            </>
          )}
        </button>
      </div>

      {gap.validation && (
        <p className="mb-4 text-xs leading-relaxed text-[var(--ws-muted)]">
          {gap.validation.evidence_strength_explanation}
        </p>
      )}

      {questions.length === 0 && !generating && !generationError ? (
        <EmptyState
          icon={FileText}
          title="No questions yet"
          description="Generate evidence-backed research questions linked to this validated gap."
          action={
            <button
              type="button"
              className="ws-btn ws-btn-sm"
              onClick={handleGenerate}
              disabled={generating}
            >
              Generate questions
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {questions.map((question) => (
            <QuestionCard
              key={question.id}
              question={question}
              onOpenEvidence={onOpenEvidence}
              onEvaluate={handleEvaluate}
              onRefine={handleRefine}
              onSave={handleSave}
              onEdit={setEditingId}
              onUpdate={handleUpdate}
              isEditing={editingId === question.id}
              editDraft={editDraft}
              setEditDraft={setEditDraft}
              savingId={savingId}
              refiningId={refiningId}
              aiAvailable={aiAvailable}
              refinementType={refinementType}
              setRefinementType={setRefinementType}
              canSave={canSave}
              isSaved={!!question.saved_id}
            />
          ))}
        </div>
      )}

      {refinementError && (
        <Alert tone="error">
          {refinementError}
          <button
            type="button"
            className="ml-2 ws-link text-xs font-bold"
            onClick={() => setRefinementError(null)}
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        </Alert>
      )}

      {savedQuestions.length > 0 && (
        <SectionCard
          title="Saved questions"
          description="Questions saved to this project workspace."
        >
          <div className="space-y-2">
            {savedQuestions.map((saved) => (
              <div
                key={saved.id}
                className="rounded-[10px] border border-[var(--ws-line)] bg-white p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <h4 className="text-[11.5px] font-bold text-[var(--ws-ink)]">
                    {saved.question}
                  </h4>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={saved.ai_assisted ? 'purple' : 'blue'}>
                      {saved.ai_assisted ? 'AI suggestion — not evidence' : 'User-created'}
                    </Badge>
                    <button
                      type="button"
                      className="ws-link text-[10px] font-bold text-[var(--ws-ink)]"
                      onClick={() => {
                        setEditDraft(saved.question);
                        setEditingId(saved.id);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="ws-link text-[10px] font-bold text-[var(--ws-red)]"
                      onClick={() => handleDelete(saved.id)}
                      disabled={savingId === saved.id}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {saved.rationale && (
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                    {saved.rationale}
                  </p>
                )}
                {editingId === saved.id && (
                  <div className="mt-3">
                    <textarea
                      className="w-full rounded border border-[var(--ws-line)] bg-white p-2 text-xs leading-relaxed"
                      value={editDraft}
                      onChange={(e) => setEditDraft(e.target.value)}
                      rows={2}
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        className="ws-btn ws-btn-sm"
                        onClick={() =>
                          handleUpdate({
                            ...saved,
                            question: editDraft,
                          })
                        }
                        disabled={savingId === saved.id}
                      >
                        {savingId === saved.id ? <InlineSpinner size="sm" /> : <Save className="h-3 w-3" aria-hidden="true" />} Save
                      </button>
                      <button
                        type="button"
                        className="ws-link text-[10px] font-bold text-[var(--ws-muted)]"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      )}
    </SectionCard>
  );
}

function QuestionCard({
  question,
  onOpenEvidence,
  onEvaluate,
  onRefine,
  onSave,
  onEdit,
  onUpdate,
  isEditing,
  editDraft,
  setEditDraft,
  savingId,
  refiningId,
  aiAvailable,
  refinementType,
  setRefinementType,
  canSave,
  isSaved,
}: {
  question: ResearchQuestion;
  onOpenEvidence?: (excerpt: GapEvidenceExcerpt) => void;
  onEvaluate: (q: ResearchQuestion) => Promise<void>;
  onRefine: (q: ResearchQuestion) => Promise<void>;
  onSave: (q: ResearchQuestion) => Promise<void>;
  onEdit: (id: string) => void;
  onUpdate: (saved: any) => Promise<void>;
  isEditing: boolean;
  editDraft: string;
  setEditDraft: (v: string) => void;
  savingId: string | null;
  refiningId: string | null;
  aiAvailable: boolean;
  refinementType: QuestionRefinementAction;
  setRefinementType: (v: QuestionRefinementAction) => void;
  canSave: boolean;
  isSaved: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const eval_ = question.evaluation;

  const refActions: Array<{ label: string; value: QuestionRefinementAction; icon: any }> = [
    { label: 'Improve wording', value: 'improve', icon: Sparkles },
    { label: 'Make more specific', value: 'make_specific', icon: ChevronDown },
    { label: 'Narrow scope', value: 'narrow_scope', icon: ChevronUp },
    { label: 'Alternative formulation', value: 'alternative', icon: ArrowRight },
  ];

  return (
    <div className="rounded-[10px] border border-[var(--ws-line)] bg-white p-4">
      <div className="mb-3">
        <h4 className="text-sm font-bold text-[var(--ws-ink)] leading-snug">
          {question.question}
        </h4>
        {question.ai_assisted && (
          <span className="ml-2 inline-flex items-center gap-1 rounded border border-[#c7c3e5] bg-[#edeff7] px-2 py-0.5 text-[10px] font-bold text-[#5b519b]">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            AI suggestion — not evidence
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={eval_?.passed ? 'green' : 'slate'}>
            {eval_?.passed ? 'Passes quality checks' : 'Not yet evaluated'}
          </Badge>
          <Badge tone="blue">{question.framework}</Badge>
          {question.origin === 'ai_improved' && <Badge tone="purple">AI improved</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {eval_ && (
            <>
              <Badge tone="slate">{formatScope(eval_.scope)}</Badge>
              <Badge tone={eval_.evidence_coverage === 'strong' ? 'green' : 'amber'}>
                {eval_.evidence_coverage} evidence
              </Badge>
              <Badge tone="slate">Score {eval_.score}</Badge>
            </>
          )}
          <button
            type="button"
            className="ws-link text-[10px] font-bold text-[var(--ws-ink-soft)]"
            onClick={() => {
              setEvaluating(true);
              onEvaluate(question).finally(() => setEvaluating(false));
            }}
            disabled={evaluating}
            aria-label={'Evaluate ' + question.question}
          >
            {evaluating ? (
              <InlineSpinner size="sm" />
            ) : (
              <>
                <Eye className="h-3 w-3" aria-hidden="true" /> Evaluate
              </>
            )}
          </button>
        </div>
      </div>

      {eval_ && (
        <div className="mb-3 rounded border border-[#e2e8f0] bg-[#f8fafc] p-3">
          <h5 className="text-[10px] font-bold uppercase tracking-wider text-[var(--ws-muted)]">
            Quality evaluation
          </h5>
          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--ws-ink)]">Clarity</span>
              <Badge tone={eval_.clarity === 'strong' ? 'green' : 'slate'}>
                {capitalise(eval_.clarity)}
              </Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--ws-ink)]">Specificity</span>
              <Badge tone={eval_.specificity === 'strong' ? 'green' : 'slate'}>
                {capitalise(eval_.specificity)}
              </Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--ws-ink)]">Researchability</span>
              <Badge tone={eval_.researchability === 'strong' ? 'green' : 'slate'}>
                {capitalise(eval_.researchability)}
              </Badge>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--ws-ink)]">Gap alignment</span>
              <Badge tone={eval_.gap_alignment === 'strong' ? 'green' : 'slate'}>
                {capitalise(eval_.gap_alignment)}
              </Badge>
            </div>
          </div>
          {eval_.suggestions.length > 0 && (
            <div className="mt-2">
              <span className="text-[10px] font-bold text-[var(--ws-muted)] block mb-1">
                Refinement suggestions:
              </span>
              <ul className="list-disc list-inside text-[10.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                {eval_.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="ws-link text-[10px] font-bold text-[var(--ws-ink-soft)] flex items-center gap-1"
          onClick={() => setExpanded(!expanded)}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse evidence' : 'Show evidence'}
        >
          {expanded ? <ChevronUp className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />}
          Show supporting evidence
        </button>
        {canSave && (
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm flex items-center gap-1"
            disabled={isSaved || savingId === question.id}
            onClick={() => onSave(question)}
            aria-label={`Save ${question.question}`}
          >
            {savingId === question.id ? <InlineSpinner size="sm" /> : <Save className="h-3 w-3" aria-hidden="true" />}
            {isSaved ? 'Saved' : 'Save'}
          </button>
        )}
      </div>

      {expanded && (
        <div className="mt-3 space-y-3">
          <h5 className="text-[10px] font-bold uppercase tracking-wider text-[var(--ws-muted)]">
            Supporting evidence
          </h5>
          <div className="space-y-2">
            {(question.evidence ?? []).slice(0, 3).map((ev, i) => (
              <div
                key={ev.paper_id ?? i}
                className="rounded border border-[var(--ws-line)] bg-white p-3"
              >
                <blockquote className="text-[11px] leading-relaxed text-[var(--ws-ink-soft)] mb-2">
                  “{ev.excerpt}”
                </blockquote>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--ws-muted)]">
                  <span className="font-semibold">{ev.paper_title ?? 'Paper'}</span>
                  <span>{ev.year ?? 'Year not reported'}</span>
                  {ev.access_level && (
                    <Badge tone={ev.access_level === 'full_text' ? 'green' : 'amber'}>
                      {ev.access_level.replace('_', ' ')}
                    </Badge>
                  )}
                  <button
                    type="button"
                    className="ws-link text-[10px] font-bold text-[var(--ws-ink-soft)]"
                    onClick={() => {
                      const excerpt: GapEvidenceExcerpt = {
                        id: ev.id ?? `ev-${i}`,
                        paper_id: ev.paper_id ?? question.paper_ids[i] ?? '',
                        paper_title: ev.paper_title ?? '',
                        doi: ev.doi,
                        provider: ev.provider ?? '',
                        providers: ev.providers ?? [],
                        canonical_url: ev.canonical_url,
                        year: ev.year,
                        section: ev.section,
                        excerpt: ev.excerpt,
                        access_level: ev.access_level,
                        extraction_method: ev.extraction_method ?? '',
                        extracted_at: ev.extracted_at ?? '',
                        truncated: false,
                        verbatim: true,
                      };
                      onOpenEvidence?.(excerpt);
                    }}
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" /> Inspect
                  </button>
                </div>
              </div>
            ))}
            {question.evidence?.length === 0 && (
              <p className="text-[10.5px] text-[var(--ws-muted)]">No excerpts attached.</p>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-[var(--ws-line)]">
        <h5 className="text-[10px] font-bold uppercase tracking-wider text-[var(--ws-muted)] mb-2">
          Refine question
        </h5>
        <div className="flex flex-wrap items-center gap-2 mb-2">
          {refActions.map((action) => (
            <button
              key={action.value}
              type="button"
              className={`ws-link text-[10px] font-bold ${
                refinementType === action.value
                  ? 'text-[var(--ws-primary)] underline'
                  : 'text-[var(--ws-muted)]'
              }`}
              onClick={() => setRefinementType(action.value)}
              aria-label={action.label}
            >
              {action.label}
            </button>
          ))}
          {aiAvailable && (
            <span className="ml-auto text-[10px] text-[var(--ws-muted)]">
              Optional AI assistance
            </span>
          )}
        </div>
        <button
          type="button"
          className="ws-btn ws-btn-outline ws-btn-sm w-full flex items-center justify-center gap-2"
          disabled={refiningId === question.id}
          onClick={() => onRefine(question)}
          aria-label={`Refine ${question.question}`}
        >
          {refiningId === question.id ? (
            <>
              <InlineSpinner size="sm" /> Refining
            </>
          ) : (
            <>
              <Edit2 className="h-3 w-3" aria-hidden="true" /> Apply &quot;{refinementType}&quot;
            </>
          )}
        </button>
        {question.ai_disclaimer_shown && question.ai_assisted && (
          <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--ws-muted)]">
            This wording was AI-assisted. It is a suggestion — not evidence. Verify against the cited excerpts.
          </p>
        )}
      </div>

      {isEditing && (
        <div className="mt-3 rounded border border-[var(--ws-line)] bg-white p-3">
          <textarea
            className="w-full rounded border border-[var(--ws-line)] bg-white p-2 text-xs leading-relaxed"
            value={editDraft}
            onChange={(e) => setEditDraft(e.target.value)}
            rows={2}
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              className="ws-btn ws-btn-sm"
              onClick={() => onUpdate({ ...question, question: editDraft })}
              disabled={savingId === question.id}
            >
              {savingId === question.id ? <InlineSpinner size="sm" /> : <Save className="h-3 w-3" aria-hidden="true" />} Save
            </button>
            <button
              type="button"
              className="ws-link text-[10px] font-bold text-[var(--ws-muted)]"
              onClick={() => {
                onEdit('');
                setEditDraft('');
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
