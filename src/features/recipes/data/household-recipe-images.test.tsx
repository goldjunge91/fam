import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import type React from 'react';

import { getSupabase } from '@/lib/backend/supabase/remote-client';
import {
  uploadRecipeCoverImage,
  uploadRecipeStepImage,
  useRecipeCoverUrl,
  useRecipeStepImageUrl,
} from './household-recipe-images';

const mockFileState = {
  uri: '',
  bytes: jest.fn<Promise<Uint8Array>, []>(),
};
const mockUpload = jest.fn();
const mockDownload = jest.fn();
const mockAccess = jest.fn();
const mockFilter = jest.fn().mockReturnThis();
const mockStorageFrom = jest.fn(() => ({
  upload: mockUpload,
  download: mockDownload,
}));
const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    eq: mockFilter,
    setHeader: jest.fn().mockReturnThis(),
    abortSignal: jest.fn().mockReturnThis(),
    maybeSingle: mockAccess,
  })),
  storage: { from: mockStorageFrom },
};

jest.mock('expo-file-system', () => ({
  File: class MockFile {
    constructor(uri: string) {
      mockFileState.uri = uri;
    }

    bytes() {
      return mockFileState.bytes();
    }
  },
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: jest.fn(),
}));

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Number.POSITIVE_INFINITY } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

