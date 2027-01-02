import { externalUrl } from './components/analysisHelpers';
import { associationClaim, createEvidenceContext, gapKey, sourceSectionMarkers, traceEvidence, uncertainRelationship, type EvidenceContext } from './gapEvidence';
import { comparisonFields, type ComparisonCell, type ComparisonCitation, type ComparisonFieldId } from './comparisonSchema';
import type { CorpusPaper, EvidenceRecord, OpenText, ResearchCorpus } from './session/types';

const separators = new Intl.Segmenter('en', { granularity: 'sentence' });
const labels = comparisonFields.map(([id, , aliases]) => ({ id, match: new RegExp('^(?:' + aliases + ')$', 'iu') }));
const labelMarker = new RegExp('(?:^|[.;\\n])\\s*(' + comparisonFields.map(([, , aliases]) => '(?:' + aliases + ')').join('|') + ')\\s*:\\s*', 'giu');
const background = /^(?:background|introduction|related work)$/i;
const absence = /^(?:unknown|not reported|not stated|unavailable|unclear|n\s*\/\s*a|not applicable|none|pending)\s*[.!]?$/i;
const normalize = (value: string) => value.normalize('NFC').trim().replace(/\s+/g, ' ').replace(/\.$/, '').toLowerCase();

const narrative: Partial<Record<ComparisonFieldId, RegExp>> = {
  objective: /^(?:we (?:aimed|sought|set out) to|the (?:aim|objective) (?:was|is))/i,
  question: /^(?:we asked whether|our research question was)\b/i,
  hypothesis: /^(?:we hypothesi[sz]ed|our hypothesis was)\b/i,
  design: /\b(?:we conducted|this was|we used)\b.{0,30}\b(?:cross-sectional|cohort study|case-control|randomi[sz]ed|systematic review|longitudinal study)\b/i,
  methodology: /^we (?:used|applied|conducted|measured|analysed|analyzed|evaluated|trained|compared|benchmarked)\b/i,
  setting: /^(?:we enrolled|we recruited|this study was conducted|the study was conducted)\b/i,
  sampleSize: /^(?:we (?:enrolled|recruited|randomi[sz]ed|included)\s+\d[\d,]*\s+(?:patients|participants|students|adults|volunteers|samples)|(?:the|our) sample (?:included|consisted of|comprised)\s+\d)/i,
  inclusion: /^we (?:included|enrolled) (?:only|eligible)\b/i,
  exclusion: /^we excluded\b/i,
  dataset: /^we (?:used|trained on|evaluated on)\b.{3,95}\b(?:dataset|database|corpus)\b/i,
  collection: /^we collected\b/i,
  statistics: /^we (?:used|applied|fit|fitted)\b.{0,60}\b(?:regression|meta-analysis|anova|survival analysis)\b/i,
  model: /^we (?:trained|fine-tuned|fit|fitted)\b.{0,90}\b(?:model|network|transformer)\b/i,
  validation: /^we (?:validated|used)\b.{0,75}\b(?:holdout|held-out|cross-validation|external validation)\b/i,
  findings: /^(?:we found|(?:our |the )?results (?:showed|indicated|suggested))\b|\b(?:was|were) (?:not )?associated with\b/i,
  interpretation: /^(?:we conclude|in conclusion)\b/i,
  limitations: /^(?:we (?:did not|could not|excluded)|(?:a|one) limitation (?:of this study )?(?:is|was)|this study was limited by)\b/i,
  future: /^(?:future (?:work|research|studies) should|further (?:work|research|studies) should)\b/i,
};

type RetainedSource = Pick<EvidenceRecord,
  'provider' | 'sourceUrl' | 'providerRecordId' | 'section' | 'accessLevel' | 'retrievedAt' | 'licenseUrl'> & { text: string };

