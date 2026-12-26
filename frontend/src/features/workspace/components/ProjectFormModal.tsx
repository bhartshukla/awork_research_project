import { useState, type FormEvent } from 'react';
import type { ProjectStatus, ResearchProject } from '../../../types/workspace';
import { workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { RESEARCH_STAGES, splitCommaList, splitLineList } from '../workspaceMetrics';
import { Alert, Field, Modal } from './WorkspaceUi';

const STATUSES: ProjectStatus[] = [
  'Planning',
  'Literature Review',
  'Research in Progress',
  'Analysis',
  'Completed',
  'Archived',
];

export function ProjectFormModal({
  project,
  onClose,
  onSaved,
}: {
  project?: ResearchProject | null;
  onClose: () => void;
  onSaved: (saved: ResearchProject) => void;
}) {
  const { createProject, updateProject } = useWorkspace();
  const editing = Boolean(project);
  const [title, setTitle] = useState(project?.title ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [researchDomain, setResearchDomain] = useState(project?.research_domain ?? '');
  const [discipline, setDiscipline] = useState(project?.academic_discipline ?? '');
  const [objective, setObjective] = useState(project?.research_objective ?? '');
  const [stage, setStage] = useState(project?.research_stage ?? 'Topic selection');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'Planning');
  const [yearFrom, setYearFrom] = useState(
    project?.year_from ? String(project.year_from) : ''
  );
  const [yearTo, setYearTo] = useState(project?.year_to ? String(project.year_to) : '');
  const [objectives, setObjectives] = useState((project?.objectives ?? []).join('\n'));
  const [questions, setQuestions] = useState((project?.research_questions ?? []).join('\n'));
  const [keywords, setKeywords] = useState((project?.keywords ?? []).join(', '));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('A project title is required.');
      return;
    }
    const from = yearFrom.trim() ? Number(yearFrom) : null;
    const to = yearTo.trim() ? Number(yearTo) : null;
    if (from !== null && (!Number.isInteger(from) || from < 1800 || from > 2100)) {
      setError('Year from must be a whole year between 1800 and 2100.');
      return;
    }
    if (to !== null && (!Number.isInteger(to) || to < 1800 || to > 2100)) {
      setError('Year to must be a whole year between 1800 and 2100.');
      return;
    }
    if (from !== null && to !== null && from > to) {
      setError('Year from cannot be later than year to.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        research_domain: researchDomain.trim(),
        research_objective: objective.trim(),
        academic_discipline: discipline.trim(),
        research_stage: stage,
        status,
        year_from: from,
        year_to: to,
        objectives: splitLineList(objectives),
        research_questions: splitLineList(questions),
        keywords: splitCommaList(keywords),
      };
      const saved = editing && project
        ? await updateProject(project.id, payload)
        : await createProject(payload);
      onSaved(saved);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The project could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? 'Edit research project' : 'Create a research project'}
      description="Projects connect literature, evidence, gaps, questions, methodology, datasets and your plan."
      onClose={saving ? () => undefined : onClose}
      wide
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="project-form" className="ws-btn ws-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create project'}
          </button>
        </>
      }
    >
      <form id="project-form" onSubmit={submit} noValidate>
        {error && (
          <div className="mb-3">
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        <Field label="Project title" htmlFor="project-title" required>
          <input
            id="project-title"
            className="ws-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={300}
            placeholder="e.g. Evidence access and research gap verification"
            autoFocus
          />
        </Field>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field label="Research field / domain" htmlFor="project-domain">
            <input
              id="project-domain"
              className="ws-input"
              value={researchDomain}
              onChange={(event) => setResearchDomain(event.target.value)}
              placeholder="e.g. Education Technology"
            />
          </Field>
          <Field label="Academic discipline" htmlFor="project-discipline">
            <input
              id="project-discipline"
              className="ws-input"
              value={discipline}
              onChange={(event) => setDiscipline(event.target.value)}
              placeholder="e.g. Information Science"
            />
          </Field>
        </div>
        <div className="mt-3">
          <Field
            label="Research objective"
            htmlFor="project-objective"
            hint="A short statement of what this project aims to understand or decide."
          >
            <textarea
              id="project-objective"
              className="ws-textarea"
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              placeholder="What decision or contribution should this research support?"
            />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Description / scope notes" htmlFor="project-description">
            <textarea
              id="project-description"
              className="ws-textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Scope, context, constraints or intended outputs."
            />
          </Field>
        </div>
        <div className="ws-grid ws-grid-3 mt-3">
          <Field label="Research stage" htmlFor="project-stage">
            <select
              id="project-stage"
              className="ws-select"
              value={stage}
              onChange={(event) => setStage(event.target.value)}
            >
              {RESEARCH_STAGES.map((option) => (
                <option key={option.key} value={option.label}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Project status" htmlFor="project-status">
            <select
              id="project-status"
              className="ws-select"
              value={status}
              onChange={(event) => setStatus(event.target.value as ProjectStatus)}
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
          <div className="ws-grid grid-cols-2 gap-2">
            <Field label="Year from" htmlFor="project-year-from">
              <input
                id="project-year-from"
                className="ws-input"
                type="number"
                min={1800}
                max={2100}
                value={yearFrom}
                onChange={(event) => setYearFrom(event.target.value)}
                placeholder="2015"
              />
            </Field>
            <Field label="Year to" htmlFor="project-year-to">
              <input
                id="project-year-to"
                className="ws-input"
                type="number"
                min={1800}
                max={2100}
                value={yearTo}
                onChange={(event) => setYearTo(event.target.value)}
                placeholder="2026"
              />
            </Field>
          </div>
        </div>
        <div className="ws-grid ws-grid-2 mt-3">
          <Field
            label="Objectives (one per line)"
            htmlFor="project-objectives"
            hint="Optional project objectives, separate from the main objective statement."
          >
            <textarea
              id="project-objectives"
              className="ws-textarea"
              value={objectives}
              onChange={(event) => setObjectives(event.target.value)}
              placeholder={'Map the evidence base\nCompare methodological approaches'}
            />
          </Field>
          <Field
            label="Research questions (one per line)"
            htmlFor="project-questions"
            hint="Only add questions your evidence can support; the Question Builder can help later."
          >
            <textarea
              id="project-questions"
              className="ws-textarea"
              value={questions}
              onChange={(event) => setQuestions(event.target.value)}
              placeholder="Leave blank until evidence is reviewed."
            />
          </Field>
        </div>
        <div className="mt-3">
          <Field label="Keywords (comma separated)" htmlFor="project-keywords">
            <input
              id="project-keywords"
              className="ws-input"
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
              placeholder="evidence coverage, research gaps, open access"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
