import { analyzeCorpus } from './evidence';
import { searchLiterature } from './api/literatureApi';
import { fetchOpenText } from './api/openTextApi';
import { projectCorpusPapers } from './session/sessionMigrations';
import type { CorpusPaper, EvidenceRecord, LiteratureSearchResponse, OpenText, ResearchCorpus, ResearchSession } from './session/types';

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
  return {
    evidence,
    paperIntelligence: result.paperIntelligence.map((profile) => ({ ...profile, evidenceIds: resolve(profile.evidenceIds) })),
    gaps: result.gaps.map((gap) => {
      const supporting = resolve(gap.evidenceIds);
      const prior = oldGaps.get(gap.id);
      return {
        ...gap, evidenceIds: supporting, counterEvidenceIds: gap.counterEvidenceIds && resolve(gap.counterEvidenceIds),
        status: prior && prior.evidenceIds.some((id) => supporting.includes(id)) ? prior.status : gap.status,
      };
    }),
  };
}

const paperKeys = (paper: CorpusPaper) => [
  paper.doi && `doi:${paper.doi.toLowerCase()}`,
  paper.pmcid && `pmc:${paper.pmcid}`,
  `title:${paper.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()}`,
].filter((key): key is string => Boolean(key));

function mergePapers(corpus: ResearchCorpus | null | undefined, supplement: ResearchCorpus | undefined) {
  const papers = [...(corpus?.papers ?? [])];
  const indexes = new Map(papers.flatMap((paper, index) => paperKeys(paper).map((key) => [key, index] as const)));
  let added = 0;
  for (const paper of supplement?.papers ?? []) {
    if (paper.relevance.topicMatch !== true) continue;
    const found = paperKeys(paper).map((key) => indexes.get(key)).find((index) => index !== undefined);
    const index = found ?? papers.length;
    const saved = papers[index];
    if (saved?.doi && paper.doi && saved.doi !== paper.doi) continue;
    if (saved) {
      const improveAbstract = paper.abstract && paper.providerRecords.some((record) => record.abstract === paper.abstract) &&
        (!saved.abstract || !saved.providerRecords.some((record) => record.abstract === saved.abstract));
      if (improveAbstract || (!saved.pmcid && paper.pmcid) || saved.relevance.topicMatch === false) {
        papers[index] = { ...saved, pmcid: saved.pmcid ?? paper.pmcid,
          abstract: improveAbstract ? paper.abstract : saved.abstract,
          providerRecords: improveAbstract ? [...paper.providerRecords, ...saved.providerRecords] : saved.providerRecords,
          relevance: saved.relevance.topicMatch === false ? paper.relevance : saved.relevance };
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
      || Number(/\breview\b/i.test(b.paper.title)) - Number(/\breview\b/i.test(a.paper.title)))
    .slice(0, 6).map(({ paper }) => paper);
  for (let start = 0; start < selected.length && !signal.aborted; start += 3) {
    await Promise.all(selected.slice(start, start + 3).map(async ({ id, pmcid }) => {
      const document = await fetchOpenText(pmcid!, signal, 10_000).catch(() => undefined);
      if (document) openTexts[id] = document;
    }));
  }
  signal.throwIfAborted();
  return {
    providers: response?.providerStatuses.filter(({ status }) => status === 'ok' || status === 'partial').length ?? 0,
    fullTexts: Object.keys(openTexts).length,
    sourceSearchFailed: !response,
    apply(current: ResearchSession): Partial<ResearchSession> {
      const base = current.corpus ?? response?.corpus;
      if (!base) return {};
      const merged = mergePapers(current.corpus, response?.corpus);
      const refreshed = merged.papers.length !== current.corpus?.papers.length ||
        merged.papers.some((paper, index) => paper !== current.corpus?.papers[index]);
      const corpus = refreshed ? { ...base, papers: merged.papers, totalPapers: merged.papers.length } : base;
      const documents = { ...current.openTexts, ...openTexts };
      return { ...(refreshed ? { corpus, papers: projectCorpusPapers(corpus) } : {}), openTexts: documents,
        ...analyzeCorpusForReview({ ...current, corpus, openTexts: documents }) };
    },
  };
}
