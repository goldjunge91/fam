import type { Tables } from '@/lib/database.types';
import { comparablePurchaseAmount } from './restock-products';

export type RestockHistory = Pick<
  Tables<'shopping_history'>,
  | 'id'
  | 'household_id'
  | 'item_name'
  | 'product_id'
  | 'completed_at'
  | 'domain_day'
  | 'shopping_run_id'
  | 'run_state'
  | 'inventory_item_id'
  | 'quantity'
  | 'unit'
  | 'package_size'
  | 'package_size_unit'
> & { deleted_at: number | null; position_index?: number | null };

const dayMs = 86_400_000;

// Die Eingabe enthält bereits den Haushaltstag. Lokale Gerätezeit spielt hier keine Rolle.
export function shiftRestockDay(day: string, days: number) {
  return new Date(Date.parse(day) + days * dayMs).toISOString().slice(0, 10);
}

// Packungsanzahl und Inhalt haben jeweils höchstens drei Nachkommastellen.
export function roundRestockAmount(value: number) {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function median(values: number[]) {
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  return values.length % 2 ? values[mid] : (values[mid - 1] + values[mid]) / 2;
}

export function purchaseTotal(rows: readonly RestockHistory[]) {
  if (!rows.length) return null;
  const first = comparablePurchaseAmount(rows[0]);
  if (!first) return null;
  let quantity = 0;
  for (const row of rows) {
    const amount = comparablePurchaseAmount(row);
    if (amount?.unit !== first.unit) return null;
    quantity += amount.quantity;
  }
  return { quantity: roundRestockAmount(quantity), unit: first.unit };
}

function usualAmount(runs: readonly RestockHistory[][]) {
  const totals = runs.map(purchaseTotal);
  const first = totals[0];
  if (!first) return null;
  const quantities: number[] = [];
  for (const total of totals) {
    if (total?.unit !== first.unit) return null;
    quantities.push(total.quantity);
  }
  return { quantity: median(quantities), unit: first.unit };
}

/** Eine Produktgruppe eines Haushalts. Tage zählen für den Abstand, Einkäufe für die Menge. */
export function calculateRestockForecast(history: readonly RestockHistory[], today: string) {
  const days = new Set<string>();
  const byRun = new Map<string, RestockHistory[]>();
  const seen = new Set<string>();
  for (const row of history) {
    const { shopping_run_id: runId, domain_day: day } = row;
    if (
      row.deleted_at !== null ||
      row.run_state !== 'active' ||
      !runId ||
      !day ||
      day > today ||
      !Number.isFinite(Date.parse(day)) ||
      seen.has(row.id)
    )
      continue;
    seen.add(row.id);
    days.add(day);
    const run = byRun.get(runId);
    if (run) run.push(row);
    else byRun.set(runId, [row]);
  }
  if (days.size < 3) return { status: 'insufficient' } as const;

  const recent = [...days].sort().slice(-6);
  const gaps = recent.slice(1).map((day, i) => (Date.parse(day) - Date.parse(recent[i])) / dayMs);
  const exact = median(gaps);
  const matching = gaps.filter((gap) => gap >= exact / 2 && gap <= 1.5 * exact);
  if (matching.length * 3 < gaps.length * 2) return { status: 'irregular' } as const;

  const intervalDays = Math.round(exact);
  const lastDay = recent[recent.length - 1];
  const lead = Math.min(7, Math.max(1, Math.round(intervalDays * 0.2)));
  const dueDay = shiftRestockDay(lastDay, intervalDays);
  const newest = [...byRun]
    .sort(
      ([idA, a], [idB, b]) =>
        Date.parse(b[0].completed_at) - Date.parse(a[0].completed_at) ||
        idA.localeCompare(idB, 'de'),
    )
    .slice(0, 5);
  const runs = newest.map(([, rows]) =>
    rows.sort(
      (a, b) => (a.position_index ?? 0) - (b.position_index ?? 0) || a.id.localeCompare(b.id, 'de'),
    ),
  );
  return {
    status: 'ready',
    intervalDays,
    lastDay,
    dueDay,
    firstDay: shiftRestockDay(lastDay, Math.max(1, intervalDays - lead)),
    endDay: shiftRestockDay(dueDay, Math.min(intervalDays, 30)),
    lastRunId: newest[0][0],
    runs,
    usual: usualAmount(runs),
  } as const;
}
