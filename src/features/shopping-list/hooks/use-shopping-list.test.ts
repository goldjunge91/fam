import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import * as React from 'react';

import {
  groupByCategory,
  type LocalShoppingItem,
  useCheckedShoppingItems,
  useShoppingList,
} from '@/features/shopping-list/hooks/use-shopping-list';

const mockDbGetAllAsync = jest.fn();
const mockGetDatabase = jest.fn();
const mockUpdateWidgetSnapshot = jest.fn();

jest.mock('@/widgets/shopping-list-widget', () => ({
  __esModule: true,
  default: {
    updateSnapshot: (...args: unknown[]) => mockUpdateWidgetSnapshot(...args),
  },
}));

function shoppingRow(name: string, checkedAt: string | null = null) {
  return {
    id: `item-${name.toLowerCase()}`,
    household_id: 'hh-1',
    product_id: null,
    name,
    quantity: 1,
    unit: 'l',
    package_size: null,
    package_size_unit: null,
    category_id: 'dairy',
    category_source: 'name_fallback',
    category_classifier_version: null,
    store_id: null,
    price_estimate: null,
    recipe_names: '[]',
    checked_at: checkedAt,
    checked_by: null,
    sort_index: 0,
    created_at: '',
    updated_at: '',
  };
}

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: (...args: unknown[]) => mockGetDatabase(...args),
}));

