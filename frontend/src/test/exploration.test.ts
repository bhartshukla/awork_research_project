import { describe, expect, it } from 'vitest';
import { answerFromSession, assistantIntent } from '../features/research/assistant';

import { currentDatasets, mergeDatasetResults } from '../features/research/datasetResults';
import { createEvidenceContext } from '../features/research/gapEvidence';
import { makeCorpus } from './fixtures/literature';
import { describeGap } from '../features/research/gapPresentation';
import { mergeStudyQuestions } from '../features/research/sourceReview';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import { migrateSession } from '../features/research/session/sessionMigrations';
import type { DatasetRecord, EvidenceRecord, ResearchGapRecord } from '../features/research/session/types';

const now = '2026-01-01T00:00:00Z';

it('uses the previously cited dataset to answer a licensing follow-up', () => {
  const session = createSessionFromInput({ topic: 'Forest cover' }, now);
  session.datasets = [{ ...dataset('Forest cover measurements'), license: 'CC BY 4.0' }, dataset('Other forest record')];
  session.chat = [
    { id: 'question', role: 'user', content: 'Find datasets', sourceIds: [], createdAt: now },
    { id: 'answer', role: 'assistant', content: 'Found one record.', sourceIds: [session.datasets[0].id], createdAt: now },
  ];
  expect(assistantIntent(session, 'What is its license?').datasetQuestion).toBe(true);
  expect(answerFromSession(session, 'What is its license?')).toMatchObject({
    sourceIds: [session.datasets[0].id], content: expect.stringContaining('CC BY 4.0'),
  });
});

function dataset(id: string): DatasetRecord {
  return { id, name: id, repository: 'Zenodo', topicMatch: true, sourceUrl: null, description: null, license: null };
}

function evidence(id: string, paperId: string, sourceUrl = 'https://example.org/paper'): EvidenceRecord {
  return { id, paperId, sourceUrl, provider: 'openalex', doi: null, locator: 'Abstract', section: 'Abstract',
    claimType: 'Author-reported limitation', excerpt: 'We did not measure pedestrian air temperature in residential streets.',
    accessLevel: 'abstract', validationStatus: 'source_linked' };
}

function sourcedCorpus(items: EvidenceRecord[]) {
  const base = makeCorpus();
  return { ...base, papers: [...new Map(items.map(item => [item.paperId, item])).values()].map((item, index) => {
    const paper = base.papers[index];
    const record = paper.providerRecords[0];
    return { ...paper, id: item.paperId, doi: item.doi, abstract: item.excerpt,
      providerRecords: [{ ...record, provider: 'openalex' as const, landingPageUrl: item.sourceUrl, abstract: item.excerpt }] };
  }) };
}

