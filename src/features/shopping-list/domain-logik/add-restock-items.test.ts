import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';
import { addRestockItems } from './add-restock-items';

const milk = { name: 'Bio Milch', quantity: 2, unit: 'l' };
const bread = { name: 'Brot', quantity: 1, unit: 'piece' };

describe('Nachkauf über die gemeinsame Einkaufsliste', () => {
  let db: TestDatabase;
  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });
  afterEach(() => db.close());

  it('überspringt abgehakte und offene Zeilen in anderen Märkten unabhängig von Packung und Einheit', async () => {
    await db.runAsync(
      `insert into shopping_list_items
       (id, household_id, name, quantity, unit, package_size, package_size_unit, store_id, checked_at, updated_at)
       values ('a', 'haushalt', ' BIO   milch ', 1, 'package', 500, 'ml', 'markt', '2026-01-01', 1),
              ('b', 'haushalt', 'Brot', 1, 'piece', null, null, 'markt', null, 2)`,
    );
    expect(await addRestockItems(db, 'haushalt', [milk, bread])).toEqual([]);
    expect(await db.getAllAsync('select quantity from shopping_list_items')).toEqual([
      { quantity: 1 },
      { quantity: 1 },
    ]);
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
    expect(await addRestockItems(db, 'anderer-haushalt', [milk])).toHaveLength(1);
  });

  it('prüft belegte gleichwertige Katalogvarianten zwischen Marken vor der Übernahme', async () => {
    const tags = JSON.stringify(['en:whole-milks', 'en:uht-milks']);
    await db.runAsync(
      `insert into products
       (id, name, barcode, source, off_category_tags, off_last_modified_at, updated_at)
       values ('a', 'Haltbare Vollmilch 3,5% Fett', '24894968', 'off', ?, '2026-03-25T19:05:53Z', 1),
              ('b', 'Haltbare Vollmilch 3,5% Fett', '4250950100152', 'off', ?, '2026-07-17T17:12:43Z', 2)`,
      [tags, tags],
    );
    expect(await addRestockItems(db, 'hh', [{ ...milk, product_id: 'a' }])).toHaveLength(1);
    expect(await addRestockItems(db, 'hh', [{ ...milk, product_id: 'b' }])).toEqual([]);
    expect(await addRestockItems(db, 'hh', [milk])).toHaveLength(1);
  });

  it('schützt vor Doppeltippen, doppelter Auswahl und späteren Wiederholungen', async () => {
    const results = await Promise.all([
      addRestockItems(db, 'hh', [milk, milk, bread]),
      addRestockItems(db, 'hh', [bread, milk]),
    ]);
    expect(results.flat()).toHaveLength(2);
    expect(await addRestockItems(db, 'hh', [milk])).toEqual([]);
    expect(
      await db.getAllAsync('select name, quantity from shopping_list_items order by name'),
    ).toEqual([
      { name: milk.name, quantity: 2 },
      { name: bread.name, quantity: 1 },
    ]);
    expect(await db.getAllAsync("select id from outbox where op = 'insert'")).toHaveLength(2);
  });

  it('erzeugt bei gleichem Stand dieselbe ID und nach Entfernen eine neue ID', async () => {
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      const [id] = await addRestockItems(db, 'hh', [milk]);
      expect(await addRestockItems(second, 'hh', [{ ...milk, name: 'bio MILCH' }])).toEqual([id]);
      await db.runAsync('update shopping_list_items set deleted_at = 1 where id = ?', [id]);
      const [next] = await addRestockItems(db, 'hh', [milk]);
      expect(next).toBeDefined();
      expect(next).not.toEqual(id);
      expect(await addRestockItems(db, 'hh', [milk])).toEqual([]);
    } finally {
      second.close();
    }
  });

  it('rollt eine ungültige Auswahl samt Outbox zurück und lässt den nächsten Versuch zu', async () => {
    await expect(
      addRestockItems(db, 'hh', [milk, { ...bread, unit: 'unbekannt' }]),
    ).rejects.toThrow();
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_list_items')).toEqual([]);
    expect(await addRestockItems(db, 'hh', [milk, bread])).toHaveLength(2);
  });
});
