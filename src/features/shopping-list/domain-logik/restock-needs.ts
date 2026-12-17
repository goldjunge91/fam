import { EXPIRY_WINDOW_DAYS } from '@/features/inventory/expiry';
import type { Tables } from '@/lib/database.types';
import {
  fromInventoryQuantityUnits,
  isNonNegativeIntegerThousandths,
} from '@/lib/inventory-quantity';
import {
  calculateRestockForecast,
  purchaseTotal,
  type RestockHistory,
  roundRestockAmount,
  shiftRestockDay,
} from './restock-forecast';
import {
  comparablePurchaseAmount,
  type RestockProduct,
  restockProductKey,
} from './restock-products';

export type { RestockHistory, RestockProduct };

export type RestockListItem = Pick<
  Tables<'shopping_list_items'>,
  'household_id' | 'product_id' | 'name'
> & { deleted_at: number | null };
export type RestockLot = RestockListItem &
  Pick<
    Tables<'fridge_items'>,
    'id' | 'quantity' | 'unit' | 'package_size' | 'package_size_unit' | 'expiry_date'
  >;
export type RestockTransaction = Pick<
  Tables<'transactions'>,
  | 'id'
  | 'household_id'
  | 'fridge_item_id'
  | 'origin_item_id'
  | 'operation_id'
  | 'type'
  | 'quantity'
  | 'reason'
  | 'reversal_of'
> & {
  created_at: string | null;
  sync_sequence: number | null;
  undone: boolean | number;
  deleted_at: number | null;
};

export type RestockInput = {
  householdId: string;
  today: string;
  history: readonly RestockHistory[];
  inventory: readonly RestockLot[];
  transactions: readonly RestockTransaction[];
  list: readonly RestockListItem[];
  products: ReadonlyMap<string, RestockProduct>;
  inventoryComplete: boolean;
};

export type RestockNeed = {
  key: string;
  kind: 'usedUp' | 'due' | 'soon' | 'useFirst';
  name: string;
  product_id: string | null;
  lastRunId: string;
  lastDay: string;
  intervalDays: number;
  dueDay: string;
  quantity: number;
  unit: 'piece' | 'g' | 'ml';
  usualQuantity: number | null;
  stock: number | null;
  expiryDay: string | null;
  wasteWarning: boolean;
  consumedAt: string | null;
};

type Group = {
  history: RestockHistory[];
  lots: Map<string, RestockLot>;
  events: RestockTransaction[];
};

function groupsFor(input: RestockInput) {
  const { householdId, products } = input;
  const keyOf = ({ name, product_id }: Pick<RestockListItem, 'name' | 'product_id'>) =>
    restockProductKey({ name, product_id }, product_id ? products.get(product_id) : null);
  const planned = new Set(
    input.list
      .filter((row) => row.household_id === householdId && row.deleted_at === null)
      .map(keyOf),
  );
  const groups = new Map<string, Group>();
  for (const row of input.history) {
    if (row.household_id !== householdId) continue;
    const key = keyOf({ name: row.item_name, product_id: row.product_id });
    if (!key || planned.has(key)) continue;
    const group = groups.get(key);
    if (group) group.history.push(row);
    else groups.set(key, { history: [row], lots: new Map(), events: [] });
  }

  // Gelöschte Lose belegen weiter die Einheit einer Entsorgung oder eines Verbrauchs.
  const owner = new Map<string, Group>();
  for (const lot of input.inventory) {
    if (lot.household_id !== householdId) continue;
    const key = keyOf(lot);
    const group = key && groups.get(key);
    if (!group) continue;
    group.lots.set(lot.id, lot);
    owner.set(lot.id, group);
  }
  for (const event of input.transactions) {
    if (event.household_id === householdId && event.deleted_at === null && event.fridge_item_id) {
      owner.get(event.fridge_item_id)?.events.push(event);
    }
  }
  return groups;
}

function lotAmount(lot: RestockLot, quantity: number) {
  if (
    !isNonNegativeIntegerThousandths(quantity) ||
    (lot.package_size !== null && !isNonNegativeIntegerThousandths(lot.package_size))
  )
    return null;
  return comparablePurchaseAmount({
    quantity: fromInventoryQuantityUnits(quantity),
    unit: lot.unit,
    package_size: lot.package_size === null ? null : fromInventoryQuantityUnits(lot.package_size),
    package_size_unit: lot.package_size_unit,
  });
}

function remaining(group: Group, unit: RestockNeed['unit'] | undefined, today: string) {
  let stock = 0;
  let expiryDay: string | null = null;
  const end = shiftRestockDay(today, EXPIRY_WINDOW_DAYS.dueSoon);
  for (const lot of group.lots.values()) {
    if (lot.deleted_at !== null || lot.quantity === 0) continue;
    const amount = lotAmount(lot, lot.quantity);
    if (!amount || amount.unit !== unit) return null;
    stock += amount.quantity;
    const day = lot.expiry_date;
    if (day && day >= today && day <= end && (!expiryDay || day < expiryDay)) expiryDay = day;
  }
  return { stock: roundRestockAmount(stock), expiryDay };
}

