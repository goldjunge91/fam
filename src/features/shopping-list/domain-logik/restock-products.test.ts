import {
  comparablePurchaseAmount,
  type RestockProduct,
  restockProductKey,
} from './restock-products';

// Produktfelder aus dem OFF-Dump vom 23.08.2026. Nur die internen IDs sind Testwerte.
const penny: RestockProduct = {
  id: 'penny',
  barcode: '24894968',
  name: 'Haltbare Vollmilch 3,5% Fett',
  source: 'off',
  off_category_tags: [
    'en:dairies',
    'en:milks-liquid-and-powder',
    'en:milks',
    'en:homogenized-milks',
    'en:pasteurised-products',
    'en:uht-milks',
    'en:whole-milks',
  ],
  off_last_modified_at: '2026-03-25T19:05:53.000Z',
  fat_g_per_100: null,
  sugar_g_per_100: null,
};
const brandenburg: RestockProduct = {
  ...penny,
  id: 'mark-brandenburg',
  barcode: '4250950100152',
  off_last_modified_at: '2026-07-17T17:12:43.000Z',
};

function key(product: RestockProduct) {
  return restockProductKey({ product_id: product.id, name: 'Milch' }, product);
}

describe('Produktgruppen zum Nachkauf', () => {
  it.each([
    [2, 'package', 500, 'g', { quantity: 1000, unit: 'g' }],
    [4, 'package', 250, 'g', { quantity: 1000, unit: 'g' }],
    [1, 'kg', 500, 'g', { quantity: 1000, unit: 'g' }],
    [1, 'l', null, null, { quantity: 1000, unit: 'ml' }],
    [2, 'piece', null, null, { quantity: 2, unit: 'piece' }],
    [1, 'package', null, null, null],
    [1, 'unknown', null, null, null],
  ] as const)(
    'vergleicht %s %s mit Inhalt %s %s',
    (quantity, unit, package_size, package_size_unit, expected) => {
      expect(comparablePurchaseAmount({ quantity, unit, package_size, package_size_unit })).toEqual(
        expected,
      );
    },
  );
  it('trennt Freitext, Katalogprodukte und fehlende Identität', () => {
    expect(restockProductKey({ name: ' Bio   MILCH ' })).toBe('text:bio milch');
    expect(restockProductKey({ name: '  ' })).toBeNull();
    expect(restockProductKey({ name: 'Milch', product_id: 'penny' })).toBe('product:penny');
    expect(restockProductKey({ name: 'Milch', product_id: 'x' }, penny)).toBe('product:x');
  });

  it('verbindet zwei belegte Marken derselben Vollmilch unabhängig von der Tag-Reihenfolge', () => {
    const reversed = [...brandenburg.off_category_tags].reverse();
    expect(key(penny)).toEqual(key({ ...brandenburg, off_category_tags: reversed }));
    expect(key(penny)).toEqual(key(brandenburg));
  });

  it('unterscheidet die Lagerform bei gleichem Fettanteil', () => {
    const fresh = {
      ...penny,
      name: 'Frische Vollmilch 3,5% Fett',
      off_category_tags: ['en:whole-milks', 'en:fresh-milks'],
    };
    expect(key(fresh)).toEqual(key({ ...fresh, id: 'milsani', barcode: '29065004' }));
    expect(key(fresh)).not.toEqual(key(penny));
  });

  it.each([
    { source: 'manual' },
    { barcode: null },
    { off_last_modified_at: null },
    { name: 'Frische Vollmilch' },
    { name: 'Haltbare Vollmilch 3,5% Fett laktosefrei' },
    { name: 'Haltbare Vollmilch 3,8% Fett' },
    { fat_g_per_100: 1.5 },
    { sugar_g_per_100: 0 },
    { off_category_tags: ['en:milks'] },
    { off_category_tags: [...penny.off_category_tags, 'en:lactose-free-milk'] },
    { off_category_tags: [...penny.off_category_tags, 'en:fresh-milks'] },
  ])('trennt unzureichende oder abweichende Merkmale %j', (difference) => {
    expect(key({ ...brandenburg, ...difference })).not.toEqual(key(penny));
  });

  it('verbindet weder gleiche Oberkategorien noch gleiche, unvollständige Namen', () => {
    const generic = { ...penny, name: 'Naturjoghurt', off_category_tags: ['en:yogurts'] };
    expect(key(generic)).not.toEqual(key({ ...generic, id: 'other' }));
  });
});
