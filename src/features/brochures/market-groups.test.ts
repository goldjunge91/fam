import { describe, expect, it } from '@jest/globals';
import { KAUFDA_SECTORS } from './kaufda-sectors';
import { groupBrochureStores } from './market-groups';
import type { LocalBrochureStore } from './types';

function store(id: string, name: string): LocalBrochureStore {
  return { id, name, logoUrl: null, active: true };
}

describe('brochure market groups', () => {
  it('uses the complete ordered sector list and keeps only nonempty groups', () => {
    const stores = KAUFDA_SECTORS.map(({ sectorId }) => store(sectorId, 'Lokaler Markt'));
    const brochures = stores.map(({ id }) => ({ storeId: id, sectorIds: [id] }));
    const { overview, filter } = groupBrochureStores([...stores].reverse(), brochures);
    expect(overview.map((g) => g.id)).toEqual(KAUFDA_SECTORS.map((g) => g.id));
    expect(overview.flatMap((g) => g.stores)).toEqual(stores);
    expect(filter).toEqual(overview);
    expect(groupBrochureStores([], [])).toEqual({ overview: [], filter: [] });
  });

  it('unions sectors across brochures and gives each store one appropriate primary group', () => {
    const penny = store('DE-1050', 'Penny');
    const edeka = store('DE-220164', 'EDEKA');
    const local = store('DE-99', 'Lokaler Markt');
    const { overview, filter } = groupBrochureStores(
      [local, edeka, penny],
      [
        { storeId: penny.id, sectorIds: ['DE-22', 'DE-48'] },
        { storeId: penny.id, sectorIds: ['DE-22', 'DE-25'] },
        { storeId: edeka.id, sectorIds: ['DE-22', 'DE-48'] },
        { storeId: local.id, sectorIds: ['DE-20'] },
      ],
    );
    expect(overview).toEqual([
      { id: 'supermarket', stores: [edeka] },
      { id: 'discount', stores: [penny] },
      { id: 'electronics', stores: [local] },
    ]);
    expect(filter).toEqual([
      { id: 'supermarket', stores: [edeka, penny] },
      { id: 'discount', stores: [edeka, penny] },
      { id: 'organic', stores: [penny] },
      { id: 'electronics', stores: [local] },
    ]);
  });

  it('uses the publisher name only as a fallback and keeps unknown stores', () => {
    const stores = [
      store('1', 'OBI'),
      store('2', 'dm'),
      store('3', 'REWE'),
      store('4', 'Dometic Markt'),
    ];
    const { overview } = groupBrochureStores(stores, [
      { storeId: '1', sectorIds: ['DE-24'] },
      { storeId: '4', sectorIds: ['DE-99999'] },
    ]);
    expect(overview.map((g) => g.id)).toEqual(['supermarket', 'drugstore', 'furniture', 'other']);
  });
});
