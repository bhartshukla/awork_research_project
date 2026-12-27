import { AlertTriangle, Eye, ShieldAlert } from 'lucide-react';
import type {
  GapContradictoryEvidence,
  GapEvidenceExcerpt,
  GapFinding,
} from '../../../types';
import { gapStatusLabel, gapTone } from '../workspaceHelpers';
import { Badge } from './WorkspaceUi';

export function GapCard({
  gap,
  onInspect,
  onSaveNote,
  onSaveQuestion,
  onOpenEvidence,
  footer,
  selected = false,
}: {
  gap: GapFinding;
  onInspect?: (gap: GapFinding) => void;
  onOpenEvidence?: (excerpt: GapEvidenceExcerpt) => void;
  onSaveNote?: (gap: GapFinding) => void;
  onSaveQuestion?: (gap: GapFinding) => void;
  footer?: React.ReactNode;
  selected?: boolean;
}) {
  const tone = gapTone(gap);
  const evidence = gap.evidence ?? [];
  const contradicting: GapContradictoryEvidence[] = gap.contradictory_evidence ?? [];
  const supportingPapers = gap.supporting_papers ?? [];
  const coverage = gap.evidence_coverage;

  return (
    <article className={`ws-card p-4 ${selected ? 'ring-2 ring-[var(--ws-accent)]' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={tone}>{gapStatusLabel(gap)}</Badge>
          {gap.gap_type_label && <Badge tone="slate">{gap.gap_type_label}</Badge>}
          {gap.ai_assisted && <Badge tone="purple">{gap.ai_label || 'AI suggestion - not evidence'}</Badge>}
        </div>
        <span className="text-[11px] text-[var(--ws-muted)]">
          {gap.support_count} supporting excerpt{gap.support_count === 1 ? '' : 's'} ·{' '}
          {supportingPapers.length} paper{supportingPapers.length === 1 ? '' : 's'}
        </span>
      </div>

      <h3 className="mt-2.5 text-[14.5px] font-bold leading-snug text-[var(--ws-ink)]">
        {gap.title}
      </h3>
      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ws-ink-soft)]">{gap.description}</p>

      {gap.gap_class_note && (
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--ws-muted)]">
          {gap.gap_class_note}
        </p>
      )}

      <div className="mt-3 rounded-[10px] border border-[var(--ws-line)] bg-[var(--ws-panel-soft)] p-3">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[var(--ws-ink-soft)]">
          <span>Evidence basis</span>
          {coverage && (
            <span className="font-normal text-[var(--ws-muted)]">
              {coverage.supporting_papers_count}/{coverage.corpus_size} retrieved papers ·{' '}
              {coverage.full_text_excerpts} full-text · {coverage.abstract_excerpts} abstract
            </span>
          )}
        </div>
        {evidence.length === 0 ? (
          <p className="mt-1.5 text-xs text-[var(--ws-muted)]">
            No supporting excerpt is attached to this record.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {evidence.slice(0, 2).map((excerpt) => (
              <li key={excerpt.id} className="rounded-lg border border-[var(--ws-line)] bg-white p-2.5">
                <blockquote className="text-[11.5px] leading-relaxed text-[var(--ws-ink-soft)]">
                  “{excerpt.excerpt}”
                  {excerpt.truncated && (
                    <span className="ml-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--ws-amber)]">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      Needs verification — excerpt truncated
                    </span>
                  )}
                </blockquote>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-[var(--ws-muted)]">
                  <span className="font-semibold text-[var(--ws-ink-soft)]">
                    {excerpt.paper_title}
                  </span>
                  <span>{excerpt.year ?? 'Year not reported'}</span>
                  <Badge tone={excerpt.access_level === 'full_text' ? 'green' : excerpt.access_level === 'abstract' ? 'amber' : 'slate'}>
                    {excerpt.access_level.replace('_', ' ')}
                  </Badge>
                  <span>{excerpt.section}</span>
                  {onOpenEvidence && (
                    <button
                      type="button"
                      className="ws-link inline-flex items-center gap-1"
                      onClick={() => onOpenEvidence(excerpt)}
                    >
                      <Eye className="h-3 w-3" aria-hidden="true" /> Inspect source
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {contradicting.length > 0 && (
        <div className="mt-2.5 rounded-[10px] border border-[#e8c3be] bg-[var(--ws-red-soft)] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#7f281f]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Contrary evidence in the retrieved corpus ({contradicting.length})
          </div>
          <ul className="mt-1.5 space-y-1.5">
            {contradicting.slice(0, 2).map((item, index) => (
              <li key={`${item.evidence.id}-${index}`} className="text-[11.5px] leading-relaxed text-[#7f281f]">
                “{item.evidence.excerpt}” — {item.evidence.paper_title} ({item.evidence.year ?? 'year not reported'})
                <span className="block text-[10.5px] opacity-80">{item.note || item.reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-2.5 text-[10.5px] leading-relaxed text-[var(--ws-muted)]">{gap.disclaimer}</p>

      {(onInspect || onSaveNote || onSaveQuestion || footer) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--ws-line)] pt-3">
          {onInspect && (
            <button type="button" className="ws-btn ws-btn-outline ws-btn-sm" onClick={() => onInspect(gap)}>
              View all evidence
            </button>
          )}
          {onSaveNote && (
            <button type="button" className="ws-btn ws-btn-outline ws-btn-sm" onClick={() => onSaveNote(gap)}>
              Save as note
            </button>
          )}
          {onSaveQuestion && (
            <button type="button" className="ws-btn ws-btn-primary ws-btn-sm" onClick={() => onSaveQuestion(gap)}>
              Suggest a question
            </button>
          )}
          {footer}
        </div>
      )}
    </article>
  );
}
