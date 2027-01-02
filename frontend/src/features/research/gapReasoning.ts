import {
  associationClaim, classifyAuthorExcerpt, gapKey, hasDirectTopicSupport, normalizedClaim, publicationIdentity, studyContext,
  traceEvidence, uncertainRelationship, type EvidenceContext,
} from './gapEvidence';
import { evidenceTerms, recurringLimitations } from './evidenceRelationships';
import type { EvidenceRecord, GapOrigin, GapReviewState, ResearchGapRecord } from './session/types';

export const gapOrigins: Record<GapOrigin, string> = {
  author_limitation: 'Author-reported limitation',
  author_future: 'Author-reported future direction or uncertainty',
  corpus_pattern: 'Corpus-observed pattern',
  inferred_opportunity: 'Inferred research opportunity',
  ai_question: 'AI-suggested research question',
};

export function gapOrigin(gap: ResearchGapRecord, evidence: EvidenceRecord[]): GapOrigin | undefined {
  if (gap.origin) return gap.origin;
  if (gap.id.startsWith('model-question:')) return 'ai_question';
  if (gap.id.startsWith('association:')) return 'inferred_opportunity';
  if (/^(?:design-coverage|recurring-limitation|corroboration|scoped-pattern):/.test(gap.id)) return 'corpus_pattern';
  const origins = new Set(evidence.flatMap(item => {
    const origin = gap.evidenceIds.includes(item.id) && classifyAuthorExcerpt(item);
    return origin ? [origin] : [];
  }));
  return origins.size === 1 ? [...origins][0] : undefined;
}

function compatibleDisagreement(first: EvidenceRecord, second: EvidenceRecord, context: EvidenceContext) {
  const baseline = associationClaim(first);
  const comparator = associationClaim(second);
  if (!baseline || !comparator || baseline.associated === comparator.associated ||
    baseline.subject !== comparator.subject || baseline.outcome !== comparator.outcome ||
    publicationIdentity(first, context) === publicationIdentity(second, context)) return;
  const left = context.papers.get(first.paperId)!;
  const right = context.papers.get(second.paperId)!;
  if (uncertainRelationship(left, right)) return;
  const leftScope = studyContext(left, context);
  const rightScope = studyContext(right, context);
  if (!leftScope || !rightScope || JSON.stringify(leftScope) !== JSON.stringify(rightScope)) return;
  return { ...leftScope, exposure: baseline.subject, outcome: baseline.outcome };
}

function conflictingFindings(context: EvidenceContext, evidence: EvidenceRecord[]): ResearchGapRecord[] {
  const index = new Map<string, { associated: EvidenceRecord[]; noAssociation: EvidenceRecord[] }>();
  for (const item of evidence) {
    const finding = associationClaim(item);
    if (!finding || !traceEvidence(item, context) || !hasDirectTopicSupport(item, context)) continue;
    const key = finding.subject + ' / ' + finding.outcome;
    const bucket = index.get(key) ?? { associated: [], noAssociation: [] };
    (finding.associated ? bucket.associated : bucket.noAssociation).push(item);
    index.set(key, bucket);
  }
  const paired = new Map<string, ResearchGapRecord>();
  for (const [key, { associated, noAssociation }] of index) {
    for (const first of associated) for (const second of noAssociation) {
      const dimensions = compatibleDisagreement(first, second, context);
      if (!dimensions) continue;
      const id = 'association:' + gapKey(JSON.stringify(dimensions));
      const existing = paired.get(id);
      if (existing) {
        if (!existing.evidenceIds.includes(first.id)) existing.evidenceIds.push(first.id);
        if (!existing.counterEvidenceIds!.includes(second.id)) existing.counterEvidenceIds!.push(second.id);
      } else {
        paired.set(id, {
          id, title: 'Potentially conflicting findings on ' + key, category: 'Research Contradiction',
          origin: 'inferred_opportunity', topic: context.corpus?.input.topic, dimensions,
          description: 'The supporting excerpt reports an association. The opposing excerpt reports no association under matching reported study conditions. Check effect estimates, uncertainty and unreported study differences.',
          status: 'source_linked', evidenceIds: [first.id], counterEvidenceIds: [second.id],
        });
      }
    }
  }
  return [...paired.values()].slice(0, 20);
}

