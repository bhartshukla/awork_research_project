import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, FileText, FolderKanban, MessageCircleQuestion, Star } from 'lucide-react';
import { useWorkspace } from '../useWorkspace';
import { formatDate } from '../workspaceMetrics';
import { Badge, EmptyState, PageHeader, SectionCard } from '../components/WorkspaceUi';

type SavedFilter = 'all' | 'papers' | 'notes' | 'questions' | 'reports';

export function SavedItemsPage() {
  const { projects, papers, notes, reports, workspaces } = useWorkspace();
  const [filter, setFilter] = useState<SavedFilter>('all');

  const importantPapers = useMemo(
    () => papers.filter((paper) => paper.is_important),
    [papers]
  );

  const savedQuestions = useMemo(() => {
    const items: { id: string; question: string; projectId: string; projectTitle: string; reason: string }[] = [];
    for (const project of projects) {
      const ws = workspaces[project.id];
      for (const q of ws?.selected_questions ?? []) {
        items.push({
          id: q.id,
          question: q.question,
          projectId: project.id,
          projectTitle: project.title,
          reason: q.reason_for_selection,
        });
      }
    }
    return items;
  }, [projects, workspaces]);

  const totalCount = importantPapers.length + notes.length + savedQuestions.length + reports.length;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" /> Bookmarked &amp; Curated
          </>
        }
        title="Saved Items"
        description="Starred papers, research notes, evidence-backed questions, and saved reports across your projects."
      />

      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter saved items">
        {(
          [
            ['all', `All (${totalCount})`],
            ['papers', `Starred papers (${importantPapers.length})`],
            ['notes', `Notes (${notes.length})`],
            ['questions', `Questions (${savedQuestions.length})`],
            ['reports', `Reports (${reports.length})`],
          ] as [SavedFilter, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            onClick={() => setFilter(key)}
            className={`ws-btn ws-btn-sm ${
              filter === key ? 'ws-btn-primary' : 'ws-btn-outline'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {totalCount === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved items yet"
          description="Star important papers in your library, save evidence notes, or select research questions in a project to see them here."
          action={
            <Link to="/discover" className="ws-btn ws-btn-primary">
              Discover Research
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5">
          {(filter === 'all' || filter === 'papers') && importantPapers.length > 0 && (
            <SectionCard title="Starred Papers" description="Important papers flagged in your Research Library.">
              <ul className="ws-list divide-y divide-[var(--ws-line)]">
                {importantPapers.map((paper) => (
                  <li key={paper.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Star className="h-3.5 w-3.5 shrink-0 text-[var(--ws-gold)]" aria-hidden="true" />
                        <span className="font-semibold text-[var(--ws-ink)]">{paper.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--ws-muted)]">
                        {paper.authors.slice(0, 3).join(', ')}
                        {paper.publication_year ? ` · ${paper.publication_year}` : ''}
                      </p>
                    </div>
                    <Link to="/library" className="ws-btn ws-btn-outline ws-btn-sm shrink-0">
                      Open in Library
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {(filter === 'all' || filter === 'questions') && savedQuestions.length > 0 && (
            <SectionCard title="Selected Research Questions" description="Evidence-linked questions selected inside your projects.">
              <ul className="ws-list divide-y divide-[var(--ws-line)]">
                {savedQuestions.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <MessageCircleQuestion className="h-3.5 w-3.5 shrink-0 text-[var(--ws-accent)]" aria-hidden="true" />
                        <span className="font-semibold text-[var(--ws-ink)]">{item.question}</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--ws-muted)]">
                        Project: <strong>{item.projectTitle}</strong> · Rationale: {item.reason}
                      </p>
                    </div>
                    <Link
                      to={`/projects/${item.projectId}?tab=questions`}
                      className="ws-btn ws-btn-outline ws-btn-sm shrink-0"
                    >
                      View in Project
                    </Link>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {(filter === 'all' || filter === 'notes') && notes.length > 0 && (
            <SectionCard title="Research Notes" description="Notes saved from evidence excerpts, gaps, and literature review.">
              <ul className="ws-list divide-y divide-[var(--ws-line)]">
                {notes.map((note) => (
                  <li key={note.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold text-[var(--ws-ink)]">
                        <FileText className="h-3.5 w-3.5 text-[var(--ws-accent)]" aria-hidden="true" />
                        {note.title}
                      </div>
                      <span className="text-[11px] text-[var(--ws-muted)]">{formatDate(note.updatedAt)}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-[var(--ws-muted)]">{note.content}</p>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {(filter === 'all' || filter === 'reports') && reports.length > 0 && (
            <SectionCard title="Saved Research Reports" description="Compiled reports stored in your workspace.">
              <ul className="ws-list divide-y divide-[var(--ws-line)]">
                {reports.map((report) => (
                  <li key={report.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div>
                      <div className="font-semibold text-[var(--ws-ink)]">{report.title}</div>
                      <div className="mt-0.5 text-xs text-[var(--ws-muted)]">
                        {report.sections.length} sections · Updated {formatDate(report.updatedAt)}
                      </div>
                    </div>
                    {report.project_id ? (
                      <Link to={`/projects/${report.project_id}`} className="ws-btn ws-btn-outline ws-btn-sm">
                        <FolderKanban aria-hidden="true" /> Open Project
                      </Link>
                    ) : (
                      <Badge tone="slate">Workspace report</Badge>
                    )}
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>
      )}
    </>
  );
}

