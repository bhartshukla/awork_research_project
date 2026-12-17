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

describe('guest workspace persistence repository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

  it('creates a local record when backend save fails', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('offline'));

    const created = await repo.create({ title: 'Offline project' });

    expect(created).toEqual({ id: 'local-id-1', title: 'Offline project' });
    expect(guestPut).toHaveBeenCalledWith('projects', created);
  });

  it('mirrors successful backend responses to IndexedDB', async () => {
    const serverRecord = { id: 'p2', title: 'Server project' };
    vi.mocked(api.get).mockResolvedValue({ data: [serverRecord] } as never);

    const result = await repo.list();

    expect(result).toEqual([serverRecord]);
    expect(guestPut).toHaveBeenCalledWith('projects', serverRecord);
  });

  it('removes records from IndexedDB after delete', async () => {
    vi.mocked(api.delete).mockResolvedValue({} as never);

    await repo.remove('p2');

    expect(guestDelete).toHaveBeenCalledWith('projects', 'p2');
  });
});