function sourcesFor(paper: CorpusPaper, context: EvidenceContext): RetainedSource[] {
  const abstracts: RetainedSource[] = paper.providerRecords.flatMap(record => {
    const sourceUrl = [record.landingPageUrl, record.recordUrl, record.doi && 'https://doi.org/' + record.doi]
      .map(externalUrl).find(Boolean);
    if (!sourceUrl || !record.abstract?.trim()) return [];
    return [{ text: record.abstract, sourceUrl, provider: record.provider, section: 'Abstract', accessLevel: 'abstract',
      providerRecordId: record.providerId ?? record.doi ?? undefined, retrievedAt: record.retrievedAt }];
  });
  const licensed = context.validatedDocuments.get(paper.id);
  return [...abstracts, ...(licensed?.sections.map(({ title, text }): RetainedSource => ({
    text, section: title, sourceUrl: licensed.sourceUrl, licenseUrl: licensed.licenseUrl, accessLevel: 'partial',
    providerRecordId: licensed.pmcid, retrievedAt: licensed.retrievedAt,
    provider: licensed.sourceUrl.startsWith('https://pmc.ncbi.nlm.nih.gov/') ? 'pubmed_central' : 'europe_pmc',
  })) ?? [])];
}

type ReportedValue = { value: string; citation: ComparisonCitation; explicit: boolean };

function retainedValues(paper: CorpusPaper, sources: RetainedSource[], evidence: EvidenceRecord[], context: EvidenceContext) {
  const buckets = new Map<ComparisonFieldId, ReportedValue[]>();
  const rejected = evidence.filter(item => item.paperId === paper.id && item.validationStatus === 'rejected');
  const keys = new Set<string>();
  for (const source of sources) {
    const { text, ...metadata } = source;
    const sections = [...text.matchAll(sourceSectionMarkers)];
    const marked = [...text.matchAll(labelMarker)];
    const locatorAt = (offset: number) => sections.filter(marker => marker.index + marker[0].length <= offset).pop()?.[1] ?? source.section;
    function record(field: ComparisonFieldId, raw: string, offset: number, explicit: boolean) {
      const value = raw.trim();
      const locator = locatorAt(offset);
      if (!value || value.length > 420 || absence.test(value) ||
        (!/[\p{L}\p{N}]/u.test(value) && !(field === 'unit' && /^[%°‰]+\.?$/u.test(value))) ||
        /^(?:prior|previous|earlier|other) (?:studies|work|research)\b/i.test(value) ||
        (!['context', 'domain'].includes(field) && (background.test(locator ?? '') || background.test(source.section ?? ''))) ||
        rejected.some(item => item.provider === source.provider && item.sourceUrl === source.sourceUrl &&
          (!item.providerRecordId || item.providerRecordId === source.providerRecordId) && item.excerpt &&
          (item.excerpt.includes(value) || value.includes(item.excerpt)))) return;
      const id = 'comparison:' + gapKey(JSON.stringify([paper.id, field, metadata.provider, metadata.providerRecordId, metadata.sourceUrl, locator, value]));
      if (keys.has(id)) return;
      const extracted: EvidenceRecord = { ...metadata, id, paperId: paper.id, doi: paper.doi, locator,
        excerpt: value, claimType: field === 'findings' ? 'Findings' : 'Comparison field: ' + field, validationStatus: 'source_linked' };
      if (!traceEvidence(extracted, context, { allowBroaderPaper: true, allowShortExcerpt: explicit })) return;
      keys.add(id);
      const collection = buckets.get(field) ?? [];
      collection.push({ value, citation: { evidence: extracted, publicationId: context.families.get(paper.id) ?? paper.id }, explicit });
      buckets.set(field, collection);
    }
    for (const [index, marker] of marked.entries()) {
      const field = labels.find(({ match }) => match.test(marker[1]))?.id;
      if (!field) continue;
      const start = marker.index + marker[0].length;
      const slice = text.slice(start, marked[index + 1]?.index ?? text.length);
      const sentence = [...separators.segment(slice)][0]?.segment;
      if (sentence) record(field, sentence, start, true);
    }
    let start = 0;
    for (const marker of [...sections, { index: text.length, 0: '' }]) {
      for (const sentence of separators.segment(text.slice(start, marker.index))) {
        const candidate = sentence.segment.trim();
        if (/^[\p{L} -]{1,50}:/u.test(candidate)) continue;
        const offset = start + sentence.index + sentence.segment.indexOf(candidate);
        for (const [field, pattern] of Object.entries(narrative)) {
          if (pattern.test(candidate)) record(field as ComparisonFieldId, candidate, offset, false);
        }
      }
      start = marker.index + marker[0].length;
    }
  }
  return buckets;
}

