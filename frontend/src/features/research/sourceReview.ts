import { analyzeCorpus } from './evidence';
import { evidenceTerms } from './evidenceRelationships';
import { draftStudyQuestions } from './api/assistantApi';
import { searchLiterature } from './api/literatureApi';
import { fetchOpenText } from './api/openTextApi';
import { mergeCorpusPapers } from './session/corpusMerge';
import { projectCorpusPapers } from './session/sessionMigrations';
import { classifyAuthorExcerpt, comparableLimitation, createEvidenceContext, gapKey, hasDirectTopicSupport, normalizedClaim, publicationIdentity, traceEvidence, uncertainRelationship, type EvidenceContext } from './gapEvidence';
import { assessResearchGap, buildResearchGaps, questionHasGrounding } from './gapReasoning';
import type { CorpusPaper, EvidenceRecord, LiteratureSearchResponse, OpenText, ResearchGapRecord, ResearchSession } from './session/types';
export async function reviewStudyQuestions(session: ResearchSession, signal: AbortSignal, focus = ''): Promise<ResearchGapRecord[]> {
  const context = createEvidenceContext(session.corpus, session.openTexts);
  const sources = questionSources(session, context);
  const terms = new Set(evidenceTerms(focus));
  const ranked = [...sources.values()].sort((first, second) =>
    evidenceTerms(second.excerpt!).filter(term => terms.has(term)).length -
    evidenceTerms(first.excerpt!).filter(term => terms.has(term)).length);
  const picked: EvidenceRecord[] = [];
  for (const item of ranked) {
    if (picked.some(existing => publicationIdentity(existing, context) === publicationIdentity(item, context) ||
      uncertainRelationship(context.papers.get(existing.paperId)!, context.papers.get(item.paperId)!))) continue;
    if (item.id.length > 250 || item.excerpt!.length > 800) continue;
    picked.push(item);
    if (picked.length === 8) break;
  }
  const topic = session.input.topic;
  const build = (title: string, ids: string[], proposedBy: 'model' | 'deterministic'): ResearchGapRecord => ({
    id: (proposedBy === 'model' ? 'model-question:' : 'local-question:') + gapKey(JSON.stringify([title, ids])),
    title, topic, proposedBy, category: 'Research question',
    origin: proposedBy === 'model' ? 'ai_question' : 'inferred_opportunity',
    description: 'The linked excerpts motivate a study question. Check the original sources and newer literature before relying on it.',
    status: 'source_linked', evidenceIds: ids,
  });
  if (picked.length >= 2) {
    const citations = picked.map(item => ({ id: item.id, study: publicationIdentity(item, context),
      title: context.papers.get(item.paperId)!.title.slice(0, 220), excerpt: item.excerpt! }));
    const existing = session.gaps.filter(({ title }) => title.endsWith('?')).slice(-5).map(({ title }) => title.slice(0, 190));
    const proposed = await draftStudyQuestions(topic, focus.slice(0, 160), citations, existing, signal).catch(() => []);
    signal.throwIfAborted();
    const valid = proposed.flatMap(({ question, ids }) => {
      const evidence = ids.map(id => sources.get(id));
      return evidence.every(item => item !== undefined) && questionHasGrounding(question, topic, evidence)
        ? [build(question, ids, 'model')] : [];
    });
    if (valid.length) return valid;
  }

  signal.throwIfAborted();
  for (const item of picked) {
    const dimensions = comparableLimitation(item);
    const future = item.excerpt!.match(/\b(?:future|further|additional) (?:work|research|studies) should ([^.!?]{9,90})[.!]?$/i)?.[1];
    const target = dimensions ? dimensions.target + ' ' + dimensions.scope : future;
    if (!target || /[?;:]/.test(target)) continue;
    const subject = topic.replace(/[?!.]+/g, '').trim().slice(0, 90);
    const question = dimensions ? 'For ' + subject + ', what outcome is observed when researchers ' + dimensions.action + ' ' + target + '?'
      : 'For ' + subject + ', what outcome is observed when researchers ' + target + '?';
    if (/^For /i.test(question) && questionHasGrounding(question, topic, [item])) return [build(question, [item.id], 'deterministic')];
  }
  return [];
}

