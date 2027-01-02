import { describe, expect, it } from 'vitest';

import {
  applyInputToDraft,
  createDraftSession,
  createSessionFromInput,
  hasResearchWork,
  isHistoryEligible,
  normalizeResearchInput,
  summarizeSession,
} from '../features/research/session/sessionFactory';
import { migrateSession } from '../features/research/session/sessionMigrations';
import { SESSION_SCHEMA_VERSION } from '../features/research/session/types';
import {
  DEFAULT_INPUT,
  makeCorpus,
  makeSamplePapers,
} from './fixtures/literature';

const FIXED_TIME = '2026-01-15T10:00:00.000Z';

describe('research session factory', () => {
  it('preserves the submitted topic and trims optional fields', () => {
    expect(
      normalizeResearchInput({
        topic: '  AI in Indian healthcare  ',
        domain: ' Health Informatics ',
        objective: '',
        keywords: ' AI, healthcare ',
        context: '   ',
      })
    ).toEqual({
      topic: '  AI in Indian healthcare  ',
      domain: 'Health Informatics',
      objective: '',
      keywords: 'AI, healthcare',
      context: '',
    });
  });

  it('creates a fresh draft with all four module datasets empty', () => {
    const draft = createDraftSession(FIXED_TIME);

    expect(draft.schemaVersion).toBe(SESSION_SCHEMA_VERSION);
    expect(draft.id).toMatch(/^session_/);
    expect(draft.status).toBe('draft');
    expect(draft.createdAt).toBe(FIXED_TIME);
    expect(draft.updatedAt).toBe(FIXED_TIME);
    expect(draft.papers).toEqual([]);
    expect(draft.evidence).toEqual([]);
    expect(draft.gaps).toEqual([]);
    expect(draft.comparisons).toEqual([]);
    expect(draft.datasets).toEqual([]);
    expect(draft.chat).toEqual([]);
    expect(hasResearchWork(draft)).toBe(false);
    expect(isHistoryEligible(draft)).toBe(false);
  });

  it('creates a retrieval-ready session from a topic without fabricating results', () => {
    const session = createSessionFromInput(
      {
        topic: 'Climate change and agricultural productivity in India',
      },
      FIXED_TIME
    );

    expect(session.status).toBe('ready_for_retrieval');
    expect(session.input.topic).toBe(
      'Climate change and agricultural productivity in India'
    );
    expect(session.analysisStartedAt).toBeNull();
    expect(session.completedAt).toBeNull();
    expect(session.papers).toEqual([]);
    expect(session.search.providersSearched).toEqual([]);
    expect(hasResearchWork(session)).toBe(true);
    expect(isHistoryEligible(session)).toBe(true);
    expect(summarizeSession(session)).toEqual({
      id: session.id,
      topic: 'Climate change and agricultural productivity in India',
      status: 'ready_for_retrieval',
      updatedAt: FIXED_TIME,
      papersCount: 0,
      gapsCount: 0,
    });
  });

  it('applies input to an existing draft without changing its identity or creation time', () => {
    const draft = createDraftSession(FIXED_TIME);
    const later = '2026-01-15T10:05:00.000Z';

    const updated = applyInputToDraft(draft, { topic: '  Explainable AI  ' }, later);

    expect(updated.id).toBe(draft.id);
    expect(updated.createdAt).toBe(FIXED_TIME);
    expect(updated.updatedAt).toBe(later);
    expect(updated.status).toBe('ready_for_retrieval');
    expect(updated.input.topic).toBe('  Explainable AI  ');
  });
});

