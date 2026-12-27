import { useState } from 'react';
import { ChevronDown, ExternalLink, FileText, ShieldAlert } from 'lucide-react';
import type { GapFinding, GapPaperRecord } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { EvidenceExcerptCard } from './EvidenceExcerptCard';
import { doiUrl, safeExternalUrl } from './format';
import { providerName } from './providerMeta';

function gapClassVariant(gapClass?: string): 'green' | 'blue' | 'amber' | 'neutral' {
  if (gapClass === 'explicit') return 'green';
  if (gapClass === 'inferred') return 'blue';
  if (gapClass === 'unverified_candidate') return 'amber';
  return 'neutral';
}

function gapClassLabel(finding: GapFinding): string {
  if (finding.gap_class_label) return finding.gap_class_label;
  if (finding.gap_class === 'explicit') return 'Explicit gap';
  if (finding.gap_class === 'inferred') return 'Inferred gap';
  if (finding.gap_class === 'unverified_candidate') return 'Unverified candidate';
  return 'Gap class not recorded';
}

export function GapFindingCard({
  finding,
  index,
  papersById,
}: {
  finding: GapFinding;
  index: number;
  papersById: Record<string, GapPaperRecord>;
}) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `gap-details-${finding.id || index}`;
  const coverage = finding.evidence_coverage;
  const supportingPapers = finding.supporting_papers || [];
  const contradictions = finding.contradictory_evidence || [];

  return (
    <article
      data-testid="gap-finding"
      className="overflow-hidden rounded-xl border border-[#C7D2FE] bg-white shadow-[0_20px_44px_-34px_rgba(47,90,217,0.55)]"
    >
      <div className="border-b border-[#E5EAF2] bg-gradient-to-r from-[#F4F7FF] to-white px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#B9C8F5] bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#1F3F9E]">
            <ShieldAlert className="h-3 w-3" aria-hidden="true" />
            {finding.label}
          </span>
          <Badge variant={gapClassVariant(finding.gap_class)} title={finding.gap_class_note}>
            {gapClassLabel(finding)}
          </Badge>
          {finding.ai_assisted && (
            <Badge variant="neutral">{finding.ai_label || 'AI suggestion - not evidence'}</Badge>
          )}
          {finding.gap_type_label && <Badge variant="neutral">{finding.gap_type_label}</Badge>}
        </div>

        <h3 className="mt-2.5 text-[17px] font-semibold leading-snug text-[#101B35]">
          {index + 1}. {finding.title}
        </h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#566277]">
          <span>
            Evidence strength: <span className="font-medium text-[#334155]">{finding.evidence_strength}</span>
          </span>
          <span>
            Supporting papers: <span className="font-medium text-[#334155]">{finding.support_count}</span>
          </span>
          <span>
            Excerpts: <span className="font-medium text-[#334155]">{finding.evidence.length}</span>
          </span>
          {coverage && (
            <span>
              Coverage: <span className="font-medium text-[#334155]">{coverage.coverage_label}</span> (
              {coverage.supporting_papers_count}/{coverage.corpus_size} retrieved papers)
            </span>
          )}
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((prev) => !prev)}
          className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#CBD6E6] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F3F9E] transition-colors hover:border-[#9DB2F2] hover:bg-[#F6F8FC]"
        >
          {expanded ? 'Hide evidence and details' : 'Inspect evidence and details'}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Kept in the DOM when collapsed so print / save-as-PDF includes the evidence trail. */}
      <div id={detailsId} className={`${expanded ? 'block' : 'hidden print:block'} space-y-5 px-5 py-5 sm:px-6`}>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Why this is a potential gap
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-[#334155]">{finding.description}</p>
          </div>

          {finding.gap_class_note && (
            <p className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5 text-xs leading-relaxed text-[#566277]">
              <span className="font-semibold text-[#334155]">Classification basis:</span>{' '}
              {finding.gap_class_note}
            </p>
          )}

          {coverage && (
            <div className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5 text-xs leading-relaxed text-[#566277]">
              <p>
                <span className="font-semibold text-[#334155]">Evidence coverage in the retrieved corpus:</span>{' '}
                {coverage.supporting_papers_count} of {coverage.corpus_size} retrieved paper(s) support
                this candidate ({coverage.supporting_excerpts_count} excerpt(s): {coverage.full_text_excerpts}{' '}
                full-text, {coverage.abstract_excerpts} abstract-level, {coverage.metadata_excerpts}{' '}
                metadata-level); contradictory evidence mapped: {coverage.contradictory_evidence_count}.
              </p>
              {finding.confidence_explanation && (
                <p className="mt-1.5">
                  <span className="font-semibold text-[#334155]">
                    Confidence explanation (not proof):
                  </span>{' '}
                  {finding.confidence_explanation}
                </p>
              )}
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Supporting evidence ({finding.evidence.length})
            </h4>
            {finding.evidence.length === 0 ? (
              <p className="mt-1.5 text-sm text-[#566277]">
                No supporting excerpt is attached. This candidate is unsupported and must not be
                treated as a finding.
              </p>
            ) : (
              <div className="mt-2 space-y-3">
                {finding.evidence.map((evidence) => (
                  <EvidenceExcerptCard key={evidence.id} evidence={evidence} />
                ))}
              </div>
            )}
          </div>

          {supportingPapers.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
                Supporting papers ({supportingPapers.length})
              </h4>
              <ul className="mt-2 space-y-2">
                {supportingPapers.map((paper) => {
                  const record = papersById[paper.paper_id];
                  const link = safeExternalUrl(paper.canonical_url) || doiUrl(paper.doi);
                  const pdfLink = safeExternalUrl(record?.pdf_url);
                  return (
                    <li
                      key={paper.paper_id}
                      className="rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5 text-xs text-[#566277]"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-[#172033]">{paper.paper_title}</span>
                        {paper.year && <span>({paper.year})</span>}
                        {link && (
                          <a
                            href={link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#2F5AD9] hover:underline"
                          >
                            Source <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                        {record?.pdf_url && pdfLink && (
                          <a
                            href={pdfLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#2F5AD9] hover:underline"
                          >
                            <FileText className="h-3 w-3" aria-hidden="true" /> PDF
                          </a>
                        )}
                      </div>
                      <p className="mt-1">
                        Paper ID: {paper.paper_id} · DOI: {paper.doi || 'not available'} · Providers:{' '}
                        {paper.providers.length > 0
                          ? paper.providers.map(providerName).join(', ')
                          : 'unknown'}{' '}
                        · Access: {paper.access_levels.join(', ') || 'unknown'}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#566277]">
              Contradictory or complicating evidence mapped ({contradictions.length})
            </h4>
            {contradictions.length === 0 ? (
              <p className="mt-1.5 text-xs leading-relaxed text-[#566277]">
                None mapped in the retrieved corpus. This is not evidence of consensus beyond the
                retrieved corpus.
              </p>
            ) : (
              <div className="mt-2 space-y-3">
                {contradictions.map((item, contradictionIndex) => (
                  <div
                    key={`${item.evidence.id}-${contradictionIndex}`}
                    className="rounded-lg border border-amber-200 bg-amber-50/60 p-3"
                    data-testid="contradictory-evidence"
                  >
                    <p className="text-xs font-semibold text-amber-900">
                      Contrast cue: {item.reason.replace(/_/g, ' ')}
                      {item.matched_terms.length > 0
                        ? ` (terms: ${item.matched_terms.join(', ')})`
                        : ''}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#566277]">{item.note}</p>
                    <div className="mt-2">
                      <EvidenceExcerptCard evidence={item.evidence} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <p className="text-xs italic leading-relaxed text-[#566277]">{finding.disclaimer}</p>
      </div>
    </article>
  );
}
