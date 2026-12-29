import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

import { migrateSession } from './sessionMigrations';
import {
  SESSION_DB_NAME,
  SESSION_DB_VERSION,
  SESSION_STORE_NAME,
} from './storageKeys';
import type { ResearchSession } from './types';

interface AworkSessionDatabase extends DBSchema {
  sessions: {
    key: string;
    value: ResearchSession;
    indexes: {
      'by-updated-at': string;
    };
  };
}

export type PersistenceErrorCode =
  | 'quota_exceeded'
  | 'storage_unavailable'
  | 'write_failed'
  | 'read_failed';

export class PersistenceError extends Error {
  readonly code: PersistenceErrorCode;

  constructor(message: string, code: PersistenceErrorCode) {
    super(message);
    this.name = 'PersistenceError';
    this.code = code;
  }
}

let databasePromise: Promise<IDBPDatabase<AworkSessionDatabase>> | null = null;

function getDatabase(): Promise<IDBPDatabase<AworkSessionDatabase>> {
  if (!databasePromise) {
    try {
      databasePromise = openDB<AworkSessionDatabase>(
        SESSION_DB_NAME,
        SESSION_DB_VERSION,
        {
          upgrade(database, oldVersion, _newVersion, transaction) {
            if (oldVersion < 1) {
              const store = database.createObjectStore(SESSION_STORE_NAME, {
                keyPath: 'id',
              });
              store.createIndex('by-updated-at', 'updatedAt');
            }
            if (oldVersion >= 1 && oldVersion < 2) {
              // v1 -> v2: add `corpus: null` and schemaVersion 2 in place so
              // existing sessions stay restorable without rerunning searches.
              const store = transaction.objectStore(SESSION_STORE_NAME);
              void (async () => {
                try {
                  let cursor = await store.openCursor();
                  while (cursor) {
                    const migrated = migrateSession(cursor.value);
                    if (migrated) {
                      await cursor.update(migrated);
                    } else {
                      await cursor.delete();
                    }
                    cursor = await cursor.continue();
                  }
                } catch {
                  // Individual records are still normalized by migrateSession on
                  // read; a failed in-place pass must not corrupt stored data.
                }
              })();
            }
          },
        }
      ).catch((error: unknown) => {
        databasePromise = null;
        throw error;
      });
    } catch (error) {
      return Promise.reject(error);
    }
  }
  return databasePromise;
}

function translatePersistenceError(
  error: unknown,
  fallback: string
): PersistenceError {
  if (error instanceof PersistenceError) return error;
  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name?: unknown }).name)
      : '';
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return new PersistenceError(
      'Browser storage is full. Export any work you need and free up site storage before continuing.',
      'quota_exceeded'
    );
  }
  return new PersistenceError(fallback, 'storage_unavailable');
}

export async function getStoredSession(
  sessionId: string
): Promise<ResearchSession | null> {
  try {
    const database = await getDatabase();
    const raw: unknown = await database.get(SESSION_STORE_NAME, sessionId);
    return raw === undefined ? null : migrateSession(raw);
  } catch (error) {
    throw translatePersistenceError(
      error,
      'Could not read this research session from browser storage.'
    );
  }
}

export async function putStoredSession(session: ResearchSession): Promise<void> {
  try {
    const database = await getDatabase();
    await database.put(SESSION_STORE_NAME, session);
  } catch (error) {
    throw translatePersistenceError(
      error,
      'Could not save this research session in browser storage.'
    );
  }
}

export async function deleteStoredSession(sessionId: string): Promise<void> {
  try {
    const database = await getDatabase();
    await database.delete(SESSION_STORE_NAME, sessionId);
  } catch (error) {
    throw translatePersistenceError(
      error,
      'Could not remove this saved session from browser storage.'
    );
  }
}

export async function getAllStoredSessions(): Promise<ResearchSession[]> {
  try {
    const database = await getDatabase();
    const records: unknown[] = await database.getAll(SESSION_STORE_NAME);
    const sessions = records
      .map((record) => migrateSession(record))
      .filter((session): session is ResearchSession => session !== null);
    return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    throw translatePersistenceError(
      error,
      'Could not read saved research sessions from browser storage.'
    );
  }
}

export async function clearStoredSessions(): Promise<void> {
  try {
    const database = await getDatabase();
    await database.clear(SESSION_STORE_NAME);
  } catch (error) {
    throw translatePersistenceError(
      error,
      'Could not clear saved research sessions from browser storage.'
    );
  }
}

export async function closeSessionDatabase(): Promise<void> {
  if (!databasePromise) return;
  try {
    const database = await databasePromise;
    database.close();
  } catch {
    // The connection failed to open; there is nothing to close.
  } finally {
    databasePromise = null;
  }
}

export async function deleteSessionDatabase(): Promise<void> {
  await closeSessionDatabase();
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase(SESSION_DB_NAME);
    request.onblocked = () => reject(new Error('Session database deletion was blocked.'));
    request.onerror = () => reject(request.error ?? new Error('Could not delete session database.'));
    request.onsuccess = () => resolve();
  });
}
