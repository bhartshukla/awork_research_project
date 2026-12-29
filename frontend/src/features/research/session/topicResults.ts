import type { ResearchCorpus, ResearchSession } from './types';

export function topicPapers(corpus: ResearchCorpus) {
  return corpus.papers.filter((paper) => paper.relevance.topicMatch !== false);
}

export function activeTopicResults(session: ResearchSession): ResearchSession {
  const corpus = session.corpus;
  if (!corpus) return session;
  const papers = topicPapers(corpus);
  if (papers.length === corpus.papers.length) return session;
  const ids = new Set(papers.map(({ id }) => id));
  const evidence = session.evidence.filter((item) => ids.has(item.paperId));
  const evidenceIds = new Set(evidence.map(({ id }) => id));
  return {
    ...session,
    corpus: { ...corpus, papers, totalPapers: papers.length },
    papers: session.papers.filter(({ id }) => ids.has(id)),
    evidence,
    gaps: session.gaps.flatMap((gap) => {
      const supporting = gap.evidenceIds.filter((id) => evidenceIds.has(id));
      if (!supporting.length) return [];
      const counterEvidenceIds = gap.counterEvidenceIds?.filter((id) => evidenceIds.has(id));
      if (gap.category === 'Research Contradiction' && !counterEvidenceIds?.length) return [];
      return [{ ...gap, evidenceIds: supporting, counterEvidenceIds }];
    }),
    paperIntelligence: session.paperIntelligence.filter(({ paperId }) => ids.has(paperId)),
    selectedPaperIds: session.selectedPaperIds?.filter((id) => ids.has(id)),
  };
}
