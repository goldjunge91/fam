import type { LocalShoppingItem } from '../hooks/use-shopping-list';
import { createWatchShoppingSnapshot } from './watch-snapshot-contract';

function makeItem(overrides: Partial<LocalShoppingItem> = {}): LocalShoppingItem {
  return {
    id: 'item-1',
    household_id: 'household-1',
    product_id: null,
    name: 'Hafermilch',
    quantity: 2,
    unit: 'l',
    package_size: null,
    package_size_unit: null,
    category_id: 'beverages',
    category_source: 'name_fallback',
    category_classifier_version: null,
    category: 'Getränke',
    store_id: 'store-1',
    price_estimate: null,
    recipe_names: [],
    checked_at: null,
    checked_by: null,
    sort_index: 0,
    created_at: '2026-09-28T08:00:00.000Z',
    updated_at: '2026-09-28T08:00:00.000Z',
    ...overrides,
  };
}

describe('createWatchShoppingSnapshot', () => {
  it('localizes sections and quantities in both watch lists without translating names', () => {
    const item = makeItem({
      name: 'Äpfel',
      unit: 'Stück',
      category_id: 'fresh_produce',
      category: 'Obst & Gemüse',
    });
    const snapshot = createWatchShoppingSnapshot(
      [
        item,
        makeItem({ id: 'other', store_id: null, category_id: null, category: null, quantity: 1.5 }),
      ],
      'Wochenmarkt',
      [{ id: 'store-1', name: 'Wochenmarkt' }],
      'household-1',
      'en-US',
    );
    expect(snapshot.language).toBe('en');
    expect(snapshot.items[0]).toMatchObject({
      name: 'Äpfel',
      quantityLabel: '2 Pieces',
      category: 'Fruit & vegetables',
      categoryColor: '#748C5B',
    });
    expect(snapshot.stores[0]).toMatchObject({ name: 'Wochenmarkt', items: [snapshot.items[0]] });
    expect(snapshot.stores[1]).toMatchObject({
      name: 'No store',
      items: [{ category: 'Other', quantityLabel: '1.5 L' }],
    });
    expect(item.category).toBe('Obst & Gemüse');
  });

  it('maps the local shopping list into the watch contract', () => {
    const snapshot = createWatchShoppingSnapshot(
      [
        makeItem({ id: 'milk', name: 'Milch', quantity: 2, unit: 'l' }),
        makeItem({
          id: 'bread',
          name: 'Brot',
          category: null,
          checked_at: '2026-09-28T09:00:00.000Z',
        }),
      ],
      'REWE',
    );

    expect(snapshot.storeName).toBe('REWE');
    expect(snapshot.items).toEqual([
      {
        id: 'milk',
        name: 'Milch',
        quantityLabel: '2 L',
        category: 'Getränke',
        categoryColor: null,
        isChecked: false,
      },
      {
        id: 'bread',
        name: 'Brot',
        quantityLabel: '2 L',
        category: 'Sonstiges',
        categoryColor: '#786F79',
        isChecked: true,
      },
    ]);
    expect(snapshot.stores).toEqual([]);
    expect(snapshot.updatedAt).toEqual(expect.any(String));
  });

  it('publishes all store lists for watch-side market selection', () => {
    const snapshot = createWatchShoppingSnapshot(
      [
        makeItem({ id: 'rewe-milk', store_id: 'rewe', name: 'Milch' }),
        makeItem({ id: 'aldi-bread', store_id: 'aldi', name: 'Brot' }),
      ],
      'REWE',
      [
        { id: 'rewe', name: 'REWE' },
        { id: 'aldi', name: 'ALDI' },
      ],
    );

    expect(snapshot.stores).toEqual([
      {
        id: 'rewe',
        name: 'REWE',
        items: [expect.objectContaining({ id: 'rewe-milk', name: 'Milch' })],
      },
      {
        id: 'aldi',
        name: 'ALDI',
        items: [expect.objectContaining({ id: 'aldi-bread', name: 'Brot' })],
      },
    ]);
  });

  it('includes unassigned items in a visible store group and scopes the snapshot to a household', () => {
    const snapshot = createWatchShoppingSnapshot(
      [makeItem({ id: 'unassigned-milk', store_id: null })],
      null,
      [],
      'household-1',
    );

    expect(snapshot.householdId).toBe('household-1');
    expect(snapshot.stores).toEqual([
      {
        id: 'unassigned',
        name: 'Ohne Markt',
        items: [expect.objectContaining({ id: 'unassigned-milk', name: 'Hafermilch' })],
      },
    ]);
  });

  it('preserves an empty store selection and an empty list', () => {
    expect(createWatchShoppingSnapshot([], null)).toMatchObject({
      storeName: null,
      items: [],
    });
  });
});
