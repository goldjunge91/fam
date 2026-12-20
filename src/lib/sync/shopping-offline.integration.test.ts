import { addRestockItems } from '@/features/shopping-list/domain-logik/add-restock-items';
import { readPurchaseMemory } from '@/features/shopping-list/domain-logik/purchase-memory';
import { applyShoppingRunCounteraction } from '@/features/shopping-list/domain-logik/shopping-run';
import { useCompleteShoppingRun } from '@/features/shopping-list/hooks/use-complete-shopping-run';
import type { LocalShoppingItem } from '@/features/shopping-list/hooks/use-shopping-list';
import { assertLocalSupabase, type Device, setupTwoDevices } from '../../../test/setup-two-devices';
import { pullHousehold } from './pull';
import { pushOutbox } from './push';

// Nur die Hook-Umgebung ersetzen. Abschluss, SQLite, Outbox und Server laufen gemeinsam.
jest.mock('expo-crypto', () => ({ randomUUID: () => crypto.randomUUID() }));
const mockGetDatabase = jest.fn<Promise<Device['db']>, []>();
jest.mock('@/lib/db/local-client', () => ({ getDatabase: () => mockGetDatabase() }));
jest.mock('@/features/inventory/use-storage-locations', () => ({
  useStorageLocations: () => ({ data: [] }),
}));
jest.mock('@tanstack/react-query', () => ({
  useMutation: ({ mutationFn }: { mutationFn: unknown }) => ({ mutateAsync: mutationFn }),
  useQueryClient: () => ({}),
}));

let a: Device;
let b: Device;
let householdId: string;
let teardown: () => Promise<void>;
beforeAll(assertLocalSupabase);
beforeEach(async () => {
  ({ deviceA: a, deviceB: b, householdId, teardown } = await setupTwoDevices('shopping', 'member'));
});
afterEach(async () => {
  await teardown();
});

async function pull({ db, client }: Device) {
  const results = await pullHousehold({
    db,
    supabase: client,
    householdIds: [householdId],
    clockCeilingMs: Date.now(),
    entities: [
      'shopping_list_items',
      'shopping_history',
      'fridge_items',
      'transactions',
      'restock_feedback',
      'gamification_household_timezone_versions',
    ],
  });
  expect(results.filter((result) => result.error)).toEqual([]);
}

function push({ db, client }: Device) {
  return pushOutbox({ db, supabase: client });
}

async function prepareCheckout(purchased: string, names = ['Mehl']) {
  const buyer = (await a.client.auth.getUser()).data.user;
  const member = (await b.client.auth.getUser()).data.user;
  if (!buyer || !member || buyer.id === member.id) throw new Error('Zwei Mitglieder erforderlich.');
  await a.client
    .rpc('set_gamification_timezone', {
      p_scope_type: 'household',
      p_scope_id: householdId,
      p_timezone_name: 'UTC',
    })
    .throwOnError();
  const { data: insertedItems } = await a.client
    .from('shopping_list_items')
    .insert(
      names.map((name) => ({
        household_id: householdId,
        name,
        quantity: 2,
        unit: 'package',
        package_size: 500,
        package_size_unit: 'g',
        checked_at: purchased,
        checked_by: buyer.id,
      })),
    )
    .select('id')
    .throwOnError();
  await Promise.all([pull(a), pull(b)]);
  return { buyer: buyer.id, member: member.id, shoppingItemIds: insertedItems.map(({ id }) => id) };
}

function CheckoutMutation() {
  return useCompleteShoppingRun(householdId).mutateAsync;
}

