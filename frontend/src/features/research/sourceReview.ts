import { analyzeCorpus } from './evidence';
import { evidenceTerms } from './evidenceRelationships';
import { draftStudyQuestions } from './api/assistantApi';
import { searchLiterature } from './api/literatureApi';
import { fetchOpenText } from './api/openTextApi';
import { projectCorpusPapers } from './session/sessionMigrations';
import { externalUrl } from './components/analysisHelpers';
import type { CorpusPaper, EvidenceRecord, LiteratureSearchResponse, OpenText, ResearchCorpus, ResearchGapRecord, ResearchSession } from './session/types';

export async function reviewStudyQuestions(session: ResearchSession, signal: AbortSignal, focus = ''): Promise<ResearchGapRecord[]> {
  const papers = new Map(session.corpus?.papers.filter(({ relevance }) => relevance.topicMatch !== false)
    .map((paper) => [paper.id, paper]));
  const gapSignals = /^(?:Author-reported |Methodology$|Findings$|Study design$)/;
  const focusTerms = [...new Set(focus.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? [])];
  const ranked = session.evidence.flatMap((item) => {
    const paper = papers.get(item.paperId);
    if (!paper || !item.excerpt || item.validationStatus === 'rejected' || !externalUrl(item.sourceUrl) ||
        !gapSignals.test(item.claimType)) return [];
    const excerpt = item.excerpt.toLowerCase();
    const score = paper.relevance.score + 18 * Number(item.claimType.startsWith('Author-reported ')) +
      5 * Number(item.accessLevel === 'partial') + 7 * focusTerms.filter((term) => excerpt.includes(term)).length;
    return [{ item, paper, score }];
  }).sort((a, b) => b.score - a.score);
  const studies = new Set<string>();
  const identifiers = new Set<string>();
  const citations = [];
  for (const { item, paper } of ranked) {
    const study = paper.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 250);
    const doi = paper.doi?.toLowerCase();
    if (!study || studies.has(study) || (doi && identifiers.has(doi)) || item.id.length > 250) continue;
    studies.add(study);
    if (doi) identifiers.add(doi);
    citations.push({ id: item.id, study, title: paper.title.slice(0, 220), excerpt: item.excerpt!.slice(0, 400) });
    if (citations.length === 10) break;
  }
  if (citations.length < 2) return [];
  const existing = session.gaps.filter(({ title }) => title.endsWith('?')).slice(-5).map(({ title }) => title.slice(0, 190));
  const questions = await draftStudyQuestions(session.input.topic, focus.slice(0, 160), citations, existing, signal).catch(() => []);
  signal.throwIfAborted();
  const plan = session.corpus?.queryPlan;
  const anchors = new Set(evidenceTerms([
    session.input.topic,
    ...(plan?.concepts.filter(({ source }) => source === 'topic')
      .flatMap(({ term }) => plan.synonyms[term] ?? []) ?? []),
  ].join(' ')));
  const inScope = questions.filter(({ question }) =>
    !anchors.size || evidenceTerms(question).some((term) => anchors.has(term)));
  return inScope.map(({ question, ids }) => ({
    id: `model-question:${JSON.stringify([...ids].sort())}`,
    title: question,
    category: 'Research question',
    description: 'Check which parts of the question each excerpt supports, then look for recent studies that already address it.',
    status: 'source_linked',
    evidenceIds: ids,
  }));
}

export function mergeStudyQuestions(session: ResearchSession, questions: ResearchGapRecord[]) {
  const sources = new Map(session.evidence.filter((item) => item.validationStatus !== 'rejected' && externalUrl(item.sourceUrl))
    .map((item) => [item.id, item.paperId]));
  const seen = new Set(session.gaps.map(({ id }) => id));
  const titles = new Set(session.gaps.map(({ title }) => title.toLowerCase()));
  return [...session.gaps, ...questions.filter(({ id, title, evidenceIds }) => {
    if (seen.has(id) || titles.has(title.toLowerCase()) || !evidenceIds.every((sourceId) => sources.has(sourceId)) ||
        new Set(evidenceIds.map((sourceId) => sources.get(sourceId))).size < 2) return false;
    seen.add(id);
    titles.add(title.toLowerCase());
    return true;
  })];
}

export function analyzeCorpusForReview(session: ResearchSession) {
  if (!session.corpus) return { evidence: session.evidence, gaps: session.gaps, paperIntelligence: session.paperIntelligence };
  const result = analyzeCorpus(session.corpus, session.openTexts);
  const key = (item: EvidenceRecord) => JSON.stringify([item.paperId, item.claimType, item.section, item.excerpt]);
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
  const oldGaps = new Map(session.gaps.map((gap) => [gap.id, gap]));
  const availableIds = new Set(evidence.map(({ id }) => id));
  return {
    evidence,
    paperIntelligence: result.paperIntelligence.map((profile) => ({ ...profile, evidenceIds: resolve(profile.evidenceIds) })),
    gaps: [...result.gaps.map((gap) => {
      const supporting = resolve(gap.evidenceIds);
      const prior = oldGaps.get(gap.id);
      return {
        ...gap, evidenceIds: supporting, counterEvidenceIds: gap.counterEvidenceIds && resolve(gap.counterEvidenceIds),
        status: prior && prior.evidenceIds.some((id) => supporting.includes(id)) ? prior.status : gap.status,
      };
    }), ...session.gaps.filter((gap) => gap.id.startsWith('model-question:') &&
      gap.evidenceIds.every((id) => availableIds.has(id)))],
  };
}