describe('use-shopping-list', () => {
  let queryClient: QueryClient;

  function wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  }

  beforeEach(() => {
    onlineManager.setOnline(true);
    mockDbGetAllAsync.mockReset();
    mockGetDatabase.mockReset().mockResolvedValue({
      getAllAsync: (...args: unknown[]) => mockDbGetAllAsync(...args),
    });
    mockUpdateWidgetSnapshot.mockReset();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      },
    });
  });

  afterEach(() => {
    onlineManager.setOnline(true);
    queryClient.clear();
  });

  it('liest gespeicherte Einkaufslistenartikel auch offline aus SQLite', async () => {
    mockDbGetAllAsync.mockResolvedValue([shoppingRow('Milch')]);
    onlineManager.setOnline(false);

    const { result } = await renderHook(() => useShoppingList('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.[0]?.items[0]?.name).toBe('Milch'));
    expect(mockDbGetAllAsync).toHaveBeenCalledTimes(1);
  });

  it('deaktiviert die lokale Abfrage ohne Haushalt', async () => {
    const { result } = await renderHook(() => useShoppingList(undefined), { wrapper });

    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.isError).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(mockGetDatabase).not.toHaveBeenCalled();
    expect(mockDbGetAllAsync).not.toHaveBeenCalled();
  });

  it('liest nur abgehakte Artikel für den Transfer aus SQLite', async () => {
    const checked = shoppingRow('Milch', '2026-10-28T09:00:00Z');
    mockDbGetAllAsync.mockResolvedValue([checked]);

    const { result } = await renderHook(() => useCheckedShoppingItems('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.[0]?.checked_at).toBe(checked.checked_at));
    expect(mockDbGetAllAsync).toHaveBeenCalledTimes(1);
  });

  it('zeigt einen SQLite-Fehler offline als Fehler statt als pausierten Request', async () => {
    mockDbGetAllAsync.mockRejectedValue(new Error('SQLite nicht verfügbar'));
    onlineManager.setOnline(false);

    const { result } = await renderHook(() => useShoppingList('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.error?.message).toBe('SQLite nicht verfügbar');
  });

  it('liest nach einer Sync-Invalidierung den aktualisierten lokalen Bestand neu', async () => {
    mockDbGetAllAsync
      .mockResolvedValueOnce([shoppingRow('Milch')])
      .mockResolvedValueOnce([shoppingRow('Brot')]);
    onlineManager.setOnline(false);

    const { result } = await renderHook(() => useShoppingList('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.[0]?.items[0]?.name).toBe('Milch'));
    await queryClient.invalidateQueries({ queryKey: ['shopping_list_items', 'hh-1'] });

    await waitFor(() => expect(result.current.data?.[0]?.items[0]?.name).toBe('Brot'));
    expect(mockDbGetAllAsync).toHaveBeenCalledTimes(2);
  });

  it('aktualisiert den Widget-Snapshot mit der offenen Artikelzahl und dem nächsten offenen Artikel', async () => {
    mockDbGetAllAsync
      .mockResolvedValueOnce([
        shoppingRow('Milch'),
        shoppingRow('Brot', '2026-10-28T09:00:00Z'),
        shoppingRow('Eier'),
      ])
      .mockResolvedValueOnce([shoppingRow('Milch', '2026-10-28T09:00:00Z')]);

    const { result } = await renderHook(() => useShoppingList('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.data).toHaveLength(1));
    expect(mockUpdateWidgetSnapshot).toHaveBeenCalledWith({
      openCount: 2,
      nextItem: 'Milch',
    });

    await queryClient.invalidateQueries({ queryKey: ['shopping_list_items', 'hh-1'] });
    await waitFor(() =>
      expect(mockUpdateWidgetSnapshot).toHaveBeenLastCalledWith({
        openCount: 0,
        nextItem: undefined,
      }),
    );
  });

  it('lädt Artikel auch dann weiter, wenn das Widget-Update einen Fehler wirft', async () => {
    mockDbGetAllAsync.mockResolvedValueOnce([shoppingRow('Milch')]);
    mockUpdateWidgetSnapshot.mockImplementationOnce(() => {
      throw new Error('widget unavailable');
    });

    const { result } = await renderHook(() => useShoppingList('hh-1'), { wrapper });

    await waitFor(() => expect(result.current.data?.[0]?.items[0]?.name).toBe('Milch'));
  });

  describe('groupByCategory', () => {
    it('gruppiert Artikel nach Kategorien und sortiert Gruppen nach definierter Reihenfolge', () => {
      const items: LocalShoppingItem[] = [
        {
          id: 'item-1',
          household_id: 'hh-1',
          product_id: null,
          name: 'Apfel',
          quantity: 3,
          unit: 'stk',
          package_size: null,
          package_size_unit: null,
          category_id: 'produce',
          category_source: 'name_fallback',
          category_classifier_version: null,
          category: 'Obst & Gemüse',
          store_id: null,
          price_estimate: null,
          recipe_names: [],
          checked_at: null,
          checked_by: null,
          sort_index: 0,
          created_at: '',
          updated_at: '',
        },
        {
          id: 'item-2',
          household_id: 'hh-1',
          product_id: null,
          name: 'Milch',
          quantity: 1,
          unit: 'l',
          package_size: null,
          package_size_unit: null,
          category_id: 'dairy',
          category_source: 'name_fallback',
          category_classifier_version: null,
          category: 'Milchprodukte & Eier',
          store_id: null,
          price_estimate: null,
          recipe_names: [],
          checked_at: null,
          checked_by: null,
          sort_index: 0,
          created_at: '',
          updated_at: '',
        },
        {
          id: 'item-3',
          household_id: 'hh-1',
          product_id: null,
          name: 'Birne',
          quantity: 2,
          unit: 'stk',
          package_size: null,
          package_size_unit: null,
          category_id: 'produce',
          category_source: 'name_fallback',
          category_classifier_version: null,
          category: 'Obst & Gemüse',
          store_id: null,
          price_estimate: null,
          recipe_names: [],
          checked_at: null,
          checked_by: null,
          sort_index: 1,
          created_at: '',
          updated_at: '',
        },
      ];

      const groups = groupByCategory(items);

      expect(groups).toHaveLength(2);
      expect(groups[0].category).toBe('Obst & Gemüse');
      expect(groups[0].items).toHaveLength(2);
      expect(groups[1].category).toBe('Milchprodukte & Eier');
      expect(groups[1].items).toHaveLength(1);
    });

    it('weist unkategorisierte Artikel der Sonstiges-Gruppe zu', () => {
      const items: LocalShoppingItem[] = [
        {
          id: 'item-1',
          household_id: 'hh-1',
          product_id: null,
          name: 'Sonderartikel',
          quantity: 1,
          unit: 'stk',
          package_size: null,
          package_size_unit: null,
          category_id: null,
          category_source: null,
          category_classifier_version: null,
          category: null,
          store_id: null,
          price_estimate: null,
          recipe_names: [],
          checked_at: null,
          checked_by: null,
          sort_index: 0,
          created_at: '',
          updated_at: '',
        },
      ];

      const groups = groupByCategory(items);

      expect(groups).toHaveLength(1);
      expect(groups[0].category).toBe('Sonstiges');
    });
  });
});