export function buildResearchGaps(context: EvidenceContext, evidence: EvidenceRecord[]): ResearchGapRecord[] {
  const observations: ResearchGapRecord[] = [];
  const seen = new Set<string>();
  for (const item of evidence) {
    const origin = classifyAuthorExcerpt(item);
    if (!origin || !traceEvidence(item, context) || !hasDirectTopicSupport(item, context)) continue;
    const key = [publicationIdentity(item, context), origin, normalizedClaim(item.excerpt!)].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    const paper = context.papers.get(item.paperId)!;
    observations.push({
      id: 'observation:' + gapKey(key), title: gapOrigins[origin] + ' in ' + paper.title,
      topic: context.corpus?.input.topic, category: origin === 'author_limitation' ? 'Reported limitations' : 'Future directions and uncertainties',
      description: item.excerpt!, origin, evidenceIds: [item.id], status: 'source_linked',
    });
  }
  return [...conflictingFindings(context, evidence), ...recurringLimitations(context, evidence), ...observations];
}

const asksToTest = /^(?:how|what|which|does|do|can|could|would|to what extent|under what conditions|for [^?]+, what outcome)\b/i;
const assumesFact = /\b(?:for the first time|novel|unprecedented|has been proven|prove that|nobody|no one|why does|why did|why is|why are)\b/i;