describe('household recipe images', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAccess.mockReset().mockResolvedValue({ data: { id: 'household-1' }, error: null });
    mockFileState.bytes.mockResolvedValue(new Uint8Array([1, 2, 3]));
    mockUpload.mockResolvedValue({ error: null });
    mockDownload.mockResolvedValue({
      data: new Blob(['abc'], { type: 'image/jpeg' }),
      error: null,
    });
    jest
      .mocked(getSupabase)
      .mockReturnValue(mockSupabase as unknown as ReturnType<typeof getSupabase>);
  });

  const originalReader = Object.getOwnPropertyDescriptor(globalThis, 'FileReader');
  beforeAll(() => {
    Object.defineProperty(globalThis, 'FileReader', {
      configurable: true,
      value: class {
        result = '';
        onload?: () => void;
        async readAsDataURL(blob: Blob) {
          this.result =
            'data:' +
            blob.type +
            ';base64,' +
            Buffer.from(await blob.arrayBuffer()).toString('base64');
          this.onload?.();
        }
      },
    });
  });
  afterAll(() => {
    if (originalReader) Object.defineProperty(globalThis, 'FileReader', originalReader);
    else Reflect.deleteProperty(globalThis, 'FileReader');
  });

  it('uploads a JPEG cover and reports storage failures', async () => {
    await expect(
      uploadRecipeCoverImage('file://cover.jpg', 'household-1', 'recipe-1'),
    ).resolves.toBe('household-1/recipe-1.jpg');

    expect(mockFileState.uri).toBe('file://cover.jpg');
    expect(mockStorageFrom).toHaveBeenCalledWith('recipe-covers');
    expect(mockUpload).toHaveBeenCalledWith('household-1/recipe-1.jpg', new Uint8Array([1, 2, 3]), {
      contentType: 'image/jpeg',
      upsert: true,
      cacheControl: '0',
    });

    mockUpload.mockResolvedValueOnce({ error: { message: 'Storage unavailable' } });
    await expect(
      uploadRecipeCoverImage('file://cover.jpg', 'household-1', 'recipe-1'),
    ).rejects.toThrow('Storage unavailable');
  });

  it('uses distinct step-image paths with and without a stable image id', async () => {
    await expect(
      uploadRecipeStepImage('file://step.jpg', 'household-1', 'step-1', 'image-1'),
    ).resolves.toBe('household-1/step-1/image-1.jpg');
    await expect(uploadRecipeStepImage('file://step.jpg', 'household-1', 'step-1')).resolves.toBe(
      'household-1/step-1.jpg',
    );

    expect(mockStorageFrom).toHaveBeenCalledWith('recipe-step-images');
  });

  it('skips empty paths and uses an existing URL directly', async () => {
    const empty = await renderHook(() => useRecipeCoverUrl(null), { wrapper: createWrapper() });
    expect(empty.result.current.data).toBeUndefined();
    expect(getSupabase).not.toHaveBeenCalled();

    const remote = await renderHook(() => useRecipeCoverUrl('https://cdn.example/cover.jpg'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(remote.result.current.data).toBe('https://cdn.example/cover.jpg'));
    expect(getSupabase).not.toHaveBeenCalled();
  });

  it('downloads private cover and step images with the appropriate buckets', async () => {
    const cover = await renderHook(() => useRecipeCoverUrl('household-1/recipe-1.jpg'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(cover.result.current.data).toBe('data:image/jpeg;base64,YWJj'));

    const step = await renderHook(() => useRecipeStepImageUrl('household-1/step-1/image-1.jpg'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(step.result.current.data).toBe('data:image/jpeg;base64,YWJj'));
    expect(mockStorageFrom).toHaveBeenNthCalledWith(1, 'recipe-covers');
    expect(mockStorageFrom).toHaveBeenNthCalledWith(2, 'recipe-step-images');
    expect(mockDownload).toHaveBeenCalledWith(
      'household-1/step-1/image-1.jpg',
      { cacheNonce: expect.any(String) },
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('loads a legacy cover through the current session without reusing its token', async () => {
    mockAccess.mockResolvedValueOnce({ data: { id: 'hh-a' }, error: null });
    const hook = await renderHook(
      () =>
        useRecipeCoverUrl(
          'https://storage.example/storage/v1/object/sign/recipe-covers/hh-a/r.jpg?token=old',
        ),
      { wrapper: createWrapper() },
    );
    await waitFor(() => expect(hook.result.current.data).toBe('data:image/jpeg;base64,YWJj'));
    expect(mockDownload).toHaveBeenCalledWith(
      'hh-a/r.jpg',
      { cacheNonce: expect.any(String) },
      expect.objectContaining({ cache: 'no-store' }),
    );
  });
  it.each(['cover', 'step'])('blocks cached %s bytes after a membership change', async (kind) => {
    const useImage = kind === 'cover' ? useRecipeCoverUrl : useRecipeStepImageUrl;
    const hook = await renderHook(() => useImage('household-1/private.jpg'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(hook.result.current.data).toBe('data:image/jpeg;base64,YWJj'));
    expect(mockFilter).toHaveBeenCalledWith('id', 'household-1');
    mockAccess.mockResolvedValueOnce({ data: null, error: null });
    await hook.result.current.refetch();
    await waitFor(() => expect(hook.result.current.data).toBeNull());
    expect(mockDownload).toHaveBeenCalledTimes(1);
    await hook.result.current.refetch();
    await waitFor(() => expect(hook.result.current.data).toBe('data:image/jpeg;base64,YWJj'));
    expect(mockDownload).toHaveBeenCalledTimes(2);
  });

  it('stops before storage when membership cannot be checked', async () => {
    mockAccess.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    const hook = await renderHook(() => useRecipeCoverUrl('household-1/private.jpg'), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(hook.result.current.isError).toBe(true));
    expect(mockDownload).not.toHaveBeenCalled();
  });

  it('checks authenticated image URLs and rejects paths from another household', async () => {
    const hook = await renderHook(
      () =>
        useRecipeCoverUrl(
          'https://storage.example/storage/v1/object/authenticated/recipe-covers/hh-b/private.jpg',
        ),
      { wrapper: createWrapper() },
    );
    await waitFor(() => expect(hook.result.current.data).toBeNull());
    expect(mockFilter).toHaveBeenCalledWith('id', 'hh-b');
    expect(mockDownload).not.toHaveBeenCalled();
  });

  it.each(['templates', 'catalog'])('keeps shared %s covers readable', async (folder) => {
    const hook = await renderHook(() => useRecipeCoverUrl(`${folder}/demo.jpg`), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(hook.result.current.data).toBe('data:image/jpeg;base64,YWJj'));
    expect(mockAccess).not.toHaveBeenCalled();
  });

  it('exposes denied downloads without returning a link', async () => {
    mockDownload.mockResolvedValueOnce({
      data: null,
      error: { message: 'Not authorized' },
    });

    const hook = await renderHook(() => useRecipeStepImageUrl('household-1/private.jpg'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(hook.result.current.isError).toBe(true));
    expect(hook.result.current.error).toEqual(new Error('Not authorized'));
    expect(hook.result.current.data).toBeUndefined();
  });
});
