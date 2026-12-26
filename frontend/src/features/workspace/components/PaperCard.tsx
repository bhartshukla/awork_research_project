import type { ReactNode } from 'react';
import { ExternalLink, FileText, Star } from 'lucide-react';
import type { SavedPaper } from '../../../types/workspace';
import { Badge } from './WorkspaceUi';

export function PaperCard({
  paper,
  actions,
  footer,
  compact = false,
}: {
  paper: SavedPaper;
  actions?: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
}) {
  const access =
    paper.is_open_access === true
      ? { label: 'Open access', tone: 'green' as const }
      : paper.is_open_access === false
        ? { label: 'Access may be restricted', tone: 'slate' as const }
        : { label: 'Access not reported', tone: 'slate' as const };

  return (
    <article className={`ws-card ws-paper-card ${compact ? 'p-3.5' : 'p-4'}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={paper.is_read ? 'green' : 'slate'}>
              {paper.is_read ? 'Read' : 'Unread'}
            </Badge>
            <Badge tone={access.tone}>{access.label}</Badge>
            {paper.is_important && (
              <Badge tone="amber">
                <Star className="h-3 w-3" aria-hidden="true" /> Important
              </Badge>
            )}
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ws-muted)]">
              {paper.source}
            </span>
          </div>
          <h3 className="mt-2 text-[13.5px] font-bold leading-snug text-[var(--ws-ink)]">
            {paper.title}
          </h3>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
            {paper.authors?.length ? paper.authors.slice(0, 4).join(', ') : 'Authors not reported'}
            {paper.authors?.length > 4 ? ' et al.' : ''}
            {' · '}
            {paper.publication_year ?? 'Year not reported'}
            {paper.journal ? ` · ${paper.journal}` : ''}
          </p>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center justify-start gap-1 sm:shrink-0 sm:justify-end">
            {actions}
          </div>
        )}
      </div>

      {!compact && paper.abstract && (
        <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
          {paper.abstract}
        </p>
      )}

      {paper.notes && (
        <p className="ws-note-quote mt-2.5 rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-2.5 py-2 text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
          <span className="font-semibold">Your note:</span> {paper.notes}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-[var(--ws-muted)]">
        {paper.doi && (
          <a
            className="ws-link inline-flex items-center gap-1"
            href={`https://doi.org/${paper.doi}`}
            target="_blank"
            rel="noreferrer noopener"
          >
            DOI {paper.doi} <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
        {paper.url && (
          <a
            className="ws-link inline-flex items-center gap-1"
            href={paper.url}
            target="_blank"
            rel="noreferrer noopener"
          >
            Source record <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
        {paper.pdf_url && (
          <a
            className="ws-link inline-flex items-center gap-1"
            href={paper.pdf_url}
            target="_blank"
            rel="noreferrer noopener"
          >
            <FileText className="h-3 w-3" aria-hidden="true" /> PDF
          </a>
        )}
        {paper.tags.length > 0 && <span>Tags: {paper.tags.join(', ')}</span>}
      </div>
      {footer && <div className="mt-3 border-t border-[var(--ws-line)] pt-3">{footer}</div>}
    </article>
  );
}
