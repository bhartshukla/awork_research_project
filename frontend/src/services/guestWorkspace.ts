/**
 * Guest workspace repository.
 *
 * Strategy:
 * - Prefer the backend API (which uses the local dev store in guest mode) so
 *   existing pages keep working with real validation and ownership.
 * - Mirror successful results into IndexedDB for local browser persistence.
 * - On API failure, use the local IndexedDB copy so guest work is not silently
 *   lost while the backend is unavailable.
 */
import { api } from './api';
import { guestDelete, guestGetAll, guestNewId, guestPut, type GuestStoreName } from './guestDb';

export interface GuestWorkspaceConfig<T> {
  store: GuestStoreName;
  endpoint: string;
  makeLocal: (payload: Record<string, unknown>) => T & { id: string };
}

export function createGuestRepository<T extends { id: string }>(config: GuestWorkspaceConfig<T>) {
  const cacheAll = async (items: T[]) => {
    await Promise.all(items.map((item) => guestPut(config.store, item)));
  };

  return {
    async list(): Promise<T[]> {
      try {
        const res = await api.get<T[]>(config.endpoint);
        await cacheAll(res.data);
        return res.data;
      } catch (error) {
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
      } catch {
        const local = config.makeLocal(payload);
        await guestPut(config.store, local);
        return local;
      }
    },
    async update(id: string, payload: Record<string, unknown>): Promise<T> {
      try {
        const res = await api.patch<T>(`${config.endpoint}/${id}`, payload);
        await guestPut(config.store, res.data);
        return res.data;
      } catch (error) {
        const all = await guestGetAll<T>(config.store);
        const existing = all.find((item) => item.id === id);
        if (!existing) throw error;
        const local = { ...existing, ...payload, id } as T;
        await guestPut(config.store, local);
        return local;
      }
    },
    async remove(id: string): Promise<void> {
      try {
        await api.delete(`${config.endpoint}/${id}`);
      } finally {
        await guestDelete(config.store, id);
      }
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
