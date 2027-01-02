import { externalUrl } from './components/analysisHelpers';
import type { CorpusPaper, EvidenceRecord, ResearchGapRecord } from './session/types';

const generic = new Set('about across after also among analysis another authors before between could current data described despite different does each evidence findings further have include including investigate larger limited limitation limitations many may method methods might more must need needed only other paper participants population present remain remains research results same sample samples should studies study tested testing this those through unclear unknown using validation were whether which within work would'.split(' '));

export function evidenceTerms(value: string) {
  return (value.toLowerCase().normalize('NFKC').match(/[\p{L}]{3,}/gu) ?? [])
    .filter((term) => !generic.has(term))
    .map((term) => term.length > 5 && !/(?:sis|ss|us)$/.test(term) ? term.replace(/s$/, '') : term);
}

function independentStudy(item: EvidenceRecord, papers: Map<string, CorpusPaper>) {
  if (item.publicationFamilyId) return item.publicationFamilyId;
  const paper = papers.get(item.paperId);
  return paper?.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || item.doi || item.paperId;
}

export function recurringLimitations(papers: CorpusPaper[], evidence: EvidenceRecord[], topic: string): ResearchGapRecord[] {
  const index = new Map(papers.map((paper) => [paper.id, paper]));
  const topicTerms = new Set(evidenceTerms(topic));
  const groups = new Map<string, Map<string, EvidenceRecord>>();
  for (const item of evidence) {
    if (!item.claimType.startsWith('Author-reported ') || !item.excerpt || !externalUrl(item.sourceUrl)) continue;
    const terms = evidenceTerms(item.excerpt);
    const study = independentStudy(item, index);
    for (let position = 1; position < terms.length; position++) {
      if (topicTerms.has(terms[position - 1]) && topicTerms.has(terms[position])) continue;
      const phrase = `${terms[position - 1]} ${terms[position]}`;
      const sources = groups.get(phrase) ?? new Map<string, EvidenceRecord>();
      const sameExcerpt = [...sources.values()].some((prior) =>
        prior.excerpt?.toLowerCase() === item.excerpt?.toLowerCase() ||
        (prior.doi && item.doi && prior.doi.toLowerCase() === item.doi.toLowerCase()));
      if (!sameExcerpt && !sources.has(study)) sources.set(study, item);
      groups.set(phrase, sources);
    }
  }
  const signatures = new Set<string>();
  return [...groups].filter(([, sources]) => sources.size >= 2)
    .sort((a, b) => b[1].size - a[1].size)
    .flatMap(([phrase, sources]) => {
      const ids = [...sources.values()].map(({ id }) => id);
      const signature = [...ids].sort().join('|');
      if (signatures.has(signature)) return [];
      signatures.add(signature);
      return [{
        id: `recurring-limitation:${phrase}`,
        title: `Recurring concern involving ${phrase}`,
        category: 'Cross-Study Research Gap',
        description: 'Distinct study records report limitations or follow-up needs that share this research term. Compare the scope and meaning of the excerpts before treating them as the same gap.',
        evidenceIds: ids, status: 'source_linked',
      }];
    }).slice(0, 12);
}
