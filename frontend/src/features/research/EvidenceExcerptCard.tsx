import { ExternalLink, Quote } from 'lucide-react';
import type { GapEvidenceExcerpt } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { accessLabel, doiUrl, formatProvenanceTime, safeExternalUrl, sectionLabel } from './format';

function accessVariant(level: string): 'green' | 'blue' | 'neutral' {
  if (level === 'full_text') return 'green';
  if (level === 'abstract') return 'blue';
  return 'neutral';
}

export interface EvidenceDrawerTarget {
  evidence: GapEvidenceExcerpt;
  usage?: string;
}

export function EvidenceExcerptCard({
  evidence,
  usage,
  onOpenEvidence,
}: {
  evidence: GapEvidenceExcerpt;
  usage?: string;
  onOpenEvidence?: (target: EvidenceDrawerTarget) => void;
}) {
  const doiLink = doiUrl(evidence.doi);
  const canonicalLink = safeExternalUrl(evidence.canonical_url);

  return (
    <article
      className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] p-3.5"
      data-testid="evidence-excerpt"
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <Badge variant={accessVariant(evidence.access_level)}>
          {accessLabel(evidence.access_level)}
        </Badge>
        <Badge variant="neutral">{sectionLabel(evidence.section)}</Badge>
        <span className="text-xs font-medium text-[#475467]">
          {evidence.paper_title}
          {evidence.year ? ` (${evidence.year})` : ''}
        </span>
      </div>

      <blockquote className="relative rounded-md border-l-2 border-[#3867F5] bg-white py-2 pl-8 pr-3 text-sm leading-relaxed text-[#334155]">
        <Quote
          className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#3867F5]"
          aria-hidden="true"
        />
        <span className="whitespace-pre-wrap break-words">&ldquo;{evidence.excerpt}&rdquo;</span>
        {evidence.truncated && (
          <span className="ml-1 text-xs italic text-[#566277]">(excerpt truncated)</span>
        )}
      </blockquote>

      <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1 text-xs text-[#566277] sm:grid-cols-2">
        <div className="flex gap-1">
          <dt className="font-medium text-[#334155]">Provider:</dt>
          <dd>
            {evidence.provider}
            {evidence.providers.length > 1 ? ` (+${evidence.providers.length - 1} merged)` : ''}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-[#334155]">Extraction method:</dt>
          <dd className="break-words">{evidence.extraction_method.replace(/_/g, ' ')}</dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-[#334155]">Page number:</dt>
          <dd>
            {evidence.page_number != null
              ? `Page ${evidence.page_number} (exact PDF page text match)`
              : 'Not available (not inferred)'}
          </dd>
        </div>
        <div className="flex gap-1">
          <dt className="font-medium text-[#334155]">Extracted at:</dt>
          <dd>{formatProvenanceTime(evidence.extracted_at)}</dd>
        </div>
        <div className="flex flex-wrap gap-1">
          <dt className="font-medium text-[#334155]">Identifiers:</dt>
          <dd className="flex flex-wrap items-center gap-2">
            {doiLink && (
              <a
                href={doiLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#2F5AD9] hover:underline"
              >
                DOI: {evidence.doi}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {canonicalLink && (
              <a
                href={canonicalLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-medium text-[#2F5AD9] hover:underline"
              >
                Canonical source
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
            {!doiLink && !canonicalLink && <span>None available</span>}
          </dd>
        </div>
        <div className="flex gap-1 sm:col-span-2">
          <dt className="font-medium text-[#334155]">Paper record:</dt>
          <dd className="break-all">{evidence.paper_id}</dd>
        </div>
      </dl>

      {usage && <p className="mt-2 text-[10px] leading-snug text-[#5b6a62]">{usage}</p>}

      {onOpenEvidence && (
        <button
          type="button"
          onClick={() => onOpenEvidence({ evidence, usage })}
          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#1f5c4b] hover:underline"
        >
          Open evidence detail
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </article>
  );
}