const multiValue = new Set<ComparisonFieldId>(['findings', 'limitations', 'future', 'dataLimits', 'methodLimits']);

export function buildComparisonProfile(paper: CorpusPaper, context: EvidenceContext, evidence: EvidenceRecord[]) {
  const sources = sourcesFor(paper, context);
  const candidates = retainedValues(paper, sources, evidence, context);
  const cells = Object.fromEntries(comparisonFields.map(([field]): [ComparisonFieldId, ComparisonCell] => {
    const entries = candidates.get(field) ?? [];
    const preferred = entries.some(entry => entry.explicit) && !multiValue.has(field) ? entries.filter(entry => entry.explicit) : entries;
    const distinct = [...new Map(preferred.map(entry => [normalize(entry.value), entry])).values()];
    const citations = [...distinct, ...preferred.filter(entry => !distinct.includes(entry))]
      .slice(0, 6).map(entry => entry.citation);
    if (!distinct.length) return [field, { state: 'not_reported', reason: sources.length
      ? 'No verified statement in the retained source text.' : 'No attributable source text is available.', citations: [] }];
    if (distinct.length > 1 && !multiValue.has(field)) return [field, {
      state: 'unclear', reason: 'The retained sources report more than one value. Inspect the excerpts before using this field.', citations,
    }];
    return [field, { state: 'reported', value: distinct.slice(0, 4).map(entry => entry.value).join('\n'), citations }];
  })) as Record<ComparisonFieldId, ComparisonCell>;
  const coverage = sources.some(source => source.accessLevel === 'partial') ? 'licensed_sections'
    : sources.length ? 'abstract_only' : 'metadata_only';
  return { paper, cells, coverage, reportedCount: Object.values(cells).filter(cell => cell.state === 'reported').length };
}

export type ComparisonProfile = ReturnType<typeof buildComparisonProfile>;
export type ComparisonInsight = {
  id: string;
  kind: 'agreement' | 'difference' | 'methodology' | 'pattern' | 'limitation';
  title: string;
  text: string;
  citations: ComparisonCitation[];
  counterEvidence?: ComparisonCitation[];
};

function reported(profile: ComparisonProfile, field: ComparisonFieldId) {
  const cell = profile.cells[field];
  return cell.state === 'reported' ? cell : undefined;
}

const numericScope = ['metric', 'definition', 'unit', 'primary', 'design', 'protocol', 'baseline', 'conditions'] as const;
const qualitativeScope = ['population', 'setting', 'design', 'primary', 'instrument', 'intervention', 'comparator', 'conditions', 'followUp'] as const;
const methodological = ['design', 'methodology', 'population', 'dataset', 'protocol', 'conditions', 'unit'] as const;
const evidenceFor = (profiles: ComparisonProfile[], fields: readonly ComparisonFieldId[]) => {
  const items = profiles.flatMap(profile => fields.flatMap(field => reported(profile, field)?.citations.slice(0, 1) ?? []));
  return [...new Map(items.map(item => [item.evidence.id, item])).values()];
};

