import {
  applyShoppingRunCounteraction,
  findShoppingRunForItems,
} from '@/features/shopping-list/domain-logik/shopping-run';
import { useCompleteShoppingRun } from '@/features/shopping-list/hooks/use-complete-shopping-run';
import type { LocalShoppingItem } from '@/features/shopping-list/hooks/use-shopping-list';
import type { TransferItem } from '@/features/shopping-list/sheets/complete-run-sheet';
import { getDatabase } from '@/lib/db/local-client';
import { readSyncState, writeSyncCursor } from '@/lib/db/sync-state';
import { applyRemoteRow, upsertMirrorRow } from '@/lib/sync/mirror-write';
import { pullHousehold } from '@/lib/sync/pull';
import { pushOutbox } from '@/lib/sync/push';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';
import { readLegacyProof } from '../domain-logik/legacy-purchases';
import { readPurchaseMemory } from '../domain-logik/purchase-memory';

type CompleteShoppingRunInput = {
  householdId: string;
  userId: string | null;
  checkedItems: LocalShoppingItem[];
  transfers: TransferItem[];
};

type CompleteMutation = (input: CompleteShoppingRunInput) => Promise<void>;

let mockDatabase: TestDatabase | undefined;
let mockMutationFn: CompleteMutation | undefined;
let mockUuidCounter = 0;
const mockInvalidateQueries = jest.fn();

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn((options: { mutationFn: CompleteMutation }) => {
    mockMutationFn = options.mutationFn;
    return options;
  }),
  useQueryClient: jest.fn(() => ({ invalidateQueries: mockInvalidateQueries })),
}));

jest.mock('expo-crypto', () => ({
  randomUUID: jest.fn(() => `generated-${++mockUuidCounter}`),
}));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => {
    if (!mockDatabase) throw new Error('Testdatenbank wurde nicht initialisiert.');
    return mockDatabase;
  }),
}));

jest.mock('@/features/inventory/use-storage-locations', () => ({
  useStorageLocations: () => ({ data: [{ id: 'fridge-location', kind: 'fridge' }] }),
}));

jest.mock('@/features/gamification/streak', () => ({
  recordActivity: jest.fn(() => ({ count: 1, increased: true, milestone: false })),
}));

jest.mock('@/features/gamification/celebration', () => ({ celebrate: jest.fn() }));

jest.mock('@/lib/telemetry', () => ({
  addDiagnosticStep: jest.fn(),
  reportError: jest.fn(),
}));

const SNAPSHOT_TABLES = [
  'shopping_list_items',
  'fridge_items',
  'transactions',
  'shopping_history',
  'shopping_runs',
  'shopping_run_evidence',
  'shopping_run_operations',
  'outbox',
  'outbox_history',
] as const;

type SnapshotTable = (typeof SNAPSHOT_TABLES)[number];
type DatabaseSnapshot = Record<SnapshotTable, Record<string, unknown>[]>;

const SOURCE_ITEMS = [
  createCheckedItem({ id: 'item-1', name: 'Brot', category_id: 'bakery' }),
  createCheckedItem({
    id: 'item-2',
    name: 'Milch',
    product_id: 'product-milk',
    quantity: 2,
    unit: 'package',
    package_size: 1,
    package_size_unit: 'l',
    category_id: 'dairy',
    sort_index: 1,
  }),
];

const VALID_INPUT: CompleteShoppingRunInput = {
  householdId: 'hh-1',
  userId: 'user-1',
  checkedItems: SOURCE_ITEMS,
  transfers: SOURCE_ITEMS.map(createTransfer),
};

async function snapshotDatabase(db: TestDatabase): Promise<DatabaseSnapshot> {
  const rows = await Promise.all(
    SNAPSHOT_TABLES.map((table) =>
      db.getAllAsync<Record<string, unknown>>(`select * from ${table} order by id`),
    ),
  );

  return {
    shopping_list_items: rows[0],
    fridge_items: rows[1],
    transactions: rows[2],
    shopping_history: rows[3],
    shopping_runs: rows[4],
    shopping_run_evidence: rows[5],
    shopping_run_operations: rows[6],
    outbox: rows[7],
    outbox_history: rows[8],
  };
}

async function seedCheckedItems(db: TestDatabase): Promise<void> {
  for (const item of SOURCE_ITEMS) await seedShoppingItem(db, item);
}

