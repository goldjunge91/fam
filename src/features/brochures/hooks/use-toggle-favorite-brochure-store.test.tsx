import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { enqueueMutation } from '@/lib/db/outbox';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';
import { useToggleFavoriteBrochureStore } from './use-toggle-favorite-brochure-store';

let mockUserId: string | null = 'user-1';
const mockGetFirstAsync = jest.fn();
const mockDatabase = { getFirstAsync: mockGetFirstAsync };

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => 'fav-uuid-1'),
}));

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({
    session: mockUserId ? { user: { id: mockUserId } } : null,
  }),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: async () => mockDatabase,
}));

jest.mock('@/lib/db/outbox', () => ({
  enqueueMutation: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('@/lib/sync/mirror-write', () => ({
  applyLocalMirrorWrite: jest.fn().mockResolvedValue(undefined),
}));

describe('useToggleFavoriteBrochureStore', () => {
  let client: QueryClient;

  function Wrapper({ children }: PropsWithChildren) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockUserId = 'user-1';
    client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: 0 },
        mutations: { retry: false, gcTime: 0 },
      },
    });
  });

  afterEach(async () => {
    await act(async () => new Promise<void>((resolve) => setTimeout(resolve, 0)));
    client.clear();
  });

  it('inserts a favorite store and invalidates brochure queries when none exists', async () => {
    mockGetFirstAsync.mockResolvedValueOnce(null);
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');

    const { result, unmount } = await renderHook(() => useToggleFavoriteBrochureStore(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      await expect(result.current.mutateAsync('rewe')).resolves.toBe(true);
    });

    expect(enqueueMutation).toHaveBeenCalledWith(
      mockDatabase,
      expect.objectContaining({
        entity: 'favorite_brochure_stores',
        entityId: 'fav-uuid-1',
        op: 'insert',
        payload: expect.objectContaining({
          id: 'fav-uuid-1',
          user_id: 'user-1',
          store_id: 'rewe',
        }),
      }),
    );

    const mutation = jest.mocked(enqueueMutation).mock.calls[0]?.[1];
    await mutation?.applyLocally(mockDatabase as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      mockDatabase,
      'favorite_brochure_stores',
      'insert',
      expect.objectContaining({ id: 'fav-uuid-1', user_id: 'user-1', store_id: 'rewe' }),
      expect.any(Number),
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['brochures'] });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ['sync-status'] });
    await unmount();
  });

  it('soft-deletes an active favorite store on reverse toggle', async () => {
    mockGetFirstAsync.mockResolvedValueOnce({ id: 'fav-existing', deleted_at: null });

    const { result, unmount } = await renderHook(() => useToggleFavoriteBrochureStore(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      await expect(result.current.mutateAsync('rewe')).resolves.toBe(false);
    });

    expect(enqueueMutation).toHaveBeenCalledWith(
      mockDatabase,
      expect.objectContaining({
        entity: 'favorite_brochure_stores',
        entityId: 'fav-existing',
        op: 'delete',
        payload: { id: 'fav-existing' },
      }),
    );
    const mutation = jest.mocked(enqueueMutation).mock.calls[0]?.[1];
    await mutation?.applyLocally(mockDatabase as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      mockDatabase,
      'favorite_brochure_stores',
      'delete',
      { id: 'fav-existing' },
      expect.any(Number),
    );
    await unmount();
  });

  it('restores a previously removed favorite store without violating the unique constraint', async () => {
    mockGetFirstAsync.mockResolvedValueOnce({
      id: 'fav-tombstone',
      deleted_at: '2026-12-01T00:00:00.000Z',
    });

    const { result, unmount } = await renderHook(() => useToggleFavoriteBrochureStore(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      await expect(result.current.mutateAsync('rewe')).resolves.toBe(true);
    });

    expect(enqueueMutation).toHaveBeenCalledWith(
      mockDatabase,
      expect.objectContaining({
        entity: 'favorite_brochure_stores',
        entityId: 'fav-tombstone',
        op: 'restore',
        payload: { id: 'fav-tombstone' },
      }),
    );
    const mutation = jest.mocked(enqueueMutation).mock.calls[0]?.[1];
    await mutation?.applyLocally(mockDatabase as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      mockDatabase,
      'favorite_brochure_stores',
      'restore',
      { id: 'fav-tombstone' },
      expect.any(Number),
    );
    await unmount();
  });

  it('rejects toggling when no user session is active', async () => {
    mockUserId = null;

    const { result, unmount } = await renderHook(() => useToggleFavoriteBrochureStore(), {
      wrapper: Wrapper,
    });

    await act(async () => {
      await expect(result.current.mutateAsync('rewe')).rejects.toThrow('Anmeldung');
    });
    expect(enqueueMutation).not.toHaveBeenCalled();
    await unmount();
  });
});
