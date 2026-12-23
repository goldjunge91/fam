import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

/**
 * Das lokale Schema gegen eine echte SQLite-Engine (#45).
 *
 * Laeuft ueber `node:sqlite`, nicht ueber `expo-sqlite` — siehe
 * `test/node-sqlite-adapter.ts`. Kein Mock: Die Tabellen entstehen wirklich,
 * Constraints greifen wirklich, ein Rollback dreht wirklich zurueck.
 */

const MIRROR_TABLES = [
  'storage_locations',
  'fridge_items',
  'transactions',
  'shopping_list_items',
  'shopping_category_preferences',
  'products',
  'households',
] as const;

type ColumnInfo = { name: string; type: string; notnull: number };

async function columnsOf(db: TestDatabase, table: string): Promise<ColumnInfo[]> {
  return db.getAllAsync<ColumnInfo>(`PRAGMA table_info(${table})`);
}

describe('lokales Schema', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('legt die Spiegeltabellen der neuen fam-v2-Baseline an', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table' order by name",
    );
    const names = tables.map((t) => t.name);

    for (const table of MIRROR_TABLES) {
      expect(names).toContain(table);
    }
  });

  it('legt zusaetzlich households an (Migration v6, lokaler Haushalts-Spiegel)', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table' and name = 'households'",
    );
    expect(tables).toHaveLength(1);
  });

  it('spiegelt Freitextgerichte mit Zutaten im lokalen Meal-Plan', async () => {
    const entryColumns = await columnsOf(db, 'meal_plan_entries');
    const columnNames = entryColumns.map((column) => column.name);

    expect(columnNames).toEqual(expect.arrayContaining(['custom_title', 'custom_ingredients']));
    expect(entryColumns.find((column) => column.name === 'recipe_id')?.notnull).toBe(0);

    await db.runAsync(
      `insert into meal_plan_entries
         (id, meal_plan_id, household_id, recipe_id, custom_title, custom_ingredients,
          entry_date, meal_slot, portions, updated_at)
       values (?, ?, ?, null, ?, ?, ?, ?, ?, ?)`,
      [
        'entry-custom',
        'plan-1',
        'household-1',
        'Gemüsepfanne',
        '[{"name":"Paprika","quantity":2,"unit":"piece"}]',
        '2026-08-24',
        'dinner',
        2,
        1,
      ],
    );

    const row = await db.getFirstAsync<{
      custom_title: string;
      custom_ingredients: string;
    }>(`select custom_title, custom_ingredients from meal_plan_entries where id = 'entry-custom'`);

    expect(row).toEqual({
      custom_title: 'Gemüsepfanne',
      custom_ingredients: '[{"name":"Paprika","quantity":2,"unit":"piece"}]',
    });
  });

  it('spiegelt serverautoritatives Completion im lokalen Meal-Plan', async () => {
    const planColumns = (await columnsOf(db, 'meal_plans')).map((column) => column.name);

    expect(planColumns).toEqual(
      expect.arrayContaining([
        'completion_state',
        'completion_id',
        'completed_at',
        'completion_revision',
      ]),
    );
  });

  it('legt die Inventory-Lifecycle-Spalten und das Transaktionsschema an', async () => {
    const itemColumns = (await columnsOf(db, 'fridge_items')).map((column) => column.name);
    expect(itemColumns).toEqual(
      expect.arrayContaining(['opened_at', 'vacuum_sealed', 'expiry_user_set']),
    );
    expect((await columnsOf(db, 'transactions')).map((column) => column.name)).toEqual(
      expect.arrayContaining([
        'id',
        'operation_id',
        'consume_operation_id',
        'consume_action',
        'household_id',
        'fridge_item_id',
        'product_id',
        'actor',
        'type',
        'quantity',
        'location_id',
        'reason',
        'previous_expiry_date',
        'consume_expiry_date',
        'notes',
        'undone',
        'created_at',
        'reversal_of',
        'sync_sequence',
        'origin_item_id',
        'origin_quantity',
      ]),
    );
  });

  it('trennt Consume-Provenienz von Delete und generischem out', async () => {
    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, consume_operation_id, consume_action, household_id, type, quantity, reason, updated_at)
         values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          'tx-consume',
          'operation-consume',
          'consume-source',
          'consume',
          'household-1',
          'out',
          1000,
          'consume',
          0,
        ],
      ),
    ).resolves.toEqual(expect.objectContaining({ changes: 1 }));

    await expect(
      db.runAsync(
        `insert into transactions
           (id, household_id, type, quantity, reason, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-consume-without-source', 'household-1', 'out', 1000, 'consume', 0],
      ),
    ).rejects.toThrow();

    await expect(
      db.runAsync(
        `insert into transactions
           (id, household_id, type, quantity, reason, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-delete', 'household-1', 'out', 1000, 'delete', 0],
      ),
    ).resolves.toEqual(expect.objectContaining({ changes: 1 }));
  });
  it('spiegelt Waivy-Rezeptmetadaten und optionale Zutaten lokal', async () => {
    expect((await columnsOf(db, 'recipes')).map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'prep_time_minutes',
        'cook_time_minutes',
        'storage_instructions',
        'reheating_instructions',
        'cheap_tips',
        'substitutions',
        'crispiness_level',
        'air_fryer_time_minutes',
        'air_fryer_temperature_f',
        'variant_group',
        'variant_type',
        'dorm_friendly',
        'meal_prep_friendly',
        'why_cheap',
        'healthier_tips',
        'batch_prep_tips',
        'optional_add_ins',
      ]),
    );
    expect((await columnsOf(db, 'recipe_component_items')).map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'optional',
        'note',
        'source_text',
        'ingredient_source_type',
        'ingredient_source_id',
        'ingredient_source_url',
        'ingredient_source_version',
        'ingredient_source_license',
        'ingredient_mapping',
      ]),
    );
  });

  it('speichert importierte Rezeptpositionen mit rohen und fehlenden Werten lokal', async () => {
    const itemColumns = await columnsOf(db, 'recipe_component_items');
    expect(itemColumns.find((column) => column.name === 'grams')?.notnull).toBe(0);
    expect(itemColumns.find((column) => column.name === 'unit')?.notnull).toBe(0);

    await db.runAsync(
      `insert into recipe_component_items
         (id, component_id, recipe_id, household_id, product_id, sub_component_id,
          grams, quantity, unit, source_text, ingredient_source_type, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'recipe-import-raw',
        'component-import',
        'recipe-import',
        'household-1',
        null,
        null,
        null,
        -2.5,
        'Handvoll',
        'Tomaten aus dem Video',
        'import_source',
        0,
      ],
    );
    await db.runAsync(
      `insert into recipe_component_items
         (id, component_id, recipe_id, household_id, product_id, sub_component_id,
          grams, quantity, unit, source_text, ingredient_source_type, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'recipe-import-missing',
        'component-import',
        'recipe-import',
        'household-1',
        null,
        null,
        null,
        null,
        null,
        'Salz nach Geschmack',
        'import_source',
        0,
      ],
    );

    const rows = await db.getAllAsync<{
      id: string;
      product_id: string | null;
      grams: number | null;
      quantity: number | null;
      unit: string | null;
      source_text: string | null;
    }>(
      `select id, product_id, grams, quantity, unit, source_text
       from recipe_component_items where id in (?, ?) order by id`,
      ['recipe-import-missing', 'recipe-import-raw'],
    );
    expect(rows).toEqual([
      {
        id: 'recipe-import-missing',
        product_id: null,
        grams: null,
        quantity: null,
        unit: null,
        source_text: 'Salz nach Geschmack',
      },
      {
        id: 'recipe-import-raw',
        product_id: null,
        grams: null,
        quantity: -2.5,
        unit: 'Handvoll',
        source_text: 'Tomaten aus dem Video',
      },
    ]);
  });

  it('erzwingt die Ledger-Regeln auch lokal in SQLite', async () => {
    await expect(
      db.runAsync(
        `insert into transactions (id, household_id, type, quantity, reason, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-invalid-reason', 'household-1', 'out', 1, 'expired', 0],
      ),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `insert into transactions (id, household_id, type, quantity, updated_at)
         values (?, ?, ?, ?, ?)`,
        ['tx-invalid-quantity', 'household-1', 'in', 0, 0],
      ),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `insert into transactions (id, household_id, type, quantity, reason, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-unknown-waste-reason', 'household-1', 'waste', 1, 'donated', 0],
      ),
    ).rejects.toThrow();
    for (const reason of ['expired', 'spoiled', 'other']) {
      await expect(
        db.runAsync(
          `insert into transactions (id, household_id, type, quantity, reason, updated_at)
           values (?, ?, ?, ?, ?, ?)`,
          [`tx-valid-waste-${reason}`, 'household-1', 'waste', 1, reason, 0],
        ),
      ).resolves.toEqual(expect.objectContaining({ changes: 1 }));
    }
    await expect(
      db.runAsync(
        `insert into transactions (id, household_id, type, quantity, updated_at)
         values (?, ?, ?, ?, ?)`,
        ['tx-missing-waste-reason', 'household-1', 'waste', 1, 0],
      ),
    ).rejects.toThrow();
  });

  it('erlaubt operation_id nur fuer die beiden Ledgerzeilen eines Moves', async () => {
    for (const type of ['waste', 'open'] as const) {
      await expect(
        db.runAsync(
          `insert into transactions
             (id, operation_id, household_id, type, quantity, reason, previous_expiry_date, updated_at)
           values (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `tx-operation-${type}`,
            'operation-1',
            'household-1',
            type,
            1,
            type === 'waste' ? 'expired' : null,
            type === 'open' ? '2026-09-01' : null,
            0,
          ],
        ),
      ).rejects.toThrow();
    }

    for (const type of ['in', 'out'] as const) {
      await expect(
        db.runAsync(
          `insert into transactions
             (id, operation_id, household_id, type, quantity, updated_at)
           values (?, ?, ?, ?, ?, ?)`,
          [`tx-operation-${type}`, 'operation-1', 'household-1', type, 1, 0],
        ),
      ).resolves.toEqual(expect.objectContaining({ changes: 1 }));
    }
  });

  it('erlaubt pro operation_id hoechstens eine in- und eine out-Zeile', async () => {
    for (const [id, type] of [
      ['tx-unique-in-1', 'in'],
      ['tx-unique-out-1', 'out'],
    ] as const) {
      await db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        [id, 'operation-unique', 'household-1', type, 1, 0],
      );
    }

    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-unique-in-2', 'operation-unique', 'household-1', 'in', 1, 0],
      ),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, updated_at)
         values (?, ?, ?, ?, ?, ?)`,
        ['tx-unique-out-2', 'operation-unique', 'household-1', 'out', 1, 0],
      ),
    ).rejects.toThrow();
  });

  it('erlaubt pro Einzelbuchung höchstens eine Gegenbuchung', async () => {
    await db.runAsync(
      `insert into transactions
         (id, household_id, type, quantity, reversal_of, updated_at)
       values (?, ?, 'in', 1, ?, 0)`,
      ['tx-reversal-1', 'household-1', 'source-1'],
    );

    await expect(
      db.runAsync(
        `insert into transactions
           (id, household_id, type, quantity, reversal_of, updated_at)
         values (?, ?, 'out', 1, ?, 0)`,
        ['tx-reversal-2', 'household-1', 'source-1'],
      ),
    ).rejects.toThrow();

    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, reversal_of, updated_at)
         values (?, ?, ?, 'out', 1, ?, 0)`,
        ['tx-reversal-move-1', 'move-reversal', 'household-1', 'source-move'],
      ),
    ).resolves.toEqual(expect.objectContaining({ changes: 1 }));
    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, reversal_of, updated_at)
         values (?, ?, ?, 'in', 1, ?, 0)`,
        ['tx-reversal-move-2', 'move-reversal', 'household-1', 'source-move'],
      ),
    ).resolves.toEqual(expect.objectContaining({ changes: 1 }));
    await expect(
      db.runAsync(
        `insert into transactions
           (id, operation_id, household_id, type, quantity, reversal_of, updated_at)
         values (?, ?, ?, 'out', 1, ?, 0)`,
        ['tx-reversal-move-3', 'move-reversal-2', 'household-1', 'source-move'],
      ),
    ).rejects.toThrow();
  });

  it('spiegelt Plus und AI getrennt und entfernt den alten Premium-Zustand', async () => {
    const names = (await columnsOf(db, 'households')).map((column) => column.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'plus_active',
        'plus_expires_at',
        'plus_updated_at',
        'ai_active',
        'ai_expires_at',
        'ai_updated_at',
        'ai_subscriber_id',
      ]),
    );
    expect(names).not.toEqual(
      expect.arrayContaining(['premium_active', 'premium_expires_at', 'premium_updated_at']),
    );
  });

  it('legt Outbox, Sync-Stand und app_meta an', async () => {
    const tables = await db.getAllAsync<{ name: string }>(
      "select name from sqlite_master where type = 'table'",
    );
    const names = tables.map((t) => t.name);

    expect(names).toContain('outbox');
    expect(names).toContain('sync_state');
    expect(names).toContain('app_meta');
  });

  it.each(MIRROR_TABLES)(
    'gibt %s die Sync-Spalten updated_at, deleted_at und _dirty',
    async (table) => {
      const names = (await columnsOf(db, table)).map((c) => c.name);

      expect(names).toContain('updated_at');
      expect(names).toContain('deleted_at');
      expect(names).toContain('_dirty');
    },
  );

  it.each(MIRROR_TABLES)(
    'speichert updated_at von %s als INTEGER (epoch ms), nicht als Text',
    async (table) => {
      // Zeitstempel als Text zu vergleichen ist unsicher: "+00:00" gegen "Z",
      // drei gegen sechs Nachkommastellen. Die Ordnung im Pull muss numerisch
      // sein, sonst sortiert der Cursor falsch.
      const updatedAt = (await columnsOf(db, table)).find((c) => c.name === 'updated_at');

      expect(updatedAt?.type.toUpperCase()).toBe('INTEGER');
      expect(updatedAt?.notnull).toBe(1);
    },
  );

  it('legt die Outbox mit genau den Spalten aus #46 an, plus next_attempt_at', async () => {
    const names = (await columnsOf(db, 'outbox')).map((c) => c.name);

    expect(names).toEqual(
      expect.arrayContaining([
        'id',
        'entity',
        'entity_id',
        'op',
        'payload',
        'created_at',
        'attempts',
        'last_error',
        'last_error_kind',
        'next_attempt_at',
      ]),
    );
  });

  it('verwendet fuer Kategorie-Snapshots nur stabile IDs, Quelle und Klassifikatorversion', async () => {
    const itemColumns = (await columnsOf(db, 'shopping_list_items')).map((column) => column.name);
    const historyColumns = (await columnsOf(db, 'shopping_history')).map((column) => column.name);

    for (const columns of [itemColumns, historyColumns]) {
      expect(columns).not.toContain('category');
      expect(columns).toEqual(
        expect.arrayContaining(['category_id', 'category_source', 'category_classifier_version']),
      );
    }
  });

  it('spiegelt OFF-Daten und den Moderationsstatus im lokalen Products-Cache', async () => {
    const productColumns = (await columnsOf(db, 'products')).map((column) => column.name);

    expect(productColumns).toEqual(
      expect.arrayContaining(['off_category_tags', 'off_last_modified_at', 'moderation_hidden_at']),
    );

    await db.runAsync(
      `insert into products (id, name, updated_at)
       values ('product-1', 'Vollmilch', 1)`,
    );
    const row = await db.getFirstAsync<{ off_category_tags: string }>(
      `select off_category_tags from products where id = 'product-1'`,
    );
    expect(row?.off_category_tags).toBe('[]');
  });

  it('reserviert die natuerliche Preference-Identitaet auch fuer lokale Tombstones', async () => {
    const insert = (id: string, deletedAt: number | null) =>
      db.runAsync(
        `insert into shopping_category_preferences
           (id, household_id, key_type, normalized_key_value, category_id,
            created_at, updated_at, deleted_at, _dirty)
         values (?, 'household-1', 'name', 'vollmilch', null, '2026-08-22', 1, ?, 1)`,
        [id, deletedAt],
      );

    await insert('preference-1', 1);
    await expect(insert('preference-2', null)).rejects.toThrow();
  });

  it('erzwingt in der Outbox die drei erlaubten Operationen', async () => {
    // Echter CHECK-Constraint, kein nachgebautes Verhalten.
    await expect(
      db.runAsync(
        'insert into outbox (entity, entity_id, op, payload, created_at) values (?, ?, ?, ?, ?)',
        ['fridge_items', 'abc', 'sync', '{}', 1],
      ),
    ).rejects.toThrow();
  });

  it('vergibt Outbox-ids monoton — auch nachdem Eintraege geloescht wurden', async () => {
    // Ohne AUTOINCREMENT verwendet SQLite geloeschte rowids wieder. Weil ein
    // erfolgreicher Push seine Zeilen loescht, waeren neue Eintraege dann
    // kleiner als die noch wartenden — und die Erstellungsreihenfolge aus #46,
    // an der die Push-Schleife haengt, kehrte sich still um.
    const insert = async (entityId: string) =>
      db.runAsync(
        'insert into outbox (entity, entity_id, op, payload, created_at) values (?, ?, ?, ?, ?)',
        ['fridge_items', entityId, 'insert', '{}', 1],
      );

    const first = await insert('a');
    const second = await insert('b');
    await db.runAsync('delete from outbox');
    const third = await insert('c');

    expect(second.lastInsertRowId).toBeGreaterThan(first.lastInsertRowId);
    expect(third.lastInsertRowId).toBeGreaterThan(second.lastInsertRowId);
  });
});
