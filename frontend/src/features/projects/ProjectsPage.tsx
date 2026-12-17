import { useEffect, useMemo, useState } from 'react';
import { Archive, Edit2, FolderKanban, Plus, Search, Trash2 } from 'lucide-react';
import { extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { ProjectStatus, ResearchProject } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, IconButton } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { ConfirmationDialog, Modal } from '../../components/ui/Modal';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/feedback/States';

const STATUSES: ProjectStatus[] = [
  'Planning',
  'Literature Review',
  'Research in Progress',
  'Analysis',
  'Completed',
  'Archived',
];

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

export function ProjectsPage() {
  const { showToast } = useToast();
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResearchProject | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResearchProject | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [questionsText, setQuestionsText] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('Planning');
  const [progress, setProgress] = useState(0);

  const fetchProjects = async () => {
    setLoading(true);
    setError(null);
    try {
      setProjects(await projectRepo.list());
    } catch (err) {
      setError(extractApiError(err, 'Failed to load research projects'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDomain('');
    setObjectivesText('');
    setQuestionsText('');
    setKeywordsText('');
    setStatus('Planning');
    setProgress(0);
    setModalOpen(true);
  };

  const openEdit = (p: ResearchProject) => {
    setEditing(p);
    setTitle(p.title);
    setDescription(p.description);
    setDomain(p.research_domain);
    setObjectivesText(p.objectives.join('\n'));
    setQuestionsText(p.research_questions.join('\n'));
    setKeywordsText(p.keywords.join(', '));
    setStatus(p.status);
    setProgress(p.progress);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Project title is required', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      title: title.trim(),
      description: description.trim(),
      research_domain: domain.trim(),
      objectives: objectivesText.split('\n').map((s) => s.trim()).filter(Boolean),
      research_questions: questionsText.split('\n').map((s) => s.trim()).filter(Boolean),
      keywords: keywordsText.split(',').map((s) => s.trim()).filter(Boolean),
      status,
      progress: Number(progress),
    };

    try {
      if (editing) {
        const updated = await projectRepo.update(editing.id, payload);
        setProjects((prev) => prev.map((item) => (item.id === editing.id ? updated : item)));
        showToast('Project updated', 'success');
      } else {
        const created = await projectRepo.create(payload);
        setProjects((prev) => [created, ...prev]);
        showToast('Project created', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to save project'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (p: ResearchProject) => {
    try {
      const updated = await projectRepo.update(p.id, { status: 'Archived' });
      setProjects((prev) => prev.map((item) => (item.id === p.id ? updated : item)));
      showToast('Project archived', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to archive project'), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await projectRepo.remove(deleteTarget.id);
      setProjects((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showToast('Project deleted', 'success');
      setDeleteTarget(null);
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete project'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = projects.filter((p) => {
      const matchesQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.research_domain.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q));
      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
    list.sort((a, b) =>
      sortOrder === 'newest'
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt)
    );
    return list;
  }, [projects, search, statusFilter, sortOrder]);

  return (
    <div>
      <PageHeader
        title="Research Projects"
        description="Manage research questions, objectives, and milestones across all studies."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Projects' }]}
        actions={
          <Button onClick={openCreate} icon={<Plus className="h-4 w-4" />}>
            New Project
          </Button>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            aria-label="Search projects or keywords"
            placeholder="Search projects or keywords..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Select aria-label="Filter projects by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select aria-label="Sort projects" value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}>
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </Select>
      </div>

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchProjects} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-6 w-6" />}
          title="No projects match your criteria"
          description="Create a new research project to organize your literature, notes, and reports."
          action={<Button onClick={openCreate}>Create Project</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex h-full flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Badge variant={p.status === 'Completed' ? 'green' : p.status === 'Archived' ? 'neutral' : 'blue'}>
                        {p.status}
                      </Badge>
                      <h2 className="mt-2 text-base font-semibold">{p.title}</h2>
                    </div>
                    <div className="flex items-center gap-1">
                      <IconButton label="Edit project" size="sm" onClick={() => openEdit(p)}>
                        <Edit2 className="h-4 w-4" />
                      </IconButton>
                      {p.status !== 'Archived' && (
                        <IconButton label="Archive project" size="sm" onClick={() => handleArchive(p)}>
                          <Archive className="h-4 w-4" />
                        </IconButton>
                      )}
                      <IconButton label="Delete project" size="sm" onClick={() => setDeleteTarget(p)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </IconButton>
                    </div>
                  </div>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {p.research_domain || 'General Research'}
                  </p>
                  {p.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {p.description}
                    </p>
                  )}
                  {p.keywords.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.keywords.slice(0, 5).map((kw) => (
                        <Badge key={kw} variant="neutral">{kw}</Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>Progress</span>
                    <span>{p.progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-700 transition-all"
                      style={{ width: `${p.progress}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Research Project' : 'Create Research Project'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Project Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input label="Research Domain" placeholder="e.g., Natural Language Processing" value={domain} onChange={(e) => setDomain(e.target.value)} />
          <Textarea label="Description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
            <Input
              label={`Progress (${progress}%)`}
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
            />
          </div>
          <Textarea label="Research Objectives (one per line)" rows={2} value={objectivesText} onChange={(e) => setObjectivesText(e.target.value)} />
          <Textarea label="Research Questions (one per line)" rows={2} value={questionsText} onChange={(e) => setQuestionsText(e.target.value)} />
          <Input label="Keywords (comma-separated)" value={keywordsText} onChange={(e) => setKeywordsText(e.target.value)} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editing ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Research Project"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}

