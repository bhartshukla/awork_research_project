import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
import { guestDelete, guestGetAll, guestPut } from '../services/guestDb';
import { createGuestRepository } from '../services/guestWorkspace';

vi.mock('../services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../services/guestDb', () => ({
  guestGetAll: vi.fn(),
  guestPut: vi.fn(),
  guestDelete: vi.fn(),
  guestNewId: vi.fn(() => 'local-id-1'),
  guestClear: vi.fn(),
  guestClearAll: vi.fn(),
  GUEST_STORES: [],
}));

const httpError = (status: number) => ({
  isAxiosError: true,
  response: { status },
  message: `HTTP ${status}`,
});

describe('guest workspace persistence repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(guestGetAll).mockResolvedValue([]);
    vi.mocked(guestPut).mockResolvedValue('ok' as never);
    vi.mocked(guestDelete).mockResolvedValue(undefined);
  });

  const repo = createGuestRepository<{ id: string; title: string }>({
    store: 'projects',
    endpoint: '/projects',
    makeLocal: (payload) => ({
      ...(payload as { title: string }),
      id: 'local-id-1',
    }),
  });

  it('uses IndexedDB when backend is unavailable', async () => {
    vi.mocked(api.get).mockRejectedValue(new Error('offline'));
    vi.mocked(guestGetAll).mockResolvedValue([{ id: 'p1', title: 'Local project' }]);

    const result = await repo.list();

    expect(result).toEqual([{ id: 'p1', title: 'Local project' }]);
  });

  it('creates a local record only for transport failures', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('offline'));

    const created = await repo.create({ title: 'Offline project' });

    expect(created).toEqual({ id: 'local-id-1', title: 'Offline project' });
    expect(guestPut).toHaveBeenCalledWith('projects', created);
  });

  it('does not hide backend validation or permission errors as local saves', async () => {
    vi.mocked(api.post).mockRejectedValue(httpError(400));
    await expect(repo.create({ title: 'Invalid project' })).rejects.toMatchObject({
      response: { status: 400 },
    });
    expect(guestPut).not.toHaveBeenCalled();

    vi.mocked(api.patch).mockRejectedValue(httpError(403));
    await expect(repo.update('p1', { title: 'Blocked' })).rejects.toMatchObject({
      response: { status: 403 },
    });
    expect(guestPut).not.toHaveBeenCalled();

    vi.mocked(api.get).mockRejectedValue(httpError(403));
    await expect(repo.list()).rejects.toMatchObject({ response: { status: 403 } });
  });

  it('mirrors successful backend responses to IndexedDB and prunes stale cache', async () => {
    const serverRecord = { id: 'p2', title: 'Server project' };
    vi.mocked(api.get).mockResolvedValue({ data: [serverRecord] } as never);
    vi.mocked(guestGetAll).mockResolvedValue([{ id: 'stale', title: 'Old local' }]);

    const result = await repo.list();

    expect(result).toEqual([serverRecord]);
    expect(guestPut).toHaveBeenCalledWith('projects', serverRecord);
    expect(guestDelete).toHaveBeenCalledWith('projects', 'stale');
  });

  it('keeps offline-created records that have not synced yet during refresh', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('offline'));
    const offline = await repo.create({ title: 'Offline project' });
    expect(offline.id).toBe('local-id-1');

    const serverRecord = { id: 'p2', title: 'Server project' };
    vi.mocked(api.get).mockResolvedValue({ data: [serverRecord] } as never);
    vi.mocked(guestGetAll).mockResolvedValue([offline]);

    const result = await repo.list();

    expect(result.map((item) => item.id)).toEqual(['p2', 'local-id-1']);
    expect(guestDelete).not.toHaveBeenCalledWith('projects', 'local-id-1');
  });

  it('removes records from IndexedDB after successful delete', async () => {
    vi.mocked(api.delete).mockResolvedValue({} as never);

    await repo.remove('p2');

    expect(guestDelete).toHaveBeenCalledWith('projects', 'p2');
  });

  it('does not delete the local copy when the backend rejects delete', async () => {
    vi.mocked(api.delete).mockRejectedValue(httpError(403));

    await expect(repo.remove('p2')).rejects.toMatchObject({ response: { status: 403 } });
    expect(guestDelete).not.toHaveBeenCalled();
  });
});
