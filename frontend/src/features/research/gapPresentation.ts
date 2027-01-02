import { type EvidenceContext } from './gapEvidence';
import { assessResearchGap } from './gapReasoning';
import type { EvidenceRecord, ResearchGapRecord } from './session/types';

export function gapHeading(gap: ResearchGapRecord, excerpt?: string | null): string {
  if (!gap.title.startsWith('Author-reported ')) return gap.title.replace(/^Potential gap in (\p{L})/u,
    (_, first: string) => first.toUpperCase());
  const clause = excerpt?.match(/\b(?:little is known about|limited attention has been given to|limitations? (?:include|is|are)|(?:future|further) (?:work|studies|research) (?:should|could|may) (?:further )?(?:investigate|examine|evaluate|test|validate)|uncertaint(?:y|ies) (?:about|persist regarding|remain regarding))\s+(.+)/i)?.[1];
  const topic = (clause ?? excerpt)?.replace(/^\s*(?:however|although|in this study),?\s+/i, '').replace(/[.!?]$/, '').trim();
  if (!topic) return gap.title;
  const name = topic[0].toUpperCase() + topic.slice(1);
  return name.length > 108 ? name.slice(0, 106).replace(/\s+\S*$/, '') + '…' : name;
}

export function describeGap(gap: ResearchGapRecord, evidence: EvidenceRecord[], context: EvidenceContext) {
  return assessResearchGap(gap, evidence, context);
}
