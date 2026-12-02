import { toEpochMs } from '@/lib/sync/cursor';
import {
  applyLocalMirrorWrite,
  applyRemoteRow,
  deleteMirrorRow,
  GamificationIntegrityError,
  upsertGamificationRow,
  upsertMirrorRow,
} from '@/lib/sync/mirror-write';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../test/node-sqlite-adapter';

function storageLocationRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'location-1',
    household_id: 'household-1',
    name: 'Kühlschrank',
    kind: 'fridge',
    sort_order: 0,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T12:00:00.000Z',
    deleted_at: null,
    ...overrides,
  };
}

describe('applyRemoteRow — bestätigte Remote-Aktualität', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('verwirft ein älteres Remote-Update unverändert auf einer cleanen mutable Zeile', async () => {
    await upsertMirrorRow(
      db,
      'storage_locations',
      storageLocationRow({ name: 'Lokaler Stand', deleted_at: null }),
      { dirty: 0 },
    );

    const result = await applyRemoteRow(
      db,
      'storage_locations',
      storageLocationRow({
        name: 'Älterer Stand',
        updated_at: '2026-01-01T11:00:00.000Z',
        deleted_at: '2026-01-01T11:00:00.000Z',
      }),
      Date.now(),
    );

    expect(result).toBe('local-wins');
    expect(
      await db.getFirstAsync<{
        name: string;
        updated_at: number;
        deleted_at: number | null;
        dirty: number;
      }>(
        'select name, updated_at, deleted_at, _dirty as dirty from storage_locations where id = ?',
        ['location-1'],
      ),
    ).toEqual({
      name: 'Lokaler Stand',
      updated_at: toEpochMs('2026-01-01T12:00:00.000Z'),
      deleted_at: null,
      dirty: 0,
    });
  });

  it.each([
    ['gleiche', '2026-01-01T12:00:00.000Z'],
    ['neuere', '2026-01-01T13:00:00.000Z'],
  ])('übernimmt eine %s Remote-Version', async (_label, updatedAt) => {
    await upsertMirrorRow(db, 'storage_locations', storageLocationRow({ name: 'Lokaler Stand' }), {
      dirty: 0,
    });

    const remote = storageLocationRow({ name: 'Remote-Stand', updated_at: updatedAt });
    await expect(applyRemoteRow(db, 'storage_locations', remote, Date.now())).resolves.toBe(
      'written',
    );
    await expect(applyRemoteRow(db, 'storage_locations', remote, Date.now())).resolves.toBe(
      'written',
    );

    expect(
      await db.getFirstAsync<{ name: string; updated_at: number; dirty: number }>(
        'select name, updated_at, _dirty as dirty from storage_locations where id = ?',
        ['location-1'],
      ),
    ).toEqual({
      name: 'Remote-Stand',
      updated_at: toEpochMs(updatedAt),
      dirty: 0,
    });
    expect(
      await db.getFirstAsync('select id from outbox where entity_id = ?', ['location-1']),
    ).toBe(null);
  });

  it('entscheidet für Soft-Delete und Restore ebenfalls nur nach dem Remote-Alter', async () => {
    await upsertMirrorRow(
      db,
      'storage_locations',
      storageLocationRow({ deleted_at: '2026-01-01T12:00:00.000Z' }),
      { dirty: 0 },
    );

    await expect(
      applyRemoteRow(
        db,
        'storage_locations',
        storageLocationRow({
          name: 'Alter Restore',
          updated_at: '2026-01-01T11:00:00.000Z',
          deleted_at: null,
        }),
        Date.now(),
      ),
    ).resolves.toBe('local-wins');

    await expect(
      applyRemoteRow(
        db,
        'storage_locations',
        storageLocationRow({
          name: 'Neuer Restore',
          updated_at: '2026-01-01T13:00:00.000Z',
          deleted_at: null,
        }),
        Date.now(),
      ),
    ).resolves.toBe('written');

    expect(
      await db.getFirstAsync<{ name: string; deleted_at: number | null; dirty: number }>(
        'select name, deleted_at, _dirty as dirty from storage_locations where id = ?',
        ['location-1'],
      ),
    ).toEqual({ name: 'Neuer Restore', deleted_at: null, dirty: 0 });
  });

  it('lässt ungültige Remote-Zeitstempel als Fehler sichtbar', async () => {
    await upsertMirrorRow(db, 'storage_locations', storageLocationRow(), { dirty: 0 });

    await expect(
      applyRemoteRow(
        db,
        'storage_locations',
        storageLocationRow({ updated_at: 'kein-gueltiger-cursor' }),
        Date.now(),
      ),
    ).rejects.toThrow('Kein gueltiger Postgres-Zeitstempel');

    expect(
      await db.getFirstAsync<{ name: string; updated_at: number; dirty: number }>(
        'select name, updated_at, _dirty as dirty from storage_locations where id = ?',
        ['location-1'],
      ),
    ).toEqual({
      name: 'Kühlschrank',
      updated_at: toEpochMs('2026-01-01T12:00:00.000Z'),
      dirty: 0,
    });
  });

  it('meldet einen fehlenden Remote-Zeitstempel mit dem erwarteten Spaltennamen', async () => {
    await expect(
      applyRemoteRow(
        db,
        'storage_locations',
        storageLocationRow({ updated_at: undefined }),
        Date.now(),
      ),
    ).rejects.toThrow(
      'Remote-Zeile fuer storage_locations hat keinen gültigen updated_at-Zeitstempel.',
    );
  });

  it('behält Dirty-Reconciliation und append-only-Duplikat-Upserts bei', async () => {
    await db.runAsync(
      `insert into storage_locations
       (id, household_id, name, kind, sort_order, created_at, updated_at, deleted_at, _dirty)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'dirty-location',
        'household-1',
        'Lokaler Stand',
        'fridge',
        0,
        '2026-01-01T00:00:00.000Z',
        toEpochMs('2026-01-01T13:00:00.000Z'),
        null,
        1,
      ],
    );

    await expect(
      applyRemoteRow(
        db,
        'storage_locations',
        storageLocationRow({ id: 'dirty-location', name: 'Älter remote' }),
        Date.now(),
      ),
    ).resolves.toBe('local-wins');

    await upsertMirrorRow(
      db,
      'transactions',
      {
        id: 'transaction-1',
        operation_id: null,
        reversal_of: null,
        household_id: 'household-1',
        fridge_item_id: null,
        product_id: null,
        actor: 'user-1',
        type: 'in',
        quantity: 1,
        location_id: null,
        reason: null,
        previous_expiry_date: null,
        origin_item_id: null,
        origin_quantity: null,
        notes: null,
        undone: false,
        created_at: '2026-01-01T12:00:00.000Z',
        sync_sequence: 1,
      },
      { dirty: 0 },
    );

    await expect(
      applyRemoteRow(
        db,
        'transactions',
        {
          id: 'transaction-1',
          operation_id: null,
          reversal_of: null,
          household_id: 'household-1',
          fridge_item_id: null,
          product_id: null,
          actor: 'user-1',
          type: 'out',
          quantity: 1,
          location_id: null,
          reason: null,
          previous_expiry_date: null,
          origin_item_id: null,
          origin_quantity: null,
          notes: null,
          undone: false,
          created_at: '2026-01-01T11:00:00.000Z',
          sync_sequence: 2,
        },
        Date.now(),
      ),
    ).resolves.toBe('written');

    expect(
      await db.getFirstAsync<{ type: string }>('select type from transactions where id = ?', [
        'transaction-1',
      ]),
    ).toEqual({ type: 'out' });
  });

  it('mischt offene Feldänderungen in die Remote-Basis ein', async () => {
    const now = toEpochMs('2026-01-01T14:00:00.000Z');
    await applyLocalMirrorWrite(
      db,
      'fridge_items',
      'insert',
      {
        id: 'item-pending',
        household_id: 'household-1',
        name: 'Lokaler Name',
        quantity: 5,
        unit: 'piece',
      },
      now,
    );
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at)
       values (?, ?, ?, ?, ?)`,
      [
        'fridge_items',
        'item-pending',
        'update',
        '{"id":"item-pending","name":"Lokaler Name"}',
        now,
      ],
    );

    await expect(
      applyRemoteRow(
        db,
        'fridge_items',
        {
          id: 'item-pending',
          household_id: 'household-1',
          location_id: null,
          product_id: null,
          name: 'Servername',
          quantity: 9,
          unit: 'piece',
          package_size: null,
          package_size_unit: null,
          expiry_date: null,
          added_by: null,
          created_at: '2026-01-01T00:00:00.000Z',
          opened_at: null,
          vacuum_sealed: false,
          expiry_user_set: false,
          updated_at: '2026-01-01T15:00:00.000Z',
          deleted_at: null,
        },
        Date.now(),
      ),
    ).resolves.toBe('written');

    await expect(
      db.getFirstAsync<{ name: string; quantity: number; dirty: number }>(
        'select name, quantity, _dirty as dirty from fridge_items where id = ?',
        ['item-pending'],
      ),
    ).resolves.toEqual({ name: 'Lokaler Name', quantity: 9, dirty: 1 });
  });

  it('berechnet offene Mengenänderungen neu auf der bestätigten Remote-Basis', async () => {
    const now = toEpochMs('2026-01-01T14:00:00.000Z');
    await applyLocalMirrorWrite(
      db,
      'fridge_items',
      'insert',
      {
        id: 'quantity-pending',
        household_id: 'household-1',
        name: 'Milch',
        quantity: 12,
        unit: 'piece',
      },
      now,
    );
    await applyLocalMirrorWrite(
      db,
      'transactions',
      'insert',
      {
        id: 'tx-pending',
        household_id: 'household-1',
        type: 'out',
        quantity: 2,
        created_at: '2026-01-01T13:00:00.000Z',
        sync_sequence: 2,
      },
      now,
    );
    await db.runAsync(
      `insert into outbox (entity, entity_id, op, payload, created_at)
       values (?, ?, ?, ?, ?)`,
      [
        'fridge_items',
        'quantity-pending',
        'adjust_quantity',
        '{"id":"quantity-pending","transaction_id":"tx-pending","delta":2}',
        now,
      ],
    );

    await expect(
      applyRemoteRow(
        db,
        'fridge_items',
        {
          id: 'quantity-pending',
          household_id: 'household-1',
          location_id: null,
          product_id: null,
          name: 'Milch',
          quantity: 10,
          unit: 'piece',
          package_size: null,
          package_size_unit: null,
          expiry_date: null,
          added_by: null,
          created_at: '2026-01-01T00:00:00.000Z',
          opened_at: null,
          vacuum_sealed: false,
          expiry_user_set: false,
          updated_at: '2026-01-01T15:00:00.000Z',
          deleted_at: null,
        },
        Date.now(),
      ),
    ).resolves.toBe('written');

    await expect(
      db.getFirstAsync<{ quantity: number; dirty: number }>(
        'select quantity, _dirty as dirty from fridge_items where id = ?',
        ['quantity-pending'],
      ),
    ).resolves.toEqual({ quantity: 12, dirty: 1 });
  });
});