function questionSources(session: ResearchSession, context: EvidenceContext) {
  const excluded = new Set(session.gaps.filter(gap => gap.status === 'rejected' && !gap.proposedBy)
    .flatMap(gap => gap.evidenceIds));
  return new Map(session.evidence.filter(item => !excluded.has(item.id) && classifyAuthorExcerpt(item) &&
    traceEvidence(item, context) && hasDirectTopicSupport(item, context)).map(item => [item.id, item]));
}

export function mergeStudyQuestions(session: ResearchSession, questions: ResearchGapRecord[]) {
  const context = createEvidenceContext(session.corpus, session.openTexts);
  const sources = questionSources(session, context);
  const ids = new Set(session.gaps.map(({ id }) => id));
  const titles = new Set(session.gaps.map(({ title }) => normalizedClaim(title)));
  return [...session.gaps, ...questions.filter(question => {
    const title = normalizedClaim(question.title);
    if (!question.proposedBy || question.topic !== session.input.topic || ids.has(question.id) || titles.has(title)) return false;
    const evidence = question.evidenceIds.map(id => sources.get(id));
    if (!evidence.every(item => item !== undefined) ||
      evidence.length < (question.proposedBy === 'model' ? 2 : 1) ||
      new Set(evidence.map(item => publicationIdentity(item, context))).size !== evidence.length ||
      !questionHasGrounding(question.title, session.input.topic, evidence)) return false;
    if (evidence.some((item, index) => evidence.slice(index + 1).some(other =>
      uncertainRelationship(context.papers.get(item.paperId)!, context.papers.get(other.paperId)!)))) return false;
    ids.add(question.id);
    titles.add(title);
    return true;
  })];
}

export function analyzeCorpusForReview(session: ResearchSession) {
  if (!session.corpus) return { evidence: session.evidence, gaps: session.gaps, paperIntelligence: session.paperIntelligence };
  const result = analyzeCorpus(session.corpus, session.openTexts);
  const key = (item: EvidenceRecord) => JSON.stringify([
    item.paperId, item.claimType, item.section, item.locator, item.excerpt,
    item.provider, item.providerRecordId, item.sourceUrl, item.accessLevel, item.licenseUrl,
  ]);
  const previous = new Map(session.evidence.map((item) => [key(item), item]));
  const originalIds = new Set(session.evidence.map(({ id }) => id));
  const mapped = new Map<string, string>();
  const seen = new Set<string>();
  const evidence = result.evidence.map((item) => {
    const prior = previous.get(key(item));
    let id = prior?.id ?? item.id;
    if (seen.has(id) || (!prior && originalIds.has(id))) id = `${item.id}:review`;
    while (seen.has(id) || (!prior && originalIds.has(id))) id += '-new';
    seen.add(id);
    mapped.set(item.id, id);
    return { ...item, id, validationStatus: prior?.validationStatus ?? item.validationStatus };
  });
  const resolve = (ids: string[]) => ids.map((id) => mapped.get(id) ?? id);
  const context = createEvidenceContext(session.corpus, session.openTexts);
  const previousById = new Map(session.gaps.map(gap => [gap.id, gap]));
  const seenGaps = new Set<string>();
  const signature = (gap: ResearchGapRecord) => JSON.stringify([
    [...gap.evidenceIds].sort(), [...(gap.counterEvidenceIds ?? [])].sort(),
  ]);
  function reconcile(gap: ResearchGapRecord, prior?: ResearchGapRecord): ResearchGapRecord {
    if (!prior) return gap;
    seenGaps.add(prior.id);
    const next = { ...gap, id: prior.id };
    if (prior.review) {
      const assessment = assessResearchGap(next, evidence, context);
      const unchanged = prior.review.evidenceKey === assessment.evidenceKey && !prior.review.needsReview && assessment.support.length > 0;
      return { ...next, status: unchanged ? prior.status : 'source_linked',
        review: { ...prior.review, needsReview: unchanged ? prior.review.needsReview : true } };
    }
    return { ...next, status: signature(prior) === signature(next) ? prior.status : next.status };
  }
  const generated = buildResearchGaps(context, evidence).map(gap => {
    const prior = previousById.get(gap.id) ?? session.gaps.find(candidate =>
      !seenGaps.has(candidate.id) && !candidate.proposedBy && signature(candidate) === signature(gap));
    return reconcile(gap, prior);
  });
  const retained = session.gaps.flatMap(prior => {
    if (seenGaps.has(prior.id)) return [];
    if (prior.proposedBy && assessResearchGap(prior, evidence, context).support.length) {
      return [reconcile(prior, prior)];
    }
    if (prior.review || session.savedGapIds?.includes(prior.id) || prior.status === 'reviewed' || prior.status === 'rejected') {
      return [{ ...prior, superseded: true, review: prior.review && { ...prior.review, needsReview: true } }];
    }
    return [];
  });
  return {
    evidence,
    paperIntelligence: result.paperIntelligence.map((profile) => ({ ...profile, evidenceIds: resolve(profile.evidenceIds) })),
    gaps: [...generated, ...retained],
  };
}