describe('gap presentation', () => {
  const gap: ResearchGapRecord = { id: 'gap', evidenceIds: ['one', 'two', 'three', 'invalid'],
    title: 'Repeated measurements', description: 'The authors flag longitudinal coverage.',
    category: 'Methodological Gap', status: 'source_linked', origin: 'author_limitation' };

  it('counts traceable publication records separately from excerpts and excludes rejected or unsafe sources', () => {
    const first = evidence('one', 'paper-1');
    const duplicate = evidence('two', 'paper-1');
    const second = evidence('three', 'paper-2');
    const invalid = evidence('invalid', 'paper-3', 'javascript:alert(1)');
    const context = createEvidenceContext(sourcedCorpus([first, second, invalid]));
    const partial = describeGap(gap, [first, duplicate, { ...second, validationStatus: 'rejected' }, invalid], context);
    expect(partial).toMatchObject({ main: false, studies: [first], support: [first, duplicate], publicationCount: 1 });
    expect(describeGap(gap, [first, duplicate, second, invalid], context)).toMatchObject({
      main: false, studies: [first, second], publicationCount: 2, independence: expect.stringContaining('unknown'),
    });
  });

  it('does not count bibliographic copies of a DOI as corroboration', () => {
    const first = { ...evidence('one', 'abstract'), doi: '10.1000/article' };
    const second = { ...evidence('two', 'repository-record'), doi: '10.1000/ARTICLE' };
    const context = createEvidenceContext(sourcedCorpus([first, second]));
    expect(describeGap(gap, [first, second], context)).toMatchObject({ main: false, studies: [first] });
  });

  it('prevents a counter-excerpt from also being used as support', () => {
    const first = evidence('one', 'paper-1');
    const counter = evidence('two', 'paper-2');
    const context = createEvidenceContext(sourcedCorpus([first, counter]));
    const detail = describeGap({ ...gap, counterEvidenceIds: [counter.id] }, [first, counter], context);
    expect(detail).toMatchObject({ main: false, confirmable: false, support: [first], opposing: [counter] });
  });

  it('keeps sourced model suggestions separate and rejects missing, stale or rejected citations', () => {
    const first = evidence('one', 'paper-1');
    const second = { ...evidence('two', 'paper-2'),
      excerpt: 'We did not measure pedestrian air temperature under tree shade in residential streets.' };
    const session = { ...createSessionFromInput({ topic: 'Tree shade and heat' }, now),
      corpus: sourcedCorpus([first, second]), evidence: [first, second] };
    const question: ResearchGapRecord = { ...gap, id: 'model-question:one-two', evidenceIds: ['one', 'two'],
      proposedBy: 'model', origin: 'ai_question', topic: session.input.topic,
      title: 'How does tree shade affect pedestrian air temperature in residential streets?' };
    const context = createEvidenceContext(session.corpus);
    expect(mergeStudyQuestions(session, [question, question])).toEqual([question]);
    expect(describeGap(question, session.evidence, context)).toMatchObject({ question: true, main: false, studies: [first, second] });
    const rejected = { ...session, evidence: [first, { ...second, validationStatus: 'rejected' as const }] };
    expect(mergeStudyQuestions(rejected, [question])).toEqual([]);
    expect(describeGap(question, rejected.evidence, context).studies).toEqual([]);
    expect(mergeStudyQuestions(session, [{ ...question, evidenceIds: ['one', 'missing'] }])).toEqual([]);
    expect(mergeStudyQuestions({ ...session, evidence: [first, { ...second, excerpt: 'We did not measure pedestrian air temperature in transit tunnels.' }] }, [question])).toEqual([]);
  });
});

describe('dataset topic isolation', () => {
  it('hides duplicate versions in search without dropping cited records', () => {
    const session = createSessionFromInput({ topic: 'Crop yield' }, now);
    const family = '10.5281/zenodo.100';
    session.datasets = [
      { ...dataset('current'), doi: '10.5281/zenodo.102', versionFamily: family },
      { ...dataset('cited'), doi: '10.5281/zenodo.101', versionFamily: family },
    ];
    session.chat = [{ id: 'message', role: 'assistant', content: 'Cited earlier version', sourceIds: ['cited'], createdAt: now }];
    expect(currentDatasets(session).map(({ id }) => id)).toEqual(['current']);
    expect(migrateSession(session)?.datasets.map(({ id, versionFamily }) => [id, versionFamily]))
      .toEqual([['current', family], ['cited', family]]);
  });
  it('keeps cited and shortlisted records available while changing visible results', () => {
    const session = createSessionFromInput({ topic: 'Rainfall' }, now);
    const first = { ...session, datasets: [dataset('retained'), dataset('discarded')], datasetShortlist: ['retained'] };
    const second = { ...first, ...mergeDatasetResults(first, {
      state: { topic: 'Solar energy', query: 'Solar energy', page: 1, statuses: [], retrievedAt: now },
      datasets: [dataset('current')],
    }) };
    expect(second.datasets.map(({ id }) => id)).toEqual(['retained', 'current']);
    expect(currentDatasets(second).map(({ id }) => id)).toEqual(['current']);
    expect(migrateSession(second)?.datasetSearch?.resultIds).toEqual(['current']);
  });

  it('appends additional pages only for the same search', () => {
    const session = createSessionFromInput({ topic: 'Rainfall' }, now);
    const previous = { ...session, datasets: [dataset('first')],
      datasetSearch: { topic: 'Rainfall', query: 'Rainfall', page: 1, statuses: [], retrievedAt: now, resultIds: ['first'] } };
    const updates = mergeDatasetResults(previous, { state: { ...previous.datasetSearch, page: 2 }, datasets: [dataset('second')] });
    expect(currentDatasets({ ...previous, ...updates }).map(({ id }) => id)).toEqual(['first', 'second']);
  });
});
