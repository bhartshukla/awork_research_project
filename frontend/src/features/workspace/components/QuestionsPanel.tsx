import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookmarkPlus,
  Compass,
  FileText,
  HelpCircle,
  MessageCircleQuestion,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { GapEvidenceExcerpt, GapQuestion } from '../../../types';
import type {
  GapAnalysisRecord,
  SelectedQuestion,
} from '../../../types/workspace';
import { workspaceErrorMessage, emptyWorkspaceData } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { newId, projectAnalyses, projectPapers } from '../workspaceMetrics';
import {
  Alert,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorPanel,
  Field,
  InlineSpinner,
  Modal,
  SectionCard,
} from './WorkspaceUi';
import { validateResearchQuestion } from '../workspaceHelpers';
import { EvidenceDrawer } from './EvidenceDrawer';

interface SuggestionItem {
  analysis: GapAnalysisRecord;
  question: GapQuestion;
}

export function QuestionsPanel({ projectId }: { projectId: string }) {
  const {
    projects,
    papers,
    gapAnalyses,
    workspaces,
    saveWorkspace,
    updateProject,
  } = useWorkspace();
  const project = projects.find((item) => item.id === projectId);
  const ws = workspaces[projectId] ?? emptyWorkspaceData();

  const [newQuestion, setNewQuestion] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualBusy, setManualBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalSeed, setModalSeed] = useState<{
    question: string;
    rationale: string;
    gap_id?: string | null;
    gap_title?: string;
    evidence_ids: string[];
    paper_ids: string[];
    ai_assisted: boolean;
  } | null>(null);
  const [removeProjectQuestion, setRemoveProjectQuestion] = useState<string | null>(null);
  const [removeSelected, setRemoveSelected] = useState<SelectedQuestion | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [excerpt, setExcerpt] = useState<GapEvidenceExcerpt | null>(null);

  const analyses = useMemo(
    () =>
      [...projectAnalyses(projectId, gapAnalyses)].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [projectId, gapAnalyses]
  );

  const evidenceMap = useMemo(() => {
    const map = new Map<string, GapEvidenceExcerpt>();
    for (const analysis of analyses) {
      for (const item of [
        ...(analysis.evidence ?? []),
        ...(analysis.limitations ?? []),
        ...(analysis.future_work ?? []),
      ]) {
        if (!map.has(item.id)) map.set(item.id, item);
      }
    }
    return map;
  }, [analyses]);

  const suggestions = useMemo<SuggestionItem[]>(
    () =>
      analyses.flatMap((analysis) =>
        (analysis.questions ?? []).map((question) => ({ analysis, question }))
      ),
    [analyses]
  );

  if (!project) {
    return (
      <ErrorPanel
        title="Project not found"
        message="This research project could not be loaded. It may have been deleted."
      />
    );
  }

  const selectedQuestions = ws.selected_questions;
  const projectQuestions = project.research_questions;
  const linkedPapers = projectPapers(projectId, papers).length;

  const isAlreadySaved = (questionText: string) =>
    selectedQuestions.some(
      (item) =>
        item.question.trim().toLowerCase() === questionText.trim().toLowerCase()
    );

  const addProjectQuestion = async () => {
    setManualError(null);
    setNotice(null);
    setError(null);
    const problem = validateResearchQuestion(newQuestion);
    if (problem) {
      setManualError(problem);
      return;
    }
    const cleaned = newQuestion.trim();
    if (projectQuestions.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setManualError('This question is already listed in the project.');
      return;
    }
    setManualBusy(true);
    try {
      await updateProject(projectId, {
        research_questions: [...projectQuestions, cleaned],
      });
      setNewQuestion('');
      setNotice('Added the research question to the project.');
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The project question could not be saved.'));
    } finally {
      setManualBusy(false);
    }
  };

  const confirmRemoveProjectQuestion = async () => {
    if (!removeProjectQuestion) return;
    setRemoveBusy(true);
    setError(null);
    try {
      await updateProject(projectId, {
        research_questions: projectQuestions.filter(
          (item) => item !== removeProjectQuestion
        ),
      });
      setNotice('Removed the question from the project.');
      setRemoveProjectQuestion(null);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The question could not be removed.'));
      setRemoveProjectQuestion(null);
    } finally {
      setRemoveBusy(false);
    }
  };

  const confirmRemoveSelected = async () => {
    if (!removeSelected) return;
    setRemoveBusy(true);
    setError(null);
    try {
      await saveWorkspace(projectId, {
        ...ws,
        selected_questions: selectedQuestions.filter(
          (item) => item.id !== removeSelected.id
        ),
      });
      setNotice('Removed the selected evidence-backed question from the project.');
      setRemoveSelected(null);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The selected question could not be removed.'));
      setRemoveSelected(null);
    } finally {
      setRemoveBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <SectionCard
        title="Add a project research question"
        description="Only add questions that your reviewed evidence can support. These are saved to the project record."
      >
        <Field label="Research question" htmlFor="new-project-question" required>
          <textarea
            id="new-project-question"
            className="ws-textarea"
            value={newQuestion}
            onChange={(event) => {
              setNewQuestion(event.target.value);
              if (manualError) setManualError(null);
            }}
            maxLength={2000}
            placeholder="e.g. How does full-text availability affect the identification of author-reported limitations in education technology reviews?"
          />
        </Field>
        {manualError && (
          <p className="mt-2 text-xs font-semibold text-[var(--ws-red)]" role="alert">
            {manualError}
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="ws-btn ws-btn-primary"
            onClick={() => void addProjectQuestion()}
            disabled={manualBusy}
          >
            {manualBusy ? <InlineSpinner label="Saving…" /> : <><Plus aria-hidden="true" /> Add question</>}
          </button>
          <span className="text-[11px] text-[var(--ws-muted)]">
            {projectQuestions.length} project question(s) · {selectedQuestions.length} selected
            from evidence · {suggestions.length} gap-analysis suggestion(s)
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title="Selected evidence-backed questions"
        description="Questions you explicitly saved from a gap analysis, kept with their rationale and evidence links."
      >
        {selectedQuestions.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
            No evidence-backed questions have been selected yet. Review suggestions from your gap
            analyses below — only save a question when you have inspected its supporting evidence.
          </p>
        ) : (
          <ul className="space-y-3">
            {selectedQuestions.map((item) => {
              const evidence = item.evidence_ids
                .map((id) => evidenceMap.get(id))
                .filter((value): value is GapEvidenceExcerpt => Boolean(value));
              return (
                <li key={item.id} className="rounded-[11px] border border-[var(--ws-line)] p-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="green">Selected for project</Badge>
                    {item.ai_assisted && (
                      <Badge tone="purple">
                        <Sparkles className="h-3 w-3" aria-hidden="true" /> AI-assisted wording
                      </Badge>
                    )}
                    {item.gap_title && (
                      <span className="text-[10.5px] text-[var(--ws-muted)]">
                        Gap: {item.gap_title}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
                    {item.question}
                  </h3>
                  {item.rationale && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                      <strong>Rationale from analysis:</strong> {item.rationale}
                    </p>
                  )}
                  {item.reason_for_selection && (
                    <p className="mt-1.5 rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-2.5 py-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                      <strong>Why selected:</strong> {item.reason_for_selection}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ws-muted)]">
                    <span>
                      {item.evidence_ids.length} linked excerpt(s) · {item.paper_ids.length} paper(s)
                    </span>
                    {evidence.length > 0 ? (
                      evidence.slice(0, 3).map((excerptItem) => (
                        <button
                          key={excerptItem.id}
                          type="button"
                          className="ws-link inline-flex items-center gap-1"
                          onClick={() => setExcerpt(excerptItem)}
                        >
                          <FileText className="h-3 w-3" aria-hidden="true" />
                          {excerptItem.paper_title.slice(0, 34)}
                          {excerptItem.paper_title.length > 34 ? '…' : ''}
                        </button>
                      ))
                    ) : (
                      <span>
                        Excerpt text is no longer available in the workspace; the analysis record
                        still holds the evidence IDs.
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="ws-btn ws-btn-outline ws-btn-sm"
                      onClick={() => setRemoveSelected(item)}
                    >
                      <Trash2 aria-hidden="true" /> Remove from project
                    </button>
                    <Link
                      to={`/projects/${projectId}?tab=gaps`}
                      className="ws-btn ws-btn-ghost ws-btn-sm"
                    >
                      Open gap analysis
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Questions saved in project metadata"
        description="Questions recorded on the project record itself."
      >
        {projectQuestions.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs text-[var(--ws-muted)]">
            No project questions recorded yet. Add one above or save a reviewed suggestion.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {projectQuestions.map((question, index) => (
              <li
                key={`${question}-${index}`}
                className="flex items-start justify-between gap-3 rounded-[11px] border border-[var(--ws-line)] p-3.5"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                    {question}
                  </div>
                  <div className="mt-1 text-[10.5px] text-[var(--ws-muted)]">
                    Project question · {new Date(project.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  className="ws-icon-btn ws-icon-btn--light"
                  onClick={() => setRemoveProjectQuestion(question)}
                  aria-label={`Remove project question ${question.slice(0, 50)}`}
                  title="Remove question"
                >
                  <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Gap-analysis question suggestions"
        description="Suggestions are shown for review only. Nothing is saved to the project until you approve it."
        action={
          <Badge tone="slate">{suggestions.length} suggestion(s)</Badge>
        }
      >
        {analyses.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No project gap analysis yet"
            description="Question suggestions are generated only from evidence-supported gaps. Run a gap analysis for this project and inspect the evidence first."
            action={
              <Link
                to={`/projects/${projectId}?tab=gaps`}
                className="ws-btn ws-btn-primary ws-btn-sm"
              >
                <Compass aria-hidden="true" /> Run gap analysis
              </Link>
            }
          />
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title="No questions suggested from current evidence"
            description="The project's gap analyses did not find enough evidence to suggest a question. The system does not invent questions when evidence is insufficient. You can still add a specific question above if you can justify it."
          />
        ) : (
          <ul className="space-y-3">
            {suggestions.map(({ analysis, question }) => {
              const saved = isAlreadySaved(question.question);
              const evidence = question.evidence ?? [];
              return (
                <li
                  key={`${analysis.id}-${question.id}`}
                  className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="blue">Suggestion · not saved</Badge>
                    {saved && <Badge tone="green">Already saved to project</Badge>}
                    {question.ai_assisted && <Badge tone="purple">AI-assisted wording</Badge>}
                    <span className="text-[10.5px] text-[var(--ws-muted)]">
                      From analysis: {analysis.request?.topic ?? 'Untitled'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                    {question.question}
                  </h3>
                  {question.rationale && (
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                      {question.rationale}
                    </p>
                  )}
                  {question.gap_title && (
                    <p className="mt-1.5 text-[11px] text-[var(--ws-muted)]">
                      Linked gap: {question.gap_title}
                    </p>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ws-muted)]">
                    <span>{evidence.length} supporting excerpt(s)</span>
                    {evidence.slice(0, 2).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="ws-link inline-flex items-center gap-1"
                        onClick={() => setExcerpt(item)}
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        {item.paper_title.slice(0, 36)}
                        {item.paper_title.length > 36 ? '…' : ''}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="ws-btn ws-btn-primary ws-btn-sm"
                      disabled={saved}
                      onClick={() =>
                        setModalSeed({
                          question: question.question,
                          rationale: question.rationale,
                          gap_id: question.gap_id ?? null,
                          gap_title: question.gap_title ?? '',
                          evidence_ids: evidence.map((item) => item.id),
                          paper_ids: question.paper_ids ?? [],
                          ai_assisted: Boolean(question.ai_assisted),
                        })
                      }
                    >
                      <BookmarkPlus aria-hidden="true" />
                      {saved ? 'Already saved' : 'Review and save question'}
                    </button>
                    <span className="self-center text-[10.5px] text-[var(--ws-muted)]">
                      {question.disclaimer}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <div className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3.5 py-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
        <MessageCircleQuestion className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
        Evidence context for this project: {linkedPapers} linked paper(s), {analyses.length}{' '}
        gap analysis/es, {ws.selected_questions.length} selected evidence-backed question(s). A
        question being saved does not prove it is novel — verify it against the wider literature.
      </div>

      {modalSeed && (
        <SelectedQuestionModal
          projectId={projectId}
          seed={modalSeed}
          existing={selectedQuestions}
          onClose={() => setModalSeed(null)}
          onSaved={() => {
            setModalSeed(null);
            setNotice('Saved the evidence-backed question to the project.');
          }}
        />
      )}

      {removeProjectQuestion && (
        <ConfirmDialog
          title="Remove this project question?"
          message={
            <>
              <strong>{removeProjectQuestion}</strong> will be removed from the project metadata.
              This does not affect saved evidence-backed questions.
            </>
          }
          confirmLabel="Remove question"
          loading={removeBusy}
          onCancel={() => setRemoveProjectQuestion(null)}
          onConfirm={() => void confirmRemoveProjectQuestion()}
        />
      )}

      {removeSelected && (
        <ConfirmDialog
          title="Remove this selected question?"
          message={
            <>
              <strong>{removeSelected.question}</strong> will be removed from the project’s
              selected questions. The source gap analysis and its evidence remain saved.
            </>
          }
          confirmLabel="Remove selected question"
          loading={removeBusy}
          onCancel={() => setRemoveSelected(null)}
          onConfirm={() => void confirmRemoveSelected()}
        />
      )}

      <EvidenceDrawer excerpt={excerpt} onClose={() => setExcerpt(null)} />
    </div>
  );
}

function SelectedQuestionModal({
  projectId,
  seed,
  existing,
  onClose,
  onSaved,
}: {
  projectId: string;
  seed: {
    question: string;
    rationale: string;
    gap_id?: string | null;
    gap_title?: string;
    evidence_ids: string[];
    paper_ids: string[];
    ai_assisted: boolean;
  };
  existing: SelectedQuestion[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { workspaces, saveWorkspace } = useWorkspace();
  const [question, setQuestion] = useState(seed.question);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(null);
    const questionProblem = validateResearchQuestion(question);
    if (questionProblem) {
      setError(questionProblem);
      return;
    }
    if (reason.trim().length < 5) {
      setError('Explain briefly why you are selecting this question (at least 5 characters).');
      return;
    }
    const cleaned = question.trim();
    if (
      existing.some(
        (item) => item.question.trim().toLowerCase() === cleaned.toLowerCase()
      )
    ) {
      setError('This question is already saved in the project.');
      return;
    }
    setSaving(true);
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, {
        ...current,
        selected_questions: [
          ...current.selected_questions,
          {
            id: newId('sq'),
            question: cleaned,
            rationale: seed.rationale,
            gap_id: seed.gap_id ?? null,
            gap_title: seed.gap_title ?? '',
            reason_for_selection: reason.trim(),
            evidence_ids: seed.evidence_ids,
            paper_ids: seed.paper_ids,
            ai_assisted: seed.ai_assisted,
            created_at: new Date().toISOString(),
          },
        ],
      });
      onSaved();
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The question could not be saved to the project.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Review and save evidence-backed question"
      description="Edit the wording if needed and record why you are selecting it. Only your approved version is saved."
      onClose={saving ? () => undefined : onClose}
      wide
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="button"
            className="ws-btn ws-btn-primary"
            onClick={() => void save()}
            disabled={saving}
          >
            {saving && <InlineSpinner label="Saving…" />}
            {!saving && <><BookmarkPlus aria-hidden="true" /> Save to project</>}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <Field label="Question wording" htmlFor="selected-question-text" required>
        <textarea
          id="selected-question-text"
          className="ws-textarea"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={2000}
        />
      </Field>
      <Field
        label="Why are you selecting this question?"
        htmlFor="selected-question-reason"
        hint="This is your researcher judgement and will be stored with the question."
        required
      >
        <textarea
          id="selected-question-reason"
          className="ws-textarea"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="e.g. It is directly grounded in the limitation reported by both full-text papers and matches the project objective."
        />
      </Field>
      {seed.rationale && (
        <p className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
          <strong>Rationale from the analysis (not your own words):</strong> {seed.rationale}
        </p>
      )}
      <p className="mt-2 text-[11px] text-[var(--ws-muted)]">
        {seed.evidence_ids.length} linked evidence excerpt(s) will be stored with this question.
      </p>
    </Modal>
  );
}
