import { ExternalLink, Quote } from 'lucide-react';
import type { GapEvidenceExcerpt } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { accessLabel, formatProvenanceTime, sectionLabel } from './format';

function accessVariant(level: string): 'green' | 'blue' | 'neutral' {
  if (level === 'full_text') return 'green';
  if (level === 'abstract') return 'blue';
  return 'neutral';
}

export function EvidenceExcerptCard({ evidence }: { evidence: GapEvidenceExcerpt }) {
  const doiUrl = evidence.doi
    ? evidence.doi.startsWith('http')
      ? evidence.doi
      : `https://doi.org/${evidence.doi}`
    : null;

  return (
    <article
      className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
      data-testid="evidence-excerpt"
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <Badge variant={accessVariant(evidence.access_level)}>
          {accessLabel(evidence.access_level)}
        </Badge>
        <Badge variant="neutral">{sectionLabel(evidence.section)}</Badge>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {evidence.paper_title}
          {evidence.year ? ` (${evidence.year})` : ''}
        </span>
      </div>

      <blockquote className="relative rounded-md border-l-2 border-blue-600 bg-white py-2 pl-8 pr-3 text-sm leading-relaxed text-slate-700 dark:border-blue-400 dark:bg-slate-900 dark:text-slate-200">
        <Quote className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
        <span className="whitespace-pre-wrap break-words">“{evidence.excerpt}”</span>
        {evidence.truncated && (
          <span className="ml-1 text-xs italic text-slate-500 dark:text-slate-400">
            (excerpt truncated)
          </span>
        )}
      </blockquote>

      <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
        <div className="flex gap-1">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Provider:</dt>
          <dd>
            {evidence.provider}
            {evidence.providers.length > 1 ? ` (+${evidence.providers.length - 1} merged)` : ''}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Extraction method:</dt>
          <dd className="break-words">{evidence.extraction_method.replace(/_/g, ' ')}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Page number:</dt>
          <dd>
            {evidence.page_number != null
              ? `Page ${evidence.page_number} (exact PDF page text match)`
              : 'Not available (not inferred)'}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Extracted at:</dt>
          <dd>{formatProvenanceTime(evidence.extracted_at)}</dd>
        </div>
        <div className="flex flex-wrap gap-1">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Identifiers:</dt>
          <dd className="flex flex-wrap items-center gap-2">
            {doiUrl && (
              <a
                href={doiUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 hover:underline dark:text-blue-400"
              >
                DOI: {evidence.doi}
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {evidence.canonical_url && (
              <a
                href={evidence.canonical_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 hover:underline dark:text-blue-400"
              >
                Canonical source
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {!doiUrl && !evidence.canonical_url && <span>None available</span>}
          </dd>
        </div>
        <div className="flex gap-1 sm:col-span-2">
          <dt className="font-medium text-slate-600 dark:text-slate-300">Paper record:</dt>
          <dd className="break-all">{evidence.paper_id}</dd>
        </div>
      </dl>
    </article>
  );
}

export function EvidenceInspectorModal({
  open,
  title,
  items,
  onClose,
}: {
  open: boolean;
  title: string;
  items: GapEvidenceExcerpt[];
  onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-2xl">
      <div className="space-y-3">
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Excerpts are verbatim evidence from the retrieved corpus. Coverage reflects only the
          retrieved papers, not the global literature. Page numbers are not inferred; a page is
          shown only when the excerpt matched that PDF page's extracted text exactly.
        </p>
        {items.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No supporting excerpts are available for this item.
          </p>
        ) : (
          items.map((item) => <EvidenceExcerptCard key={item.id} evidence={item} />)
        )}
      </div>
    </Modal>
  );
}