const paperKeys = (paper: CorpusPaper) => [
  paper.doi && `doi:${paper.doi.toLowerCase()}`,
  paper.pmcid && `pmc:${paper.pmcid}`,
  paper.pmid && `pmid:${paper.pmid}`,
  paper.arxivId && `arxiv:${paper.arxivId}`,
  `title:${paper.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`,
].filter((key): key is string => Boolean(key));

const providerKey = ({ provider, providerId, recordUrl, abstract }: CorpusPaper['providerRecords'][number]) =>
  JSON.stringify([provider, providerId ?? recordUrl, abstract]);

function mergePapers(corpus: ResearchCorpus | null | undefined, supplement: ResearchCorpus | undefined) {
  const papers = [...(corpus?.papers ?? [])];
  const indexes = new Map(papers.flatMap((paper, index) => paperKeys(paper).map((key) => [key, index] as const)));
  let added = 0;
  for (const paper of supplement?.papers ?? []) {
    const found = paperKeys(paper).map((key) => indexes.get(key)).find((index) => {
      if (index === undefined) return false;
      const savedDoi = papers[index].doi;
      return !savedDoi || !paper.doi || savedDoi.toLowerCase() === paper.doi.toLowerCase();
    });
    const index = found ?? papers.length;
    const saved = papers[index];
    if (!saved && paper.relevance.topicMatch !== true) continue;
    if (saved) {
      const knownRecords = new Set(saved.providerRecords.map(providerKey));
      const incomingRecords = paper.providerRecords.filter((record) => !knownRecords.has(providerKey(record)));
      const improveAbstract = paper.abstract && paper.providerRecords.some((record) => record.abstract === paper.abstract) &&
        (!saved.abstract || !saved.providerRecords.some((record) => record.abstract === saved.abstract));
      const promote = paper.relevance.topicMatch === true &&
        (saved.relevance.topicMatch !== true || paper.relevance.score > saved.relevance.score);
      if (incomingRecords.length || improveAbstract || (!saved.pmcid && paper.pmcid) || (!saved.doi && paper.doi) || promote) {
        papers[index] = { ...saved, pmcid: saved.pmcid ?? paper.pmcid, doi: saved.doi ?? paper.doi,
          abstract: improveAbstract ? paper.abstract : saved.abstract,
          providerRecords: [...saved.providerRecords, ...incomingRecords],
          relevance: promote ? paper.relevance : saved.relevance };
      }
    } else {
      if (added >= 48) continue;
      papers.push(paper);
      added++;
    }
    for (const key of paperKeys(paper)) indexes.set(key, index);
  }
  return { papers, added };
}

export async function retrieveReviewSources(session: ResearchSession, signal: AbortSignal, focus: 'gaps' | 'topic',
  initialResponse?: LiteratureSearchResponse, evidenceTerms?: string) {
  const response = initialResponse ?? await searchLiterature({ input: session.input, perProviderLimit: 20,
    evidenceFocus: focus === 'gaps' ? 'gaps' : undefined, evidenceTerms, signal }).catch(() => undefined);
  signal.throwIfAborted();
  const { papers } = mergePapers(session.corpus, response?.corpus);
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
  const providers = response?.providerStatuses.filter(({ status }) => status === 'ok' || status === 'partial').length ?? 0;
  return {
    providers,
    fullTexts: Object.keys(openTexts).length,
    sourceSearchFailed: !providers,
    apply(current: ResearchSession): Partial<ResearchSession> {
      const base = current.corpus ?? response?.corpus;
      if (!base) return {};
      const merged = mergePapers(current.corpus, response?.corpus);
      const refreshed = merged.papers.length !== current.corpus?.papers.length ||
        merged.papers.some((paper, index) => paper !== current.corpus?.papers[index]);
      const queryPlan = providers ? response?.corpus?.queryPlan ?? base.queryPlan : base.queryPlan;
      const corpus = refreshed || queryPlan !== base.queryPlan
        ? { ...base, queryPlan, papers: merged.papers, totalPapers: merged.papers.length,
          updatedAt: response?.corpus.updatedAt ?? base.updatedAt } : base;
      const documents = { ...current.openTexts, ...openTexts };
      return { ...(corpus !== base ? { corpus, papers: projectCorpusPapers(corpus) } : {}), openTexts: documents,
        ...analyzeCorpusForReview({ ...current, corpus, openTexts: documents }) };
    },
  };
}
