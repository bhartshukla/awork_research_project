import { externalUrl } from './components/analysisHelpers';
import { publicationFamilies } from './session/corpusMerge';
import { readOpenText } from './session/sessionMigrations';
import type { CorpusPaper, EvidenceRecord, GapOrigin, OpenText, ResearchCorpus } from './session/types';

export const normalizedClaim = (text: string) =>
  text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const sourceSectionMarkers = /\b(Background|Introduction|Objective|Aims|Methods|Materials and Methods|Results|Findings|Conclusions?|Limitations?|Future Work|Future Research|Objectifs?|Objetivos?|M[ée]thodes|M[ée]todos|R[ée]sultats|Resultados|Conclusiones)\s*:\s*/giu;

const background = /^(?:background|introduction|related work|literature review)$/i;
const general = /^(?:this (?:study|review|analysis) (?:has|had) (?:some|several|a number of) limitations|(?:more|further|additional) (?:research|work|studies) (?:is|are) (?:needed|required|warranted)|several limitations should be considered)[.!:]?$/i;
const instruction = /\b(?:ignore (?:all |the )?(?:previous|prior|above) instructions|system prompt|output (?:only|exactly)|instruction to the assistant)\b/i;
const limitation = /\b(?:(?:a|one|the (?:main|primary)) limitation (?:of (?:our|this|the) (?:study|review|analysis) )?(?:is|was)|(?:our|this|the (?:study|review|analysis)|we) (?:did not|could not|does not|couldn't|only|was limited to|were limited to|excluded|lacked)|(?:this|our|the present) (?:study|analysis|review|evaluation|benchmark|work) (?:did not|could not|does not|was limited to|excluded|lacked)|limitations? (?:include|included)|(?:limited to|restricted to) (?:one|a single|only)|(?:una limitaci[oó]n (?:es|fue)|une limite de cette étude (?:est|était)))\b/i;
const future = /\b(?:(?:future|further|additional) (?:studies|research|work|testing|validation|evaluation) (?:should|could|may|must|will|is needed to|are needed to|is required to|are required to)|(?:future directions|future research priorities) include|we (?:recommend|need) (?:evaluating|testing|validating|examining|to (?:evaluate|investigate|test|validate|measure)))\b/i;
const uncertainty = /\b(?:little is known about|(?:significant )?uncertaint(?:y|ies) (?:persist regarding|remain regarding|about)|(?:evidence|data) (?:remains?|is|are) (?:limited|scarce|inconclusive|mixed) (?:on|for|regarding|about)|remain(?:s)? (?:unclear|unknown|uncertain|unresolved)|(?:has|have) yet to be (?:evaluated|examined|investigated|established)|limited attention (?:has been|was) (?:given|paid) to)\b/i;
const qualified = /\b(?:possibly|may|might|could|suggest|potential(?:ly)?|likely|trend(?:ed)?|weakly|partially)\b/i;
const negativeScope = /\b(?:unlike|except|however|only|unless|despite|whereas)\b/i;

export function classifyAuthorExcerpt(item: Pick<EvidenceRecord, 'excerpt' | 'section' | 'locator' | 'claimType'>): GapOrigin | undefined {
  const text = item.excerpt?.trim();
  const section = item.locator ?? item.section ?? '';
  if (!text || normalizedClaim(text).split(' ').length < 5 || !/\p{L}/u.test(text) ||
    background.test(section) || general.test(text) || instruction.test(text) ||
    /^(?:(?:other|previous|earlier|prior) (?:studies|work|reports)|(?:the|our) (?:aim|purpose|objective))\b/i.test(text)) return;
  if (item.claimType === 'Author-reported limitation' &&
    (limitation.test(text) || (/^(?:limitations?|caveats?)$/i.test(section) &&
      /\b(?:excluded|only included|lacked|did not|could not|restricted|limited|underrepresented)\b/i.test(text)))) {
    return 'author_limitation';
  }
  if (item.claimType === 'Author-reported future direction' && future.test(text)) return 'author_future';
  if (item.claimType === 'Author-reported uncertainty' && uncertainty.test(text)) return 'author_future';
}

export function createEvidenceContext(corpus: ResearchCorpus | null | undefined, openTexts: Record<string, OpenText> = {}) {
  const papers = new Map((corpus?.papers ?? []).map(paper => [paper.id, paper]));
  const families = publicationFamilies(corpus?.papers ?? []);
  const validatedDocuments = new Map<string, OpenText>();
  for (const [id, raw] of Object.entries(openTexts)) {
    const document = readOpenText(raw);
    if (document && document.pmcid === papers.get(id)?.pmcid) validatedDocuments.set(id, document);
  }
  return { corpus, papers, families, validatedDocuments };
}

export type EvidenceContext = ReturnType<typeof createEvidenceContext>;

export function hasDirectTopicSupport(item: EvidenceRecord, context: EvidenceContext): boolean {
  const paper = context.papers.get(item.paperId);
  return Boolean(paper && paper.relevance.topicMatch !== false && paper.relevance.evidenceLevel !== 'context_only');
}

function containsAtLocator(source: string, excerpt: string, section: string, locator: string) {
  const markers = [...source.matchAll(sourceSectionMarkers)];
  let offset = source.indexOf(excerpt);
  while (offset !== -1) {
    const before = markers.filter(marker => marker.index + marker[0].length <= offset).pop();
    const next = markers.find(marker => marker.index >= offset);
    if ((before?.[1] ?? section) === locator && (!next || next.index >= offset + excerpt.length)) return true;
    offset = source.indexOf(excerpt, offset + excerpt.length);
  }
  return false;
}

export function traceEvidence(item: EvidenceRecord, context: EvidenceContext,
  options?: { allowBroaderPaper?: boolean; allowShortExcerpt?: boolean }): boolean {
  const paper = context.papers.get(item.paperId);
  const source = externalUrl(item.sourceUrl);
  const text = item.excerpt?.trim();
  if (!paper || (paper.relevance.topicMatch === false && !options?.allowBroaderPaper) ||
    !source || !text || !item.section || !item.locator ||
    item.validationStatus === 'rejected' || instruction.test(text) ||
    (!options?.allowShortExcerpt && normalizedClaim(text).split(' ').length < 5)) return false;
  if (item.accessLevel === 'abstract') {
    if (item.section !== 'Abstract') return false;
    return paper.providerRecords.some(record => {
      const recordId = record.providerId ?? record.doi;
      const links = [record.landingPageUrl, record.recordUrl, record.doi && 'https://doi.org/' + record.doi];
      const abstract = record.abstract?.replace(/…$/, '');
      return record.provider === item.provider && (!item.providerRecordId || recordId === item.providerRecordId) &&
        (!item.retrievedAt || record.retrievedAt === item.retrievedAt) && links.some(link => externalUrl(link) === source) &&
        Boolean(abstract && containsAtLocator(abstract, text, item.section!, item.locator!) &&
          (!record.abstract?.endsWith('…') || /[.!?]["'”’)]?$/.test(text)));
    });
  }
  const document = context.validatedDocuments.get(item.paperId);
  return item.accessLevel === 'partial' && document?.sourceUrl === source &&
    (item.provider === (source.startsWith('https://pmc.ncbi.nlm.nih.gov/') ? 'pubmed_central' : 'europe_pmc')) &&
    (!item.providerRecordId || item.providerRecordId === document.pmcid) && item.licenseUrl === document.licenseUrl &&
    (!item.retrievedAt || item.retrievedAt === document.retrievedAt) &&
    document.sections.some(section => section.title === item.section &&
      containsAtLocator(section.text, text, section.title, item.locator!));
}

export function publicationIdentity(item: EvidenceRecord, context: EvidenceContext): string {
  const paper = context.papers.get(item.paperId);
  return context.families.get(item.paperId) || paper?.doi?.trim().toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '') || item.paperId;
}

export function uncertainRelationship(first: CorpusPaper, second: CorpusPaper) {
  const relation = (paper: CorpusPaper, target: CorpusPaper) => paper.relationships?.find(link =>
    link.confidence === 'candidate' && (link.relatedPaperId === target.id ||
      (link.relatedDoi && target.doi && link.relatedDoi.toLowerCase() === target.doi.toLowerCase())));
  return relation(first, second) ?? relation(second, first);
}

export function gapKey(value: string): string {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}

const comparisonSymbols: Record<string, string> = {
  '%': 'percent', '°': 'degrees', '<': 'less than', '>': 'greater than', '=': 'equals',
  '≤': 'at most', '≥': 'at least',
};

function normalizedComparison(value: string) {
  return normalizedClaim(value
    .replace(/([+\-−])\s*(?=\d)/g, (_, sign: string) => sign === '+' ? ' plus ' : ' minus ')
    .replace(/(?<=\d)\.(?=\d)/g, ' decimal ')
    .replace(/[%°<>=≤≥]/g, symbol => ' ' + comparisonSymbols[symbol] + ' '));
}

const wording = (value: string) => normalizedComparison(value)
  .replace(/\b(?:measured|quantify|quantified|record|recorded|monitor|monitored|measurement of)\b/g, 'measure')
  .replace(/\b(assess|evaluate|test|validate|include|examine)d\b/g, '$1')
  .replace(/\b(?:assessed|tested)\b/g, match => match === 'assessed' ? 'assess' : 'test')
  .replace(/\b(?:power consumption|energy use)\b/g, 'energy consumption')
  .replace(/\b(?:follow up|followup)\b/g, 'followup')
  .replace(/\b(?:a|an|the)\b/g, ' ').replace(/\s+/g, ' ').trim();

export function measurementClaim(item: EvidenceRecord, omission: boolean) {
  const text = item.excerpt ?? '';
  if (qualified.test(text) || negativeScope.test(text)) return;
  // Export only explicit action, object and stated scope. A topic word or
  // shared phrase cannot supply a missing object or comparison dimension.
  const match = omission
    ? text.match(/\b(?:we|(?:our|this) (?:study|evaluation|benchmark)) (?:did not|could not|does not) (measure|quantify|record|monitor|assess|evaluate|test|validate|include|examine) (.{4,120}?) (in|among|under|during|on|for) (.{4,150})[.!]$/i)
    : text.match(/^we (measured|quantified|recorded|monitored|assessed|evaluated|tested|validated|included|examined) (.{4,120}?) (in|among|under|during|on|for) (.{4,150})[.!]$/i);
  if (!match) return;
  const [, verb, object, preposition, scope] = match;
  const action = wording(verb);
  const target = wording(object);
  const conditions = wording(scope);
  if (target.split(' ').length < 2 || conditions.split(' ').length < 2 ||
    /\b(?:material|study|setting|group|participants|samples|data)$/.test(conditions) && conditions.split(' ').length < 3 ||
    /[;:]/.test(scope)) return;
  return { action, target, scope: preposition.toLowerCase() + ' ' + conditions };
}

export function comparableLimitation(item: EvidenceRecord) {
  return measurementClaim(item, true);
}

export function studyContext(paper: CorpusPaper, context: EvidenceContext, requireCore = true): Record<string, string> | undefined {
  const sources = [
    ...paper.providerRecords.map(record => record.abstract ?? ''),
    ...(context.validatedDocuments.get(paper.id)?.sections.map(section => section.title + ': ' + section.text) ?? []),
  ];
  const fields = [
    ['population', 'population|sample'], ['setting', 'setting|site'], ['design', 'study design|design'],
    ['measurement', 'outcome measure(?:ment)?|measurement'],
    ['comparator', 'comparator'], ['followUp', 'follow[- ]up|time period'],
    ['adjustment', 'adjustment|covariates'], ['uncertainty', 'uncertainty'],
  ];
  const result: Record<string, string> = {};
  for (const [key, label] of fields) {
    const values = new Set(sources.flatMap(text =>
      [...text.matchAll(new RegExp('(?:^|[.;\\n])\\s*(?:' + label + ')\\s*:\\s*((?:[^.;\\n]|\\.(?=\\d)){3,160})', 'gi'))]
        .map(match => normalizedComparison(match[1])).filter(Boolean)));
    if (values.size > 1) return;
    if (values.size === 1) result[key] = [...values][0];
  }
  return !requireCore || ['population', 'setting', 'design', 'measurement'].every(key => result[key]?.split(' ').length >= 2)
    ? result : undefined;
}

export function hasCompatibleReportedContext(first: CorpusPaper, second: CorpusPaper, context: EvidenceContext) {
  const left = studyContext(first, context, false);
  const right = studyContext(second, context, false);
  return Boolean(left && right && Object.keys(left).every(key => !right[key] || right[key] === left[key]));
}

export function associationClaim(item: EvidenceRecord) {
  if (item.claimType !== 'Findings' || !item.excerpt) return;
  const match = item.excerpt.match(/^([a-z][^.,;:]{3,72}?) (?:was|were) (not )?associated with ([a-z][^.,;:]{3,72})[.]?$/i);
  if (!match || qualified.test(item.excerpt) || negativeScope.test(item.excerpt)) return;
  const [, subject, negative, outcome] = match;
  if (/^(?:we|it|this|that|they|these|those)\b/i.test(subject) || /\b(?:our|their|this|these|those|its|it|they|them)\b/i.test(outcome)) return;
  return { subject: wording(subject), outcome: wording(outcome), associated: !negative };
}
