import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { ResearchProject, SavedPaper } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, IconButton } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

const paperRepo = createGuestRepository<SavedPaper>({
  store: 'papers',
  endpoint: '/papers',
  makeLocal: (payload) => ({
    ...(payload as unknown as SavedPaper),
    id: localId('paper'),
    userId: 'guest-local',
    ...localTimestampFields(),
  }),
});
const projectRepo = createGuestRepository<ResearchProject>({
  store: 'projects',
  endpoint: '/projects',
  makeLocal: (payload) => ({
    ...(payload as unknown as ResearchProject),
    id: localId('project'),
    userId: 'guest-local',
    ...localTimestampFields(),
  }),
});

export function LibraryPage() {
  const { showToast } = useToast();
  const [papers, setPapers] = useState<SavedPaper[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [authorFilter, setAuthorFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [topicFilter, setTopicFilter] = useState('');

  const [editingPaper, setEditingPaper] = useState<SavedPaper | null>(null);
  const [notesInput, setNotesInput] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SavedPaper | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [loadedPapers, loadedProjects] = await Promise.all([
        paperRepo.list(),
        projectRepo.list(),
      ]);
      setPapers(loadedPapers);
      setProjects(loadedProjects);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load paper library'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleFlag = async (paper: SavedPaper, field: 'is_read' | 'is_important') => {
    try {
      const updated = await paperRepo.update(paper.id, { [field]: !paper[field] });
      setPapers((prev) => prev.map((p) => (p.id === paper.id ? updated : p)));
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update paper'), 'error');
    }
  };

  const openEditModal = (paper: SavedPaper) => {
    setEditingPaper(paper);
    setNotesInput(paper.notes || '');
    setTagsInput((paper.tags || []).join(', '));
    setSelectedProjectId(paper.project_ids?.[0] || '');
  };

  const savePaperMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPaper) return;
    try {
      const updated = await paperRepo.update(editingPaper.id, {
        notes: notesInput,
        tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        project_ids: selectedProjectId ? [selectedProjectId] : [],
      });
      setPapers((prev) => prev.map((p) => (p.id === editingPaper.id ? updated : p)));
      setEditingPaper(null);
      showToast('Paper metadata updated', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update paper'), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await paperRepo.remove(deleteTarget.id);
      setPapers((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Paper removed from library', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete paper'), 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const a = authorFilter.toLowerCase().trim();
    const t = topicFilter.toLowerCase().trim();
    return papers.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q) && !(p.abstract || '').toLowerCase().includes(q)) return false;
      if (a && !p.authors.some((auth) => auth.toLowerCase().includes(a))) return false;
      if (yearFilter && String(p.publication_year || '') !== yearFilter.trim()) return false;
      if (t && !p.topics.some((top) => top.toLowerCase().includes(t)) && !p.tags.some((tg) => tg.toLowerCase().includes(t))) return false;
      return true;
    });
  }, [papers, search, authorFilter, yearFilter, topicFilter]);

  return (
    <div>
      <PageHeader
        title="Paper Library"
        description="Organize your saved papers with tags, reading status, notes, and project links."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Paper Library' }]}
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            aria-label="Search saved papers"
            placeholder="Search saved papers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Input aria-label="Filter by author" placeholder="Filter by author..." value={authorFilter} onChange={(e) => setAuthorFilter(e.target.value)} />
        <Input aria-label="Filter by year" placeholder="Filter by year (e.g. 2024)" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} />
        <Input aria-label="Filter by topic or tag" placeholder="Filter by topic or tag..." value={topicFilter} onChange={(e) => setTopicFilter(e.target.value)} />
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={papers.length === 0 ? 'Your library is empty' : 'No saved papers match your filters'}
          description={
            papers.length === 0
              ? 'Discover papers and save them here to organize your literature review.'
              : 'Clear or change the filters above to see your saved papers again.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((paper) => (
            <Card key={paper.id}>
              <CardContent className="space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="blue">{paper.source}</Badge>
                    {paper.publication_year && <Badge>{paper.publication_year}</Badge>}
                    {paper.is_read && <Badge variant="green">Read</Badge>}
                    {paper.is_important && <Badge variant="amber">Important</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    <IconButton
                      label={paper.is_read ? 'Mark unread' : 'Mark read'}
                      size="sm"
                      onClick={() => toggleFlag(paper, 'is_read')}
                    >
                      <CheckCircle2 className={`h-4 w-4 ${paper.is_read ? 'text-emerald-600' : ''}`} />
                    </IconButton>
                    <IconButton
                      label={paper.is_important ? 'Unmark important' : 'Mark important'}
                      size="sm"
                      onClick={() => toggleFlag(paper, 'is_important')}
                    >
                      <Star className={`h-4 w-4 ${paper.is_important ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </IconButton>
                    <IconButton label="Remove paper" size="sm" onClick={() => setDeleteTarget(paper)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </IconButton>
                  </div>
                </div>

                <h2 className="text-base font-semibold">{paper.title}</h2>
                <p className="text-xs text-slate-500">
                  {paper.authors.join(', ') || 'Authors unavailable'}
                  {paper.doi ? ` · DOI: ${paper.doi}` : ''}
                </p>

                {paper.notes && (
                  <p className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                    Note: {paper.notes}
                  </p>
                )}

                {paper.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {paper.tags.map((tg) => (
                      <Badge key={tg} variant="neutral">#{tg}</Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="outline" onClick={() => openEditModal(paper)}>
                    Edit Notes / Project
                  </Button>
                  {paper.url && (
                    <a href={paper.url} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="ghost" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                        Open Source
                      </Button>
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(editingPaper)} onClose={() => setEditingPaper(null)} title="Organize Paper">
        <form onSubmit={savePaperMeta} className="space-y-4">
          <Select
            label="Associate with Project"
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            <option value="">None</option>
            {projects.map((pr) => (
              <option key={pr.id} value={pr.id}>{pr.title}</option>
            ))}
          </Select>
          <Input
            label="Tags (comma-separated)"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="survey, methodology, baseline"
          />
          <Textarea
            label="Personal Notes"
            rows={4}
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEditingPaper(null)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Remove Saved Paper"
        description={`Remove "${deleteTarget?.title}" from your personal library?`}
        confirmLabel="Remove"
      />
    </div>
  );
}