function completeConsumption(group: Group, lastPurchase: string) {
  const latest = group.events
    .filter((event) => event.created_at)
    .sort(
      (a, b) =>
        Date.parse(b.created_at ?? '') - Date.parse(a.created_at ?? '') ||
        (b.sync_sequence ?? 0) - (a.sync_sequence ?? 0) ||
        a.id.localeCompare(b.id, 'de'),
    )[0];
  if (
    !latest?.created_at ||
    latest.type !== 'out' ||
    latest.reason !== 'consume' ||
    latest.undone ||
    !latest.fridge_item_id ||
    group.lots.get(latest.fridge_item_id)?.quantity !== 0 ||
    Date.parse(latest.created_at) < Date.parse(lastPurchase) ||
    group.events.some(
      (event) =>
        event.reversal_of &&
        (event.reversal_of === latest.id || event.reversal_of === latest.operation_id),
    )
  )
    return null;
  return latest.created_at;
}

function hasWasteWarning(group: Group, runs: readonly RestockHistory[][]) {
  if (!group.events.some((event) => event.type === 'waste')) return false;
  const items = runs.slice(0, 3).flat();
  const bought = purchaseTotal(items);
  if (!bought) return false;
  const purchases = new Map<string, RestockHistory>();
  for (const item of items) {
    if (!item.inventory_item_id || purchases.has(item.inventory_item_id)) return false;
    purchases.set(item.inventory_item_id, item);
  }

  const reversed = new Set(group.events.map((event) => event.reversal_of));
  const origins = new Map<string, { source: string; quantity: number }>();
  for (const event of group.events) {
    if (
      event.type !== 'open' ||
      !event.fridge_item_id ||
      !event.origin_item_id ||
      event.undone ||
      reversed.has(event.id)
    )
      continue;
    // Eine Teilung erzeugt ein geöffnetes Los. Eine Umlagerung erhält die Los-ID.
    if (origins.has(event.fridge_item_id) || purchases.has(event.fridge_item_id)) return false;
    origins.set(event.fridge_item_id, { source: event.origin_item_id, quantity: event.quantity });
  }

  const affected = new Set<string>();
  const losses = new Map<string, number>();
  let total = 0;
  for (const event of group.events) {
    if (event.type !== 'waste' || !event.fridge_item_id || event.undone || reversed.has(event.id))
      continue;
    const split = origins.get(event.fridge_item_id);
    if (split && event.quantity > split.quantity) return false;
    const source = split?.source ?? event.fridge_item_id;
    const item = purchases.get(source);
    if (!item?.shopping_run_id) continue;
    const lot = group.lots.get(event.fridge_item_id);
    const lost = lot && lotAmount(lot, event.quantity);
    if (
      !lost ||
      lost.unit !== bought.unit ||
      !event.created_at ||
      Date.parse(event.created_at) < Date.parse(item.completed_at)
    )
      return false;
    const sum = roundRestockAmount((losses.get(source) ?? 0) + lost.quantity);
    if (sum > roundRestockAmount(comparablePurchaseAmount(item)?.quantity ?? 0)) return false;
    losses.set(source, sum);
    affected.add(item.shopping_run_id);
    total += lost.quantity;
  }
  return affected.size >= 2 && roundRestockAmount(total) * 4 >= bought.quantity;
}

const rank = { usedUp: 0, due: 1, soon: 2, useFirst: 3 };

function compareNeeds(a: RestockNeed, b: RestockNeed) {
  const order = rank[a.kind] - rank[b.kind];
  if (order) return order;
  const time =
    a.consumedAt && b.consumedAt
      ? Date.parse(b.consumedAt) - Date.parse(a.consumedAt)
      : a.kind === 'useFirst'
        ? (a.expiryDay ?? '').localeCompare(b.expiryDay ?? '', 'de')
        : a.dueDay.localeCompare(b.dueDay, 'de');
  return time || a.name.localeCompare(b.name, 'de') || a.key.localeCompare(b.key, 'de');
}

/** Vollständige Reihenfolge vor Haushaltsentscheidungen und Anzeigelimit. */
export function calculateRestockNeeds(input: RestockInput): RestockNeed[] {
  const { today } = input;
  if (!input.inventoryComplete) return [];
  const needs: RestockNeed[] = [];
  for (const [key, group] of groupsFor(input)) {
    const forecast = calculateRestockForecast(group.history, today);
    if (forecast.status !== 'ready' || today >= forecast.endDay) continue;
    const { runs, usual, lastRunId, lastDay, intervalDays, dueDay } = forecast;
    const latest = runs[0][0];
    const balance = remaining(group, usual?.unit, today);
    if (!balance) continue;
    const { stock, expiryDay } = balance;
    const consumedAt = stock === 0 ? completeConsumption(group, latest.completed_at) : null;
    if (!consumedAt && today < forecast.firstDay) continue;
    const enough = usual && stock * 2 > usual.quantity;
    if (enough && !expiryDay) continue;
    const kind = consumedAt ? 'usedUp' : enough ? 'useFirst' : today >= dueDay ? 'due' : 'soon';
    needs.push({
      key,
      kind,
      name: latest.item_name,
      product_id: latest.product_id,
      lastRunId,
      lastDay,
      intervalDays,
      dueDay,
      quantity: usual?.quantity ?? 1,
      unit: usual?.unit ?? 'piece',
      usualQuantity: usual?.quantity ?? null,
      stock,
      expiryDay,
      consumedAt,
      wasteWarning: kind !== 'useFirst' && hasWasteWarning(group, runs),
    });
  }
  return needs.sort(compareNeeds);
}
