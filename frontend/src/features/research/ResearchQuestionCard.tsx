import { CircleHelp, Compass, Lightbulb } from 'lucide-react';
import type { GapFinding, GapQuestion } from '../../types';
import { Badge } from '../../components/ui/Badge';
import type { EvidenceDrawerTarget } from './EvidenceExcerptCard';
import { EvidenceExcerptCard } from './EvidenceExcerptCard';
import {
  asArray,
  assessGapQuality,
  assessQuestionQuality,
  gapDisplayTitle,
} from './reportModel';

export function ResearchQuestionCard({
  question,
  gap,
  linkedGapAnchorId,
  onOpenEvidence,
}: {
  question: GapQuestion;
  gap?: GapFinding;
  linkedGapAnchorId?: string;
  onOpenEvidence: (target: EvidenceDrawerTarget) => void;
}) {
  const gapsById: Record<string, GapFinding | undefined> = gap?.id ? { [gap.id]: gap } : {};
  const quality = assessQuestionQuality(question, gapsById);
  const evidence = asArray(question.evidence);

  if (quality.status === 'insufficient') {
    return (
      <article
        data-testid="research-question"
        className="rounded-2xl border border-dashed border-[#c6bca6] bg-[#faf6ec] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="amber">
            <CircleHelp className="mr-1 h-3 w-3" aria-hidden="true" />
            More evidence needed
          </Badge>
          <Badge variant="neutral">No specific question suggested</Badge>
          {question.ai_assisted && (
            <Badge variant="neutral">AI suggestion - not evidence</Badge>
          )}
        </div>
        <h3 className="mt-2.5 text-[15px] font-semibold leading-snug text-[#17251f]">
          More evidence is needed before suggesting a specific research question
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#46534c]">{quality.reason}</p>
        {quality.linkedGap && (
          <p className="mt-2 text-xs text-[#4f5c54]">
            Linked potential gap:{' '}
            {linkedGapAnchorId ? (
              <a
                href={`#${linkedGapAnchorId}`}
                className="font-semibold text-[#1f5c4b] hover:underline"
              >
                {gapDisplayTitle(quality.linkedGap, assessGapQuality(quality.linkedGap))}
              </a>
            ) : (
              gapDisplayTitle(quality.linkedGap, assessGapQuality(quality.linkedGap))
            )}
          </p>
        )}
        {evidence.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
              Excerpt reviewed (not sufficient on its own)
            </p>
            <div className="mt-2 space-y-2.5">
              {evidence.map((item, index) => (
                <EvidenceExcerptCard
                  key={`${item.id}-${index}`}
                  evidence={item}
                  usage="Excerpt linked to an unsupported question suggestion"
                  onOpenEvidence={onOpenEvidence}
                />
              ))}
            </div>
          </div>
        )}
      </article>
    );
  }

  const linkedGap = quality.linkedGap;
  const displayLinkedGap = linkedGap
    ? gapDisplayTitle(linkedGap, assessGapQuality(linkedGap))
    : '';

  return (
    <article
      data-testid="research-question"
      className="rounded-2xl border border-[#d5cdbb] bg-white p-4 shadow-[0_14px_36px_-32px_rgba(23, 37, 31,0.45)] sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="blue">
          <Lightbulb className="mr-1 h-3 w-3" aria-hidden="true" />
          {question.label || 'Suggested research question'}
        </Badge>
        <Badge variant="neutral">Suggestion, not an established finding</Badge>
        {question.ai_assisted && (
          <Badge variant="neutral">AI suggestion - not evidence</Badge>
        )}
      </div>

      <h3 className="mt-2.5 text-base font-semibold leading-snug text-[#17251f]">
        {question.question}
      </h3>

      {question.rationale && (
        <p className="mt-1.5 text-sm leading-relaxed text-[#46534c]">{question.rationale}</p>
      )}

      {question.why_it_matters && (
        <div className="mt-2.5 rounded-lg border border-[#E5EAF2] bg-[#FAFBFE] px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#566277]">
            Why it matters
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#334155]">{question.why_it_matters}</p>
        </div>
      )}

      {(linkedGap || question.gap_title) && (
        <p className="mt-2 text-xs leading-relaxed text-[#4f5c54]">
          Linked potential gap:{' '}
          {linkedGap && linkedGapAnchorId ? (
            <a
              href={`#${linkedGapAnchorId}`}
              className="font-semibold text-[#1f5c4b] hover:underline"
            >
              {displayLinkedGap}
            </a>
          ) : (
            <span className="font-semibold text-[#36443d]">
              {displayLinkedGap || question.gap_title}
            </span>
          )}
        </p>
      )}

      {question.research_direction && (
        <div className="mt-3 rounded-xl border border-[#d5cdbb] bg-[#faf6ec] px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1f5c4b]">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            Suggested research direction · not a finding
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#36443d]">{question.research_direction}</p>
        </div>
      )}

      {evidence.length > 0 ? (
        <div className="mt-3.5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#4f5c54]">
            Evidence behind this suggestion ({evidence.length})
          </h4>
          <div className="mt-2 space-y-2.5">
            {evidence.map((item, index) => (
              <EvidenceExcerptCard
                key={`${item.id}-${index}`}
                evidence={item}
                usage="Evidence linked to a suggested research question"
                onOpenEvidence={onOpenEvidence}
              />
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-xs italic text-[#4f5c54]">
          No evidence excerpt is linked to this question; treat it as unsupported.
        </p>
      )}

      {asArray(question.paper_ids).length > 0 && (
        <p className="mt-2 break-all text-xs text-[#4f5c54]">
          Supporting paper records: {question.paper_ids.join(', ')}
        </p>
      )}
      <p className="mt-2.5 text-xs italic leading-relaxed text-[#4f5c54]">{question.disclaimer}</p>
    </article>
  );
}
