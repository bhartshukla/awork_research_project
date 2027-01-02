import { expect, it } from 'vitest';
import { mergeCorpusPapers, publicationFamilies } from '../features/research/session/corpusMerge';
import { applyLiteratureResponse } from '../features/research/session/corpusSession';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import { migrateSession } from '../features/research/session/sessionMigrations';
import type { PaperRelationship } from '../features/research/session/types';
import { DEFAULT_INPUT, FIXED_NOW, makeCorpus, makeSamplePapers, makeSearchResponse } from './fixtures/literature';

it('reuses saved publication IDs, keeps unrelated records and resolves version links after refresh', () => {
  const [first, second] = makeSamplePapers();
  const saved = { ...first, doi: '10.5555/saved', pmid: '123' };
  const separate = { ...first, id: 'separate-publication', doi: '10.5555/other', pmid: '456' };
  const links: PaperRelationship[] = [{
    kind: 'publication_version', confidence: 'provider_asserted', relatedPaperId: 'new-provider-id',
    relatedDoi: saved.doi, sources: [{ provider: 'crossref', providerId: '10.5555/preprint',
      sourceUrl: 'https://example.org/preprint', signal: 'is_preprint_of: 10.5555/saved' }],
  }];
  const preprint = { ...second, doi: '10.5555/preprint', isPreprint: true, relationships: links };
  const current = makeCorpus({ papers: [saved] });
  const incoming = makeCorpus({ corpusId: 'second-retrieval', papers: [{ ...saved, id: 'new-provider-id' }, separate, preprint] });
  const papers = mergeCorpusPapers(current, incoming);
  expect(papers).toHaveLength(3);
  expect(papers.find(paper => paper.doi === saved.doi)?.id).toBe(saved.id);
  const linked = papers.find(paper => paper.doi === preprint.doi);
  expect(linked?.relationships?.[0].relatedPaperId).toBe(saved.id);
  expect(papers.find(paper => paper.doi === separate.doi)?.id).not.toBe(saved.id);
  const families = publicationFamilies(papers);
  expect(families.get(preprint.id)).toBe(families.get(saved.id));
  expect(families.has(papers.find(paper => paper.doi === separate.doi)!.id)).toBe(false);
  const restored = migrateSession({
    ...createSessionFromInput(DEFAULT_INPUT, FIXED_NOW), corpus: makeCorpus({ papers }),
  });
  expect(restored?.corpus?.papers.find(paper => paper.id === preprint.id)?.relationships).toEqual(linked?.relationships);
});

it('preserves selected papers, notes and original assets after an empty follow-up', () => {
  const [paper] = makeSamplePapers();
  const initial = applyLiteratureResponse(createSessionFromInput(DEFAULT_INPUT, FIXED_NOW),
    makeSearchResponse({ papers: [paper] }), FIXED_NOW);
  const saved = { ...initial, selectedPaperIds: [paper.id], notes: 'Method checked' };
  const updated = applyLiteratureResponse(saved, makeSearchResponse({ papers: [], partial: true }), FIXED_NOW);
  expect(updated.corpus?.papers.map(item => item.id)).toEqual([paper.id]);
  expect(updated.selectedPaperIds).toEqual([paper.id]);
  expect(updated.notes).toBe(saved.notes);
});
