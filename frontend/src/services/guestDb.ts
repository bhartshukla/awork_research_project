/**
 * Lightweight IndexedDB persistence for the local workspace.
 *
 * Guest/dev research data is stored in the browser so work survives refreshes
 * and temporary backend outages. Records are namespaced by the active
 * workspace identity (`getActiveScope`) so switching guest/dev identities
 * never exposes another identity's cached records.
 *
 * Firestore/Firebase is intentionally not used in guest mode.
 */
import { getActiveScope } from './guestIdentity';

export const GUEST_DB_NAME = 'awork_re_guest_workspace';
export const GUEST_DB_VERSION = 2;

export type GuestStoreName =
  | 'projects'
  | 'papers'
  | 'notes'
  | 'reports'
  | 'preferences'
  | 'activity'
  | 'datasets';

export const GUEST_STORES: GuestStoreName[] = [
  'projects',
  'papers',
  'notes',
  'reports',
  'preferences',
  'activity',
  'datasets',
];

interface ScopedRecord {
  id: string;
  __aworkScope?: string;
  __aworkRecordId?: string;
  [key: string]: unknown;
}

let dbPromise: Promise<IDBDatabase> | null = null;
let dbPromiseScope: string | null = null;

function storageKey(scope: string, id: string): string {
  return `${encodeURIComponent(scope)}::${id}`;
}

function wrapRecord<T extends { id: string }>(scope: string, value: T): ScopedRecord {
  return {
    ...value,
    id: storageKey(scope, value.id),
    __aworkScope: scope,
    __aworkRecordId: value.id,
  };
}

function decodeRecord<T>(record: ScopedRecord): T {
  const { __aworkScope: _scope, __aworkRecordId, ...rest } = record;
  void _scope;
  return {
    ...rest,
    id: typeof __aworkRecordId === 'string' ? __aworkRecordId : record.id,
  } as T;
}

function openDb(scope: string): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this browser'));
  }
  if (!dbPromise || dbPromiseScope !== scope) {
    dbPromiseScope = scope;
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(GUEST_DB_NAME, GUEST_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        const transaction = request.transaction;
        const existing = new Set(Array.from(db.objectStoreNames));

        for (const store of GUEST_STORES) {
          if (!existing.has(store)) {
            db.createObjectStore(store, { keyPath: 'id' });
          }
        }

        // Migrate legacy (v1) unscoped records into the active identity scope.
        if (transaction) {
          for (const storeName of existing) {
            if (!GUEST_STORES.includes(storeName as GuestStoreName)) continue;
            const store = transaction.objectStore(storeName);
            const read = store.getAll();
            read.onsuccess = () => {
              const records = (read.result || []) as ScopedRecord[];
              const legacy = records.filter((r) => !r.__aworkScope);
              if (legacy.length === 0) return;
              store.clear();
              for (const item of records) {
                const record = item.__aworkScope
                  ? item
                  : wrapRecord(scope, { ...item, id: item.__aworkRecordId || item.id });
                store.put(record);
              }
            };
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Unable to open guest database'));
      request.onblocked = () => reject(new Error('Guest database upgrade is blocked by another tab'));
    }).catch((error) => {
      dbPromise = null;
      dbPromiseScope = null;
      throw error;
    });
  }
  return dbPromise as Promise<IDBDatabase>;
}

function tx<T>(
  store: GuestStoreName,
  mode: IDBTransactionMode,
  run: (objectStore: IDBObjectStore) => IDBRequest<T>,
  scope: string
): Promise<T> {
  return openDb(scope).then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        let result: T;
        let requestDone = false;
        const transaction = db.transaction(store, mode);
        const request = run(transaction.objectStore(store));
        request.onsuccess = () => {
          result = request.result;
          requestDone = true;
        };
        request.onerror = () => reject(request.error ?? new Error('Guest database operation failed'));
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () =>
          reject(transaction.error ?? new Error('Guest database transaction failed'));
        transaction.onabort = () => {
          if (!requestDone) {
            reject(transaction.error ?? new Error('Guest database transaction aborted'));
          }
        };
      })
  );
}

export function guestGetAll<T>(store: GuestStoreName): Promise<T[]> {
  const scope = getActiveScope();
  return tx<ScopedRecord[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<ScopedRecord[]>, scope).then(
    (records) =>
      records
        .filter((record) => record.__aworkScope === scope)
        .map((record) => decodeRecord<T>(record))
  );
}

export function guestGet<T>(store: GuestStoreName, id: string): Promise<T | undefined> {
  const scope = getActiveScope();
  return tx<ScopedRecord | undefined>(
    store,
    'readonly',
    (s) => s.get(storageKey(scope, id)) as IDBRequest<ScopedRecord | undefined>,
    scope
  ).then((record) => (record ? decodeRecord<T>(record) : undefined));
}

export function guestPut<T>(store: GuestStoreName, value: T & { id: string }): Promise<IDBValidKey> {
  const scope = getActiveScope();
  return tx<IDBValidKey>(store, 'readwrite', (s) => s.put(wrapRecord(scope, value)), scope);
}

export function guestDelete(store: GuestStoreName, id: string): Promise<undefined> {
  const scope = getActiveScope();
  return tx<undefined>(store, 'readwrite', (s) => s.delete(storageKey(scope, id)) as IDBRequest<undefined>, scope);
}

export function guestClear(store: GuestStoreName): Promise<undefined> {
  const scope = getActiveScope();
  return openDb(scope).then(
    (db) =>
      new Promise<undefined>((resolve, reject) => {
        const transaction = db.transaction(store, 'readwrite');
        const objectStore = transaction.objectStore(store);
        const cursorReq = objectStore.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (!cursor) return;
          const record = cursor.value as ScopedRecord;
          if (record.__aworkScope === scope) cursor.delete();
          cursor.continue();
        };
        cursorReq.onerror = () => reject(cursorReq.error ?? new Error('Guest database operation failed'));
        transaction.oncomplete = () => resolve(undefined);
        transaction.onerror = () =>
          reject(transaction.error ?? new Error('Guest database transaction failed'));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error('Guest database transaction aborted'));
      })
  );
}

/**
 * Clears every local workspace record in this browser. Used by the explicit
 * "Reset guest workspace" confirmation, which removes cached data for all
 * prior local identities as well as the active one.
 */
export async function guestClearAll(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openDb(getActiveScope()).catch(() => null);
  if (!db) return;
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction([...GUEST_STORES], 'readwrite');
    for (const store of GUEST_STORES) {
      transaction.objectStore(store).clear();
    }
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error('Guest database transaction failed'));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error('Guest database transaction aborted'));
  });
}

export function guestNewId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}
