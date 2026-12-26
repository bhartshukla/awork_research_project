import { Badge } from '../../components/ui/Badge';
import type { GapPaperRecord } from '../../types';
import { SourceLink } from './SourceLink';
import { formatAuthors, doiUrl, safeExternalUrl } from './format';
import { analysisLevelLabel, fullTextStatusLabel, providerName } from './providerMeta';
import { asArray, numeric } from './reportModel';

function accessVariant(level: string): 'green' | 'blue' | 'neutral' {
  if (level === 'full_text') return 'green';
  if (level === 'abstract') return 'blue';
  return 'neutral';
}

export function PaperRecordCard({ paper }: { paper: GapPaperRecord }) {
  const doiLink = doiUrl(paper.doi);
  const sourceLink = safeExternalUrl(paper.url);
  const pdfLink = safeExternalUrl(paper.pdf_url);
  const providers = asArray(paper.providers);
  const topics = asArray(paper.topics);
  const evidenceCount = numeric(paper.evidence_count) ?? 0;

  return (
    <article
      data-testid="paper-record"
      className="rounded-2xl border border-[#e2dccd] bg-white p-4 shadow-[0_12px_30px_-28px_rgba(23, 37, 31,0.45)] sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={accessVariant(paper.analysis_level)}>
          {analysisLevelLabel(paper.analysis_level || 'metadata')}
        </Badge>
        {paper.is_open_access && <Badge variant="green">Open access</Badge>}
        {paper.full_text_status && paper.full_text_status !== 'retrieved' && (
          <Badge variant="neutral">Full text: {fullTextStatusLabel(paper.full_text_status)}</Badge>
        )}
        {paper.publication_year != null && (
          <span className="text-xs font-medium text-[#4f5c54]">{paper.publication_year}</span>
        )}
      </div>

      <h3 className="mt-2.5 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#17251f]">
        {paper.title || 'Untitled work'}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-[#4f5c54]">
        {formatAuthors(asArray(paper.authors))}
        {paper.journal ? ` · ${paper.journal}` : ''}
      </p>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <SourceLink href={doiLink}>DOI: {paper.doi}</SourceLink>
        <SourceLink href={sourceLink}>Source record</SourceLink>
        <SourceLink href={pdfLink}>PDF</SourceLink>
        {!doiLink && !sourceLink && !pdfLink && (
          <span className="text-[#4f5c54]">No external link recorded</span>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4f5c54]">
        <span>
          Providers:{' '}
          <span className="font-medium text-[#36443d]">
            {providers.length > 0 ? providers.map(providerName).join(', ') : 'unknown'}
          </span>
        </span>
        {paper.citation_count != null && (
          <span>
            Citations: <span className="font-medium text-[#36443d]">{paper.citation_count}</span>
          </span>
        )}
        <span>
          Paper ID: <span className="break-all font-medium text-[#36443d]">{paper.id}</span>
        </span>
        {evidenceCount > 0 && (
          <span className="font-medium text-[#164637]">
            {evidenceCount} evidence excerpt{evidenceCount === 1 ? '' : 's'} attached
          </span>
        )}
      </div>
      {topics.length > 0 && (
        <p className="mt-1.5 text-xs text-[#4f5c54]">Topics: {topics.join(', ')}</p>
      )}

      {paper.abstract && paper.abstract_available && (
        <details className="mt-3 rounded-xl border border-[#e2dccd] bg-[#faf6ec] px-3.5 py-2.5">
          <summary className="cursor-pointer text-xs font-semibold text-[#36443d]">
            Show retrieved abstract
          </summary>
          <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#46534c]">
            {paper.abstract}
          </p>
        </details>
      )}
    </article>
  );
}
