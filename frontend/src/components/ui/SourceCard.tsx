import { ExternalLink, FileText, ShieldAlert, Link as LuLink } from 'lucide-react';
import { Button } from './Button';
import { Badge, type BadgeProps } from './Badge';

export interface SourceCardProps {
  id: string;
  title: string;
  authors: string[];
  publication_date?: string | null;
  doi?: string | null;
  original_url?: string | null;
  source_type: string;
  verification_status: 'verified' | 'partial' | 'unverified';
  license?: string | null;
  metadata: Record<string, unknown>;
  evidence: Array<{
    id: string;
    source_id: string;
    excerpt: string;
    page_number?: string | null;
    section?: string | null;
    relevance: number;
    supported_claim_ids: string[];
  }>;
  claims: Array<{
    id: string;
    claim_text: string;
    evidence_ids: string[];
    confidence: number;
    claim_type: string;
  }>;
  onOpenSource?: (url: string) => void;
  onCopyCitation?: (citation: string) => void;
}

const VERIFICATION_BADGE: Record<'verified' | 'partial' | 'unverified', { label: string; variant: BadgeProps['variant'] }> = {
  verified: { label: 'DOI and link validated', variant: 'green' },
  partial: { label: 'Partial metadata', variant: 'amber' },
  unverified: { label: 'Unverified metadata', variant: 'neutral' },
};

const TYPE_LABEL: Record<string, string> = {
  academic_paper: 'Academic Paper',
  government: 'Government',
  university: 'University',
  dataset: 'Dataset',
  report: 'Report',
  web: 'Web',
  other: 'Other',
};

export function SourceCard({
  title,
  authors,
  publication_date,
  doi,
  original_url,
  source_type,
  verification_status,
  metadata,
  evidence,
  claims,
  onOpenSource,
  onCopyCitation,
}: SourceCardProps) {
  const verification = VERIFICATION_BADGE[verification_status];
  const hasUrl = Boolean(original_url);

  const citation = [
    authors.length > 0 ? authors.join(', ') : 'Unknown author',
    `( ${publication_date || 'n.d.'} )`,
    title || 'Untitled',
    doi ? `https://doi.org/${doi}` : original_url || '',
  ].join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2">
          <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-white leading-tight">
              {title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {TYPE_LABEL[source_type] || source_type}
              {publication_date && ` · ${publication_date}`}
            </p>
          </div>
        </div>
        <Badge variant={verification.variant} className="text-xs" title="Verification reflects metadata validation only, not full-text checking">
          {verification.label}
        </Badge>
      </div>

      <div className="mb-3 text-sm text-slate-600 dark:text-slate-300 space-y-1">
        {authors.length > 0 && (
          <p className="text-xs font-medium text-slate-900 dark:text-slate-200">
            Authors: {authors.join(', ')}
          </p>
        )}
        {doi && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            DOI: <span className="font-medium text-slate-900 dark:text-slate-200">{doi}</span>
          </p>
        )}
        {original_url && hasUrl && (
          <p className="text-xs text-slate-600 dark:text-slate-400 truncate max-w-[200px]">
            Source:{" "}
            <a
              href={original_url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-700 hover:underline dark:text-blue-400"
              onClick={(e) => {
                e.preventDefault();
                onOpenSource?.(original_url!);
              }}
            >
              {original_url}
            </a>
          </p>
        )}
        {metadata?.journal != null && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Publication: {String(metadata.journal)}
          </p>
        )}
        {metadata?.citation_count != null && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Citations: {String(metadata.citation_count)}
          </p>
        )}
      </div>

      {evidence.length > 0 && (
        <div className="mb-4 border-t border-slate-100 pt-3 dark:border-slate-800/50">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            Supporting Evidence
          </p>
          {evidence.map((e) => (
            <div
              key={e.id}
              className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-800/40 mb-2"
            >
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                “{e.excerpt}”
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                {e.section && (
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                    {e.section}
                  </span>
                )}
                {e.page_number && (
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">
                    p. {e.page_number}
                  </span>
                )}
                <span className="text-[10px] font-medium text-slate-400">
                  relevance: {(Math.round(e.relevance * 100))}%
                </span>
                {e.supported_claim_ids?.length > 0 && (
                  <span className="text-[10px] font-medium text-slate-400">
                    supports {e.supported_claim_ids.length} claim{e.supported_claim_ids.length === 1 ? '' : 's'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {claims.length > 0 && (
        <div className="mb-4 border-t border-slate-100 pt-3 dark:border-slate-800/50">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wider">
            Mapped Claims
          </p>
          <ul className="space-y-1.5">
            {claims.map((claim) => (
              <li key={claim.id} className="text-xs text-slate-700 dark:text-slate-300">
                <span className="font-medium">{claim.claim_type}</span> ({Math.round(claim.confidence * 100)}%):{' '}
                {claim.claim_text}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/50">
        {hasUrl && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenSource?.(original_url!)}
            icon={<ExternalLink className="h-3.5 w-3.5" />}
          >
            Open Source
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onCopyCitation?.(citation)}
          icon={<LuLink className="h-3.5 w-3.5" />}
        >
          Copy Citation
        </Button>
      </div>
    </div>
  );
}

export interface SourcesSectionProps {
  title?: string;
  sources: SourceCardProps[];
  insufficient?: boolean;
  insufficientMessage?: string;
  conflictingSourceIds?: string[];
  onOpenSource?: (url: string) => void;
  onCopyCitation?: (citation: string) => void;
}

export function SourcesSection({
  title = 'Sources & References',
  sources,
  insufficient = false,
  insufficientMessage,
  conflictingSourceIds = [],
  onOpenSource,
  onCopyCitation,
}: SourcesSectionProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
        {insufficient && (
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <ShieldAlert className="h-3 w-3" />
            Insufficient evidence
          </span>
        )}
      </div>

      {insufficient && insufficientMessage && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {insufficientMessage}
        </div>
      )}

      {conflictingSourceIds.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span className="ml-1.5">
            Conflicting evidence detected across sources: {conflictingSourceIds.join(', ')}.
            Review original sources before drawing conclusions.
          </span>
        </div>
      )}

      {sources.length === 0 && !insufficient ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 italic">
          No sources available.
        </p>
      ) : (
        <div className="space-y-3">
          {sources.map((src) => (
            <SourceCard
              key={src.id}
              {...src}
              onOpenSource={onOpenSource}
              onCopyCitation={onCopyCitation}
            />
          ))}
        </div>
      )}
    </div>
  );
}
