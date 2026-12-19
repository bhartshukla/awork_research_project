import { useEffect, useMemo, useState } from 'react';
import { Eye, PenLine, Plus, Search, StickyNote, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { extractApiError } from '../../services/api';
import { createGuestRepository, localId, localTimestampFields } from '../../services/guestWorkspace';
import { useToast } from '../../context/ToastContext';
import type { ResearchNote, ResearchProject } from '../../types';
import { PageHeader } from '../../components/layout/PageHeader';
import { Button, IconButton } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState, LoadingSkeleton } from '../../components/feedback/States';

const noteRepo = createGuestRepository<ResearchNote>({
  store: 'notes',
  endpoint: '/notes',
  makeLocal: (payload) => ({
    ...(payload as unknown as ResearchNote),
    id: localId('note'),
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

export function NotesPage() {
  const { showToast } = useToast();
  const [notes, setNotes] = useState<ResearchNote[]>([]);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [activeNote, setActiveNote] = useState<ResearchNote | null>(null);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [projectId, setProjectId] = useState('');

  useEffect(() => {
    Promise.all([noteRepo.list(), projectRepo.list()])
      .then(([loadedNotes, loadedProjects]) => {
        setNotes(loadedNotes);
        setProjects(loadedProjects);
        if (loadedNotes.length > 0) selectNote(loadedNotes[0]);
      })
      .finally(() => setLoading(false));
  }, []);

  const selectNote = (n: ResearchNote) => {
    setActiveNote(n);
    setTitle(n.title);
    setContent(n.content);
    setTagsText((n.tags || []).join(', '));
    setProjectId(n.project_id || '');
    setSaveStatus('saved');
  };

  const createNewNote = async () => {
    try {
      const created = await noteRepo.create({
        title: 'Untitled Research Note',
        content: '',
        tags: [],
      });
      setNotes((prev) => [created, ...prev]);
      selectNote(created);
      showToast('Created new note', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to create note'), 'error');
    }
  };

  const saveCurrentNote = async (notify = false) => {
    if (!activeNote) return;
    setSaveStatus('saving');
    try {
      const updated = await noteRepo.update(activeNote.id, {
        title: title.trim() || 'Untitled Research Note',
        content,
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        project_id: projectId || null,
      });
      setNotes((prev) => prev.map((n) => (n.id === activeNote.id ? updated : n)));
      setActiveNote(updated);
      setSaveStatus('saved');
      if (notify) showToast('Note saved', 'success');
    } catch (err) {
      setSaveStatus('unsaved');
      showToast(extractApiError(err, 'Failed to save note'), 'error');
    }
  };

  // Debounced autosave
  useEffect(() => {
    if (!activeNote || saveStatus !== 'unsaved') return;
    const timer = setTimeout(() => {
      saveCurrentNote();
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, content, tagsText, projectId, saveStatus]);

  const deleteNote = async (id: string) => {
    try {
      await noteRepo.remove(id);
      const remaining = notes.filter((n) => n.id !== id);
      setNotes(remaining);
      if (activeNote?.id === id) {
        if (remaining[0]) selectNote(remaining[0]);
        else setActiveNote(null);
      }
      showToast('Note deleted', 'info');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to delete note'), 'error');
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [notes, search]);

  return (
    <div>
      <PageHeader
        title="Research Notes"
        description="Markdown notes with live preview, project linking, and automatic saving."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Research Notes' }]}
        actions={
          <Button onClick={createNewNote} icon={<Plus className="h-4 w-4" />}>
            New Note
          </Button>
        }
      />

      {loading ? (
        <LoadingSkeleton rows={4} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                aria-label="Search notes"
                placeholder="Search notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={<StickyNote className="h-6 w-6" />}
                title="No notes yet"
                description="Create a Markdown note to capture literature insights."
                action={<Button size="sm" onClick={createNewNote}>Create Note</Button>}
              />
            ) : (
              <div className="space-y-2">
                {filtered.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => selectNote(n)}
                    className={`flex items-start justify-between rounded-xl border p-3 cursor-pointer ${
                      activeNote?.id === n.id
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{n.title}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {n.content || 'Empty note'}
                      </p>
                    </div>
                    <IconButton
                      label="Delete note"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNote(n.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {!activeNote ? (
              <EmptyState
                icon={<StickyNote className="h-6 w-6" />}
                title="Select or create a note"
                description="Your Markdown notes autosave as you type."
              />
            ) : (
              <Card>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant={saveStatus === 'saved' ? 'green' : 'amber'}>
                      {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'unsaved' ? 'Unsaved changes' : 'Saved'}
                    </Badge>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        icon={previewMode ? <PenLine className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        onClick={() => setPreviewMode((p) => !p)}
                      >
                        {previewMode ? 'Edit' : 'Preview'}
                      </Button>
                      <Button size="sm" onClick={() => saveCurrentNote(true)}>
                        Save Now
                      </Button>
                    </div>
                  </div>

                  <Input
                    label="Note Title"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setSaveStatus('unsaved');
                    }}
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Tags (comma-separated)"
                      value={tagsText}
                      onChange={(e) => {
                        setTagsText(e.target.value);
                        setSaveStatus('unsaved');
                      }}
                    />
                    <Select
                      label="Linked Project"
                      value={projectId}
                      onChange={(e) => {
                        setProjectId(e.target.value);
                        setSaveStatus('unsaved');
                      }}
                    >
                      <option value="">None</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>{p.title}</option>
                      ))}
                    </Select>
                  </div>

                  {previewMode ? (
                    <div className="prose prose-sm min-h-[320px] max-w-none rounded-lg border border-slate-200 p-4 dark:border-slate-800 dark:prose-invert">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || '*Empty note*'}</ReactMarkdown>
                    </div>
                  ) : (
                    <textarea
                      rows={14}
                      value={content}
                      onChange={(e) => {
                        setContent(e.target.value);
                        setSaveStatus('unsaved');
                      }}
                      placeholder="Write your research notes in Markdown..."
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm leading-relaxed dark:border-slate-700 dark:bg-slate-900"
                    />
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