async function checkout(
  { db }: Device,
  userId: string,
  quantity: number,
  shoppingItemIds?: readonly string[],
) {
  const availableRows = await db.getAllAsync<Omit<LocalShoppingItem, 'category' | 'recipe_names'>>(
    'select * from shopping_list_items where deleted_at is null and checked_at is not null',
  );
  const rows = shoppingItemIds
    ? availableRows.filter(({ id }) => shoppingItemIds.includes(id))
    : availableRows;
  expect(rows).toHaveLength(shoppingItemIds?.length ?? 1);
  mockGetDatabase.mockResolvedValueOnce(db);
  const complete = CheckoutMutation();
  await complete({
    householdId,
    userId,
    checkedItems: rows.map((row) => ({ ...row, category: null, recipe_names: [] })),
    transfers: rows.map((item) => ({
      shoppingItemId: item.id,
      name: item.name,
      productId: item.product_id,
      quantity,
      unit: item.unit,
      packageSize: item.package_size,
      packageSizeUnit: item.package_size_unit,
      expiryDate: null,
      locationKind: 'pantry',
    })),
  });
}

it('H5: zwei Offline-Abschlüsse derselben Position hinterlassen genau einen Kauf und Zugang', async () => {
  const { buyer, member } = await prepareCheckout(new Date().toISOString());
  await checkout(a, buyer, 1);
  await checkout(b, member, 2);
  const [winner] = (await readPurchaseMemory(a.db, householdId)).runs;
  const [draft] = (await readPurchaseMemory(b.db, householdId)).runs;
  expect(draft.id).not.toBe(winner.id);
  expect(draft.pending).toBe(true);
  expect((await push(a)).outcomes).toMatchObject([{ kind: 'pushed' }]);
  expect((await push(b)).outcomes).toMatchObject([{ kind: 'discarded' }]);
  expect((await push(b)).outcomes).toEqual([]);
  expect(
    await b.db.getAllAsync(
      `select status,last_error from outbox_history
        where last_error='23505: shopping_history_source_conflict'`,
    ),
  ).toEqual([{ status: 'discarded', last_error: '23505: shopping_history_source_conflict' }]);
  for (const device of [a, b]) {
    await pull(device);
  }
  const resolvedMemory = await readPurchaseMemory(b.db, householdId);
  expect(resolvedMemory).toMatchObject({ ready: true, failed: false });
  expect(resolvedMemory.runs.find((run) => run.id === winner.id)?.competingDeviceConfirmed).toBe(
    true,
  );
  for (const device of [a, b]) {
    const { db } = device;
    expect((await readPurchaseMemory(db, householdId)).runs).toMatchObject([
      {
        id: winner.id,
        actor: buyer,
        pending: false,
        positions: [{ quantity: 1, package_size: 500 }],
      },
    ]);
    expect(
      await db.getAllAsync('select id from shopping_list_items where deleted_at is null'),
    ).toEqual([]);
    expect(await db.getAllAsync('select id, quantity from fridge_items')).toEqual([
      { id: winner.positions[0].inventory_item_id, quantity: 1000 },
    ]);
    expect(await db.getAllAsync('select id, type from transactions')).toEqual([
      { id: winner.positions[0].transaction_id, type: 'in' },
    ]);
  }
});

it('H5b: ein Teilkauf bleibt im Auftrag, wenn nur eine Position schon bestätigt ist', async () => {
  const { buyer, member, shoppingItemIds } = await prepareCheckout(new Date().toISOString(), [
    'Mehl',
    'Reis',
  ]);
  const [alreadyPurchasedId, stillActiveId] = shoppingItemIds;

  await checkout(a, buyer, 1, [alreadyPurchasedId]);
  expect((await push(a)).outcomes).toMatchObject([{ kind: 'pushed' }]);

  await checkout(b, member, 2, shoppingItemIds);
  expect((await push(b)).outcomes).toMatchObject([{ kind: 'failed-permanent' }]);
  const [failedPurchase] = await b.db.getAllAsync<{ payload: string }>(
    "select payload from outbox where entity = 'gamification_source_operations'",
  );
  expect(JSON.parse(failedPurchase?.payload ?? '{}').args.p_history).toHaveLength(2);
  expect(
    await b.db.getAllAsync(
      `select status,last_error,last_error_kind from outbox_history
        where last_error='23505: shopping_history_source_conflict'`,
    ),
  ).toEqual([
    {
      status: 'failed',
      last_error: '23505: shopping_history_source_conflict',
      last_error_kind: 'permanent',
    },
  ]);

  await pull(b);
  expect(
    await b.db.getAllAsync('select id from shopping_list_items where deleted_at is null'),
  ).toEqual([{ id: stillActiveId }]);
});