export function questionHasGrounding(question: string, topic: string, sources: EvidenceRecord[]) {
  if (question.length < 20 || question.length > 190 || !asksToTest.test(question) || assumesFact.test(question) ||
    !question.endsWith('?') || question.split('?').length !== 2 || /[<>]|https?:\/\//i.test(question)) return false;
  const normalized = normalizedClaim(question);
  const anchors = new Set(evidenceTerms(topic));
  const tokens = evidenceTerms(question);
  const matches = tokens.filter(term => anchors.has(term));
  if (!matches.length || !/\b(?:measur\w*|outcomes?|estimate\w*|predict\w*|compare\w*|effect\w*|affect\w*|differ\w*|validat\w*|observ\w*|rates?|performance)\b/i.test(question)) return false;
  const knownNumbers = new Set([topic, ...sources.map(source => source.excerpt ?? '')].flatMap(value => value.match(/\b\d+(?:\.\d+)?\b/g) ?? []));
  if ((question.match(/\b\d+(?:\.\d+)?\b/g) ?? []).some(value => !knownNumbers.has(value))) return false;
  return sources.length > 0 && sources.every(source => {
    const sourceTerms = new Set(evidenceTerms(source.excerpt ?? ''));
    const shared = new Set(tokens.filter(term => sourceTerms.has(term) && !anchors.has(term)));
    return shared.size >= 2 || (normalized.includes(normalizedClaim(source.excerpt ?? '')) && sourceTerms.size > 2);
  });
}

export function assessResearchGap(gap: ResearchGapRecord, evidence: EvidenceRecord[], context: EvidenceContext) {
  const origin = gapOrigin(gap, evidence);
  const oppositionIds = new Set(gap.counterEvidenceIds);
  const supportIds = new Set(gap.evidenceIds.filter(id => !oppositionIds.has(id)));
  const supporting = gap.superseded ? [] : evidence.filter(item => supportIds.has(item.id) &&
    traceEvidence(item, context) && hasDirectTopicSupport(item, context));
  const opposing = gap.superseded ? [] : evidence.filter(item => oppositionIds.has(item.id) &&
    traceEvidence(item, context) && hasDirectTopicSupport(item, context));
  const author = origin === 'author_limitation' || origin === 'author_future';
  let support = supporting;
  if (author) support = supporting.filter(item => classifyAuthorExcerpt(item) === origin);
  if (origin === 'ai_question' || gap.proposedBy === 'deterministic') {
    const sourceClaims = supporting.filter(item => classifyAuthorExcerpt(item));
    support = sourceClaims.length === supportIds.size &&
      questionHasGrounding(gap.title, gap.topic ?? context.corpus?.input.topic ?? '', sourceClaims) ? sourceClaims : [];
  }
  if (!origin) support = [];
  const corroborated = origin === 'corpus_pattern' &&
    recurringLimitations(context, support).some(candidate => candidate.evidenceIds.length >= 2);
  const conflicting = Boolean(opposing.length && support.some(item =>
    opposing.some(counter => compatibleDisagreement(item, counter, context))));
  if (origin === 'inferred_opportunity' && !gap.proposedBy && !conflicting) support = [];
  const publications = new Set(support.map(item => item.paperId));
  const families = new Set(support.map(item => context.families.get(item.paperId)).filter(Boolean));
  const relatedPapers = [...new Set([...support, ...opposing].map(item => item.paperId))]
    .flatMap(id => context.papers.get(id) ?? []);
  const seenRelationships = new Set<string>();
  const possibleRelationships = relatedPapers.flatMap(paper => [...context.papers.values()].flatMap(target => {
    if (paper.id === target.id) return [];
    const link = uncertainRelationship(paper, target);
    if (!link) return [];
    const key = [link.kind, ...[paper.id, target.id].sort()].join('|');
    if (seenRelationships.has(key)) return [];
    seenRelationships.add(key);
    return [{ first: paper.title, second: target.title, link }];
  }));
  const byPublication = new Map<string, EvidenceRecord>();
  for (const item of support) {
    const key = publicationIdentity(item, context);
    if (!byPublication.has(key)) byPublication.set(key, item);
  }
  const studies = [...byPublication.values()];
  const linkedFullText = support.some(item => item.accessLevel === 'partial');
  const question = origin === 'ai_question' || Boolean(gap.proposedBy);
  const main = corroborated && !opposing.length && !gap.review?.needsReview;
  const confirmable = !opposing.length && (author || corroborated) && support.length > 0 && !question;
  const evidenceKey = JSON.stringify({
    origin, dimensions: gap.dimensions, topic: context.corpus?.input.topic, confirmable,
    sources: [...support, ...opposing].map(item => [
      item.id, item.paperId, item.sourceUrl, item.provider, item.providerRecordId, item.section, item.locator,
      item.excerpt, publicationIdentity(item, context), item.licenseUrl, oppositionIds.has(item.id),
    ]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    possibleRelationships: possibleRelationships.map(({ link }) => [link.kind, link.relatedDoi, link.relatedPaperId]),
  });
  const decisionCurrent = gap.review?.evidenceKey === evidenceKey && !gap.review.needsReview;
  const outcome = gap.status === 'rejected' || (decisionCurrent && gap.review?.state === 'rejected') ? 'Rejected by reviewer'
    : !support.length ? 'Insufficient evidence'
    : conflicting || opposing.length ? 'Conflicting or inconclusive evidence'
    : decisionCurrent && confirmable && gap.review?.state === 'confirmed' ? 'Confirmed within this reviewed corpus'
    : main ? 'Corroborated pattern within retrieved publications'
    : author ? 'Source-supported author statement'
    : question ? 'Suggested question requiring verification' : 'Preliminary candidate';
  return {
    origin, outcome, evidenceKey, decisionCurrent, confirmable, support, opposing, studies, main, conflicting, question,
    authorReported: author, linkedFullText, publicationCount: publications.size,
    knownFamilies: families.size, possibleRelationships,
    independence: 'Study independence is unknown. Publication identifiers and version links do not establish separate cohorts.',
    confidence: !support.length ? 'Insufficient' : opposing.length ? 'Inconclusive'
      : main ? 'Corroborated within this corpus' : linkedFullText && author ? 'Source supported' : 'Preliminary',
    opportunity: conflicting ? 'Check effect estimates, adjustment, follow-up and uncertainty in both sources before proposing a comparison.'
      : question ? 'Verify each cited source and define the outcome and comparison before planning a study.'
      : 'Check recent papers for the same population, method and outcome. Verify whether they address the stated limitation.',
    rank: !support.length ? 0 : opposing.length ? 2 : main ? 5 : author ? 4 : question ? 1 : 3,
  };
}

export function decideGap(gap: ResearchGapRecord, evidence: EvidenceRecord[], context: EvidenceContext,
  state: GapReviewState, notes: string, updatedAt: string): ResearchGapRecord | undefined {
  const assessment = assessResearchGap(gap, evidence, context);
  if (state === 'confirmed' && (!assessment.confirmable || gap.status === 'rejected' ||
      (gap.review?.state === 'rejected' && assessment.decisionCurrent))) return;
  return { ...gap, status: state === 'rejected' ? 'rejected' : state === 'confirmed' ? 'reviewed' : 'source_linked',
    review: { state, notes: notes.trim().slice(0, 2000), updatedAt, evidenceKey: assessment.evidenceKey } };
}
