import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';

import {
  clearActiveSessionId,
  DEFAULT_PREFERENCES,
  getActiveSessionId,
  loadPreferences,
  savePreferences,
  setActiveSessionId,
} from '../features/research/session/localStorage';
import { createSessionFromInput } from '../features/research/session/sessionFactory';
import {
  clearStoredSessions,
  deleteStoredSession,
  getAllStoredSessions,
  getStoredSession,
  PersistenceError,
  putStoredSession,
} from '../features/research/session/sessionDb';
import {
  ACTIVE_SESSION_STORAGE_KEY,
  PREFERENCES_STORAGE_KEY,
  SESSION_DB_NAME,
  SESSION_STORE_NAME,
} from '../features/research/session/storageKeys';

describe('lightweight LocalStorage helpers', () => {
  it('stores and clears the active session reference', () => {
    expect(getActiveSessionId()).toBeNull();
    expect(setActiveSessionId('session_123')).toBe(true);
    expect(getActiveSessionId()).toBe('session_123');
    expect(clearActiveSessionId()).toBe(true);
    expect(getActiveSessionId()).toBeNull();
  });

  it('handles unavailable or malformed LocalStorage safely', () => {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, '{bad json');
    expect(loadPreferences()).toEqual(DEFAULT_PREFERENCES);

    window.localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, '   ');
    expect(getActiveSessionId()).toBeNull();
  });

  it('merges saved preferences with defaults', () => {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ keepSessionHistory: false })
    );
    expect(loadPreferences()).toEqual({
      keepSessionHistory: false,
      assistantCollapsed: DEFAULT_PREFERENCES.assistantCollapsed,
    });

    expect(
      savePreferences({ keepSessionHistory: true, assistantCollapsed: false })
    ).toBe(true);
    expect(loadPreferences()).toEqual({
      keepSessionHistory: true,
      assistantCollapsed: false,
    });
  });
});

describe('IndexedDB session store', () => {
  it('persists, reads, sorts and deletes complete session objects', async () => {
    const older = createSessionFromInput(
      { topic: 'Older topic' },
      '2026-01-01T10:00:00.000Z'
    );
    const newer = createSessionFromInput(
      { topic: 'Newer topic' },
      '2026-01-02T10:00:00.000Z'
    );
    newer.notes = 'Saved note';

    await putStoredSession(older);
    await putStoredSession(newer);

    expect(await getStoredSession(older.id)).toEqual(older);
    expect((await getStoredSession(newer.id))?.notes).toBe('Saved note');

    const all = await getAllStoredSessions();
    expect(all.map((session) => session.id)).toEqual([newer.id, older.id]);

    await deleteStoredSession(newer.id);
    expect(await getStoredSession(newer.id)).toBeNull();
    expect((await getAllStoredSessions()).map((session) => session.id)).toEqual([
      older.id,
    ]);

    await clearStoredSessions();
    expect(await getAllStoredSessions()).toEqual([]);
    expect(await getStoredSession(older.id)).toBeNull();
  });

  it('surfaces a typed persistence error for invalid keys', async () => {
    await expect(getStoredSession(undefined as unknown as string)).rejects.toBeInstanceOf(
      PersistenceError
    );
  });

  it('reads v1 sessions while leaving legacy and unsupported rows intact', async () => {
    const rawV1 = {
      schemaVersion: 1,
      id: 'session_v1_legacy',
      status: 'ready_for_retrieval',
      statusMessage: 'Phase 1 session waiting for retrieval.',
      input: {
        topic: 'Legacy topic from v1',
        domain: 'Legacy domain',
        objective: '',
        keywords: '',
        context: '',
      },
      createdAt: '2026-01-05T10:00:00.000Z',
      updatedAt: '2026-01-05T10:00:00.000Z',
      analysisStartedAt: null,
      completedAt: null,
      search: {
        query: '',
        filters: {},
        providersSearched: [],
        providerWarnings: [],
        retrievedAt: null,
      },
      papers: [
        {
          id: 'legacy_paper_1',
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
      evidence: [],
      paperIntelligence: [],
      gaps: [],
      comparisons: [],
      datasets: [],
      chat: [],
      notes: 'keep me',
    };

    const v1Database = await openDB(SESSION_DB_NAME, 1, {
      upgrade(database) {
        const store = database.createObjectStore(SESSION_STORE_NAME, {
          keyPath: 'id',
        });
        store.createIndex('by-updated-at', 'updatedAt');
      },
    });
    await v1Database.put(SESSION_STORE_NAME, rawV1);
    const future = { id: 'future-version', schemaVersion: 99, privateData: ['keep this'] };
    await v1Database.put(SESSION_STORE_NAME, future);
    v1Database.close();

    const restored = await getStoredSession('session_v1_legacy');
    expect(restored).not.toBeNull();
    expect(restored?.schemaVersion).toBe(2);
    expect(restored?.corpus).toBeNull();
    expect(restored?.input.topic).toBe('Legacy topic from v1');
    expect(restored?.papers).toHaveLength(1);
    expect(restored?.papers[0].title).toBe('Legacy stored paper');
    expect(restored?.notes).toBe('keep me');
    expect((await getAllStoredSessions()).map((session) => session.id)).toEqual([
      'session_v1_legacy',
    ]);

    const upgradedDatabase = await openDB(SESSION_DB_NAME, 2);
    const rawAfterUpgrade = (await upgradedDatabase.get(
      SESSION_STORE_NAME,
      'session_v1_legacy'
    )) as Record<string, unknown>;
    expect(await upgradedDatabase.get(SESSION_STORE_NAME, future.id)).toEqual(future);
    upgradedDatabase.close();
    expect(rawAfterUpgrade).toEqual(rawV1);
    expect(
      (rawAfterUpgrade.papers as Array<Record<string, unknown>>)[0].title
    ).toBe('Legacy stored paper');
  });

  it('rejects a stale analysis write without overwriting the newer stored session', async () => {
    const session = createSessionFromInput({ topic: 'Concurrent research' }, '2026-01-01T10:00:00.000Z');
    await putStoredSession(session);
    const recent = { ...session, notes: 'Saved by the other tab' };
    await putStoredSession(recent, session);
    await expect(putStoredSession({ ...session, notes: 'Stale write' }, session))
      .rejects.toMatchObject({ code: 'write_conflict' });
    expect((await getStoredSession(session.id))?.notes).toBe(recent.notes);
  });
});
