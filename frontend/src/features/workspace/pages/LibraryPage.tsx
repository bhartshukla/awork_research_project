import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  Library,
  Quote,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type { SavedPaper, CitationResponse } from '../../../types/workspace';
import { workspaceApi, workspaceErrorMessage } from '../../../services/workspaceApi';
import { useWorkspace } from '../useWorkspace';
import { useWorkspaceOutlet } from '../useWorkspaceOutlet';
import { formatDate, splitCommaList } from '../workspaceMetrics';
import {
  Alert,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorPanel,
  Field,
  InlineSpinner,
  Modal,
  PageHeader,
  SectionCard,
} from '../components/WorkspaceUi';
import { PaperCard } from '../components/PaperCard';

type ReadFilter = 'all' | 'unread' | 'read' | 'important';
type SortKey = 'recent' | 'year_desc' | 'title' | 'citations';

export function LibraryPage() {
  const { setRightPanel } = useWorkspaceOutlet();
  const { papers, projects, updatePaper, deletePaper } = useWorkspace();
  const [query, setQuery] = useState('');
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [editing, setEditing] = useState<SavedPaper | null>(null);
  const [citing, setCiting] = useState<SavedPaper | null>(null);
  const [deleting, setDeleting] = useState<SavedPaper | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const projectName = (id: string) =>
    projects.find((project) => project.id === id)?.title ?? 'Unknown project';

  const collections = useMemo(() => {
    const set = new Set<string>();
    for (const paper of papers) {
      for (const tag of paper.tags) {
        const cleaned = tag.trim();
        if (cleaned) set.add(cleaned);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [papers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = papers.filter((paper) => {
      if (readFilter === 'unread' && paper.is_read) return false;
      if (readFilter === 'read' && !paper.is_read) return false;
      if (readFilter === 'important' && !paper.is_important) return false;
      if (projectFilter === 'none' && paper.project_ids.length > 0) return false;
      if (
        projectFilter !== 'all' &&
        projectFilter !== 'none' &&
        !paper.project_ids.includes(projectFilter)
      ) {
        return false;
      }
      if (collectionFilter !== 'all' && !paper.tags.includes(collectionFilter)) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        paper.title,
        paper.abstract ?? '',
        paper.journal ?? '',
        paper.doi ?? '',
        paper.notes,
        ...paper.authors,
        ...paper.tags,
        ...(paper.topics ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'year_desc') {
        return (b.publication_year ?? 0) - (a.publication_year ?? 0);
      }
      if (sort === 'citations') {
        return (b.citation_count ?? -1) - (a.citation_count ?? -1);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [papers, query, readFilter, projectFilter, collectionFilter, sort]);

  const stats = useMemo(
    () => ({
      total: papers.length,
      unread: papers.filter((paper) => !paper.is_read).length,
      important: papers.filter((paper) => paper.is_important).length,
      linked: papers.filter((paper) => paper.project_ids.length > 0).length,
      withNotes: papers.filter((paper) => paper.notes.trim()).length,
    }),
    [papers]
  );

  useEffect(() => {
    setRightPanel(
      <>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Library summary</div>
          <div className="mt-2.5 space-y-1.5 text-xs text-[var(--ws-ink-soft)]">
            <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
              <span>Saved papers</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">{stats.total}</strong>
            </div>
            <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
              <span>Unread</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">{stats.unread}</strong>
            </div>
            <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
              <span>Marked important</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">{stats.important}</strong>
            </div>
            <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
              <span>Linked to a project</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">{stats.linked}</strong>
            </div>
            <div className="flex justify-between border-b border-dotted border-[var(--ws-line-strong)] pb-1">
              <span>With personal notes</span>
              <strong className="tabular-nums text-[var(--ws-ink)]">{stats.withNotes}</strong>
            </div>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">
            Library records include the access flags reported by the source; they are not
            independently verified full-text availability.
          </p>
        </div>
        <div className="ws-right-section">
          <div className="ws-eyebrow">Reading workflow</div>
          <ol className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
            <li>1. Discover and save papers from real sources.</li>
            <li>2. Link papers to a project so they count toward its literature stage.</li>
            <li>3. Mark read, capture notes and tags you will cite.</li>
          </ol>
          <Link to="/literature" className="ws-btn ws-btn-outline ws-btn-sm mt-3">
            <Search aria-hidden="true" /> Find literature
          </Link>
        </div>
      </>
    );
    return () => setRightPanel(null);
  }, [setRightPanel, stats]);

  const runPaperUpdate = async (
    paper: SavedPaper,
    payload: Parameters<typeof updatePaper>[1],
    message: string
  ) => {
    setBusyId(paper.id);
    setError(null);
    setNotice(null);
    try {
      await updatePaper(paper.id, payload);
      setNotice(message);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The paper could not be updated.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    setError(null);
    try {
      const title = deleting.title;
      await deletePaper(deleting.id);
      setNotice(`Removed “${title.slice(0, 70)}” from the Reference Library.`);
      setDeleting(null);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The paper could not be removed.'));
      setDeleting(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow={<><Library className="h-3.5 w-3.5" aria-hidden="true" /> Saved literature</>}
        title="Reference Library"
        description="Manage saved papers, reading status, project links, notes, tags and citation export. Records keep the provenance reported by their source."
        actions={
          <Link to="/literature" className="ws-btn ws-btn-primary">
            <Search aria-hidden="true" /> Discover literature
          </Link>
        }
      />

      {notice && (
        <div className="mb-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}
      {error && (
        <div className="mb-4">
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {papers.length === 0 ? (
        <EmptyState
          icon={Library}
          title="Your reference library is empty"
          description="Search real academic sources in Literature Discovery and save papers here or link them directly to a project. Nothing is pre-populated."
          action={
            <Link to="/literature" className="ws-btn ws-btn-primary ws-btn-sm">
              Search academic sources
            </Link>
          }
        />
      ) : (
        <>
          <SectionCard className="ws-toolbar mb-4">
            <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,1fr)]">
              <div>
                <label className="ws-label" htmlFor="library-search">
                  Search library
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ws-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    id="library-search"
                    className="ws-input pl-9"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Title, author, DOI, notes"
                  />
                </div>
              </div>
              <div>
                <label className="ws-label" htmlFor="library-read-filter">
                  Reading status
                </label>
                <select
                  id="library-read-filter"
                  className="ws-select"
                  value={readFilter}
                  onChange={(event) => setReadFilter(event.target.value as ReadFilter)}
                >
                  <option value="all">All papers</option>
                  <option value="unread">Unread</option>
                  <option value="read">Read</option>
                  <option value="important">Important</option>
                </select>
              </div>
              <div>
                <label className="ws-label" htmlFor="library-project-filter">
                  Project link
                </label>
                <select
                  id="library-project-filter"
                  className="ws-select"
                  value={projectFilter}
                  onChange={(event) => setProjectFilter(event.target.value)}
                >
                  <option value="all">All projects</option>
                  <option value="none">Not linked to a project</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.title}
                    </option>
                  ))}
                </select>
              </div>
              {collections.length > 0 && (
                <div>
                  <label className="ws-label" htmlFor="library-collection-filter">
                    Collection / Tag
                  </label>
                  <select
                    id="library-collection-filter"
                    className="ws-select"
                    value={collectionFilter}
                    onChange={(event) => setCollectionFilter(event.target.value)}
                  >
                    <option value="all">All collections</option>
                    {collections.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="ws-label" htmlFor="library-sort">
                  Sort by
                </label>
                <select
                  id="library-sort"
                  className="ws-select"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortKey)}
                >
                  <option value="recent">Recently saved</option>
                  <option value="year_desc">Publication year</option>
                  <option value="title">Title A–Z</option>
                  <option value="citations">Citations reported</option>
                </select>
              </div>
            </div>
            <p className="mt-3 text-[11.5px] text-[var(--ws-muted)]" role="status">
              Showing {filtered.length} of {papers.length} saved paper{papers.length === 1 ? '' : 's'}
              {query.trim() ? ` matching “${query.trim()}”` : ''}.
            </p>
          </SectionCard>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No saved papers match these filters"
              description="Adjust the search text, reading status or project filter to see more of your library."
              action={
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => {
                    setQuery('');
                    setReadFilter('all');
                    setProjectFilter('all');
                    setSort('recent');
                  }}
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filtered.map((paper) => (
                <PaperCard
                  key={paper.id}
                  paper={paper}
                  actions={
                    <>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() =>
                          void runPaperUpdate(
                            paper,
                            { is_read: !paper.is_read },
                            paper.is_read
                              ? 'Marked paper as unread.'
                              : 'Marked paper as read.'
                          )
                        }
                        aria-label={paper.is_read ? `Mark ${paper.title} unread` : `Mark ${paper.title} read`}
                        title={paper.is_read ? 'Mark unread' : 'Mark read'}
                        disabled={busyId === paper.id}
                      >
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() =>
                          void runPaperUpdate(
                            paper,
                            { is_important: !paper.is_important },
                            paper.is_important
                              ? 'Removed important mark.'
                              : 'Marked paper as important.'
                          )
                        }
                        aria-label={
                          paper.is_important
                            ? `Unmark ${paper.title} as important`
                            : `Mark ${paper.title} as important`
                        }
                        title={paper.is_important ? 'Unmark important' : 'Mark important'}
                        disabled={busyId === paper.id}
                      >
                        <Star
                          className={`h-4 w-4 ${paper.is_important ? 'fill-[#c28d2c] text-[#c28d2c]' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        className="ws-btn ws-btn-ghost ws-btn-sm"
                        onClick={() => setEditing(paper)}
                      >
                        <Edit3 aria-hidden="true" /> Notes &amp; links
                      </button>
                      <button
                        type="button"
                        className="ws-btn ws-btn-outline ws-btn-sm"
                        onClick={() => setCiting(paper)}
                      >
                        <Quote aria-hidden="true" /> Cite
                      </button>
                      <button
                        type="button"
                        className="ws-icon-btn ws-icon-btn--light"
                        onClick={() => setDeleting(paper)}
                        aria-label={`Remove ${paper.title} from library`}
                        title="Remove from library"
                      >
                        <Trash2 className="h-4 w-4 text-[var(--ws-red)]" aria-hidden="true" />
                      </button>
                    </>
                  }
                  footer={
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--ws-muted)]">
                      <span className="font-semibold">Projects:</span>
                      {paper.project_ids.length === 0 ? (
                        <span>Not linked to a project</span>
                      ) : (
                        paper.project_ids.map((id) => (
                          <Link
                            key={id}
                            to={`/projects/${id}?tab=literature`}
                            className="ws-badge ws-toneblue"
                          >
                            {projectName(id)}
                          </Link>
                        ))
                      )}
                      <span className="ml-auto">
                        Saved {formatDate(paper.createdAt)}
                        {typeof paper.citation_count === 'number'
                          ? ` · ${paper.citation_count} citations reported`
                          : ''}
                      </span>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

      {editing && <PaperEditModal paper={editing} onClose={() => setEditing(null)} />}
      {citing && <CitationModal paper={citing} onClose={() => setCiting(null)} />}

      {deleting && (
        <ConfirmDialog
          title="Remove this paper from the library?"
          message={
            <>
              <strong>{deleting.title}</strong> will be removed from your Reference Library and
              unlinked from {deleting.project_ids.length} project
              {deleting.project_ids.length === 1 ? '' : 's'}. Notes and tags on this record will
              be deleted. This cannot be undone.
            </>
          }
          confirmLabel="Remove paper"
          loading={deleteBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </>
  );
}

function PaperEditModal({ paper, onClose }: { paper: SavedPaper; onClose: () => void }) {
  const { projects, updatePaper } = useWorkspace();
  const [notes, setNotes] = useState(paper.notes);
  const [tags, setTags] = useState(paper.tags.join(', '));
  const [projectIds, setProjectIds] = useState<string[]>(paper.project_ids);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleProject = (id: string) => {
    setProjectIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await updatePaper(paper.id, {
        notes: notes.trim(),
        tags: splitCommaList(tags),
        project_ids: projectIds,
      });
      onClose();
    } catch (err) {
      setError(workspaceErrorMessage(err, 'The paper details could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Personal notes, tags and project links"
      description={`${paper.title}${paper.publication_year ? ` (${paper.publication_year})` : ''}`}
      onClose={saving ? () => undefined : onClose}
      footer={
        <>
          <button type="button" className="ws-btn ws-btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="ws-btn ws-btn-primary" onClick={() => void save()} disabled={saving}>
            {saving && <InlineSpinner label="Saving…" />}
            {!saving && 'Save changes'}
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-3">
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      <Field label="Personal notes" htmlFor="paper-notes" hint="Your own reading notes — separate from author-reported statements.">
        <textarea
          id="paper-notes"
          className="ws-textarea"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Key argument, limitations you noticed, how you may use it…"
        />
      </Field>
      <Field label="Tags (comma separated)" htmlFor="paper-tags">
        <input
          id="paper-tags"
          className="ws-input"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder="e.g. methodology, open access"
        />
      </Field>
      <fieldset className="mt-3">
        <legend className="ws-label">Linked projects</legend>
        {projects.length === 0 ? (
          <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
            No projects exist yet.{' '}
            <Link to="/projects?new=1" className="ws-link" onClick={onClose}>
              Create a project
            </Link>{' '}
            to link this paper.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {projects.map((project) => (
              <label
                key={project.id}
                className="flex cursor-pointer items-start gap-2 rounded-[10px] border border-[var(--ws-line)] px-3 py-2 text-xs"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[var(--ws-accent)]"
                  checked={projectIds.includes(project.id)}
                  onChange={() => toggleProject(project.id)}
                />
                <span>
                  <span className="block font-semibold text-[var(--ws-ink)]">{project.title}</span>
                  <span className="text-[10.5px] text-[var(--ws-muted)]">{project.status}</span>
                </span>
              </label>
            ))}
          </div>
        )}
        <p className="ws-help">
          Linked papers count toward the project&apos;s literature discovery and review stages.
        </p>
      </fieldset>
    </Modal>
  );
}

function CitationModal({ paper, onClose }: { paper: SavedPaper; onClose: () => void }) {
  const [data, setData] = useState<CitationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await workspaceApi.generateCitations({
        paper: {
          title: paper.title,
          authors: paper.authors,
          publication_year: paper.publication_year ?? null,
          journal: paper.journal ?? null,
          doi: paper.doi ?? null,
          url: paper.url ?? null,
        },
        styles: ['APA7', 'MLA9', 'IEEE', 'CHICAGO'],
      });
      setData(response);
    } catch (err) {
      setError(workspaceErrorMessage(err, 'Citations could not be generated.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper.id]);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError('Clipboard access was unavailable. Select the citation text and copy it manually.');
    }
  };

  return (
    <Modal
      title="Generate citations"
      description="Formatted from the stored metadata. Missing fields are reported rather than filled in."
      onClose={onClose}
      wide
      footer={
        <button type="button" className="ws-btn ws-btn-outline" onClick={onClose}>
          <X aria-hidden="true" /> Close
        </button>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 text-xs text-[var(--ws-muted)]" role="status">
          <InlineSpinner label="Formatting citations…" />
        </div>
      ) : error ? (
        <ErrorPanel message={error} onRetry={() => void load()} />
      ) : data ? (
        <div className="space-y-3">
          {(data.missing_fields?.length ?? 0) > 0 && (
            <Alert tone="warn">
              Missing metadata: {(data.missing_fields ?? []).join(', ')}. Citations are formatted
              from available fields only.
            </Alert>
          )}
          <p className="text-xs leading-relaxed text-[var(--ws-muted)]">
            {paper.authors.length > 0 ? paper.authors.join(', ') : 'Authors not reported'} ·{' '}
            {paper.title} · {paper.publication_year ?? 'Year not reported'}
          </p>
          {data.citations.map((citation) => (
            <div
              key={citation.style}
              className="rounded-[11px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="blue">{citation.style.replace('APA7', 'APA 7').replace('MLA9', 'MLA 9')}</Badge>
                  {citation.is_complete === false && citation.missing_fields?.length ? (
                    <span className="text-[10.5px] text-[var(--ws-amber)]">
                      Incomplete — missing {citation.missing_fields.join(', ')}
                    </span>
                  ) : citation.is_complete ? (
                    <span className="text-[10.5px] text-[var(--ws-green)]">All fields present</span>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="ws-btn ws-btn-outline ws-btn-sm"
                  onClick={() => void copy(citation.style, citation.formatted)}
                >
                  {copied === citation.style ? (
                    <><Check aria-hidden="true" /> Copied</>
                  ) : (
                    <><Copy aria-hidden="true" /> Copy</>
                  )}
                </button>
              </div>
              <p className="mt-2 break-words text-xs leading-relaxed text-[var(--ws-ink)]">
                {citation.formatted}
              </p>
            </div>
          ))}
          <button
            type="button"
            className="ws-btn ws-btn-outline ws-btn-sm"
            onClick={() =>
              void copy(
                'all',
                data.citations
                  .map((citation) => `[${citation.style}]\n${citation.formatted}`)
                  .join('\n\n')
              )
            }
          >
            {copied === 'all' ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            {copied === 'all' ? 'Copied all styles' : 'Copy all citation styles'}
          </button>
          {(data.warnings?.length ?? 0) > 0 && (
            <Alert tone="warn">{data.warnings!.join(' ')}</Alert>
          )}
        </div>
      ) : null}
    </Modal>
  );
}