export async function retrieveReviewSources(session: ResearchSession, signal: AbortSignal, focus: 'gaps' | 'topic',
  initialResponse?: LiteratureSearchResponse, evidenceTerms?: string) {
  const response = initialResponse ?? await searchLiterature({ input: session.input, perProviderLimit: 20,
    evidenceFocus: focus === 'gaps' ? 'gaps' : undefined, evidenceTerms, signal }).catch(() => undefined);
  signal.throwIfAborted();
  const papers = mergeCorpusPapers(session.corpus, response?.corpus, true);
  const openTexts: Record<string, OpenText> = {};
  const alreadyCited = new Set(session.evidence.filter((item) => item.claimType.startsWith('Author-reported')
    && item.validationStatus !== 'rejected' && item.sourceUrl).map(({ paperId }) => paperId));
  const terms = [...new Set(evidenceTerms?.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])];
  function coverage(paper: CorpusPaper) {
    const text = `${paper.title} ${paper.abstract ?? ''}`.toLowerCase();
    return terms.filter((term) => text.includes(term)).length;
  }
  const selected = papers.filter((paper) => paper.pmcid && paper.relevance.topicMatch !== false && !session.openTexts?.[paper.id])
    .map((paper) => ({ paper, coverage: coverage(paper) }))
    .sort((a, b) => b.coverage - a.coverage || Number(alreadyCited.has(a.paper.id)) - Number(alreadyCited.has(b.paper.id))
      || (b.paper.relevance.score + 8 * Number(/\breview\b/i.test(b.paper.title))) -
      (a.paper.relevance.score + 8 * Number(/\breview\b/i.test(a.paper.title))))
    .slice(0, 6).map(({ paper }) => paper);
  for (let start = 0; start < selected.length && !signal.aborted; start += 3) {
    await Promise.all(selected.slice(start, start + 3).map(async ({ id, pmcid }) => {
      const document = await fetchOpenText(pmcid!, signal, 10_000).catch(() => undefined);
      if (document) openTexts[id] = document;
    }));
  }
  signal.throwIfAborted();
  const providers = response?.providerStatuses.filter(({ role, status }) => role === 'search' && (status === 'ok' || status === 'partial')).length ?? 0;
  const searchCoverage = {
    searchedAt: response?.generatedAt ?? new Date().toISOString(), providers: response?.providerStatuses ?? [],
    licensedChecks: selected.length, licensedRetrieved: Object.keys(openTexts).length,
    unavailable: !providers, warnings: response?.warnings ?? [],
  };
  return {
    providers,
    fullTexts: Object.keys(openTexts).length,
    sourceSearchFailed: !providers,
    apply(current: ResearchSession): Partial<ResearchSession> {
      const base = current.corpus ?? response?.corpus;
      if (!base) return {};
      const papers = mergeCorpusPapers(current.corpus, response?.corpus, Boolean(current.corpus));
      const refreshed = papers.length !== current.corpus?.papers.length ||
        papers.some((paper, index) => paper !== current.corpus?.papers[index]);
      const queryPlan = providers ? response?.corpus?.queryPlan ?? base.queryPlan : base.queryPlan;
      const corpus = refreshed || queryPlan !== base.queryPlan
        ? { ...base, queryPlan, papers, totalPapers: papers.length,
          updatedAt: response?.corpus.updatedAt ?? base.updatedAt } : base;
      const documents = { ...current.openTexts };
      for (const paper of papers) {
        const document = openTexts[paper.id];
        if (document?.pmcid === paper.pmcid) documents[paper.id] = document;
      }
      return { ...(corpus !== base ? { corpus, papers: projectCorpusPapers(corpus) } : {}), openTexts: documents,
        gapSearchCoverage: searchCoverage,
        ...analyzeCorpusForReview({ ...current, corpus, openTexts: documents }) };
    },
  };
}
