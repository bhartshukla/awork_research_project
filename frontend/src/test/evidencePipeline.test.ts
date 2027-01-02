import { describe, expect, it } from 'vitest';

import { analyzeCorpus, selectComparisonPapers, selectTopicExcerpt } from '../features/research/evidence';
import { answerFromSession } from '../features/research/assistant';
import { describeGap } from '../features/research/gapPresentation';
import { createEvidenceContext } from '../features/research/gapEvidence';
import { applyLiteratureResponse } from '../features/research/session/corpusSession';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import { migrateSession, readOpenText } from '../features/research/session/sessionMigrations';
import { activeTopicResults } from '../features/research/session/topicResults';
import type { CorpusPaper } from '../features/research/session/types';
import { DEFAULT_INPUT, FIXED_NOW, makeCorpus, makeSearchResponse } from './fixtures/literature';

function abstractPaper(paper: CorpusPaper, abstract: string): CorpusPaper {
  return {
    ...paper,
    abstract,
    providerRecords: [{ ...paper.providerRecords[0], abstract }],
  };
}

describe('evidence pipeline', () => {
  it('keeps original Spanish evidence and qualifies an abstract-only gap', () => {
    const base = makeCorpus();
    const method = 'Medimos la temperatura con sensores en 36 calles de la ciudad.';
    const limitation = 'Una limitación fue la falta de mediciones durante la noche.';
    const paper = abstractPaper(base.papers[0], `Métodos: ${method} ${limitation}`);
    const { evidence, gaps } = analyzeCorpus({ ...base, papers: [paper] });
    expect(evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ claimType: 'Methodology', excerpt: method }),
      expect.objectContaining({ claimType: 'Author-reported limitation', excerpt: limitation, accessLevel: 'abstract' }),
    ]));
    expect(describeGap(gaps[0], evidence, createEvidenceContext({ ...base, papers: [paper] }))).toMatchObject({
      confidence: 'Preliminary', linkedFullText: false, authorReported: true, main: false,
    });
  });

  it('prefers a distinct paper with a comparable linked method when relevance is similar', () => {
    const base = makeCorpus();
    const [first, second] = base.papers;
    const papers = [
      abstractPaper({ ...first, relevance: { ...first.relevance, score: 90 } }, 'We used thermal sensors to record temperatures.'),
      abstractPaper({ ...second, relevance: { ...second.relevance, score: 81 } }, 'Results showed higher recorded surface temperatures.'),
      abstractPaper({ ...second, id: 'independent', title: 'A second measurement study', relevance: { ...second.relevance, score: 80 } },
        'We used thermal cameras to record surface temperatures.'),
      { ...second, id: 'metadata', title: 'A title without a source excerpt', abstract: null,
        providerRecords: [], relevance: { ...second.relevance, score: 100 } },
    ];
    const { evidence } = analyzeCorpus({ ...base, papers });
    expect(selectComparisonPapers(papers, evidence, base.queryPlan).map(({ id }) => id)).toEqual([first.id, 'independent']);
  });

  it('reports potentially conflicting findings only with compatible reported study dimensions', () => {
    const base = makeCorpus();
    const positive = 'Street tree canopy was associated with lower pedestrian heat exposure.';
    const negative = 'Street tree canopy was not associated with lower pedestrian heat exposure.';
    const scope = 'Population: adult pedestrians. Setting: residential streets. Design: cross-sectional survey. Measurement: ambient air temperature. ';
    const papers = base.papers.slice(0, 2).map((paper, index) => abstractPaper(paper, scope + (index ? negative : positive)));
    const { gaps, evidence } = analyzeCorpus({ ...base, papers });
    const disagreement = gaps.find(({ category }) => category === 'Research Contradiction');
    expect(disagreement).toBeDefined();
    expect(describeGap(disagreement!, evidence, createEvidenceContext({ ...base, papers }))).toMatchObject({
      main: false, conflicting: true,
      studies: [expect.objectContaining({ excerpt: positive })],
      opposing: [expect.objectContaining({ excerpt: negative })],
    });
  });
  it('extracts benchmark methods, measured outcomes and stated limits for on-device evaluation', () => {
    const base = makeCorpus();
    const limitation = 'We did not measure energy consumption on battery-powered hardware.';
    const paper = abstractPaper(base.papers[0], [
      'We benchmark small language models on two mobile devices.',
      'The optimized model achieved 20 ms per token.',
      limitation,
    ].join(' '));
    const unrelatedLimitation = 'We did not include speech recognition in this study.';
    const unrelatedPaper = abstractPaper({
      ...base.papers[1], relevance: { ...base.papers[1].relevance, topicMatch: false },
    }, unrelatedLimitation);
    const result = analyzeCorpus({ ...base, papers: [paper, unrelatedPaper], queryPlan: {
      ...base.queryPlan,
      originalTopic: 'Small language model efficiency on edge devices',
      concepts: [
        { term: 'small language model', weight: 3, source: 'topic' },
        { term: 'resource constrained device', weight: 3, source: 'topic' },
      ],
    } });
    expect(result.paperIntelligence[0].fields.Methodology).toContain('We benchmark');
    expect(result.paperIntelligence[0].fields.Findings).toContain('20 ms');
    const gap = result.gaps.find(({ origin }) => origin === 'author_limitation');
    expect(result.evidence.find(({ id }) => id === gap?.evidenceIds[0])).toMatchObject({
      excerpt: limitation, sourceUrl: expect.stringMatching(/^https:/),
    });
    expect(result.gaps).toHaveLength(1);
  });

  it('keeps a limitation and a related future direction separate when their meaning and conditions differ', () => {
    const base = makeCorpus();
    const excerpts = ['We did not measure capillary hysteresis in the material.',
      'Further studies should evaluate capillary hysteresis across humidity cycles.'];
    const papers = base.papers.slice(0, 2).map((paper, index) => abstractPaper(paper, excerpts[index]));
    const result = analyzeCorpus({ ...base, papers, queryPlan: {
      ...base.queryPlan,
      originalTopic: 'Humidity cycles in porous mineral samples',
      concepts: [
        { term: 'humidity cycles', weight: 3, source: 'topic' },
      ],
    } });
    expect(result.gaps.map(({ origin }) => origin)).toEqual(['author_limitation', 'author_future']);
    expect(result.gaps.map(({ description }) => description)).toEqual(excerpts);
  });

  it('does not promote repeated uncertainty wording or the shared topic into a corroborated gap', () => {
    const base = makeCorpus();
    const excerpts = ['The limits of capillary transport remain unclear in mineral foams.',
      'The effects of capillary transport remain unclear in hardwood panels.'];
    const papers = base.papers.slice(0, 2).map((paper, index) => abstractPaper(paper, excerpts[index]));
    const result = analyzeCorpus({ ...base, papers, queryPlan: { ...base.queryPlan, originalTopic: 'Capillary transport' } });
    expect(result.gaps).toHaveLength(2);
    expect(result.gaps.every(({ evidenceIds }) => evidenceIds.length === 1)).toBe(true);
  });

  it('excludes broader papers from evidence without removing their saved records', () => {
    const base = makeCorpus();
    const excerpt = 'Future work should use external validation.';
    const [focused, broader] = base.papers.slice(0, 2).map((paper, index) => ({
      ...abstractPaper(paper, excerpt),
      relevance: { ...paper.relevance, topicMatch: index === 0 },
    }));
    const response = makeSearchResponse({ papers: [focused, broader], totalPapers: 2 });
    const session = applyLiteratureResponse(createSessionFromInput(DEFAULT_INPUT), response, FIXED_NOW);
    expect(session.corpus?.papers).toHaveLength(2);
    expect(activeTopicResults(session).corpus?.papers.map(({ id }) => id)).toEqual([focused.id]);
    expect(session.evidence.map(({ paperId }) => paperId)).toEqual([focused.id]);
  });

  it('previews an exact abstract sentence that covers the topic instead of generic background', () => {
    const base = makeCorpus();
    const plan = { ...base.queryPlan, concepts: [
      { term: 'street trees', source: 'topic', weight: 3 },
      { term: 'heat exposure', source: 'topic', weight: 3 },
    ] };
    const direct = 'Street trees reduced measured heat exposure along shaded paths.';
    expect(selectTopicExcerpt(`Many cities are adapting to warmer summers. ${direct}`, plan)).toBe(direct);
  });

  it('retains exact repeated excerpts from separate sources without treating shared wording as corroboration', () => {
    const base = makeCorpus();
    const excerpt = 'A limitation of this study was the small sample size.';
    const papers = base.papers.slice(0, 2).map((paper) =>
      abstractPaper(paper, `Methods: We used a cross-sectional design. Limitations: ${excerpt}`));
    const response = makeSearchResponse({ papers, totalPapers: papers.length });
    const session = applyLiteratureResponse(createSessionFromInput(DEFAULT_INPUT), response, FIXED_NOW);
    expect(session.gaps.map(({ origin }) => origin)).toEqual(['author_limitation', 'author_limitation']);
    const ids = new Set(session.gaps.flatMap(gap => gap.evidenceIds));
    const supporting = session.evidence.filter(({ id }) => ids.has(id));
    expect(supporting.map(({ excerpt: value }) => value)).toEqual([excerpt, excerpt]);
    expect(supporting.every(({ sourceUrl, section, accessLevel }) =>
      sourceUrl?.startsWith('https://') && section === 'Abstract' && accessLevel === 'abstract')).toBe(true);
    const restored = migrateSession(JSON.parse(JSON.stringify(session)));
    expect(restored?.gaps).toEqual(session.gaps);
    expect(restored?.evidence).toEqual(session.evidence);
  });

  it('links complete sentences from a legacy provider snapshot and excludes its unverified tail', () => {
    const base = makeCorpus();
    const limitation = 'A limitation of this study was the small sample size.';
    const filler = 'The team collected additional observations during the study. '.repeat(25);
    const tail = 'Future work should use external validation.';
    const abstract = `${limitation} ${filler}${tail}`;
    const paper = abstractPaper(base.papers[0], abstract);
    paper.providerRecords[0].abstract = `${abstract.slice(0, 1200)}…`;
    const result = analyzeCorpus({ ...base, papers: [paper] });
    expect(result.evidence).toEqual(expect.arrayContaining([
      expect.objectContaining({ excerpt: limitation, sourceUrl: expect.stringMatching(/^https:/) }),
    ]));
    expect(result.evidence.some(({ excerpt }) => excerpt === tail)).toBe(false);
  });

  it('abstains on opposing associations with missing context and refuses unattested abstracts', () => {
    const base = makeCorpus();
    const first = abstractPaper(base.papers[0], 'Results: Soil moisture was associated with crop yield.');
    const second = abstractPaper(base.papers[1], 'Results: Soil moisture was not associated with crop yield.');
    const unsupported = { ...base.papers[2], abstract: 'Future work should create larger datasets.', providerRecords: [] };
    const result = analyzeCorpus({ ...base, papers: [first, second, unsupported] });
    const disagreement = result.gaps.find(({ category }) => category === 'Research Contradiction');
    expect(disagreement).toBeUndefined();
    expect(result.evidence.filter(item => item.claimType === 'Findings')).toHaveLength(2);
    expect(result.evidence.some(({ paperId }) => paperId === unsupported.id)).toBe(false);
  });

  it('does not turn different cost-related statements into a recurring limitation and ignores numbered headings', () => {
    const base = makeCorpus();
    const first = abstractPaper(base.papers[0], 'Despite growing demand, significant uncertainties persist regarding recycling costs in emerging economies.');
    const second = abstractPaper(base.papers[1], 'The review highlights key challenges in recycling, including high process costs.');
    const third = abstractPaper(base.papers[2], 'Results: Abstract 4. Results 5.1. Importance Comparison Between Genotype and Environment');
    const result = analyzeCorpus({ ...base, papers: [first, second, third] });
    expect(result.gaps.map(({ origin }) => origin)).toEqual(['author_future']);
    expect(result.gaps[0]?.evidenceIds).toHaveLength(1);
    expect(result.evidence.some(({ paperId, claimType }) => paperId === third.id && claimType === 'Findings')).toBe(false);
  });

  it('keeps the assistant within the saved topic and excludes a rejected candidate', () => {
    const base = makeCorpus();
    const paper = abstractPaper(base.papers[0], 'Future work should use external validation.');
    const session = applyLiteratureResponse(createSessionFromInput(DEFAULT_INPUT),
      makeSearchResponse({ papers: [paper], totalPapers: 1 }), FIXED_NOW);
    const first = answerFromSession(session, 'Explain a research gap');
    expect(first.sourceIds).toHaveLength(1);
    const followUp = answerFromSession({ ...session, chat: [first] }, 'What supports this gap?');
    expect(followUp.sourceIds).toEqual(first.sourceIds);
    const rejected = { ...session, gaps: session.gaps.map((gap) => ({ ...gap, status: 'rejected' })) };
    expect(answerFromSession(rejected, 'Explain a research gap').sourceIds).toEqual([]);
  });

  it('finds a reported open question in licensed full text when the abstract has no gap signal', () => {
    const base = makeCorpus();
    const paper = abstractPaper({ ...base.papers[0], pmcid: 'PMC123' }, 'We compared diagnosis procedures across the available records.');
    const excerpt = 'Evidence remains scarce regarding validation across small rural clinics.';
    const openText = {
      pmcid: 'PMC123', sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC123/',
      licenseUrl: 'https://creativecommons.org/licenses/by/4.0/', sections: [{ title: 'Discussion', text: excerpt }],
    };
    expect(readOpenText(openText)).toEqual(openText);
    expect(readOpenText({ ...openText, sourceUrl: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC124/' })).toBeUndefined();
    const result = analyzeCorpus({ ...base, papers: [paper] }, { [paper.id]: openText });
    expect(result.gaps).toHaveLength(1);
    expect(result.evidence).toContainEqual(expect.objectContaining({
      id: result.gaps[0].evidenceIds[0], excerpt, sourceUrl: openText.sourceUrl,
      licenseUrl: openText.licenseUrl, claimType: 'Author-reported uncertainty',
    }));
  });

  it('does not label a purpose statement as a gap just because it appears under Limitations', () => {
    const base = makeCorpus();
    const purpose = 'The purpose of our scoping review is to describe the available studies.';
    const limitation = 'The review excluded studies published in languages other than English.';
    const paper = abstractPaper(base.papers[0], `Limitations: ${purpose} ${limitation}`);
    const result = analyzeCorpus({ ...base, papers: [paper] });
    const gapEvidence = result.evidence.filter(({ id }) => result.gaps.some(({ evidenceIds }) => evidenceIds.includes(id)));
    expect(gapEvidence.map(({ excerpt }) => excerpt)).toEqual([limitation]);
  });
});
