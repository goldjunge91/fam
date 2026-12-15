import type { CatalogProduct } from '@/features/product-search/types';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { getDatabase } from '@/lib/db/local-client';
import { persistOffProductIfNeeded } from './persist-off-product';
import { triggerOffEnrichment } from './trigger-off-enrichment';
import type { useAddProductMutation } from './use-product-mutations';

const mockGetFirstAsync = jest.fn();
const mockGetDatabase = jest.mocked(getDatabase);
const mockTriggerOffEnrichment = jest.mocked(triggerOffEnrichment);
const mockMutateAsync = jest.fn();

jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: jest.fn(),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(),
}));

jest.mock('./trigger-off-enrichment', () => ({
  triggerOffEnrichment: jest.fn(),
}));

const mutation = { mutateAsync: mockMutateAsync } as unknown as ReturnType<
  typeof useAddProductMutation
>;

function product(overrides: Partial<CatalogProduct> = {}): CatalogProduct {
  return { name: 'Haferdrink', barcode: '4006381333931', categoryTags: [], ...overrides };
}

describe('persistOffProductIfNeeded', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetDatabase.mockResolvedValue({ getFirstAsync: mockGetFirstAsync } as never);
    mockGetFirstAsync.mockResolvedValue(null);
    mockMutateAsync.mockResolvedValue({ id: 'product-created' });
  });

  test('does not open the database without a user', async () => {
    await expect(persistOffProductIfNeeded(product(), undefined, mutation)).resolves.toBeNull();
    expect(mockGetDatabase).not.toHaveBeenCalled();
  });

  test('uses an existing product id before checking its barcode', async () => {
    mockGetFirstAsync.mockResolvedValueOnce({ id: 'product-existing' });

    await expect(
      persistOffProductIfNeeded(product({ productId: 'product-existing' }), 'user-1', mutation),
    ).resolves.toBe('product-existing');
    expect(mockGetFirstAsync).toHaveBeenCalledTimes(1);
    expect(mockTriggerOffEnrichment).not.toHaveBeenCalled();
  });

  test('falls back to barcode lookup when a catalog id is not in the local database', async () => {
    mockGetFirstAsync.mockResolvedValueOnce(null).mockResolvedValueOnce(null);

    await expect(
      persistOffProductIfNeeded(product({ productId: 'product-not-local' }), 'user-1', mutation),
    ).resolves.toBe('product-created');
    expect(mockGetFirstAsync).toHaveBeenCalledTimes(2);
  });

  test('skips products without a barcode and reuses barcode matches', async () => {
    await expect(
      persistOffProductIfNeeded(product({ barcode: '' }), 'user-1', mutation),
    ).resolves.toBeNull();
    expect(mockTriggerOffEnrichment).not.toHaveBeenCalled();

    mockGetFirstAsync.mockResolvedValueOnce({ id: 'product-by-barcode', _dirty: 0 });
    await expect(persistOffProductIfNeeded(product(), 'user-1', mutation)).resolves.toBe(
      'product-by-barcode',
    );
    expect(mockTriggerOffEnrichment).toHaveBeenCalledWith('4006381333931', getSupabase);
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  test('reuses a pending barcode match without requesting enrichment', async () => {
    mockGetFirstAsync.mockResolvedValueOnce({ id: 'product-pending', _dirty: 1 });

    await expect(persistOffProductIfNeeded(product(), 'user-1', mutation)).resolves.toBe(
      'product-pending',
    );
    expect(mockTriggerOffEnrichment).not.toHaveBeenCalled();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  test('persists OFF categories and timestamp without requesting enrichment before sync', async () => {
    const result = await persistOffProductIfNeeded(
      product({
        brand: 'Hafergut',
        caloriesPer100g: 46,
        proteinsPer100g: 1,
        carbsPer100g: 6,
        fatPer100g: 2,
        sugarsPer100g: 3,
        saltPer100g: 0.1,
        categoryTags: ['en:plant-based-milks', 'en:oat-milks'],
        offLastModifiedAt: '2026-12-10T12:00:00.000Z',
      }),
      'user-1',
      mutation,
    );

    expect(result).toBe('product-created');
    expect(mockMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        barcode: '4006381333931',
        name: 'Haferdrink',
        brand: 'Hafergut',
        kcal_per_100: 46,
        protein_g_per_100: 1,
        carbs_g_per_100: 6,
        fat_g_per_100: 2,
        sugar_g_per_100: 3,
        salt_g_per_100: 0.1,
        off_category_tags: ['en:plant-based-milks', 'en:oat-milks'],
        off_last_modified_at: '2026-12-10T12:00:00.000Z',
        source: 'off',
        created_by: 'user-1',
      }),
    );
    expect(mockTriggerOffEnrichment).not.toHaveBeenCalled();
  });
});