// -------------------- Gamification (Revision-Apply, Design 13) -----------

function participationRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'participation-1',
    owner_account_id: 'account-1',
    state: 'enabled',
    participation_revision: 1,
    personal_reset_revision: 0,
    last_operation_id: null,
    effective_at: '2026-01-01T12:00:00.000Z',
    sync_revision: 1,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('applyRemoteRow — Gamification-Revisions-Pfad', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('schreibt eine neue Gamification-Zeile', async () => {
    const result = await applyRemoteRow(
      db,
      'gamification_personal_participation',
      participationRow(),
      Date.now(),
    );
    expect(result).toBe('written');

    const row = await db.getFirstAsync<{ state: string }>(
      'select state from gamification_personal_participation where id = ?',
      ['participation-1'],
    );
    expect(row?.state).toBe('enabled');
  });

  it('uebernimmt eine hoehere Revision', async () => {
    await upsertGamificationRow(
      db,
      'gamification_personal_participation',
      participationRow({ state: 'disabled', participation_revision: 2 }),
    );

    const result = await applyRemoteRow(
      db,
      'gamification_personal_participation',
      participationRow({ state: 'enabled', participation_revision: 3 }),
      Date.now(),
    );
    expect(result).toBe('written');

    const row = await db.getFirstAsync<{ state: string }>(
      'select state from gamification_personal_participation where id = ?',
      ['participation-1'],
    );
    expect(row?.state).toBe('enabled');
  });

  it('ignoriert eine niedrigere Revision', async () => {
    await upsertGamificationRow(
      db,
      'gamification_personal_participation',
      participationRow({ state: 'enabled', participation_revision: 5 }),
    );

    const result = await applyRemoteRow(
      db,
      'gamification_personal_participation',
      participationRow({ state: 'disabled', participation_revision: 3 }),
      Date.now(),
    );
    expect(result).toBe('local-wins');

    const row = await db.getFirstAsync<{ state: string }>(
      'select state from gamification_personal_participation where id = ?',
      ['participation-1'],
    );
    expect(row?.state).toBe('enabled');
  });

  it('akzeptiert gleiche Revision mit identischen Feldern', async () => {
    await upsertGamificationRow(db, 'gamification_personal_participation', participationRow());

    const result = await applyRemoteRow(
      db,
      'gamification_personal_participation',
      participationRow(),
      Date.now(),
    );
    expect(result).toBe('local-wins');
  });

  it('wirft GamificationIntegrityError bei gleicher Revision und abweichendem Feld', async () => {
    await upsertGamificationRow(
      db,
      'gamification_personal_participation',
      participationRow({ state: 'enabled' }),
    );

    await expect(
      applyRemoteRow(
        db,
        'gamification_personal_participation',
        participationRow({ state: 'disabled' }),
        Date.now(),
      ),
    ).rejects.toBeInstanceOf(GamificationIntegrityError);
  });

  it('deleteMirrorRow entfernt eine Gamification-Zeile', async () => {
    await upsertGamificationRow(db, 'gamification_personal_participation', participationRow());
    await deleteMirrorRow(db, 'gamification_personal_participation', 'participation-1');

    const row = await db.getFirstAsync(
      'select id from gamification_personal_participation where id = ?',
      ['participation-1'],
    );
    expect(row).toBeNull();
  });
});

