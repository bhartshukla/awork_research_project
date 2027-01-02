import { classifyAuthorExcerpt, comparableLimitation, gapKey, hasCompatibleReportedContext, hasDirectTopicSupport, measurementClaim, normalizedClaim, publicationIdentity, traceEvidence, uncertainRelationship, type EvidenceContext } from './gapEvidence';
import type { EvidenceRecord, ResearchGapRecord } from './session/types';

const generic = new Set('about across after also among analysis another authors before between could current data described despite different does each evidence findings further have include including investigate larger limited limitation limitations many may method methods might more must need needed only other paper participants population present remain remains research results same sample samples should studies study tested testing this those through unclear unknown using validation were whether which within work would'.split(' '));

export function evidenceTerms(value: string) {
  return (value.toLowerCase().normalize('NFKC').match(/[\p{L}]{3,}/gu) ?? [])
    .filter((term) => !generic.has(term))
    .map((term) => term.length > 5 && !/(?:sis|ss|us)$/.test(term) ? term.replace(/s$/, '') : term);
}

export function recurringLimitations(context: EvidenceContext, evidence: EvidenceRecord[]): ResearchGapRecord[] {
  const groups = new Map<string, { source: EvidenceRecord; dimensions: Record<string, string> }[]>();
  const counterExamples = new Map<string, EvidenceRecord[]>();
  for (const source of evidence) {
    if (!traceEvidence(source, context) || !hasDirectTopicSupport(source, context)) continue;
    if (source.claimType === 'Methodology' || source.claimType === 'Findings') {
      const measurement = measurementClaim(source, false);
      if (measurement) {
        const key = JSON.stringify(measurement);
        counterExamples.set(key, [...(counterExamples.get(key) ?? []), source]);
      }
    }
    if (classifyAuthorExcerpt(source) !== 'author_limitation') continue;
    const dimensions = comparableLimitation(source);
    if (!dimensions) continue;
    const key = JSON.stringify(dimensions);
    const group = groups.get(key) ?? [];
    group.push({ source, dimensions });
    groups.set(key, group);
  }
  const results: ResearchGapRecord[] = [];
  for (const [key, group] of groups) {
    const selected: EvidenceRecord[] = [];
    for (const { source } of group) {
      if (selected.some(previous => {
        const first = context.papers.get(previous.paperId)!;
        const second = context.papers.get(source.paperId)!;
        return publicationIdentity(previous, context) === publicationIdentity(source, context) ||
          normalizedClaim(previous.excerpt!) === normalizedClaim(source.excerpt!) ||
          Boolean(uncertainRelationship(first, second)) ||
          !hasCompatibleReportedContext(first, second, context);
      })) continue;
      selected.push(source);
    }
    if (selected.length < 2) continue;
    const { dimensions } = group[0];
    const compared = (counterExamples.get(key) ?? []).filter(counter => selected.some(source =>
      hasCompatibleReportedContext(context.papers.get(source.paperId)!, context.papers.get(counter.paperId)!, context)));
    results.push({
      id: 'scoped-pattern:' + gapKey(key), title: 'Repeated limitation involving ' + dimensions.target,
      category: 'Corroborated limitations', origin: 'corpus_pattern', topic: context.corpus?.input.topic,
      description: 'The excerpts report the same omitted action, target and stated conditions. This is a pattern in the retrieved publications. Study independence still needs verification.',
      dimensions, evidenceIds: selected.map(({ id }) => id),
      counterEvidenceIds: [...new Set(compared.map(({ id }) => id))], status: 'source_linked',
    });
  }
  return results.slice(0, 24);
}