describe('session migration boundary', () => {
  it('returns null for non-object records and unknown future schema versions', () => {
    expect(migrateSession(null)).toBeNull();
    expect(migrateSession('not-a-session')).toBeNull();
    expect(
      migrateSession({
        schemaVersion: SESSION_SCHEMA_VERSION + 1,
        id: 'future',
        createdAt: FIXED_TIME,
      })
    ).toBeNull();
  });

  it('normalizes missing and invalid fields into safe defaults', () => {
    const migrated = migrateSession({
      schemaVersion: 1,
      id: 'session_legacy',
      status: 'something_unknown',
      createdAt: FIXED_TIME,
      input: { topic: 'Legacy topic', keywords: 42 },
      papers: [
        { id: 'p1', title: 'Valid paper', year: '2024', accessLevel: 'weird' },
        { id: 'missing-title' },
        'invalid',
      ],
      gaps: [{ id: 'g1', title: 'Potential gap', category: 7 }],
    });

    expect(migrated).not.toBeNull();
    expect(migrated?.status).toBe('draft');
    expect(migrated?.updatedAt).toBe(FIXED_TIME);
    expect(migrated?.input).toEqual({
      topic: 'Legacy topic',
      domain: '',
      objective: '',
      keywords: '',
      context: '',
    });
    expect(migrated?.papers).toHaveLength(1);
    expect(migrated?.papers[0].accessLevel).toBe('metadata');
    expect(migrated?.papers[0].year).toBeNull();
    expect(migrated?.gaps[0].category).toBe('unknown');
    expect(migrated?.comparisons).toEqual([]);
    expect(migrated?.datasets).toEqual([]);
    expect(migrated?.chat).toEqual([]);
  });

  it('migrates a v1 session to schema v2 with no corpus and preserves legacy papers', () => {
    const migrated = migrateSession({
      schemaVersion: 1,
      id: 'session_v1_legacy',
      status: 'completed',
      statusMessage: 'Phase 1 session',
      input: { topic: 'Legacy topic' },
      createdAt: FIXED_TIME,
      updatedAt: FIXED_TIME,
      papers: [
        {
          id: 'p1',
          title: 'Legacy stored paper',
          authors: ['A. Author'],
          year: 2021,
          venue: 'Legacy Journal',
          doi: '10.1000/legacy',
          abstract: 'Legacy abstract',
          sourceUrl: 'https://example.org/legacy',
          providers: ['openalex'],
          accessLevel: 'abstract',
          openAccess: true,
        },
      ],
    });

    expect(migrated).not.toBeNull();
    expect(migrated?.schemaVersion).toBe(2);
    expect(migrated?.corpus).toBeNull();
    expect(migrated?.status).toBe('completed');
    expect(migrated?.papers).toEqual([
      {
        id: 'p1',
        title: 'Legacy stored paper',
        authors: ['A. Author'],
        year: 2021,
        venue: 'Legacy Journal',
        doi: '10.1000/legacy',
        abstract: 'Legacy abstract',
        sourceUrl: 'https://example.org/legacy',
        providers: ['openalex'],
        accessLevel: 'abstract',
        openAccess: true,
      },
    ]);
  });

  it('normalizes a stored v2 corpus and forces honest full-text and access flags', () => {
    const papers = makeSamplePapers();
    const tamperedAccess = {
      ...papers[0].access,
      fullTextRetrieved: true,
      verifiedOpenAccess: true,
      openAccessClaims: [],
      openAccessStatus: 'unknown',
    };
    const corpus = makeCorpus({
      papers: [papers[0]],
      totalPapers: 99,
      fullTextRetrieved: true,
    });
    const migrated = migrateSession({
      schemaVersion: 2,
      id: 'session_v2',
      status: 'completed',
      statusMessage: 'Retrieved',
      createdAt: FIXED_TIME,
      updatedAt: FIXED_TIME,
      input: DEFAULT_INPUT,
      corpus: {
        ...corpus,
        fullTextRetrieved: true,
        papers: [{ ...papers[0], access: tamperedAccess }],
      },
      papers: [],
    });

    expect(migrated?.schemaVersion).toBe(2);
    expect(migrated?.corpus).not.toBeNull();
    expect(migrated?.corpus?.fullTextRetrieved).toBe(false);
    expect(migrated?.corpus?.totalPapers).toBe(1);
    expect(migrated?.corpus?.papers[0].access.fullTextRetrieved).toBe(false);
    // No provider claim backs the stored flag, so OA cannot stay "verified".
    expect(migrated?.corpus?.papers[0].access.verifiedOpenAccess).toBeNull();
    expect(migrated?.corpus?.papers[0].access.openAccessStatus).toBe('unknown');
    expect(migrated?.papers).toHaveLength(1);
    expect(migrated?.papers[0].id).toBe(papers[0].id);
    expect(migrated?.papers[0].openAccess).toBeNull();
    expect(migrated?.corpus?.queryPlan.originalTopic).toBe(DEFAULT_INPUT.topic);
    expect(migrated?.corpus?.providerStatuses).toHaveLength(7);
    expect(migrated?.corpus?.papers[0].providerRecords).toHaveLength(3);
  });
});
