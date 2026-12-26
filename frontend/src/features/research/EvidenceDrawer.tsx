import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { BookOpen, ExternalLink, FileText, Quote, ShieldAlert, X } from 'lucide-react';
import type { GapPaperRecord } from '../../types';
import { Badge } from '../../components/ui/Badge';
import type { EvidenceDrawerTarget } from './EvidenceExcerptCard';
import {
  accessLabel,
  doiUrl,
  formatAuthors,
  formatProvenanceTime,
  safeExternalUrl,
  sectionLabel,
} from './format';
import { accessVariant, assessExcerpt, providerListLabel } from './reportModel';

function LinkedSource({
  href,
  children,
}: {
  href: string | null;
  children: ReactNode;
}) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-semibold text-[#1f5c4b] hover:underline"
    >
      {children}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function EvidenceDrawer({
  target,
  papersById,
  onClose,
}: {
  target: EvidenceDrawerTarget | null;
  papersById: Record<string, GapPaperRecord>;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!target) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), summary, input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [target, onClose]);

  if (!target) return null;

  const { evidence, usage } = target;
  const paper = papersById[evidence.paper_id];
  const title = paper?.title || evidence.paper_title || 'Paper title not recorded';
  const authors = formatAuthors(paper?.authors ?? []);
  const year = evidence.year ?? paper?.publication_year ?? null;
  const doiLink = doiUrl(evidence.doi) ?? doiUrl(paper?.doi);
  const sourceLink =
    safeExternalUrl(evidence.canonical_url) ?? safeExternalUrl(paper?.url);
  const pdfLink = safeExternalUrl(paper?.pdf_url);
  const excerptQuality = assessExcerpt(evidence.excerpt, { truncated: evidence.truncated });
  const providerLabel = providerListLabel(evidence);
  const hasDistinctOriginal =
    typeof evidence.original_excerpt === 'string' &&
    evidence.original_excerpt.length > 0 &&
    evidence.original_excerpt !== evidence.excerpt;

  return (
    <div className="no-print fixed inset-0 z-[70] flex justify-end" role="presentation">
      <div
        className="absolute inset-0 bg-[#17251f]/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="evidence-drawer-title"
        data-testid="evidence-drawer"
        className="relative flex h-full w-full max-w-xl flex-col overflow-hidden bg-white shadow-[-24px_0_60px_-24px_rgba(23, 37, 31,0.45)]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#e2dccd] bg-[#faf6ec] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1f5c4b]">
              Evidence detail
            </p>
            <h2
              id="evidence-drawer-title"
              className="mt-1 text-lg font-semibold tracking-[-0.02em] text-[#17251f]"
            >
              Original excerpt and provenance
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {usage && <Badge variant="blue">{usage}</Badge>}
              <Badge variant={accessVariant(evidence.access_level)}>
                {accessLabel(evidence.access_level)}
              </Badge>
              <Badge variant="neutral">{sectionLabel(evidence.section)}</Badge>
              {excerptQuality.isFragment && <Badge variant="amber">Needs verification</Badge>}
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close evidence detail"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d5cdbb] bg-white text-[#46534c] transition-colors hover:border-[#a9c5b7] hover:text-[#17251f]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {excerptQuality.isFragment && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900">
              <p className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <span className="font-semibold">Needs verification.</span> {excerptQuality.notice}{' '}
                  The excerpt is preserved exactly as stored and is not expanded into a complete
                  claim.
                </span>
              </p>
            </div>
          )}

          <section aria-labelledby="drawer-excerpt-heading">
            <h3
              id="drawer-excerpt-heading"
              className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]"
            >
              Exact stored excerpt
            </h3>
            <blockquote className="relative mt-2 rounded-xl border border-[#e2dccd] border-l-[3px] border-l-[#2a6f58] bg-[#faf6ec] py-3 pl-9 pr-4 text-sm leading-relaxed text-[#1f2b25]">
              <Quote className="absolute left-3 top-3.5 h-4 w-4 text-[#2a6f58]" aria-hidden="true" />
              <span className="whitespace-pre-wrap break-words">&ldquo;{evidence.excerpt}&rdquo;</span>
              {evidence.truncated && (
                <span className="mt-1 block text-xs italic text-[#4f5c54]">
                  This excerpt was shortened during extraction; the stored wording above is
                  unchanged.
                </span>
              )}
            </blockquote>

            {hasDistinctOriginal && (
              <details className="mt-2 rounded-lg border border-[#e2dccd] bg-white px-3.5 py-2.5">
                <summary className="cursor-pointer text-xs font-semibold text-[#36443d]">
                  Show original wording before normalisation
                </summary>
                <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#46534c]">
                  &ldquo;{evidence.original_excerpt}&rdquo;
                </p>
              </details>
            )}
          </section>

          <section aria-labelledby="drawer-paper-heading">
            <h3
              id="drawer-paper-heading"
              className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]"
            >
              Source paper
            </h3>
            <div className="mt-2 rounded-xl border border-[#e2dccd] bg-white p-4">
              <div className="flex items-start gap-2.5">
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#2a6f58]" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug text-[#17251f]">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#4f5c54]">
                    {authors}
                    {year != null ? ` · ${year}` : ''}
                    {paper?.journal ? ` · ${paper.journal}` : ''}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                {doiLink ? (
                  <LinkedSource href={doiLink}>DOI: {evidence.doi || paper?.doi}</LinkedSource>
                ) : (
                  <span className="text-[#4f5c54]">DOI not recorded</span>
                )}
                <LinkedSource href={sourceLink}>Original paper link</LinkedSource>
                <LinkedSource href={pdfLink}>
                  <FileText className="h-3 w-3" aria-hidden="true" />
                  PDF
                </LinkedSource>
                {!doiLink && !sourceLink && !pdfLink && (
                  <span className="text-[#4f5c54]">No external link was recorded for this paper.</span>
                )}
              </div>
            </div>
          </section>

          <section aria-labelledby="drawer-provenance-heading">
            <h3
              id="drawer-provenance-heading"
              className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]"
            >
              Provenance
            </h3>
            <dl className="mt-2 grid grid-cols-1 gap-x-5 gap-y-2.5 rounded-xl border border-[#e2dccd] bg-[#faf6ec] p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-[#36443d]">Evidence type</dt>
                <dd className="mt-0.5 leading-relaxed text-[#46534c]">
                  {sectionLabel(evidence.section)} — author-reported statement
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Access level</dt>
                <dd className="mt-0.5 leading-relaxed text-[#46534c]">
                  {accessLabel(evidence.access_level)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Source provider</dt>
                <dd className="mt-0.5 break-words leading-relaxed text-[#46534c]">
                  {providerLabel}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Page number</dt>
                <dd className="mt-0.5 leading-relaxed text-[#46534c]">
                  {evidence.page_number != null
                    ? `Page ${evidence.page_number} (verified by exact PDF page text match)`
                    : 'Not recorded — page numbers are never inferred'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Extraction method</dt>
                <dd className="mt-0.5 break-words leading-relaxed text-[#46534c]">
                  {evidence.extraction_method
                    ? evidence.extraction_method.replace(/_/g, ' ')
                    : 'Not recorded'}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Extracted at</dt>
                <dd className="mt-0.5 leading-relaxed text-[#46534c]">
                  {formatProvenanceTime(evidence.extracted_at)}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-[#36443d]">Paper record</dt>
                <dd className="mt-0.5 break-all leading-relaxed text-[#46534c]">
                  {evidence.paper_id || 'Not recorded'}
                </dd>
              </div>
              {usage && (
                <div>
                  <dt className="font-semibold text-[#36443d]">Shown in this report as</dt>
                  <dd className="mt-0.5 leading-relaxed text-[#46534c]">{usage}</dd>
                </div>
              )}
            </dl>
          </section>

          <p className="rounded-xl border border-[#e2dccd] bg-white px-4 py-3 text-[11px] leading-relaxed text-[#4f5c54]">
            Excerpts are stored with their source record, access level and extraction method.
            Missing page numbers are never guessed, and excerpts are not rewritten or completed.
          </p>
        </div>
      </aside>
    </div>
  );
}
