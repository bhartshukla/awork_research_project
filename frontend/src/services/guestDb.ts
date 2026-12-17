/**
 * Lightweight IndexedDB persistence for the local guest workspace.
 *
 * Guest data is stored in the browser so research work is not silently lost on
 * refresh. Firestore/Firebase is intentionally not used in guest mode.
 */

export const GUEST_DB_NAME = 'awork_re_guest_workspace';
export const GUEST_DB_VERSION = 1;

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

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in this browser'));
  }
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(GUEST_DB_NAME, GUEST_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        for (const store of GUEST_STORES) {
          if (!db.objectStoreNames.contains(store)) {
            db.createObjectStore(store, { keyPath: 'id' });
          }
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Unable to open guest database'));
    });
  }
  return dbPromise;
}

function tx<T>(
  store: GuestStoreName,
  mode: IDBTransactionMode,
  run: (objectStore: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = run(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('Guest database operation failed'));
        transaction.onerror = () => reject(transaction.error ?? new Error('Guest database transaction failed'));
      })
  );
}

export function guestGetAll<T>(store: GuestStoreName): Promise<T[]> {
  return tx<T[]>(store, 'readonly', (s) => s.getAll() as IDBRequest<T[]>);
}

export function guestGet<T>(store: GuestStoreName, id: string): Promise<T | undefined> {
  return tx<T | undefined>(store, 'readonly', (s) => s.get(id) as IDBRequest<T | undefined>);
}

export function guestPut<T>(store: GuestStoreName, value: T & { id: string }): Promise<IDBValidKey> {
  return tx<IDBValidKey>(store, 'readwrite', (s) => s.put(value));
}

export function guestDelete(store: GuestStoreName, id: string): Promise<undefined> {
  return tx<undefined>(store, 'readwrite', (s) => s.delete(id) as IDBRequest<undefined>);
}

export function guestClear(store: GuestStoreName): Promise<undefined> {
  return tx<undefined>(store, 'readwrite', (s) => s.clear() as IDBRequest<undefined>);
}

export async function guestClearAll(): Promise<void> {
  await Promise.all(GUEST_STORES.map((store) => guestClear(store)));
}

export function guestNewId(prefix: string): string {
  const random = typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${random}`;
}
