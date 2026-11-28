import {
  applyShoppingRunCounteraction,
  findShoppingRunForItems,
} from '@/features/shopping-list/domain-logik/shopping-run';
import { useCompleteShoppingRun } from '@/features/shopping-list/hooks/use-complete-shopping-run';
import type { LocalShoppingItem } from '@/features/shopping-list/hooks/use-shopping-list';
import type { TransferItem } from '@/features/shopping-list/sheets/complete-run-sheet';
import { getDatabase } from '@/lib/db/local-client';
import {
  applyLocalSchema,
  createTestDatabase,
  type TestDatabase,
} from '../../../../test/node-sqlite-adapter';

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
    ).toEqual([
      { entity: 'fridge_items', op: 'insert', count: 2 },
      { entity: 'gamification_source_operations', op: 'gamification_command', count: 1 },
      { entity: 'shopping_list_items', op: 'delete', count: 2 },
      { entity: 'transactions', op: 'insert', count: 2 },
    ]);
    expect(await db.getAllAsync('select id from outbox_history order by id')).toHaveLength(7);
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

  it('reverses and restores the same persisted Shopping Run source', async () => {
    await MutationCapture()(VALID_INPUT);

    const reversed = await applyShoppingRunCounteraction(db, {
      shoppingRunId: 'generated-1',
      householdId: 'hh-1',
      action: 'reverse',
      operationId: 'reverse-operation-1',
      createdAt: '2026-11-04T10:05:00.000Z',
      actorAccountId: 'user-1',
    });
    expect(reversed.source.sourceCompletionId).toBe('generated-1');

    expect(await db.getAllAsync('select id, state from shopping_runs')).toEqual([
      { id: 'generated-1', state: 'reversed' },
    ]);
    expect(
      await db.getAllAsync(
        'select shopping_run_id, state, operation_id from shopping_run_evidence order by shopping_item_id',
      ),
    ).toEqual([
      { shopping_run_id: 'generated-1', state: 'reversed', operation_id: 'reverse-operation-1' },
      { shopping_run_id: 'generated-1', state: 'reversed', operation_id: 'reverse-operation-1' },
    ]);

    const retriedReverse = await applyShoppingRunCounteraction(db, {
      shoppingRunId: 'generated-1',
      householdId: 'hh-1',
      action: 'reverse',
      operationId: 'reverse-operation-1',
      createdAt: '2026-11-04T10:05:00.000Z',
      actorAccountId: 'user-1',
    });
    expect(retriedReverse.operationId).toBe('reverse-operation-1');
    expect(await db.getAllAsync('select id from shopping_run_operations')).toHaveLength(2);

    const restored = await applyShoppingRunCounteraction(db, {
      shoppingRunId: 'generated-1',
      householdId: 'hh-1',
      action: 'restore',
      operationId: 'restore-operation-1',
      createdAt: '2026-11-04T10:06:00.000Z',
      actorAccountId: 'user-1',
    });
    expect(restored.source.logicalSourceKey).toBe(reversed.source.logicalSourceKey);
    expect(await db.getAllAsync('select id, state from shopping_runs')).toEqual([
      { id: 'generated-1', state: 'active' },
    ]);
    expect(
      await db.getAllAsync(
        'select action, resulting_state from shopping_run_operations order by rowid',
      ),
    ).toEqual([
      { action: 'complete', resulting_state: 'active' },
      { action: 'reverse', resulting_state: 'reversed' },
      { action: 'restore', resulting_state: 'active' },
    ]);
    // Complete, Reversal und Restoration bleiben eine logische Quelle.
    expect(
      await db.getAllAsync('select distinct logical_source_key from shopping_run_operations'),
    ).toEqual([{ logical_source_key: 'household:hh-1:shopping_run_completed:generated-1' }]);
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
    expect(await db.getAllAsync('select id from outbox')).toHaveLength(7);
    expect(await db.getAllAsync('select id from outbox_history')).toHaveLength(7);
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