describe('applyLocalMirrorWrite — grundlegende Pfade', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    db = createTestDatabase();
    await applyLocalSchema(db);
  });

  afterEach(() => {
    db.close();
  });

  it('fuegt eine neue Zeile per insert ein', async () => {
    await applyLocalMirrorWrite(
      db,
      'storage_locations',
      'insert',
      {
        id: 'loc-new',
        household_id: 'household-1',
        name: 'Tiefkühlschrank',
        kind: 'fridge',
        sort_order: 1,
      },
      Date.now(),
    );

    const row = await db.getFirstAsync<{ name: string; _dirty: number }>(
      'select name, _dirty from storage_locations where id = ?',
      ['loc-new'],
    );
    expect(row?.name).toBe('Tiefkühlschrank');
    expect(row?._dirty).toBe(1);
  });

  it('meldet unerwartete Objekttypen in Remote-Spalten', async () => {
    await expect(
      upsertMirrorRow(db, 'storage_locations', storageLocationRow({ name: new Date() }), {
        dirty: 0,
      }),
    ).rejects.toThrow('Unerwarteter Werttyp fuer Spiegel-Zeile: object');
  });

  it('aktualisiert eine Zeile per update', async () => {
    await upsertMirrorRow(db, 'storage_locations', storageLocationRow(), { dirty: 0 });

    await applyLocalMirrorWrite(
      db,
      'storage_locations',
      'update',
      { id: 'location-1', name: 'Neuer Name' },
      Date.now(),
    );

    const row = await db.getFirstAsync<{ name: string; _dirty: number }>(
      'select name, _dirty from storage_locations where id = ?',
      ['location-1'],
    );
    expect(row?.name).toBe('Neuer Name');
    expect(row?._dirty).toBe(1);
  });

  it('soft-delete setzt deleted_at', async () => {
    await upsertMirrorRow(db, 'storage_locations', storageLocationRow(), { dirty: 0 });

    const nowMs = Date.now();
    await applyLocalMirrorWrite(db, 'storage_locations', 'delete', { id: 'location-1' }, nowMs);

    const row = await db.getFirstAsync<{ deleted_at: number | null; _dirty: number }>(
      'select deleted_at, _dirty from storage_locations where id = ?',
      ['location-1'],
    );
    expect(row?.deleted_at).not.toBeNull();
    expect(row?._dirty).toBe(1);
  });

  it('restore setzt deleted_at auf null', async () => {
    await upsertMirrorRow(
      db,
      'storage_locations',
      storageLocationRow({ deleted_at: '2026-01-02T00:00:00.000Z' }),
      { dirty: 0 },
    );

    await applyLocalMirrorWrite(
      db,
      'storage_locations',
      'restore',
      { id: 'location-1' },
      Date.now(),
    );

    const row = await db.getFirstAsync<{ deleted_at: number | null }>(
      'select deleted_at from storage_locations where id = ?',
      ['location-1'],
    );
    expect(row?.deleted_at).toBeNull();
  });

  it('wirft bei insert auf append-only Entity mit falscher Op', async () => {
    await expect(
      applyLocalMirrorWrite(db, 'transactions', 'update', { id: 'tx-1' }, Date.now()),
    ).rejects.toThrow('append-only');
  });
});
