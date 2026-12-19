/**
 * Guest workspace repository.
 *
 * Strategy:
 * - Prefer the backend API (which uses the local dev store in guest mode) so
 *   existing pages keep working with real validation and ownership.
 * - Mirror successful results into IndexedDB for local browser persistence,
 *   scoped to the active workspace identity.
 * - Fall back to the local copy only when the backend is unreachable (network
 *   error, timeout, or 5xx). Validation/authentication/authorization responses
 *   (4xx) are surfaced to the caller instead of being hidden as local saves.
 * - Locally created/updated records that could not reach the backend are
 *   marked pending so a later successful refresh does not silently erase them.
 */
import axios from 'axios';
import { api } from './api';
import {
  guestDelete,
  guestGetAll,
  guestNewId,
  guestPut,
  type GuestStoreName,
} from './guestDb';
import { getActiveScope } from './guestIdentity';

export interface GuestWorkspaceConfig<T> {
  store: GuestStoreName;
  endpoint: string;
  makeLocal: (payload: Record<string, unknown>) => T & { id: string };
}

interface PendingState {
  creates: string[];
  updates: string[];
}

type PendingMap = Partial<Record<GuestStoreName, PendingState>>;

function pendingKey(scope = getActiveScope()): string {
  return `awork_pending_sync_${scope}`;
}

function readPending(scope = getActiveScope()): PendingMap {
  try {
    const raw = localStorage.getItem(pendingKey(scope));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PendingMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePending(next: PendingMap, scope = getActiveScope()): void {
  try {
    if (Object.keys(next).length === 0) localStorage.removeItem(pendingKey(scope));
    else localStorage.setItem(pendingKey(scope), JSON.stringify(next));
  } catch {
    /* ignore storage quota errors */
  }
}

function pendingFor(store: GuestStoreName, scope = getActiveScope()): PendingState {
  const entry = readPending(scope)[store];
  return {
    creates: Array.isArray(entry?.creates) ? entry.creates : [],
    updates: Array.isArray(entry?.updates) ? entry.updates : [],
  };
}

function setPending(
  store: GuestStoreName,
  kind: keyof PendingState,
  id: string,
  enabled: boolean
): void {
  const pending = readPending();
  const current = pendingFor(store);
  const set = new Set(current[kind]);
  if (enabled) set.add(id);
  else set.delete(id);
  const nextEntry: PendingState = { ...current, [kind]: [...set] };
  if (nextEntry.creates.length === 0 && nextEntry.updates.length === 0) {
    delete pending[store];
  } else {
    pending[store] = nextEntry;
  }
  writePending(pending);
}

function isTransportFailure(error: unknown): boolean {
  if (axios.isAxiosError(error)) {
    return !error.response || error.response.status >= 500;
  }
  // Non-Axios failures (e.g. mocked/network fetch failures) are treated as
  // transport failures; server-side HTTP errors are Axios errors with response.
  return true;
}

export function createGuestRepository<T extends { id: string }>(config: GuestWorkspaceConfig<T>) {
  const replaceCache = async (remote: T[], scope: string): Promise<T[]> => {
    const local = await guestGetAll<T>(config.store);
    const pending = pendingFor(config.store, scope);
    const pendingCreates = new Set(pending.creates);
    const pendingUpdates = new Set(pending.updates);
    const localById = new Map(local.map((item) => [item.id, item]));

    const merged: T[] = [];
    const seen = new Set<string>();
    for (const item of remote) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const localCopy = localById.get(item.id);
      if (localCopy && pendingUpdates.has(item.id)) merged.push(localCopy);
      else merged.push(item);
    }
    // Keep offline-created records that have not made it to the backend yet.
    for (const item of local) {
      if (seen.has(item.id)) continue;
      if (pendingCreates.has(item.id) || pendingUpdates.has(item.id)) {
        merged.push(item);
        seen.add(item.id);
      }
    }

    // Remove cached records that no longer exist remotely and are not pending.
    for (const item of local) {
      if (!seen.has(item.id) && !pendingCreates.has(item.id) && !pendingUpdates.has(item.id)) {
        await guestDelete(config.store, item.id);
      }
    }
    await Promise.all(merged.map((item) => guestPut(config.store, item)));
    return merged;
  };

  return {
    async list(): Promise<T[]> {
      const scope = getActiveScope();
      try {
        const res = await api.get<T[]>(config.endpoint);
        return await replaceCache(res.data, scope);
      } catch (error) {
        if (!isTransportFailure(error)) throw error;
        const local = await guestGetAll<T>(config.store);
        if (local.length > 0) return local;
        throw error;
      }
    },

    async create(payload: Record<string, unknown>): Promise<T> {
      try {
        const res = await api.post<T>(config.endpoint, payload);
        await guestPut(config.store, res.data);
        return res.data;
      } catch (error) {
        if (!isTransportFailure(error)) throw error;
        const local = config.makeLocal(payload);
        await guestPut(config.store, local);
        setPending(config.store, 'creates', local.id, true);
        return local;
      }
    },

    async update(id: string, payload: Record<string, unknown>): Promise<T> {
      const scope = getActiveScope();
      try {
        const res = await api.patch<T>(`${config.endpoint}/${id}`, payload);
        await guestPut(config.store, res.data);
        setPending(config.store, 'updates', id, false);
        setPending(config.store, 'creates', id, false);
        return res.data;
      } catch (error) {
        const pending = pendingFor(config.store, scope);
        const localRecords = await guestGetAll<T>(config.store);
        const localRecord = localRecords.find((item) => item.id === id);

        if (
          axios.isAxiosError(error) &&
          error.response?.status === 404 &&
          localRecord &&
          pending.creates.includes(id)
        ) {
          // The record was created while offline and the backend is now
          // reachable. Replay it as a create using the merged local record.
          const merged = { ...localRecord, ...payload } as Record<string, unknown>;
          const createPayload = { ...merged };
          delete createPayload.id;
          delete createPayload.userId;
          delete createPayload.createdAt;
          delete createPayload.updatedAt;
          try {
            const created = await api.post<T>(config.endpoint, createPayload);
            await guestDelete(config.store, id);
            await guestPut(config.store, created.data);
            setPending(config.store, 'creates', id, false);
            setPending(config.store, 'updates', id, false);
            return created.data;
          } catch (resyncError) {
            if (!isTransportFailure(resyncError)) throw error;
            // Keep the local update and pending marker when still offline.
          }
        }

        if (!isTransportFailure(error)) throw error;
        if (!localRecord) throw error;
        const updated = { ...localRecord, ...payload, id } as T;
        await guestPut(config.store, updated);
        setPending(config.store, 'updates', id, true);
        return updated;
      }
    },

    async remove(id: string): Promise<void> {
      try {
        await api.delete(`${config.endpoint}/${id}`);
      } catch (error) {
        if (!(axios.isAxiosError(error) && error.response?.status === 404)) {
          // Do not delete the local copy if the backend rejected or could not
          // be reached; otherwise the record would reappear on next refresh.
          throw error;
        }
      }
      await guestDelete(config.store, id);
      setPending(config.store, 'creates', id, false);
      setPending(config.store, 'updates', id, false);
    },
  };
}

export function localTimestampFields() {
  const now = new Date().toISOString();
  return { createdAt: now, updatedAt: now };
}

export function localId(prefix: string) {
  return guestNewId(prefix);
}