function reportedNumber(profile: ComparisonProfile) {
  const numeric = reported(profile, 'numeric');
  const unit = reported(profile, 'unit');
  if (!numeric || !unit) return;
  const match = numeric.value.trim().replace(/\.$/, '').match(/^([+-]?\d+(?:\.\d+)?)(?:\s*(\S.*))?$/u);
  if (!match || (match[2] && normalize(match[2]) !== normalize(unit.value))) return;
  const [, amount] = match;
  return amount.replace(/^\+/, '').replace(/^(-?)0+(?=\d)/, '$1').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

export function compareNumericalResults(left: ComparisonProfile, right: ComparisonProfile, context: EvidenceContext) {
  const reasons: string[] = [];
  const family = context.families.get(left.paper.id);
  const canonicalDoi = (paper: CorpusPaper) => paper.doi?.toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//, '');
  if ((family && family === context.families.get(right.paper.id)) ||
    (left.paper.doi && canonicalDoi(left.paper) === canonicalDoi(right.paper))) reasons.push('Linked publication versions or duplicate identifiers');
  const familyMembers = (paper: CorpusPaper) => {
    const id = context.families.get(paper.id);
    return id ? [...context.papers.values()].filter(member => context.families.get(member.id) === id) : [paper];
  };
  const possible = familyMembers(left.paper).flatMap(first => familyMembers(right.paper)
    .flatMap(second => first.id === second.id ? [] : uncertainRelationship(first, second) ?? []))[0];
  if (possible) reasons.push('Possible shared study or publication version');
  const directVersion = [[left.paper, right.paper], [right.paper, left.paper]].flatMap(([paper, target]) =>
    (paper.relationships ?? []).filter(link => link.kind === 'publication_version' &&
      link.confidence === 'provider_asserted' && (link.relatedPaperId === target.id ||
        (link.relatedDoi && link.relatedDoi === canonicalDoi(target)))))[0];
  const results = [reportedNumber(left), reportedNumber(right)];
  if (results.some(value => value === undefined)) reasons.push('A single original numerical value and its stated unit are required for each paper');
  const fields = [...numericScope];
  if ([left, right].some(profile => {
    const definition = reported(profile, 'definition');
    const protocol = reported(profile, 'protocol');
    return definition && normalize(definition.value).split(' ').length < 3 ||
      protocol && normalize(protocol.value).split(' ').length < 3;
  })) reasons.push('A metric definition and evaluation protocol need more detail than a short label');
  const missingBasis = ![left, right].every(profile => reported(profile, 'dataset') || reported(profile, 'population'));
  if (missingBasis) reasons.push('Population or dataset is missing');
  const basis = ['dataset', 'population', 'datasetSource', 'intervention', 'comparator', 'instrument', 'followUp',
    'validation', 'setting', 'characteristics', 'inclusion', 'exclusion', 'preprocessing', 'controls'] as const;
  for (const field of [...fields, ...basis]) {
    const a = reported(left, field);
    const b = reported(right, field);
    const required = fields.includes(field as typeof numericScope[number]);
    const basisMissing = Boolean(a) !== Boolean(b);
    const label = comparisonFields.find(([key]) => key === field)?.[1].toLowerCase() ?? field;
    if (required && (!a || !b)) reasons.push('Missing or unclear ' + label);
    else if (basisMissing || (a && b && normalize(a.value) !== normalize(b.value))) reasons.push('Different or incompletely reported ' + label);
  }
  const cites = evidenceFor([left, right], ['numeric', ...fields, ...basis]);
  return { paperIds: [left.paper.id, right.paper.id] as const, sameReportedValue: !reasons.length && results[0] === results[1],
    directlyComparable: !reasons.length, reasons, citations: cites, relationship: possible ?? directVersion };
}

export function buildComparison(session: { corpus: ResearchCorpus | null; evidence: EvidenceRecord[]; openTexts?: Record<string, OpenText> },
  selected: CorpusPaper[]) {
  const context = createEvidenceContext(session.corpus, session.openTexts);
  const profiles = selected.map(paper => buildComparisonProfile(paper, context, session.evidence));
  const numerical: ReturnType<typeof compareNumericalResults>[] = [];
  const insights: ComparisonInsight[] = [];
  for (const field of ['design', 'dataset'] as const) {
    const groups = new Map<string, ComparisonProfile[]>();
    for (const profile of profiles) {
      const value = reported(profile, field);
      if (!value) continue;
      const key = normalize(value.value);
      groups.set(key, [...(groups.get(key) ?? []), profile]);
    }
    for (const [key, matching] of groups) {
      if (matching.length < 2) continue;
      insights.push({ id: field + ':' + key, kind: 'pattern',
        title: field === 'design' ? 'Recurring reported study design' : 'Shared reported dataset name',
        text: matching.length + ' publication records report the same ' +
          (field === 'design' ? 'design wording. Study independence remains unknown.'
            : 'dataset wording. Verify dataset versions, subsets and overlap before interpreting agreement.'),
        citations: evidenceFor(matching, [field]) });
    }
  }
  for (const [index, left] of profiles.entries()) for (const right of profiles.slice(index + 1)) {
    const pair = [left, right];
    const pairId = left.paper.id + ':' + right.paper.id;
    const numeric = compareNumericalResults(left, right, context);
    numerical.push(numeric);
    if (numeric.directlyComparable) insights.push({
      id: 'numeric:' + pairId, kind: numeric.sameReportedValue ? 'agreement' : 'difference',
      title: numeric.sameReportedValue ? 'Equal reported numerical values' : 'Different reported numerical values',
      text: 'The recorded comparison fields align. These point values alone cannot establish statistical agreement, superiority, or independent replication.',
      citations: numeric.citations,
    });
    const differences = methodological.filter(field => {
      const a = reported(left, field);
      const b = reported(right, field);
      return a && b && normalize(a.value) !== normalize(b.value);
    });
    if (differences.length) insights.push({ id: 'methods:' + pairId, kind: 'methodology', title: 'Differences in reported methods or scope',
      text: differences.map(field => comparisonFields.find(([key]) => key === field)?.[1]).join(', ') +
        ' differ in the retained text. The evidence does not isolate why the results differ.',
      citations: evidenceFor(pair, differences) });
    const strictScope = qualitativeScope.every(field => {
      const a = reported(left, field);
      const b = reported(right, field);
      return a && b && normalize(a.value) === normalize(b.value);
    }) && (['statistics', 'controls', 'characteristics', 'inclusion', 'exclusion'] as const).every(field => {
      const a = reported(left, field);
      const b = reported(right, field);
      return !a && !b || Boolean(a && b && normalize(a.value) === normalize(b.value));
    });
    const related = numeric.reasons.some(reason => /linked publication|possible shared/i.test(reason));
    if (!strictScope || related) continue;
    const leftFindings = reported(left, 'findings')?.citations ?? [];
    const rightFindings = reported(right, 'findings')?.citations ?? [];
    for (const a of leftFindings) for (const b of rightFindings) {
      const first = associationClaim(a.evidence);
      const second = associationClaim(b.evidence);
      if (!first || !second || first.subject !== second.subject || first.outcome !== second.outcome) continue;
      const same = first.associated === second.associated;
      insights.push({ id: 'finding:' + a.evidence.id + ':' + b.evidence.id, kind: same ? 'agreement' : 'difference',
        title: same ? 'Matching reported association statements' : 'Potentially conflicting reported findings',
        text: same ? 'Both sources use the same direction of association under matching reported conditions.'
          : 'One source reports an association and the other reports no association under matching reported conditions. Check effect estimates and uncertainty before interpreting the difference.',
        citations: [a, ...(same ? [b] : []), ...evidenceFor(pair, qualitativeScope)],
        counterEvidence: same ? undefined : [b] });
    }
  }
  const signature = gapKey(JSON.stringify(profiles.map(profile => [
    profile.paper.id, context.families.get(profile.paper.id), profile.paper.relationships, profile.coverage,
    Object.values(profile.cells).map(cell => [cell.state, cell.citations.map(({ evidence }) => evidence.id)]),
  ])));
  return { profiles, insights, numerical, signature };
}

export type ComparisonAnalysis = ReturnType<typeof buildComparison>;
