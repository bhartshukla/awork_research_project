import { useEffect } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FileText,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { GapEvidenceExcerpt } from '../../../types';
import { Badge } from './WorkspaceUi';

export function EvidenceDrawer({
  excerpt,
  onClose,
  contextNote,
}: {
  excerpt: GapEvidenceExcerpt | null;
  onClose: () => void;
  contextNote?: string;
}) {
  useEffect(() => {
    if (!excerpt) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [excerpt, onClose]);

  if (!excerpt) return null;

  const isFullText = excerpt.access_level === 'full_text';
  const needsVerification = excerpt.truncated || excerpt.access_level !== 'full_text';

  return (
    <div
      className="fixed inset-0 z-[90] flex justify-end bg-[rgba(9,18,33,0.45)]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Evidence excerpt details"
        className="flex h-full w-full max-w-[520px] flex-col overflow-y-auto border-l border-[var(--ws-line)] bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[var(--ws-line)] bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="ws-eyebrow">Evidence provenance</div>
            <h2 className="mt-1 text-[15px] font-bold leading-snug text-[var(--ws-ink)]">
              Excerpt from {excerpt.paper_title}
            </h2>
          </div>
          <button
            type="button"
            className="ws-icon-btn ws-icon-btn--light"
            onClick={onClose}
            aria-label="Close evidence details"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={isFullText ? 'green' : excerpt.access_level === 'abstract' ? 'amber' : 'slate'}>
              Access: {excerpt.access_level.replace('_', ' ')}
            </Badge>
            <Badge tone={excerpt.verbatim ? 'green' : 'slate'}>
              {excerpt.verbatim ? 'Verbatim source text' : 'Extracted text'}
            </Badge>
            {needsVerification && (
              <Badge tone="amber">
                <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Needs verification
              </Badge>
            )}
          </div>

          {contextNote && (
            <p className="rounded-lg border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] px-3 py-2 text-[11.5px] leading-relaxed text-[var(--ws-muted)]">
              {contextNote}
            </p>
          )}

          {needsVerification && (
            <div className="ws-alert ws-alert--warn">
              <AlertTriangle aria-hidden="true" />
              <div>
                {excerpt.truncated
                  ? 'This excerpt is marked as truncated. Check the original source before treating it as complete author-reported text.'
                  : 'This evidence was not extracted from full text. It reflects the abstract or metadata only and needs verification against the original source.'}
              </div>
            </div>
          )}

          <blockquote className="rounded-[12px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-4 text-[13px] leading-relaxed text-[var(--ws-ink)]">
            “{excerpt.excerpt}”
          </blockquote>

          {excerpt.original_excerpt && excerpt.original_excerpt !== excerpt.excerpt && (
            <div>
              <h3 className="ws-h3">Original extracted text</h3>
              <p className="mt-1 rounded-lg border border-[var(--ws-line)] bg-white p-3 text-xs leading-relaxed text-[var(--ws-ink-soft)]">
                {excerpt.original_excerpt}
              </p>
            </div>
          )}

          <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-xs sm:grid-cols-2">
            <Meta label="Paper" value={excerpt.paper_title} />
            <Meta label="Year" value={excerpt.year ? String(excerpt.year) : 'Not reported'} />
            <Meta label="Section" value={excerpt.section} />
            <Meta label="Page" value={excerpt.page_number ? String(excerpt.page_number) : 'Not reported'} />
            <Meta label="Provider(s)" value={(excerpt.providers ?? [excerpt.provider]).join(', ')} />
            <Meta label="Extraction method" value={excerpt.extraction_method} />
            <Meta label="Extracted at" value={excerpt.extracted_at} />
            <Meta label="Normalisation" value={excerpt.normalization || 'None reported'} />
          </dl>

          <div className="flex flex-wrap gap-2 border-t border-[var(--ws-line)] pt-4">
            {excerpt.doi && (
              <a
                className="ws-btn ws-btn-outline ws-btn-sm"
                href={`https://doi.org/${excerpt.doi}`}
                target="_blank"
                rel="noreferrer noopener"
              >
                DOI record <ExternalLink aria-hidden="true" />
              </a>
            )}
            {excerpt.canonical_url && (
              <a
                className="ws-btn ws-btn-outline ws-btn-sm"
                href={excerpt.canonical_url}
                target="_blank"
                rel="noreferrer noopener"
              >
                <FileText aria-hidden="true" /> Original source <ExternalLink aria-hidden="true" />
              </a>
            )}
            {excerpt.doi && (
              <button
                type="button"
                className="ws-btn ws-btn-ghost ws-btn-sm"
                onClick={() => {
                  void navigator.clipboard?.writeText(`https://doi.org/${excerpt.doi}`);
                }}
              >
                <ShieldCheck aria-hidden="true" /> Copy DOI
              </button>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-[var(--ws-muted)]">
            Evidence excerpts are shown with their source access level and extraction method.
            They support review; they do not prove that a research gap exists across all
            published literature.
          </p>
        </div>
      </aside>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[10.5px] font-bold uppercase tracking-wide text-[var(--ws-muted)]">
        {label}
      </dt>
      <dd className="mt-0.5 break-words leading-relaxed text-[var(--ws-ink-soft)]">{value}</dd>
    </div>
  );
}