it('H6: das zweite Mitglied nimmt am Folgetag zurück und stellt den ursprünglichen Einkauf wieder her', async () => {
  const yesterday = Date.now() - 86400000;
  const purchased = new Date(yesterday).toISOString();
  const { buyer, member } = await prepareCheckout(purchased);
  const clock = jest.spyOn(Date, 'now').mockReturnValue(yesterday);
  await checkout(a, buyer, 1).finally(() => clock.mockRestore());
  expect((await push(a)).outcomes).toMatchObject([{ kind: 'pushed' }]);
  await pull(b);
  const [original] = (await readPurchaseMemory(b.db, householdId)).runs;
  for (const action of ['reverse', 'restore'] as const) {
    await applyShoppingRunCounteraction(b.db, {
      householdId,
      shoppingRunId: original.id,
      operationId: crypto.randomUUID(),
      action,
      actorAccountId: member,
      createdAt: new Date(yesterday + 86400000).toISOString(),
    });
    expect((await push(b)).outcomes).toMatchObject([{ kind: 'pushed' }]);
    for (const device of [a, b]) {
      await pull(device);
      expect((await readPurchaseMemory(device.db, householdId)).runs).toMatchObject([
        {
          id: original.id,
          actor: buyer,
          day: purchased.slice(0, 10),
          state: action === 'reverse' ? 'reversed' : 'active',
          positions: [{ id: original.positions[0].id, quantity: 1, package_size: 500 }],
        },
      ]);
      expect(
        await device.db.getAllAsync('select quantity from fridge_items where deleted_at is null'),
      ).toEqual(action === 'reverse' ? [] : [{ quantity: 1000 }]);
      expect(await device.db.getAllAsync('select id from transactions')).toHaveLength(
        action === 'reverse' ? 2 : 3,
      );
    }
  }
});

it('E3: nach gescheiterter Auswahl ergänzt das zweite Mitglied nur die fehlende Position', async () => {
  const bread = { name: 'Brot', unit: 'piece', quantity: 1 };
  const rice = { name: 'Reis', unit: 'g', quantity: 500 };
  await addRestockItems(a.db, householdId, [bread]);
  await expect(
    addRestockItems(b.db, householdId, [bread, { ...rice, quantity: 0 }]),
  ).rejects.toThrow('Ungültiger Nachkaufartikel');
  expect(await b.db.getAllAsync('select id from outbox')).toEqual([]);
  expect(await b.db.getAllAsync('select id from shopping_list_items')).toEqual([]);
  await push(a);
  await pull(b);
  expect(await addRestockItems(b.db, householdId, [{ ...bread, quantity: 3 }, rice])).toHaveLength(
    1,
  );
  await push(b);
  for (const device of [a, b]) {
    await pull(device);
    expect(
      await device.db.getAllAsync(
        'select name, quantity, unit from shopping_list_items order by name',
      ),
    ).toEqual([bread, rice]);
  }
});

it.each([1, 3])(
  'E3a: die zuerst bestätigte Menge %i bleibt auf beiden Geräten erhalten',
  async (quantity) => {
    const bread = { name: 'Brot', unit: 'piece' };
    const [id] = await addRestockItems(a.db, householdId, [{ ...bread, quantity: 1 }]);
    expect(await addRestockItems(b.db, householdId, [{ ...bread, quantity: 3 }])).toEqual([id]);
    for (const device of quantity === 1 ? [a, b] : [b, a]) {
      await push(device);
      expect(await device.db.getAllAsync('select id from outbox')).toEqual([]);
    }
    const { data } = await a.client
      .from('shopping_list_items')
      .select('id, quantity')
      .eq('household_id', householdId)
      .throwOnError();
    expect(data).toEqual([{ id, quantity }]);
    for (const device of [a, b]) {
      await pull(device);
      expect(await device.db.getAllAsync('select id, quantity from shopping_list_items')).toEqual(
        data,
      );
    }
  },
);