async function seedShoppingItem(db: TestDatabase, item: LocalShoppingItem): Promise<void> {
  await db.runAsync(
    `insert into shopping_list_items
      (id, household_id, product_id, name, quantity, unit, package_size, package_size_unit,
       category_id, category_source, category_classifier_version, sort_index, store_id,
       price_estimate, recipe_names, checked_at, checked_by, added_by, created_at,
       updated_at, deleted_at, _dirty)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.household_id,
      item.product_id,
      item.name,
      item.quantity,
      item.unit,
      item.package_size,
      item.package_size_unit,
      item.category_id,
      item.category_source,
      item.category_classifier_version,
      item.sort_index,
      item.store_id,
      item.price_estimate,
      JSON.stringify(item.recipe_names),
      item.checked_at,
      item.checked_by,
      'user-1',
      item.created_at,
      Date.parse(item.updated_at),
      null,
      0,
    ],
  );
}

function MutationCapture(): CompleteMutation {
  mockMutationFn = undefined;
  useCompleteShoppingRun('hh-1');
  if (!mockMutationFn) throw new Error('useMutation hat keine mutationFn erhalten.');
  return mockMutationFn;
}

function purchaseServer(rows: unknown[], conflict: boolean, historyRows: unknown[] = []) {
  const rpc = jest
    .fn()
    .mockResolvedValueOnce({ data: null, status: 503, error: { message: 'offline' } })
    .mockResolvedValueOnce(
      conflict
        ? {
            data: null,
            status: 409,
            error: { code: '23505', message: 'shopping_history_source_conflict' },
          }
        : { data: { resultCode: 'accepted' }, status: 200, error: null },
    );
  const query = {
    data: rows,
    error: null,
    select: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    or: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
  };
  const historyQuery = {
    data: historyRows,
    error: null,
    select: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    abortSignal: jest.fn().mockReturnThis(),
  };
  return {
    supabase: {
      rpc,
      from: (table: string) => (table === 'shopping_history' ? historyQuery : query),
    } as never,
    query,
    historyQuery,
    rpc,
  };
}

describe('useCompleteShoppingRun with real SQLite persistence', () => {
  let db: TestDatabase;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockUuidCounter = 0;
    db = createTestDatabase();
    mockDatabase = db;
    await applyLocalSchema(db);
    await seedCheckedItems(db);
  });

  afterEach(() => {
    mockDatabase = undefined;
    db.close();
  });

  it('rejects 1.0001 before opening the database or writing any row', async () => {
    const before = await snapshotDatabase(db);
    const mutation = MutationCapture();

    await expect(
      mutation({
        ...VALID_INPUT,
        transfers: [{ ...VALID_INPUT.transfers[0], quantity: 1.0001 }, VALID_INPUT.transfers[1]],
      }),
    ).rejects.toThrow('Nachkommastellen');

    expect(getDatabase).not.toHaveBeenCalled();
    expect(await snapshotDatabase(db)).toEqual(before);
  });

  it('erzeugt für einen leeren Run keinen Outcome', async () => {
    const before = await snapshotDatabase(db);

    await MutationCapture()({
      householdId: 'hh-1',
      userId: 'user-1',
      checkedItems: [],
      transfers: [],
    });

    expect(await snapshotDatabase(db)).toEqual(before);
    expect(mockUuidCounter).toBe(0);
  });

  it('verknüpft die bestätigte Menge und Packung mit dem richtigen Zugang', async () => {
    await MutationCapture()({
      ...VALID_INPUT,
      transfers: [{ ...VALID_INPUT.transfers[1], quantity: 1 }, VALID_INPUT.transfers[0]],
    });
    const row = await db.getFirstAsync('select * from shopping_history where item_name = ?', [
      'Milch',
    ]);
    expect(row).toMatchObject({
      quantity: 1,
      unit: 'package',
      package_size: 1,
      package_size_unit: 'l',
      shopping_item_id: 'item-2',
      inventory_item_id: 'generated-7',
      transaction_id: 'generated-8',
      evidence_id: 'generated-10',
      run_state: 'active',
    });
    const entry = await db.getFirstAsync<{ payload: string }>(
      "select payload from outbox where op='gamification_command'",
    );
    expect(JSON.parse(entry?.payload ?? '{}').args.p_history[1]).toMatchObject({
      id: 'generated-9',
      shopping_item_id: 'item-2',
      quantity: 1,
      package_size: 1,
      package_size_unit: 'l',
    });
  });

  it('ergänzt nur belegte Altzeilen beim ersten Serverabgleich', async () => {
    await MutationCapture()(VALID_INPUT);
    const rows = await db.getAllAsync<{ id: string }>(
      'select * from shopping_history order by position_index',
    );
    await db.runAsync(
      'update shopping_history set _dirty=0,shopping_item_id=null,transaction_id=null,inventory_item_id=null,evidence_id=null,position_index=null,package_size=null,package_size_unit=null',
    );
    const before = await snapshotDatabase(db);
    const milk = { ...rows[1], sync_sequence: 2 };
    for (const change of [
      { transaction_id: 'other' },
      { quantity: 17 },
      { item_name: 'Anderes Produkt' },
    ]) {
      await expect(
        applyRemoteRow(db, 'shopping_history', { ...milk, ...change }, Date.now()),
      ).rejects.toThrow('Beleg');
    }
    expect(await snapshotDatabase(db)).toEqual(before);
    await applyRemoteRow(db, 'shopping_history', { ...rows[0], sync_sequence: 1 }, Date.now());
    await applyRemoteRow(db, 'shopping_history', milk, Date.now());
    expect((await readPurchaseMemory(db, 'hh-1')).runs[0]).toMatchObject({
      state: 'active',
      pending: false,
    });
    expect(await applyRemoteRow(db, 'shopping_history', milk, Date.now())).toBe('local-wins');
  });

  it('belegt alte Positionen nur bei eindeutigen Zugängen und lässt Planmengen unverändert', async () => {
    await MutationCapture()({
      ...VALID_INPUT,
      transfers: [VALID_INPUT.transfers[0], { ...VALID_INPUT.transfers[1], quantity: 1 }],
    });
    await db.runAsync(
      'update shopping_history set _dirty=0,shopping_item_id=null,transaction_id=null,inventory_item_id=null,evidence_id=null,quantity=2,package_size=null,package_size_unit=null',
    );
    const before = await snapshotDatabase(db);
    const proof = await readLegacyProof(db, 'hh-1');
    expect(proof).toHaveLength(2);
    expect(proof[1]).toMatchObject({
      shopping_item_id: 'item-2',
      quantity: 1,
      package_size: 1,
      package_size_unit: 'l',
    });
    const memory = await readPurchaseMemory(db, 'hh-1');
    expect(memory.runs[0].state).toBe('unverified');
    expect(memory.runs[0].positions.find((p) => p.item_name === 'Milch')).toMatchObject({
      quantity: 1,
      package_size: 1,
    });
    expect(await snapshotDatabase(db)).toEqual(before);
    expect(await readLegacyProof(db, 'hh-2')).toEqual([]);
    await db.runAsync('update shopping_history set product_id=null');
    expect(await readLegacyProof(db, null)).toEqual([]);
  });

  it('behält gleichnamige Positionen getrennt und bestätigt alle Schreibgruppen zusammen', async () => {
    const sameName = { ...VALID_INPUT.checkedItems[1], name: 'Brot' };
    await db.runAsync("update shopping_list_items set name = 'Brot' where id = 'item-2'");
    await MutationCapture()({
      ...VALID_INPUT,
      checkedItems: [VALID_INPUT.checkedItems[0], sameName],
      transfers: [VALID_INPUT.transfers[0], { ...VALID_INPUT.transfers[1], name: 'Brot' }],
    });
    expect(
      await db.getAllAsync(
        "select shopping_item_id from shopping_history where item_name='Brot' order by position_index",
      ),
    ).toEqual([{ shopping_item_id: 'item-1' }, { shopping_item_id: 'item-2' }]);
    await upsertMirrorRow(
      db,
      'shopping_list_items',
      { ...sameName, deleted_at: null },
      { dirty: 0 },
    );
    expect(
      await db.getAllAsync('select id from shopping_list_items where deleted_at is null'),
    ).toEqual([]);
    const rpc = jest
      .fn()
      .mockResolvedValue({ data: { resultCode: 'accepted' }, status: 200, error: null });
    await pushOutbox({ db, supabase: { rpc } as never });
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith(
      'apply_shopping_run_with_history',
      expect.objectContaining({ p_history: expect.any(Array) }),
    );
    for (const table of [
      'shopping_history',
      'shopping_list_items',
      'transactions',
      'fridge_items',
    ]) {
      expect(await db.getAllAsync(`select id from ${table} where _dirty=0`)).toHaveLength(2);
    }
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
  });

  it('wartet mit dem Abschluss auf die Bestätigung der abgehakten Quellposition', async () => {
    const now = Date.now();
    await db.runAsync(
      `insert into outbox (entity,entity_id,op,payload,created_at,next_attempt_at)
      values ('shopping_list_items','item-1','update','{"id":"item-1"}',?,?)`,
      [now, now + 1000],
    );
    await MutationCapture()(VALID_INPUT);
    const rpc = jest
      .fn()
      .mockResolvedValue({ data: { resultCode: 'accepted' }, status: 200, error: null });
    const supabase = { rpc } as never;
    await pushOutbox({ db, supabase, now: () => now + 5 });
    expect(rpc).not.toHaveBeenCalled();
    await db.runAsync("delete from outbox where entity='shopping_list_items'");
    await pushOutbox({ db, supabase, now: () => now + 6 });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('sendet das neue MHD erst nach dem erfolgreichen Einkaufsabschluss', async () => {
    await MutationCapture()(VALID_INPUT);
    const now = Date.now();
    const [item] = await db.getAllAsync<{ id: string }>('select * from fridge_items');
    const { supabase, query, rpc } = purchaseServer(
      [{ ...item, updated_at: new Date(now).toISOString(), expiry_date: '2027-01-01' }],
      false,
    );
    const update = jest.fn().mockReturnValue(query);
    Object.assign(query, { update, eq: jest.fn().mockReturnValue(query) });
    await pushOutbox({ db, supabase, now: () => now });
    await db.runAsync(
      `insert into outbox (entity,entity_id,op,payload,created_at)
      values ('fridge_items',?,'update',?,?)`,
      [
        item.id,
        JSON.stringify({ id: item.id, household_id: 'hh-1', expiry_date: '2027-01-01' }),
        now,
      ],
    );
    await pushOutbox({ db, supabase, now: () => now + 1 });
    expect(update).not.toHaveBeenCalled();
    expect(rpc).toHaveBeenCalledTimes(1);
    await pushOutbox({ db, supabase, now: () => now + 2000 });
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(update).toHaveBeenCalledTimes(1);
    expect(rpc.mock.invocationCallOrder[1]).toBeLessThan(update.mock.invocationCallOrder[0]);
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
    expect(
      await db.getFirstAsync('select expiry_date from fridge_items where id=?', [item.id]),
    ).toEqual({ expiry_date: '2027-01-01' });
  });

  it('bewahrt Zugänge eines wartenden Einkaufs beim Abgleich mit leerem Serverbestand', async () => {
    await MutationCapture()(VALID_INPUT);
    const stock = await db.getAllAsync('select id from fridge_items order by id');
    expect(stock).toHaveLength(2);
    await db.runAsync(`insert into fridge_items (id,household_id,name,quantity,unit,updated_at)
      values ('orphan','hh-1','Altbestand',1,'piece',1)`);
    const { supabase } = purchaseServer([], false);
    const now = Date.now();
    const pull = () =>
      pullHousehold({
        db,
        supabase,
        householdIds: ['hh-1'],
        accountId: 'user-1',
        clockCeilingMs: now,
        entities: ['fridge_items'],
      });
    await pushOutbox({ db, supabase, now: () => now });
    await pull();
    expect(await db.getAllAsync('select id from fridge_items order by id')).toEqual(stock);
    await pushOutbox({ db, supabase, now: () => now + 2000 });
    expect(
      await db.getAllAsync('select id from fridge_items where _dirty = 0 order by id'),
    ).toEqual(stock);
    await pull();
    expect(await db.getAllAsync('select id from fridge_items')).toEqual([]);
  });

  it('lädt eine verdeckte Umbenennung nach einem Abschlusskonflikt nur im betroffenen Haushalt erneut', async () => {
    await MutationCapture()(VALID_INPUT);
    const now = Date.now();
    const remoteTime = new Date(now + 100).toISOString();
    const other = { lastSyncedAt: remoteTime, lastSyncedId: 'other' };
    await writeSyncCursor(db, 'shopping_list_items', other, now, 'household:hh-2');
    await writeSyncCursor(db, 'fridge_items', other, now, 'household:hh-1');
    const { supabase, query } = purchaseServer(
      SOURCE_ITEMS.map((row, i) => ({
        ...row,
        name: i === 0 ? 'Dinkelbrot' : row.name,
        added_by: 'user-1',
        updated_at: remoteTime,
        deleted_at: null,
      })),
      true,
    );
    const pull = () =>
      pullHousehold({
        db,
        supabase,
        householdIds: ['hh-1'],
        accountId: 'user-1',
        clockCeilingMs: now,
        entities: ['shopping_list_items'],
      });
    await pushOutbox({ db, supabase, now: () => now });
    await pull();
    expect(
      (await readSyncState(db, 'shopping_list_items', 'household:hh-1')).cursor?.lastSyncedAt,
    ).toBe(remoteTime);
    expect(
      await db.getAllAsync('select id from shopping_list_items where deleted_at is null'),
    ).toEqual([]);
    await pushOutbox({ db, supabase, now: () => now + 2000 });
    expect((await readSyncState(db, 'shopping_list_items', 'household:hh-2')).cursor).toEqual(
      other,
    );
    expect((await readSyncState(db, 'fridge_items', 'household:hh-1')).cursor).toEqual(other);
    await pull();
    expect(query.or.mock.calls[1]).toEqual(query.or.mock.calls[0]);
    expect(
      await db.getFirstAsync(
        "select name, deleted_at from shopping_list_items where id = 'item-1'",
      ),
    ).toEqual({ name: 'Dinkelbrot', deleted_at: null });
    expect(await db.getAllAsync('select last_error from outbox')).toEqual([
      { last_error: '23505: shopping_history_source_conflict' },
    ]);
  });

  it.each([-1000, 1000])(
    'bewahrt eine bestätigte Löschung nach Verbindungsfehler und Konflikt (%i ms)',
    async (offset) => {
      await MutationCapture()(VALID_INPUT);
      const { supabase, rpc } = purchaseServer([], true);
      const now = Date.now();
      await pushOutbox({ db, supabase, now: () => now });
      const confirmedAt = new Date(now + offset).toISOString();
      await applyRemoteRow(
        db,
        'shopping_list_items',
        {
          ...SOURCE_ITEMS[0],
          added_by: 'user-1',
          updated_at: confirmedAt,
          deleted_at: confirmedAt,
        },
        now,
      );
      await pushOutbox({ db, supabase, now: () => now + 2000 });
      expect(rpc).toHaveBeenCalledTimes(2);
      expect(
        await db.getAllAsync('select id, deleted_at, _dirty from shopping_list_items order by id'),
      ).toEqual([
        { id: 'item-1', deleted_at: now + offset, _dirty: 0 },
        { id: 'item-2', deleted_at: null, _dirty: 0 },
      ]);
      expect(await db.getAllAsync('select id from shopping_history')).toEqual([]);
    },
  );
  async function pushConflictingPurchase(itemIds: string[]) {
    const { supabase, rpc } = purchaseServer(
      [],
      true,
      itemIds.map((shopping_item_id) => ({
        household_id: 'hh-1',
        shopping_item_id,
        shopping_run_id: 'confirmed-run',
        run_state: 'active',
      })),
    );
    rpc.mockReset().mockResolvedValue({
      data: null,
      status: 409,
      error: { code: '23505', message: 'shopping_history_source_conflict' },
    });
    await pushOutbox({ db, supabase });
  }

  it('entfernt bei einem konkurrierenden Abschluss vorläufige Zugänge und schließt den Konflikt', async () => {
    await MutationCapture()(VALID_INPUT);
    await pushConflictingPurchase(['item-1', 'item-2']);
    for (const table of ['shopping_history', 'transactions', 'fridge_items', 'shopping_runs']) {
      expect(await db.getAllAsync(`select id from ${table}`)).toEqual([]);
    }
    expect(
      await db.getAllAsync('select id from shopping_list_items where deleted_at is null'),
    ).toHaveLength(2);
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
    expect(
      await db.getAllAsync('select status,last_error,last_error_kind from outbox_history'),
    ).toEqual([
      {
        status: 'discarded',
        last_error: '23505: shopping_history_source_conflict',
        last_error_kind: 'permanent',
      },
    ]);
  });

  it('behält den Auftrag bei, wenn nur eine Position bestätigt wurde', async () => {
    await MutationCapture()(VALID_INPUT);
    await pushConflictingPurchase(['item-1']);
    const entry = await db.getFirstAsync<{ payload: string }>(
      "select payload from outbox where entity = 'gamification_source_operations'",
    );
    expect(JSON.parse(entry?.payload ?? '{}').args.p_history).toHaveLength(2);
    expect(
      await db.getFirstAsync<{ status: string; last_error_kind: string }>(
        'select status, last_error_kind from outbox_history',
      ),
    ).toEqual({ status: 'failed', last_error_kind: 'permanent' });
  });

  it('erhält den Auftrag und die lokale Entnahme trotz bestätigtem Gegeneinkauf', async () => {
    await MutationCapture()(VALID_INPUT);
    await db.runAsync(
      `insert into transactions (id,household_id,fridge_item_id,type,quantity,updated_at)
       select 'used','hh-1',id,'out',1000,1 from fridge_items limit 1`,
    );
    await pushConflictingPurchase(['item-1', 'item-2']);
    expect(await db.getAllAsync("select id from transactions where id='used'")).toHaveLength(1);
    expect(await db.getAllAsync('select id from shopping_history where _dirty=1')).toHaveLength(2);
    expect(
      await db.getAllAsync("select id from outbox where last_error_kind='permanent'"),
    ).toHaveLength(1);
  });

  it('writes Source Evidence only after all inventory transfer legs exist', async () => {
    await db.execAsync(`
      create trigger require_inventory_before_shopping_run
      before insert on shopping_runs
      when (select count(*) from fridge_items) < 2
      begin select raise(abort, 'inventory transfer must precede source evidence'); end
    `);

    await MutationCapture()(VALID_INPUT);

    expect(await db.getAllAsync('select id from shopping_run_evidence')).toHaveLength(2);
  });

  it.each([
    {
      name: 'the second inventory insert',
      trigger: `create trigger fail_second_inventory_insert
        before insert on fridge_items
        when new.name = 'Milch'
        begin select raise(abort, 'second inventory insert failed'); end`,
      error: 'second inventory insert failed',
    },
    {
      name: 'the second history insert',
      trigger: `create trigger fail_second_history_insert
        before insert on shopping_history
        when new.item_name = 'Milch'
        begin select raise(abort, 'history insert failed'); end`,
      error: 'history insert failed',
    },
    {
      name: 'the second source tombstone',
      trigger: `create trigger fail_second_source_tombstone
        before update of deleted_at on shopping_list_items
        when new.id = 'item-2' and new.deleted_at is not null
        begin select raise(abort, 'source tombstone failed'); end`,
      error: 'source tombstone failed',
    },
  ])('rolls back every affected table when $name fails', async ({ trigger, error }) => {
    await db.execAsync(trigger);
    const before = await snapshotDatabase(db);

    await expect(MutationCapture()(VALID_INPUT)).rejects.toThrow(error);

    expect(await snapshotDatabase(db)).toEqual(before);
  });

  it('commits inventory, ledger, history, source tombstones and outbox together', async () => {
    await MutationCapture()(VALID_INPUT);

    expect(
      await db.getAllAsync('select name, quantity, package_size from fridge_items order by name'),
    ).toEqual([
      { name: 'Brot', quantity: 1000, package_size: null },
      { name: 'Milch', quantity: 2000, package_size: 1000 },
    ]);
    expect(
      await db.getAllAsync('select type, quantity from transactions order by fridge_item_id'),
    ).toEqual([
      { type: 'in', quantity: 1000 },
      { type: 'in', quantity: 2000 },
    ]);
    expect(
      await db.getAllAsync('select id, shopping_run_id from shopping_history order by item_name'),
    ).toEqual([
      { id: 'generated-5', shopping_run_id: 'generated-1' },
      { id: 'generated-9', shopping_run_id: 'generated-1' },
    ]);
    expect(
      await db.getAllAsync(
        'select id, household_id, state, transfer_leg_count, inventory_item_count from shopping_runs',
      ),
    ).toEqual([
      {
        id: 'generated-1',
        household_id: 'hh-1',
        state: 'active',
        transfer_leg_count: 2,
        inventory_item_count: 2,
      },
    ]);
    expect(
      await db.getAllAsync(
        'select shopping_run_id, shopping_item_id, inventory_item_id, state from shopping_run_evidence order by shopping_item_id',
      ),
    ).toEqual([
      {
        shopping_run_id: 'generated-1',
        shopping_item_id: 'item-1',
        inventory_item_id: 'generated-3',
        state: 'active',
      },
      {
        shopping_run_id: 'generated-1',
        shopping_item_id: 'item-2',
        inventory_item_id: 'generated-7',
        state: 'active',
      },
    ]);
    // Jede Transfer-Leg-Transaktion ist genau einmal über die Run-Evidence abgedeckt.
    expect(
      await db.getAllAsync(
        'select transfer_leg_id from shopping_run_evidence order by transfer_leg_id',
      ),
    ).toEqual(
      (await db.getAllAsync<{ id: string }>('select id from transactions order by id')).map(
        ({ id }) => ({ transfer_leg_id: id }),
      ),
    );
    expect(
      await db.getAllAsync(
        'select id, shopping_run_id, action, resulting_state from shopping_run_operations',
      ),
    ).toEqual([
      {
        id: 'generated-2',
        shopping_run_id: 'generated-1',
        action: 'complete',
        resulting_state: 'active',
      },
    ]);
    expect(
      await db.getAllAsync(
        'select id, deleted_at is not null as deleted from shopping_list_items order by id',
      ),
    ).toEqual([
      { id: 'item-1', deleted: 1 },
      { id: 'item-2', deleted: 1 },
    ]);
    expect(
      await db.getAllAsync(
        'select entity, op, count(*) as count from outbox group by entity, op order by entity',
      ),
    ).toEqual([{ entity: 'gamification_source_operations', op: 'gamification_command', count: 1 }]);
    expect(await db.getAllAsync('select id from outbox_history order by id')).toHaveLength(1);
  });

  it('behält bei einem Retry nach verlorener Antwort denselben Run und Outcome', async () => {
    await MutationCapture()(VALID_INPUT);
    const uuidCountAfterFirstCommit = mockUuidCounter;
    await MutationCapture()(VALID_INPUT);

    expect(mockUuidCounter).toBe(uuidCountAfterFirstCommit);
    expect(await db.getAllAsync('select id, completion_operation_id from shopping_runs')).toEqual([
      { id: 'generated-1', completion_operation_id: 'generated-2' },
    ]);
    expect(
      await db.getAllAsync(
        'select shopping_run_id, count(*) as count from shopping_run_evidence group by shopping_run_id',
      ),
    ).toEqual([{ shopping_run_id: 'generated-1', count: 2 }]);
    expect(
      await db.getAllAsync(
        'select shopping_run_id, action, count(*) as count from shopping_run_operations group by shopping_run_id, action',
      ),
    ).toEqual([{ shopping_run_id: 'generated-1', action: 'complete', count: 1 }]);
    expect(await db.getAllAsync('select id from shopping_history order by id')).toHaveLength(2);
  });

  it('übernimmt den Verlauf auf ein leeres Gerät und ignoriert ältere Statusmeldungen', async () => {
    await MutationCapture()(VALID_INPUT);
    const second = createTestDatabase();
    try {
      await applyLocalSchema(second);
      const positions = await db.getAllAsync<{ id: string; shopping_run_id: string }>(
        'select * from shopping_history order by position_index',
      );
      for (const [index, position] of positions.entries()) {
        const row = { ...position, sync_sequence: index + 1 };
        await applyRemoteRow(second, 'shopping_history', row, Date.now());
        await applyRemoteRow(
          second,
          'shopping_history',
          { ...row, run_state: 'reversed', sync_sequence: index + 3 },
          Date.now(),
        );
        await applyRemoteRow(second, 'shopping_history', row, Date.now());
      }
      expect(
        await second.getAllAsync(
          'select id, run_state, _dirty from shopping_history order by position_index',
        ),
      ).toEqual(positions.map(({ id }) => ({ id, run_state: 'reversed', _dirty: 0 })));
      await expect(
        applyRemoteRow(
          second,
          'shopping_history',
          {
            ...positions[0],
            shopping_run_id: 'another',
            sync_sequence: 10,
          },
          Date.now(),
        ),
      ).rejects.toThrow('anderen Einkauf');
    } finally {
      second.close();
    }
  });

  it('rekonstruiert keinen Run aus einer reinen Item-Historie', async () => {
    await db.runAsync(
      `insert into shopping_history
        (id, household_id, completed_by, completed_at, item_name, quantity, unit,
         category_id, category_source, category_classifier_version, product_id,
         location_kind, expiry_date, shopping_run_id, created_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'history-only-1',
        'hh-1',
        'user-1',
        '2026-11-04T10:00:00.000Z',
        'Brot',
        1,
        'piece',
        'bakery',
        'name_fallback',
        '2026-08-22',
        null,
        'pantry',
        null,
        'history-only-run',
        '2026-11-04T10:00:00.000Z',
      ],
    );

    expect(await findShoppingRunForItems(db, 'hh-1', ['item-1'])).toBeNull();
    expect(await db.getAllAsync('select id from shopping_runs')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_run_evidence')).toEqual([]);
  });

  it('erzeugt beim Abhaken und Abwählen von Artikeln keinen Outcome', async () => {
    // Checkbox-Wechsel schreiben nur den Listenstate. Erst ein atomarer
    // Transfer darf Run, Evidence und Operation erzeugen.
    const checkedAt = '2026-11-04T11:00:00.000Z';
    await db.runAsync(
      `update shopping_list_items
          set checked_at = null, checked_by = null, updated_at = ?
        where household_id = 'hh-1'`,
      [Date.parse(checkedAt)],
    );
    await db.runAsync(
      `update shopping_list_items
          set checked_at = ?, checked_by = 'user-1', updated_at = ?
        where household_id = 'hh-1'`,
      [checkedAt, Date.parse(checkedAt)],
    );

    expect(await db.getAllAsync('select id from shopping_runs')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_run_evidence')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_run_operations')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_history')).toEqual([]);
  });

  const reversal = {
    shoppingRunId: 'run-1',
    householdId: 'hh-1',
    action: 'reverse',
    operationId: 'reverse-operation-1',
    createdAt: '2026-11-04T10:05:00.000Z',
    actorAccountId: 'user-2',
  } as const;

  async function seedSyncedRun() {
    await db.execAsync(`
      insert into shopping_history
       (id, household_id, completed_at, item_name, quantity, unit, shopping_run_id,
        shopping_item_id, inventory_item_id, transaction_id, evidence_id, run_state,
        position_index, domain_day, timezone_revision, created_at)
      values
       ('h1','hh-1','2026-11-04T09:00:00+00:00','Brot',1,'piece','run-1',
        's1','l1','t1','a','active',1,'2026-11-04',2,'2026-11-04T09:00:00Z'),
       ('h2','hh-1','2026-11-04T09:00:00+00:00','Brot',2,'piece','run-1',
        's2','l2','t2','z','active',0,'2026-11-04',2,'2026-11-04T09:00:00Z')
    `);
  }

  it('schließt eine abgelehnte Rücknahme nach Teilverbrauch ohne Abgleichfehler ab', async () => {
    await seedSyncedRun();
    await db.runAsync('update shopping_history set sync_sequence = position_index + 1');
    await applyShoppingRunCounteraction(db, reversal);
    const rpc = jest.fn().mockResolvedValue({
      data: null,
      status: 400,
      error: { code: '22023', message: 'shopping_run_inventory_conflict' },
    });
    const supabase = { rpc } as never;
    await pushOutbox({ db, supabase });
    const memory = await readPurchaseMemory(db, 'hh-1');
    expect(memory).toMatchObject({ failed: false, pending: false });
    expect(memory.runs[0]).toMatchObject({ state: 'active', inventoryConflict: true });
    await pushOutbox({ db, supabase });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it.each(['reversed', 'active', null] as const)(
    'prüft den Serverstand %s nach gleichzeitiger Rücknahme',
    async (state) => {
      await seedSyncedRun();
      await applyShoppingRunCounteraction(db, reversal);
      const rpc = jest.fn().mockResolvedValue({
        data: null,
        status: 400,
        error: { code: '22023', message: 'shopping_run_invalid_transition' },
      });
      const query = {
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        maybeSingle: jest
          .fn()
          .mockResolvedValue({ data: state ? { state } : null, error: null, status: 200 }),
      };
      const from = jest.fn(() => query);
      await pushOutbox({ db, supabase: { rpc, from } as never });
      expect(from).toHaveBeenCalledWith('shopping_runs');
      expect(query.eq).toHaveBeenCalledWith('id', 'run-1');
      expect(query.eq).toHaveBeenCalledWith('household_id', 'hh-1');
      expect(await db.getAllAsync('select id from outbox')).toHaveLength(
        state === 'reversed' ? 0 : 1,
      );
      if (state === 'reversed') {
        await db.execAsync("update shopping_history set run_state='reversed'");
        expect((await readPurchaseMemory(db, 'hh-1')).failed).toBe(false);
        await applyShoppingRunCounteraction(db, {
          ...reversal,
          action: 'restore',
          operationId: 'restore-after-sync',
        });
      }
    },
  );

  it('sendet Rücknahme und Wiederherstellung vom Zweitgerät ohne lokale Vorwegnahme', async () => {
    await seedSyncedRun();
    const before = await snapshotDatabase(db);
    const reversed = await applyShoppingRunCounteraction(db, reversal);
    expect(reversed.source.sourceCompletionId).toBe('run-1');
    await applyShoppingRunCounteraction(db, reversal);
    await expect(
      applyShoppingRunCounteraction(db, { ...reversal, operationId: 'other' }),
    ).rejects.toThrow('steht noch');
    const pending = await snapshotDatabase(db);
    expect(pending.outbox).toHaveLength(1);
    expect(JSON.parse(String(pending.outbox[0].payload))).toMatchObject({
      rpc: 'apply_shopping_run',
      args: {
        p_action: 'reverse',
        p_operation_id: reversal.operationId,
        p_occurred_at: '2026-11-04T09:00:00.000Z',
        p_domain_day: '2026-11-04',
        p_timezone_revision: 2,
        p_inventory_item_ids: ['l2', 'l1'],
        p_transfer_leg_ids: ['t2', 't1'],
        p_payload: { evidenceIds: ['z', 'a'] },
      },
    });
    expect(pending.shopping_history).toEqual(before.shopping_history);
    expect(pending.fridge_items).toEqual(before.fridge_items);
    expect(pending.transactions).toEqual(before.transactions);

    await db.execAsync("delete from outbox; update shopping_history set run_state='reversed'");
    const restored = await applyShoppingRunCounteraction(db, {
      ...reversal,
      action: 'restore',
      operationId: 'restore-operation-1',
    });
    expect(restored.source.logicalSourceKey).toBe(reversed.source.logicalSourceKey);
    expect(restored.payload).toEqual(reversed.payload);
    const row = await db.getFirstAsync<{ payload: string }>('select payload from outbox');
    expect(JSON.parse(row?.payload ?? '{}').args.p_action).toBe('restore');
  });

  it('verwirft fehlende, fremde, lückenhafte oder nicht bestätigte Nachweise', async () => {
    await seedSyncedRun();
    await expect(
      applyShoppingRunCounteraction(db, { ...reversal, householdId: 'hh-2' }),
    ).rejects.toThrow('fehlt');
    await db.execAsync("update shopping_history set _dirty=1 where id='h1'");
    await expect(applyShoppingRunCounteraction(db, reversal)).rejects.toThrow('abgeglichen');
    await db.execAsync(
      'update shopping_history set _dirty=0; delete from shopping_history where position_index=0',
    );
    await expect(applyShoppingRunCounteraction(db, reversal)).rejects.toThrow('abgeglichen');
    expect(await db.getAllAsync('select id from outbox')).toEqual([]);
  });

  it('erzeugt für eine spätere Einkaufssitzung eine neue Run-ID', async () => {
    await MutationCapture()(VALID_INPUT);

    const laterItem = createCheckedItem({
      id: 'item-3',
      name: 'Äpfel',
      category_id: 'produce',
      sort_index: 2,
    });
    await seedShoppingItem(db, laterItem);
    await MutationCapture()({
      householdId: 'hh-1',
      userId: 'user-1',
      checkedItems: [laterItem],
      transfers: [createTransfer(laterItem)],
    });

    expect(await db.getAllAsync('select id, state from shopping_runs order by rowid')).toEqual([
      { id: 'generated-1', state: 'active' },
      { id: 'generated-11', state: 'active' },
    ]);
    expect(
      await db.getAllAsync('select id, shopping_run_id from shopping_history order by rowid'),
    ).toEqual([
      { id: 'generated-5', shopping_run_id: 'generated-1' },
      { id: 'generated-9', shopping_run_id: 'generated-1' },
      { id: 'generated-15', shopping_run_id: 'generated-11' },
    ]);
    await expect(findShoppingRunForItems(db, 'hh-1', ['item-1', 'item-2'])).resolves.toMatchObject({
      shoppingRunId: 'generated-1',
    });
    await expect(findShoppingRunForItems(db, 'hh-1', ['item-3'])).resolves.toMatchObject({
      shoppingRunId: 'generated-11',
    });
  });

  it('serializes simultaneous identical completions without creating duplicates', async () => {
    const mutation = MutationCapture();

    await Promise.all([mutation(VALID_INPUT), mutation(VALID_INPUT)]);

    expect(await db.getAllAsync('select id from fridge_items')).toHaveLength(2);
    expect(await db.getAllAsync('select id from transactions')).toHaveLength(2);
    expect(await db.getAllAsync('select id from shopping_history')).toHaveLength(2);
    expect(await db.getAllAsync('select id from shopping_runs')).toEqual([{ id: 'generated-1' }]);
    expect(await db.getAllAsync('select id from shopping_run_evidence')).toHaveLength(2);
    expect(await db.getAllAsync('select id from shopping_run_operations')).toEqual([
      { id: 'generated-2' },
    ]);
    expect(
      await db.getAllAsync(
        'select shopping_run_id, count(*) as count from shopping_history group by shopping_run_id',
      ),
    ).toEqual([{ shopping_run_id: 'generated-1', count: 2 }]);
    expect(
      await db.getAllAsync(
        'select id from shopping_list_items where deleted_at is not null order by id',
      ),
    ).toEqual([{ id: 'item-1' }, { id: 'item-2' }]);
    expect(await db.getAllAsync('select id from outbox')).toHaveLength(1);
    expect(await db.getAllAsync('select id from outbox_history')).toHaveLength(1);
    // Parallele Geräte behalten genau einen Logical Source Key für denselben Run.
    expect(
      await db.getAllAsync('select distinct logical_source_key from shopping_run_evidence'),
    ).toEqual([{ logical_source_key: 'household:hh-1:shopping_run_completed:generated-1' }]);
    expect(
      await db.getAllAsync('select distinct logical_source_key from shopping_run_operations'),
    ).toEqual([{ logical_source_key: 'household:hh-1:shopping_run_completed:generated-1' }]);
  });

  it('erzeugt für eine unabhängige negative Lagerbewegung keinen Shopping-Run', async () => {
    await db.runAsync(
      `insert into transactions
         (id, household_id, type, quantity, updated_at)
       values (?, ?, ?, ?, ?)`,
      ['tx-generic-out', 'hh-1', 'out', 1000, 0],
    );

    expect(await db.getAllAsync('select id from shopping_runs')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_run_evidence')).toEqual([]);
    expect(await db.getAllAsync('select id from shopping_run_operations')).toEqual([]);
  });
});

function createCheckedItem(overrides: Partial<LocalShoppingItem>): LocalShoppingItem {
  return {
    id: 'item-1',
    household_id: 'hh-1',
    product_id: null,
    name: 'Brot',
    quantity: 1,
    unit: 'piece',
    package_size: null,
    package_size_unit: null,
    category_id: 'bakery',
    category_source: 'name_fallback',
    category_classifier_version: '2026-08-22',
    category: 'Brot & Backwaren',
    store_id: null,
    price_estimate: null,
    recipe_names: [],
    checked_at: '2026-11-04T10:00:00.000Z',
    checked_by: 'user-1',
    sort_index: 0,
    created_at: '2026-11-04T09:00:00.000Z',
    updated_at: '2026-11-04T10:00:00.000Z',
    ...overrides,
  };
}

function createTransfer(item: LocalShoppingItem): TransferItem {
  return {
    shoppingItemId: item.id,
    productId: item.product_id,
    name: item.name,
    quantity: item.quantity,
    unit: item.unit,
    packageSize: item.package_size,
    packageSizeUnit: item.package_size_unit,
    locationKind: 'fridge',
    expiryDate: null,
  };
}
