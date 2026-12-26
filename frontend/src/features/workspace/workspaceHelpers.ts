import type { GapFinding } from '../../types';

export function gapTone(gap: GapFinding): 'green' | 'amber' | 'red' {
  if ((gap.contradictory_evidence?.length ?? 0) > 0) return 'red';
  if (
    gap.gap_class === 'unverified_candidate' ||
    gap.evidence_strength === 'limited' ||
    gap.gap_class === 'possible_gap'
  ) {
    return 'amber';
  }
  return 'green';
}

export function gapStatusLabel(gap: GapFinding): string {
  const tone = gapTone(gap);
  if (tone === 'red') return 'Contradictory evidence found';
  if (tone === 'amber') return 'Needs verification';
  return 'Evidence in retrieved corpus';
}

const GENERIC_PATTERNS = [
  /^(what|which)\s+(is|are)\s+(the\s+)?(research\s+)?(gap|problem|issue|topic)s?\??$/i,
  /^how\s+(can|do|to)\s+(we|i)\s+(solve|fix|improve|address)\s+(the\s+)?(problem|issue|research)\??$/i,
  /^why\s+(is|does)\s+(this|it|the\s+topic)\s+(important|matter)\??$/i,
  /^(what|how)\s+(should|can)\s+(we|i)\s+(research|do|study)\??$/i,
  /^suggest\s+(a\s+)?research\s+question\??$/i,
];

export function validateResearchQuestion(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < 20) {
    return 'Write a specific question of at least 20 characters. Generic one-line questions are not saved.';
  }
  if (GENERIC_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return 'This question is too generic to investigate. Name the population, context, variable or mechanism you will examine.';
  }
  return null;
}

