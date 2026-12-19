import { calculateDomainDayAtTimezone } from '@/features/gamification/domain/participation';
import { parseCategoryTagsJson } from '@/features/product-search/product-parsing';
import type { SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import { isRestockFeedbackActive, readRestockFeedback } from '../preferences/restock-feedback';
import { readLegacyProof } from './legacy-purchases';
import { calculateRestockNeeds, type RestockHistory, type RestockInput } from './restock-needs';
import { type RestockProduct, restockHideKey, restockProductKey } from './restock-products';

export type PurchasePosition = RestockHistory & {
  shopping_item_id: string | null;
  transaction_id: string | null;
  evidence_id: string | null;
  completed_by: string | null;
  position_index: number | null;
  _dirty: number;
  sync_sequence: number | null;
};

export type Purchase = {
  id: string;
  day: string;
  actor: string | null;
  state: 'active' | 'reversed' | 'unverified';
  pending: boolean;
  inventoryConflict?: boolean;
  competingDeviceConfirmed?: boolean;
  positions: PurchasePosition[];
};

type Zone = { timezone_name: string; effective_at: string };
type Product = Omit<RestockProduct, 'off_category_tags'> & { off_category_tags: string | null };

export function groupPurchases(history: PurchasePosition[], zones: Zone[]) {
  const runs = new Map<string, Purchase>();
  for (const row of history) {
    // Altzeilen haben teils keine Einkaufs-ID. Keine Gruppierung nach Datum oder Name.
    const id = row.shopping_run_id ?? `legacy:${row.id}`;
    const verified =
      row.shopping_run_id &&
      row.evidence_id &&
      row.transaction_id &&
      row.inventory_item_id &&
      row.shopping_item_id;
    const state =
      verified && (row.run_state === 'active' || row.run_state === 'reversed')
        ? row.run_state
        : 'unverified';
    const zone = zones.find((z) => Date.parse(z.effective_at) <= Date.parse(row.completed_at));
    const day = zone
      ? calculateDomainDayAtTimezone(new Date(row.completed_at).toISOString(), zone.timezone_name)
      : row.domain_day;
    const run: Purchase = runs.get(id) ?? {
      id,
      day: day ?? row.completed_at.slice(0, 10),
      actor: row.completed_by,
      state,
      pending: false,
      positions: [],
    };
    if (
      run.state !== state ||
      (state !== 'unverified' && row.position_index !== run.positions.length)
    )
      run.state = 'unverified';
    run.pending ||= !!row._dirty || (state !== 'unverified' && row.sync_sequence === null);
    run.positions.push({ ...row, domain_day: day });
    runs.set(id, run);
  }
  return [...runs.values()];
}

export async function readPurchaseMemory(
  db: SqlDatabase,
  householdId: string,
  now = new Date().toISOString(),
) {
  const history = await db.getAllAsync<PurchasePosition>(
    `select * from shopping_history where household_id=? and deleted_at is null
     order by julianday(completed_at) desc, shopping_run_id asc,position_index asc,id asc`,
    [householdId],
  );
  // Alte Planmengen nur für die Anzeige ersetzen. Die Originalzeile und der Prüfstatus bleiben erhalten.
  const legacy = history.filter(
    (row) =>
      row.shopping_run_id &&
      row.sync_sequence === null &&
      !row._dirty &&
      !row.evidence_id &&
      !row.shopping_item_id &&
      !row.transaction_id &&
      !row.inventory_item_id,
  );
  if (legacy.length) {
    const proof = new Map((await readLegacyProof(db, householdId)).map((row) => [row.id, row]));
    for (const row of legacy) {
      const match = proof.get(row.id);
      if (!match) continue;
      row.quantity = match.quantity;
      row.package_size = match.package_size;
      row.package_size_unit = match.package_size_unit;
    }
  }
  const zones = await db.getAllAsync<Zone>(
    'select timezone_name,effective_at from gamification_household_timezone_versions where household_id=? and julianday(effective_at)<=julianday(?) order by julianday(effective_at) desc, timezone_revision desc',
    [householdId, now],
  );
  // Ohne eingerichtete Zone verwenden alle Geräte denselben UTC-Tag wie beim Abschluss.
  // Erst ein erfolgreicher Abgleich belegt, dass tatsächlich keine Zeitversion vorliegt.
  const scope = `household:${householdId}`;
  const zone = zones[0]?.timezone_name;
  const zoneSynced =
    zone ||
    (await db.getFirstAsync(
      `select 1 from sync_state where scope=? and entity='gamification_household_timezone_versions'
     and last_run_at is not null and last_error is null`,
      [scope],
    ));
  const today = zoneSynced ? calculateDomainDayAtTimezone(now, zone ?? 'UTC') : null;
  const runs = groupPurchases(history, zones);
  const conflicts = await db.getAllAsync<{ run_id: string }>(
    `select json_extract(payload,'$.args.p_shopping_run_id') as run_id
       from outbox_history
      where entity='gamification_source_operations' and status='discarded'
        and last_error='22023: shopping_run_inventory_conflict'
        and json_extract(payload,'$.args.p_household_id')=?`,
    [householdId],
  );
  const blocked = new Set(conflicts.map((row) => row.run_id));
  for (const run of runs) run.inventoryConflict = blocked.has(run.id);
  const discardedPurchases = await db.getAllAsync<{ shopping_item_id: string }>(
    `select distinct json_extract(position.value, '$.shopping_item_id') as shopping_item_id
       from outbox_history as operation,
            json_each(
              case when json_valid(operation.payload) then operation.payload
                   else '{"args":{"p_history":[]}}' end,
              '$.args.p_history'
            ) as position
      where operation.entity='gamification_source_operations'
        and operation.status='discarded'
        and operation.last_error='23505: shopping_history_source_conflict'
        and case when json_valid(operation.payload) then json_extract(operation.payload, '$.rpc') end = 'apply_shopping_run_with_history'
        and case when json_valid(operation.payload) then json_extract(operation.payload, '$.args.p_household_id') end = ?
        and case when json_valid(operation.payload) then json_extract(operation.payload, '$.args.p_action') end = 'complete'
        and json_extract(position.value, '$.shopping_item_id') is not null`,
    [householdId],
  );
  const conflictedShoppingItems = new Set(discardedPurchases.map((row) => row.shopping_item_id));
  for (const run of runs) {
    run.competingDeviceConfirmed =
      run.state !== 'unverified' &&
      !run.pending &&
      run.positions.some(
        (row) => row.shopping_item_id !== null && conflictedShoppingItems.has(row.shopping_item_id),
      );
  }
  const cursor = await db.getFirstAsync<{ completed: number; failed: number }>(
    `select count(last_run_at) as completed,count(last_error) as failed from sync_state where scope=? and
     entity in ('shopping_history','transactions','fridge_items','shopping_list_items','restock_feedback')`,
    [scope],
  );
  const outbox = await db.getFirstAsync<{ failed: number; pending: number }>(
    `select count(*) as pending, count(*) filter(where attempts>=?) as failed from outbox
     where coalesce(json_extract(payload,'$.household_id'),json_extract(payload,'$.args.p_household_id'))=?
     and entity in ('shopping_list_items','fridge_items','transactions','restock_feedback','gamification_source_operations')`,
    [MAX_ATTEMPTS, householdId],
  );
  const synced = cursor?.completed === 5 && !cursor.failed;
  const failed = Boolean(cursor?.failed || outbox?.failed);
  const purchases = runs
    .filter((run) => run.state === 'active' && !run.pending)
    .flatMap((run) => run.positions);
  const feedback = await readRestockFeedback(db, householdId);
  const productRows = await db.getAllAsync<Product>(
    `select id,name,source,barcode,off_category_tags,off_last_modified_at,fat_g_per_100,sugar_g_per_100
       from products where _dirty=0 and id in (
         select product_id from shopping_history where household_id=?
         union select product_id from fridge_items where household_id=?
         union select product_id from shopping_list_items where household_id=?)`,
    [householdId, householdId, householdId],
  );
  const products = new Map(
    productRows.map((row) => [
      row.id,
      { ...row, off_category_tags: parseCategoryTagsJson(row.off_category_tags) },
    ]),
  );
  const cycles = new Map<string, string>();
  for (const row of purchases) {
    const key = restockProductKey(
      { name: row.item_name, product_id: row.product_id },
      row.product_id ? products.get(row.product_id) : null,
    );
    if (key && row.shopping_run_id && !cycles.has(key)) cycles.set(key, row.shopping_run_id);
  }
  const active = feedback.filter(
    (row) =>
      row.decision === 'hide' ||
      (today && isRestockFeedbackActive(row, cycles.get(row.groupKey) ?? null, today)),
  );
  const suppressed = new Set(active.map((row) => row.groupKey));
  const hidden = new Set<string>();
  for (const { decision, groupKey } of active) {
    if (decision !== 'hide') continue;
    const product = groupKey.startsWith('product:') ? products.get(groupKey.slice(8)) : undefined;
    const current =
      product && restockProductKey({ product_id: product.id, name: product.name }, product);
    hidden.add(restockHideKey(current ?? groupKey));
  }
  const ready = !!today && synced && !failed;
  const needs =
    ready && purchases.length >= 3
      ? calculateRestockNeeds({
          householdId,
          today,
          history: purchases,
          products,
          inventoryComplete: true,
          inventory: await db.getAllAsync<RestockInput['inventory'][number]>(
            'select id,household_id,product_id,name,quantity,unit,package_size,package_size_unit,expiry_date,deleted_at from fridge_items where household_id=?',
            [householdId],
          ),
          transactions: await db.getAllAsync<RestockInput['transactions'][number]>(
            'select id,household_id,fridge_item_id,origin_item_id,operation_id,created_at,sync_sequence,type,quantity,reason,reversal_of,undone,deleted_at from transactions where household_id=?',
            [householdId],
          ),
          list: await db.getAllAsync<RestockInput['list'][number]>(
            'select household_id,product_id,name,deleted_at from shopping_list_items where household_id=? and deleted_at is null',
            [householdId],
          ),
        }).filter((item) => !suppressed.has(item.key) && !hidden.has(restockHideKey(item.key)))
      : [];
  return {
    runs,
    needs,
    active,
    today,
    ready,
    failed,
    pending: !!outbox?.pending || runs.some((run) => run.pending),
    count: needs.filter((n) => n.kind !== 'useFirst').length,
  };
}
export type PurchaseMemory = Awaited<ReturnType<typeof readPurchaseMemory>>;
