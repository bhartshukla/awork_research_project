import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Database,
  Edit3,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { DatasetCandidate } from '../../../types/workspace';
import { emptyWorkspaceData, workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import {
  formatDate,
  newId,
  projectAnalyses,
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
  SectionCard,
  type BadgeTone,
} from './WorkspaceUi';

const STATUS_OPTIONS = [
  { value: 'candidate', label: 'Candidate — not yet checked' },
  { value: 'verified', label: 'Verified by me against the source' },
  { value: 'rejected', label: 'Rejected — not suitable' },
];

const AVAILABILITY_OPTIONS = [
  { value: '', label: 'Not checked yet' },
  { value: 'open', label: 'Reported openly downloadable' },
  { value: 'registration', label: 'Registration or application required' },
  { value: 'request', label: 'Available on request from provider' },
  { value: 'restricted', label: 'Restricted / licensed access only' },
  { value: 'unknown', label: 'Unknown — needs verification' },
];

function statusTone(status: string): BadgeTone {
  if (status === 'verified') return 'green';
  if (status === 'rejected') return 'slate';
  return 'blue';
}

function statusLabel(status: string): string {
  if (status === 'verified') return 'Verified by researcher';
  if (status === 'rejected') return 'Rejected';
  return 'Candidate';
}

function originLabel(origin: string): string {
  if (origin === 'analysis_facet') return 'Derived from retrieved corpus text';
  if (origin === 'ai_suggestion') return 'AI-suggested';
  return 'Added by researcher';
}

function availabilityLabel(value: string): string {
  return AVAILABILITY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

interface DatasetDraft {
  title: string;
  source: string;
  url: string;
  description: string;
  availability: string;
  access_requirements: string;
  license: string;
  population: string;
  variables: string;
  suitability: string;
  status: string;
  notes: string;
  origin: string;
}

function blankDraft(): DatasetDraft {
  return {
    title: '',
    source: '',
    url: '',
    description: '',
    availability: '',
    access_requirements: '',
    license: '',
    population: '',
    variables: '',
    suitability: '',
    status: 'candidate',
    notes: '',
    origin: 'manual',
  };
}

function draftFromDataset(dataset: DatasetCandidate): DatasetDraft {
  return {
    title: dataset.title,
    source: dataset.source,
    url: dataset.url,
    description: dataset.description,
    availability: dataset.availability,
    access_requirements: dataset.access_requirements,
    license: dataset.license,
    population: dataset.population,
    variables: dataset.variables,
    suitability: dataset.suitability,
    status: dataset.status,
    notes: dataset.notes,
    origin: dataset.origin,
  };
}

interface DerivedMention {
  label: string;
  paperCount: number;
  explanation: string;
  basis: string;
  analyses: string[];
  papers: { id: string; title: string }[];
}

export function DatasetsPanel({ projectId }: { projectId: string }) {
  const {
    projects,
    gapAnalyses,
    workspaces,
    saveWorkspace,
  } = useWorkspace();
  const project = projects.find((item) => item.id === projectId);
  const ws = workspaces[projectId] ?? emptyWorkspaceData();
  const datasets = ws.datasets;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DatasetDraft>(blankDraft);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DatasetCandidate | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mentionFilter, setMentionFilter] = useState('');

  useEffect(() => {
    setModalOpen(false);
    setEditingId(null);
    setDeleteTarget(null);
    setNotice(null);
    setError(null);
    setMentionFilter('');
  }, [projectId]);

  const analyses = useMemo(
    () => projectAnalyses(projectId, gapAnalyses),
    [projectId, gapAnalyses]
  );

  const mentions = useMemo<DerivedMention[]>(() => {
    const map = new Map<string, DerivedMention>();
    for (const analysis of analyses) {
      const facets = analysis.coverage_analysis?.datasets ?? [];
      for (const facet of facets) {
        if (!facet.label?.trim() || facet.paper_count <= 0) continue;
        const key = facet.label.trim().toLowerCase();
        const papers = (facet.paper_ids ?? [])
          .map((paperId) => analysis.papers?.find((paper) => paper.id === paperId))
          .filter((paper): paper is NonNullable<typeof paper> => Boolean(paper))
          .map((paper) => ({ id: paper.id, title: paper.title }));
        const topic = analysis.request?.topic ?? 'Untitled analysis';
        const existing = map.get(key);
        if (existing) {
          existing.paperCount = Math.max(existing.paperCount, facet.paper_count);
          if (!existing.analyses.includes(topic)) existing.analyses.push(topic);
          for (const paper of papers) {
            if (!existing.papers.some((item) => item.id === paper.id)) {
              existing.papers.push(paper);
            }
          }
        } else {
          map.set(key, {
            label: facet.label.trim(),
            paperCount: facet.paper_count,
            explanation: facet.explanation,
            basis: facet.basis,
            analyses: [topic],
            papers,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.paperCount - a.paperCount);
  }, [analyses]);

  const filteredMentions = useMemo(() => {
    const q = mentionFilter.trim().toLowerCase();
    if (!q) return mentions;
    return mentions.filter(
      (mention) =>
        mention.label.toLowerCase().includes(q) ||
        mention.explanation.toLowerCase().includes(q)
    );
  }, [mentions, mentionFilter]);

  const matchingMentionLabels = useMemo(
    () => new Set(datasets.map((dataset) => dataset.title.trim().toLowerCase())),
    [datasets]
  );

  if (!project) {
    return (
      <ErrorPanel
        title="Project not found"
        message="This research project could not be loaded. It may have been deleted."
      />
    );
  }

  const setField = (key: keyof DatasetDraft, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (formError) setFormError(null);
  };

  const openCreate = (seed?: DerivedMention) => {
    setEditingId(null);
    setFormError(null);
    if (seed) {
      setDraft({
        ...blankDraft(),
        title: seed.label.slice(0, 300),
        description: seed.explanation,
        availability: 'unknown',
        population: '',
        variables: '',
        notes: `Observed in ${seed.paperCount} retrieved paper(s) in ${seed.analyses.join(
          '; '
        )}. ${seed.basis} Presence in retrieved text is not confirmation that the dataset is publicly available.`,
        origin: 'analysis_facet',
      });
    } else {
      setDraft(blankDraft());
    }
    setModalOpen(true);
  };

  const openEdit = (dataset: DatasetCandidate) => {
    setEditingId(dataset.id);
    setDraft(draftFromDataset(dataset));
    setFormError(null);
    setModalOpen(true);
  };

  const validateDraft = (): string | null => {
    const title = draft.title.trim();
    if (title.length < 2) return 'Enter a dataset title of at least 2 characters.';
    if (title.length > 300) return 'Dataset title must be 300 characters or fewer.';
    const url = draft.url.trim();
    if (url) {
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        return 'Enter a valid URL starting with http:// or https://, or leave it blank.';
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return 'Dataset URL must start with http:// or https://.';
      }
    }
    return null;
  };

  const saveDraft = async (event: FormEvent) => {
    event.preventDefault();
    const problem = validateDraft();
    if (problem) {
      setFormError(problem);
      return;
    }
    setSaving(true);
    setFormError(null);
    setNotice(null);
    setError(null);
    const current = workspaces[projectId] ?? emptyWorkspaceData();
    const cleaned: DatasetCandidate = {
      id: editingId ?? newId('ds'),
      title: draft.title.trim(),
      source: draft.source.trim(),
      url: draft.url.trim(),
      description: draft.description.trim(),
      availability: draft.availability,
      access_requirements: draft.access_requirements.trim(),
      license: draft.license.trim(),
      population: draft.population.trim(),
      variables: draft.variables.trim(),
      suitability: draft.suitability.trim(),
      status: draft.status,
      notes: draft.notes.trim(),
      origin: editingId
        ? current.datasets.find((item) => item.id === editingId)?.origin ?? draft.origin
        : draft.origin,
      created_at: editingId
        ? current.datasets.find((item) => item.id === editingId)?.created_at ??
          new Date().toISOString()
        : new Date().toISOString(),
    };
    try {
      await saveWorkspace(projectId, {
        ...current,
        datasets: editingId
          ? current.datasets.map((item) => (item.id === editingId ? cleaned : item))
          : [...current.datasets, cleaned],
      });
      setModalOpen(false);
      setEditingId(null);
      setNotice(
        editingId
          ? `Updated dataset candidate “${cleaned.title}”.`
          : `Added “${cleaned.title}” as a dataset candidate. Nothing about its availability is assumed until you verify it.`
      );
    } catch (err) {
      setFormError(workspaceErrorMessage(err, 'The dataset candidate could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (dataset: DatasetCandidate, status: string) => {
    setBusyId(dataset.id);
    setNotice(null);
    setError(null);
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      await saveWorkspace(projectId, {
        ...current,
        datasets: current.datasets.map((item) =>
          item.id === dataset.id ? { ...item, status } : item
        ),
      });
      setNotice(
        status === 'verified'
          ? `Marked “${dataset.title}” as verified by you. Your verification is researcher-reported, not a system check.`
          : status === 'rejected'
            ? `Rejected “${dataset.title}”. It stays in the record for transparency and does not count toward the dataset stage.`
            : `Restored “${dataset.title}” to candidate status.`
      );
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The dataset status could not be updated.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError(null);
    setNotice(null);
    try {
      const current = workspaces[projectId] ?? emptyWorkspaceData();
      const title = deleteTarget.title;
      await saveWorkspace(projectId, {
        ...current,
        datasets: current.datasets.filter((item) => item.id !== deleteTarget.id),
      });
      setDeleteTarget(null);
      setNotice(`Removed “${title}” from the project dataset candidates.`);
    } catch (err) {
      setDeleteTarget(null);
      setError(workspaceErrorMessage(err, 'The dataset candidate could not be removed.'));
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = datasets.filter((item) => item.status !== 'rejected').length;
  const verifiedCount = datasets.filter((item) => item.status === 'verified').length;

  return (
    <div className="space-y-5">
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <SectionCard
        title="Dataset candidates for this project"
        description="Track candidate datasets, where they come from, access requirements, licensing, and whether you have verified availability against the source."
        action={
          <button
            type="button"
            className="ws-btn ws-btn-primary ws-btn-sm"
            onClick={() => openCreate()}
          >
            <Plus aria-hidden="true" /> Add dataset candidate
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{datasets.length} candidate record(s)</Badge>
          <Badge tone="green">{activeCount} active</Badge>
          <Badge tone="green">{verifiedCount} verified by researcher</Badge>
          <span className="text-[11px] text-[var(--ws-muted)]">
            Stage is evidenced when at least one non-rejected dataset candidate is recorded.
          </span>
        </div>

        {datasets.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Database}
              title="No dataset candidates recorded"
              description="Add a dataset candidate with its source, access requirements and suitability for your methodology. Nothing is pre-filled and no availability is assumed."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-primary ws-btn-sm"
                  onClick={() => openCreate()}
                >
                  <Plus aria-hidden="true" /> Add dataset candidate
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {datasets.map((dataset) => {
              const busy = busyId === dataset.id;
              return (
                <article
                  key={dataset.id}
                  className={`rounded-[12px] border p-4 ${
                    dataset.status === 'rejected'
                      ? 'border-[var(--ws-line)] bg-[var(--ws-panel-soft)]'
                      : 'border-[var(--ws-line)] bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={statusTone(dataset.status)}>
                          {statusLabel(dataset.status)}
                        </Badge>
                        <Badge tone={dataset.origin === 'analysis_facet' ? 'blue' : 'slate'}>
                          {originLabel(dataset.origin)}
                        </Badge>
                        <Badge tone={dataset.availability ? 'amber' : 'slate'}>
                          Availability: {availabilityLabel(dataset.availability)}
                        </Badge>
                        <span className="text-[10.5px] text-[var(--ws-muted)]">
                          Added {formatDate(dataset.created_at)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[14px] font-bold leading-snug text-[var(--ws-ink)]">
                        {dataset.title}
                      </h3>
                      {dataset.source && (
                        <p className="mt-1 text-[11.5px] text-[var(--ws-muted)]">
                          Source / provider: {dataset.source}
                        </p>
                      )}
                      {dataset.description && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                          {dataset.description}
                        </p>
                      )}
                      <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-[11.5px] sm:grid-cols-2">
                        {dataset.access_requirements && (
                          <DataRow label="Access requirements" value={dataset.access_requirements} />
                        )}
                        {dataset.license && <DataRow label="License" value={dataset.license} />}
                        {dataset.population && <DataRow label="Population / coverage" value={dataset.population} />}
                        {dataset.variables && <DataRow label="Variables / fields" value={dataset.variables} />}
                        {dataset.suitability && (
                          <DataRow label="Suitability for this study" value={dataset.suitability} />
                        )}
                        {dataset.notes && <DataRow label="Notes" value={dataset.notes} />}
                      </dl>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ws-line)] pt-3">
                    {dataset.url && (
                      <a
                        href={dataset.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="ws-link inline-flex items-center gap-1 text-[11.5px]"
                      >
                        Dataset source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                    <span className="flex-1" />
                    {dataset.status !== 'verified' && (
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => void updateStatus(dataset, 'verified')}
                        disabled={busy}
                        title="Only mark verified after you have checked availability and access at the source."
                      >
                        <CheckCircle2 aria-hidden="true" /> Mark verified by me
                      </button>
                    )}
                    <button
                      type="button"
                      className="ws-btn ws-btn-outline ws-btn-sm"
                      onClick={() => openEdit(dataset)}
                      disabled={busy}
                    >
                      <Edit3 aria-hidden="true" /> Edit
                    </button>
                    {dataset.status === 'rejected' ? (
                      <button
                        type="button"
                        className="ws-btn ws-btn-ghost ws-btn-sm"
                        onClick={() => void updateStatus(dataset, 'candidate')}
                        disabled={busy}
                      >
                        <RotateCcw aria-hidden="true" /> Restore candidate
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="ws-btn ws-btn-ghost ws-btn-sm"
                        onClick={() => void updateStatus(dataset, 'rejected')}
                        disabled={busy}
                      >
                        <XCircle aria-hidden="true" /> Reject
                      </button>
                    )}
                    <button
                      type="button"
                      className="ws-icon-btn ws-icon-btn--light"
                      onClick={() => setDeleteTarget(dataset)}
                      disabled={busy}
                      aria-label={`Delete dataset candidate ${dataset.title}`}
                      title="Delete candidate"
                    >
                      <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Dataset names observed in retrieved corpus text"
        description="System observation from your project's gap analyses. These are mentions found in retrieved paper text, not verified datasets and not proof of availability."
        action={<Badge tone="slate">{mentions.length} observed</Badge>}
      >
        {analyses.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
            No gap analysis has been linked to this project yet. Run a gap analysis to observe
            dataset names mentioned in the retrieved corpus.
          </p>
        ) : mentions.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[var(--ws-line-strong)] bg-[var(--ws-panel-soft)] px-3 py-4 text-xs leading-relaxed text-[var(--ws-muted)]">
            No dataset names were observed in titles, abstracts or retrieved full text for this
            project's analyses. This does not mean no suitable dataset exists.
          </p>
        ) : (
          <>
            <div className="relative max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-muted)]"
                aria-hidden="true"
              />
              <input
                className="ws-input pl-9"
                value={mentionFilter}
                onChange={(event) => setMentionFilter(event.target.value)}
                placeholder="Filter observed dataset mentions…"
                aria-label="Filter observed dataset mentions"
              />
            </div>
            {filteredMentions.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--ws-muted)]">
                No observed mentions match “{mentionFilter.trim()}”.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {filteredMentions.map((mention) => {
                  const already = matchingMentionLabels.has(mention.label.toLowerCase());
                  return (
                    <li
                      key={mention.label.toLowerCase()}
                      className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone="blue">Observed mention</Badge>
                            <span className="text-[10.5px] text-[var(--ws-muted)]">
                              {mention.paperCount} paper(s) within retrieved corpus
                            </span>
                            {already && <Badge tone="green">Already in candidates</Badge>}
                          </div>
                          <h3 className="mt-1.5 text-[13px] font-bold leading-snug text-[var(--ws-ink)]">
                            {mention.label}
                          </h3>
                          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                            {mention.explanation}
                          </p>
                          <p className="mt-1 text-[10.5px] text-[var(--ws-muted)]">
                            {mention.basis} · From analysis: {mention.analyses.join('; ')}
                          </p>
                          {mention.papers.length > 0 && (
                            <p className="mt-1 text-[10.5px] text-[var(--ws-muted)]">
                              Mentioned in: {mention.papers.slice(0, 3).map((paper) => paper.title).join(' · ')}
                              {mention.papers.length > 3 ? ` +${mention.papers.length - 3} more` : ''}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          className="ws-btn ws-btn-outline ws-btn-sm"
                          onClick={() => openCreate(mention)}
                          disabled={already}
                        >
                          <Plus aria-hidden="true" />
                          {already ? 'In candidates' : 'Review as candidate'}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
        <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          Availability, licensing and access requirements are never inferred from a mention.
          Check the dataset's own documentation before relying on it.
        </p>
      </SectionCard>

      {modalOpen && (
        <Modal
          title={editingId ? 'Edit dataset candidate' : 'Add dataset candidate'}
          description={
            draft.origin === 'analysis_facet'
              ? 'Seeded from an observed corpus mention. Confirm every field yourself and check the dataset at its source.'
              : 'Record what you actually know about this dataset. Leave fields blank when unverified rather than guessing.'
          }
          onClose={saving ? () => undefined : () => setModalOpen(false)}
          wide
          footer={
            <>
              <button
                type="button"
                className="ws-btn ws-btn-outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                form="dataset-form"
                className="ws-btn ws-btn-primary"
                disabled={saving}
              >
                {saving ? <InlineSpinner label="Saving…" /> : editingId ? 'Save changes' : 'Add candidate'}
              </button>
            </>
          }
        >
          {formError && (
            <div className="mb-3">
              <Alert tone="error">{formError}</Alert>
            </div>
          )}
          <form id="dataset-form" onSubmit={(event) => void saveDraft(event)} noValidate>
            <Field label="Dataset title" htmlFor="dataset-title" required>
              <input
                id="dataset-title"
                className="ws-input"
                value={draft.title}
                onChange={(event) => setField('title', event.target.value)}
                maxLength={300}
                placeholder="e.g. National household survey 2023"
              />
            </Field>
            <div className="ws-grid ws-grid-2 mt-3">
              <Field label="Source / provider / institution" htmlFor="dataset-source">
                <input
                  id="dataset-source"
                  className="ws-input"
                  value={draft.source}
                  onChange={(event) => setField('source', event.target.value)}
                  placeholder="e.g. National statistics office"
                />
              </Field>
              <Field
                label="Source URL"
                htmlFor="dataset-url"
                hint="Must start with http:// or https:// if provided."
              >
                <input
                  id="dataset-url"
                  className="ws-input"
                  value={draft.url}
                  onChange={(event) => setField('url', event.target.value)}
                  placeholder="https://…"
                />
              </Field>
            </div>
            <div className="mt-3">
              <Field label="Description" htmlFor="dataset-description">
                <textarea
                  id="dataset-description"
                  className="ws-textarea"
                  value={draft.description}
                  onChange={(event) => setField('description', event.target.value)}
                  placeholder="What the dataset contains and how it was produced."
                />
              </Field>
            </div>
            <div className="ws-grid ws-grid-3 mt-3">
              <Field label="Availability (your check)" htmlFor="dataset-availability">
                <select
                  id="dataset-availability"
                  className="ws-select"
                  value={draft.availability}
                  onChange={(event) => setField('availability', event.target.value)}
                >
                  {AVAILABILITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="License / terms" htmlFor="dataset-license">
                <input
                  id="dataset-license"
                  className="ws-input"
                  value={draft.license}
                  onChange={(event) => setField('license', event.target.value)}
                  placeholder="e.g. CC BY 4.0, unknown"
                />
              </Field>
              <Field label="Access requirements" htmlFor="dataset-access">
                <input
                  id="dataset-access"
                  className="ws-input"
                  value={draft.access_requirements}
                  onChange={(event) => setField('access_requirements', event.target.value)}
                  placeholder="e.g. registration, ethics approval, fee"
                />
              </Field>
            </div>
            <div className="ws-grid ws-grid-2 mt-3">
              <Field label="Population / coverage" htmlFor="dataset-population">
                <input
                  id="dataset-population"
                  className="ws-input"
                  value={draft.population}
                  onChange={(event) => setField('population', event.target.value)}
                  placeholder="Who or what is covered, geography, period"
                />
              </Field>
              <Field label="Variables / fields relevant to your study" htmlFor="dataset-variables">
                <input
                  id="dataset-variables"
                  className="ws-input"
                  value={draft.variables}
                  onChange={(event) => setField('variables', event.target.value)}
                  placeholder="e.g. access level, publication year, discipline"
                />
              </Field>
            </div>
            <div className="ws-grid ws-grid-2 mt-3">
              <Field label="Suitability for this research question" htmlFor="dataset-suitability">
                <textarea
                  id="dataset-suitability"
                  className="ws-textarea"
                  value={draft.suitability}
                  onChange={(event) => setField('suitability', event.target.value)}
                  placeholder="Why this dataset fits (or does not fit) your methodology and population."
                />
              </Field>
              <div>
                <Field label="Status" htmlFor="dataset-status">
                  <select
                    id="dataset-status"
                    className="ws-select"
                    value={draft.status}
                    onChange={(event) => setField('status', event.target.value)}
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Notes" htmlFor="dataset-notes">
                  <textarea
                    id="dataset-notes"
                    className="ws-textarea"
                    value={draft.notes}
                    onChange={(event) => setField('notes', event.target.value)}
                    placeholder="Access steps, contacts, caveats, provenance of this candidate."
                  />
                </Field>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[var(--ws-muted)]">
              “Verified by me” means you checked the dataset at its source. It is stored as your
              assertion and is never presented as a system-verified availability check.
            </p>
          </form>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Delete this dataset candidate?"
          message={
            <>
              <strong>{deleteTarget.title}</strong> will be removed from this project's dataset
              candidates. If it is counted toward the dataset stage, that progress may change.
              This cannot be undone.
            </>
          }
          confirmLabel="Delete candidate"
          loading={busyId === deleteTarget.id}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </div>
  );
}

function DataRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="inline font-semibold text-[var(--ws-ink-soft)]">{label}: </dt>
      <dd className="inline text-[var(--ws-ink-soft)]">{value}</dd>
    </div>
  );
}
