import { readLegacyProof } from '@/features/shopping-list/domain-logik/legacy-purchases';
import { GAMIFICATION_ENTITIES, type GamificationEntity, metaOf } from '@/lib/db/entities';
import type { Entity, SqlDatabase, SqlParam } from '@/lib/db/types';
import { toEpochMs } from '@/lib/sync/cursor';
import { resetGamificationPersonalMirror } from '@/lib/sync/gamification-reconcile';
import { resolve, type SyncSide } from '@/lib/sync/resolve';

/** Gemeinsamer Remote→Lokal-Schreibpfad für Pull, Push-Antworten und Realtime. */

export type UpsertMirrorRowOptions = {
  /** 0 für Serverdaten; 1 erhält eine lokale Änderung. */
  dirty: 0 | 1;
};

function mirrorMetaOf(entity: Entity) {
  const meta = metaOf(entity);
  if (meta.pushOnly) throw new Error(`${entity} ist push-only und darf nicht gespiegelt werden.`);
  return meta;
}

function remoteUpdatedAt(
  meta: ReturnType<typeof mirrorMetaOf>,
  remoteRow: Record<string, unknown>,
) {
  const value = meta.appendOnly ? remoteRow.created_at : remoteRow.updated_at;
  if (typeof value !== 'string') {
    throw new Error(
      `Remote-Zeile fuer ${meta.entity} hat keinen gültigen ${meta.appendOnly ? 'created_at' : 'updated_at'}-Zeitstempel.`,
    );
  }
  return value;
}

function toSqlParam(value: unknown, jsonObject = false): SqlParam {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  // SQLite speichert Boolean als 0/1.
  if (typeof value === 'boolean') return value ? 1 : 0;
  // Postgres-Arrays werden lokal als JSON gespeichert.
  if (Array.isArray(value)) return JSON.stringify(value);
  if (jsonObject && typeof value === 'object') return JSON.stringify(value);
  // Andere Typen deuten auf Schema-Drift hin.
  throw new Error(`Unerwarteter Werttyp fuer Spiegel-Zeile: ${typeof value}`);
}

/**
 * Upsert einer vollständigen PostgREST-Zeile anhand ihrer ID.
 * Erwartet alle Entity-Spalten sowie den Cursor-Zeitstempel. Bei append-only
 * Tabellen ist das `created_at`; `updated_at`/`deleted_at` bleiben lokal als
 * technische Sync-Spalten vorhanden.
 */
export async function upsertMirrorRow(
  txn: SqlDatabase,
  entity: Entity,
  remoteRow: Record<string, unknown>,
  options: UpsertMirrorRowOptions,
): Promise<void> {
  const meta = mirrorMetaOf(entity);

  // Eine vor dem Abschluss versandte Änderung darf die Listenzeile nicht wieder einblenden.
  if (
    entity === 'shopping_list_items' &&
    !remoteRow.deleted_at &&
    typeof remoteRow.id === 'string'
  ) {
    const pending = await txn.getFirstAsync(
      'select 1 from shopping_history where shopping_item_id = ? and _dirty = 1 limit 1',
      [remoteRow.id],
    );
    if (pending) return;
  }

  const updatedAt = toEpochMs(remoteUpdatedAt(meta, remoteRow));

  const deletedAtRaw = remoteRow.deleted_at;
  const deletedAt =
    meta.hasServerTombstone && typeof deletedAtRaw === 'string' ? toEpochMs(deletedAtRaw) : null;

  const columns = [...meta.columns, 'updated_at', 'deleted_at', '_dirty'];
  const jsonObjectColumns = new Set(meta.jsonObjectColumns ?? []);
  const values = meta.columns.map((column) =>
    toSqlParam(remoteRow[column], jsonObjectColumns.has(column)),
  );
  values.push(updatedAt, deletedAt, options.dirty);

  const placeholders = columns.map(() => '?').join(', ');
  const offProduct = entity === 'products' && remoteRow.source === 'off';
  const updateAssignments = columns
    .map((column) => {
      if (offProduct && column === 'off_category_tags') {
        // Vor der Anreicherung enthält der Serverplatzhalter noch keine Kategorien.
        return `off_category_tags = case when excluded.off_last_modified_at is null
          then products.off_category_tags else excluded.off_category_tags end`;
      }
      if (offProduct && column === 'off_last_modified_at') {
        // Die Rezeptprüfung vergleicht Versionsstrings. Z und +00:00 meinen denselben Zeitpunkt.
        return `off_last_modified_at = case when excluded.off_last_modified_at is null
          or julianday(excluded.off_last_modified_at) = julianday(products.off_last_modified_at)
          then products.off_last_modified_at else excluded.off_last_modified_at end`;
      }
      return `${column} = excluded.${column}`;
    })
    .join(', ');

  await txn.runAsync(
    `insert into ${meta.table} (${columns.join(', ')})
     values (${placeholders})
     on conflict(id) do update set ${updateAssignments}`,
    values,
  );
}

export type RemoteRow = Record<string, unknown> & {
  id: string;
  updated_at?: string;
  created_at?: string;
  deleted_at?: string | null;
};

type LocalRowMeta = {
  updated_at: number;
  deleted_at: number | null;
  _dirty: number;
  revision?: number;
};

type PendingOutboxRow = { op: string; payload: string };

/**
 * Spalten, die eine offene Outbox-Operation lokal bereits verändert hat und
 * die deshalb bei einer eingehenden Remote-Zeile ihren lokalen Wert behalten
 * müssen. `'all'` bedeutet: die ganze Zeile ist noch unbestätigt lokal
 * (Insert), die Remote-Zeile wird komplett ignoriert.
 */
function touchedColumns(op: string, payload: Record<string, unknown>): Set<string> | 'all' {
  switch (op) {
    case 'insert':
      return 'all';
    case 'delete':
    case 'restore':
      return new Set(['deleted_at']);
    case 'move':
      return new Set(['location_id']);
    case 'adjust_quantity':
    case 'correct_quantity':
    case 'reverse_quantity':
      return new Set(['quantity', 'deleted_at']);
    default:
      // 'update' und unbekannte künftige Ops: nur die tatsächlich gepatchten Felder.
      return new Set(Object.keys(payload).filter((key) => key !== 'id'));
  }
}

const QUANTITY_OPS = new Set(['adjust_quantity', 'correct_quantity', 'reverse_quantity']);

type QuantityLedgerRow = { type: string; quantity: number };

/**
 * Empfangsbeweis-Ersatz fuer adjust_quantity/correct_quantity (fam-onu):
 * `transactions` wird vor `fridge_items` gepullt (sync/entities.ts). Ist die
 * lokal zu dieser Operation gehoerende Ledgerzeile in DIESEM Zyklus bereits
 * bestaetigt (_dirty = 0), hat der Server sie laengst angewendet — die
 * gerade gepullte Remote-Basis enthaelt ihr Delta schon. Ein erneutes
 * Anwenden waere eine Doppelzaehlung nach Antwortverlust.
 */
async function isLedgerRowConfirmed(txn: SqlDatabase, ledgerId: unknown): Promise<boolean> {
  if (typeof ledgerId !== 'string') return false;
  const row = await txn.getFirstAsync<{ dirty: number }>(
    'select _dirty as dirty from transactions where id = ?',
    [ledgerId],
  );
  return row?.dirty === 0;
}

/**
 * Rekonstruiert die Bestandsmenge aus der bestätigten Remote-Basis plus den
 * noch offenen, in Reihenfolge angewandten Mengenoperationen. `adjust_quantity`
 * trägt sein Delta direkt im Payload; `reverse_quantity` liest sein Delta aus
 * der bereits lokal eingefügten Ledgerzeile (`reversal_transaction_id`).
 * `correct_quantity` ist ein Compare-and-set: stimmt seine erwartete Basis
 * nicht mit der bis dahin berechneten Menge überein, ist das ein echter
 * Konflikt statt einer still übernommenen Annahme.
 */
async function computeReconciledQuantity(
  txn: SqlDatabase,
  remoteRow: RemoteRow,
  quantityOps: readonly { op: string; payload: Record<string, unknown> }[],
): Promise<number | 'conflict'> {
  let units = Number(remoteRow.quantity);

  for (const { op, payload } of quantityOps) {
    if (op === 'adjust_quantity') {
      if (await isLedgerRowConfirmed(txn, payload.transaction_id)) continue;
      units += Number(payload.delta);
      // Eine verschobene Remote-Basis kann ein zuvor gueltiges Delta ins
      // Negative treiben (fam-onu). Eine Bestandsmenge ist nie negativ; das
      // ist ein echter Konflikt, kein stillschweigend zu clampender Wert.
      if (units < 0) return 'conflict';
      continue;
    }
    if (op === 'correct_quantity') {
      if (await isLedgerRowConfirmed(txn, payload.transaction_id)) continue;
      const expectedUnits = Number(payload.expected_quantity);
      if (expectedUnits !== units) return 'conflict';
      units = Number(payload.new_quantity);
      continue;
    }
    // reverse_quantity: das Delta ergibt sich aus der eigenen, bereits lokal
    // eingefügten Ledgerzeile (type/quantity), nicht aus dem Payload selbst.
    // Ist genau diese Gegenbuchung nach Antwortverlust bereits bestaetigt,
    // steckt ihr Effekt schon in der gepullten Remote-Basis (fam-onu).
    if (await isLedgerRowConfirmed(txn, payload.reversal_transaction_id)) continue;
    const ledgerRow = await txn.getFirstAsync<QuantityLedgerRow>(
      'select type, quantity from transactions where id = ?',
      [String(payload.reversal_transaction_id)],
    );
    if (ledgerRow === null) return 'conflict';
    units += ledgerRow.type === 'in' ? ledgerRow.quantity : -ledgerRow.quantity;
    if (units < 0) return 'conflict';
  }

  return units;
}

/**
 * Wendet eine Remote-Zeile auf eine lokal dirty Zeile an, für die noch
 * Outbox-Operationen offen sind. Remote gilt als bestätigte Basis; von
 * offenen Operationen berührte Spalten behalten ihren lokalen Wert, alle
 * anderen übernehmen die echte Remote-Änderung. Die Menge ist ein Sonderfall:
 * sie wird algebraisch aus Basis plus offenen Deltas neu berechnet statt nur
 * lokal konserviert (fam-onu). `_dirty` bleibt 1, bis die offenen Operationen
 * bestätigt sind.
 */
async function reconcileDirtyRowWithPendingOps(
  txn: SqlDatabase,
  entity: Entity,
  meta: ReturnType<typeof mirrorMetaOf>,
  remoteRow: RemoteRow,
  pendingOps: readonly PendingOutboxRow[],
): Promise<'written' | 'local-wins'> {
  const parsedOps = pendingOps.map(({ op, payload }) => ({
    op,
    payload: JSON.parse(payload) as Record<string, unknown>,
  }));

  const touched = new Set<string>();
  for (const { op, payload } of parsedOps) {
    const columns = touchedColumns(op, payload);
    if (columns === 'all') return 'local-wins';
    for (const column of columns) touched.add(column);
  }

  const currentRow = await txn.getFirstAsync<Record<string, unknown>>(
    `select * from ${meta.table} where id = ?`,
    [remoteRow.id],
  );
  if (currentRow === null) {
    await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
    return 'written';
  }

  let reconciledQuantity: number | null = null;
  const quantityOps = parsedOps.filter(({ op }) => QUANTITY_OPS.has(op));
  if (quantityOps.length > 0) {
    const computed = await computeReconciledQuantity(txn, remoteRow, quantityOps);
    if (computed === 'conflict') return 'local-wins';
    reconciledQuantity = computed;
  }

  const deletedAtRaw = remoteRow.deleted_at;
  const remoteDeletedAt =
    meta.hasServerTombstone && typeof deletedAtRaw === 'string' ? toEpochMs(deletedAtRaw) : null;

  const columns = [...meta.columns, 'updated_at', 'deleted_at', '_dirty'];
  const values: SqlParam[] = columns.map((column) => {
    if (column === '_dirty') return 1;
    if (column === 'updated_at') return currentRow.updated_at as SqlParam;
    if (column === 'deleted_at') {
      return touched.has('deleted_at') ? (currentRow.deleted_at as SqlParam) : remoteDeletedAt;
    }
    if (column === 'quantity' && reconciledQuantity !== null) return reconciledQuantity;
    if (touched.has(column)) return currentRow[column] as SqlParam;
    return toSqlParam(remoteRow[column], (meta.jsonObjectColumns ?? []).includes(column));
  });

  const placeholders = columns.map(() => '?').join(', ');
  const updateAssignments = columns.map((column) => `${column} = excluded.${column}`).join(', ');

  await txn.runAsync(
    `insert into ${meta.table} (${columns.join(', ')})
     values (${placeholders})
     on conflict(id) do update set ${updateAssignments}`,
    values,
  );
  return 'written';
}

/** Wendet Remote-Daten an; lokale Dirty-Zeilen durchlaufen die Konfliktauflösung. */
export async function applyRemoteRow(
  txn: SqlDatabase,
  entity: Entity,
  remoteRow: RemoteRow,
  clockCeilingMs: number,
): Promise<'written' | 'local-wins'> {
  if (isGamificationMirrorEntity(entity)) {
    return applyGamificationRemoteRow(txn, entity, remoteRow);
  }

  const meta = mirrorMetaOf(entity);

  if (entity === 'shopping_history') {
    const local = await txn.getFirstAsync<{
      item_name: string;
      quantity: number;
      unit: string;
      product_id: string | null;
      completed_at: string;
      completed_by: string | null;
      shopping_run_id: string | null;
      transaction_id: string | null;
      sync_sequence: number | null;
      household_id: string;
    }>('select * from shopping_history where id = ?', [remoteRow.id]);
    if (
      local &&
      (local.household_id !== remoteRow.household_id ||
        local.shopping_run_id !== remoteRow.shopping_run_id ||
        ((local.transaction_id !== null || local.sync_sequence !== null) &&
          local.transaction_id !== remoteRow.transaction_id))
    ) {
      throw new Error('Die Einkaufsposition gehört zu einem anderen Einkauf.');
    }
    if (local && local.transaction_id === null && local.sync_sequence === null) {
      // Nur eine unveränderte Altzeile darf ihre fehlenden Verweise vom Server erhalten.
      const proof = (await readLegacyProof(txn, local.household_id)).find(
        (p) => p.id === remoteRow.id,
      );
      if (
        !proof ||
        proof.transaction_id !== remoteRow.transaction_id ||
        proof.inventory_item_id !== remoteRow.inventory_item_id ||
        proof.shopping_item_id !== remoteRow.shopping_item_id ||
        proof.evidence_id !== remoteRow.evidence_id ||
        proof.position_index !== remoteRow.position_index ||
        proof.quantity !== remoteRow.quantity ||
        proof.package_size !== remoteRow.package_size ||
        proof.package_size_unit !== remoteRow.package_size_unit ||
        local.quantity !== remoteRow.quantity ||
        local.item_name !== remoteRow.item_name ||
        local.unit !== remoteRow.unit ||
        local.product_id !== remoteRow.product_id ||
        local.completed_by !== remoteRow.completed_by ||
        Date.parse(local.completed_at) !== Date.parse(String(remoteRow.completed_at))
      )
        throw new Error('Der Einkaufsverlauf weicht vom ursprünglichen Beleg ab.');
    }
    if (local?.sync_sequence != null && local.sync_sequence >= Number(remoteRow.sync_sequence))
      return 'local-wins';
    await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
    const runId = remoteRow.shopping_run_id;
    const state = remoteRow.run_state;
    if (typeof runId === 'string' && (state === 'active' || state === 'reversed')) {
      await txn.runAsync('update shopping_runs set state = ? where id = ?', [state, runId]);
      await txn.runAsync('update shopping_run_evidence set state = ? where shopping_run_id = ?', [
        state,
        runId,
      ]);
    }
    return 'written';
  }

  const revisionColumn = entity === 'restock_feedback' ? ', revision' : '';
  const local = await txn.getFirstAsync<LocalRowMeta>(
    `select updated_at, deleted_at, _dirty${revisionColumn} from ${meta.table} where id = ?`,
    [remoteRow.id],
  );

  if (entity === 'products' && typeof remoteRow.moderation_hidden_at === 'string') {
    await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
    await txn.runAsync('delete from outbox where entity = ? and entity_id = ?', [
      entity,
      remoteRow.id,
    ]);
    return 'written';
  }

  // Zwei Entscheidungen können denselben Millisekundenwert haben.
  if (
    local?._dirty === 0 &&
    !meta.appendOnly &&
    (local.revision !== undefined
      ? Number(remoteRow.revision) <= local.revision
      : toEpochMs(remoteUpdatedAt(meta, remoteRow)) < local.updated_at)
  ) {
    return 'local-wins';
  }

  if (local === null || local._dirty === 0) {
    await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
    return 'written';
  }

  const pendingOps = await txn.getAllAsync<PendingOutboxRow>(
    'select op, payload from outbox where entity = ? and entity_id = ? order by id asc',
    [entity, remoteRow.id],
  );

  if (pendingOps.length > 0) {
    return reconcileDirtyRowWithPendingOps(txn, entity, meta, remoteRow, pendingOps);
  }

  // Ein anderer Einkauf kann die vorläufige Löschung bereits früher bestätigt haben.
  if (entity === 'shopping_list_items' && local.deleted_at !== null && remoteRow.deleted_at) {
    await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
    return 'written';
  }

  const localSide: SyncSide = {
    id: remoteRow.id,
    updatedAt: local.updated_at,
    deletedAt: local.deleted_at,
  };
  const remoteSide: SyncSide = {
    id: remoteRow.id,
    updatedAt: toEpochMs(remoteUpdatedAt(meta, remoteRow)),
    deletedAt:
      meta.hasServerTombstone && remoteRow.deleted_at ? toEpochMs(remoteRow.deleted_at) : null,
  };

  const winner = resolve(localSide, remoteSide, { clockCeiling: clockCeilingMs });

  if (winner === 'local') return 'local-wins';

  await upsertMirrorRow(txn, entity, remoteRow, { dirty: 0 });
  return 'written';
}

export type LocalMirrorWriteOp = 'insert' | 'update' | 'delete' | 'restore';

/**
 * Schreibt lokale Outbox-Mutationen anhand der bekannten Entity-Spalten.
 * Insert und Update setzen `_dirty`; Delete und Restore ändern nur `deleted_at`.
 * Der übergebene Zeitstempel hält lokalen und Remote-Payload synchron.
 */
export async function applyLocalMirrorWrite(
  txn: SqlDatabase,
  entity: Entity,
  op: LocalMirrorWriteOp,
  payload: Record<string, unknown>,
  nowMs: number,
): Promise<void> {
  const meta = mirrorMetaOf(entity);

  if (meta.appendOnly && op !== 'insert')
    throw new Error(`${entity} ist append-only und akzeptiert ausschliesslich insert.`);

  if (op === 'delete' || op === 'restore') {
    await txn.runAsync(
      `update ${meta.table} set deleted_at = ?, updated_at = ?, _dirty = 1 where id = ?`,
      [op === 'delete' ? nowMs : null, nowMs, String(payload.id)],
    );
    return;
  }

  if (op === 'insert') {
    // Nur gesetzte Payload-Felder einfuegen: fehlende Felder bekommen den
    // SQL-Default der Spalte statt eines expliziten NULL (z. B.
    // meal_plans.completion_state beim Assistant-Proposal).
    const fields = meta.columns.filter((column) => payload[column] !== undefined);
    const columns = [...fields, 'updated_at', '_dirty'];
    const values = fields.map((column) =>
      toSqlParam(payload[column], (meta.jsonObjectColumns ?? []).includes(column)),
    );
    values.push(nowMs, 1);
    const placeholders = columns.map(() => '?').join(', ');
    await txn.runAsync(
      `insert into ${meta.table} (${columns.join(', ')}) values (${placeholders})`,
      values,
    );
    return;
  }

  // Nur bekannte Spalten setzen; `id` und `deleted_at` haben eigene Pfade.
  const fields = Object.keys(payload).filter((key) => key !== 'id' && meta.columns.includes(key));
  const setClauses = [...fields.map((field) => `${field} = ?`), 'updated_at = ?', '_dirty = 1'];
  const jsonObjectColumns = new Set(meta.jsonObjectColumns ?? []);
  const values: SqlParam[] = [
    ...fields.map((field) => toSqlParam(payload[field], jsonObjectColumns.has(field))),
    nowMs,
  ];

  await txn.runAsync(`update ${meta.table} set ${setClauses.join(', ')} where id = ?`, [
    ...values,
    String(payload.id),
  ]);
}

/** Hard-Delete für echte DELETE-Events; App-Löschungen verwenden Tombstones. */
export async function deleteMirrorRow(txn: SqlDatabase, entity: Entity, id: string): Promise<void> {
  const meta = mirrorMetaOf(entity);
  await txn.runAsync(`delete from ${meta.table} where id = ?`, [id]);
}

// ---------------------------------------------------- Gamification (Design 13)
// Spezialisierter Apply-Pfad: Gamification-Entitys vergleichen serverautoritative
// Revisionen statt `updated_at`. Ihre lokalen Tabellen besitzen keine generischen
// Sync-Spalten (`_dirty`, technisches `deleted_at`); geschrieben wird exakt die
// registrierte Spaltenliste aus `entities.ts`.

const GAMIFICATION_MIRROR_ENTITIES: ReadonlySet<Entity> = new Set(GAMIFICATION_ENTITIES);

function isGamificationMirrorEntity(entity: Entity): entity is GamificationEntity {
  return GAMIFICATION_MIRROR_ENTITIES.has(entity);
}

/** Gleiche Revision mit abweichenden fachlichen Feldern ist ein Integritätsfehler. */
export class GamificationIntegrityError extends Error {
  constructor(
    readonly entity: Entity,
    readonly rowId: string,
    readonly column: string,
  ) {
    super(
      `Integritätsfehler: ${entity} (${rowId}) weicht bei gleicher Revision in ${column} vom Server ab.`,
    );
    this.name = 'GamificationIntegrityError';
  }
}

/** Ordnungsspalte: die fachliche Revision schlägt den technischen Pull-Cursor. */
function gamificationOrderingColumn(meta: ReturnType<typeof metaOf>): string {
  return meta.revisionColumn ?? meta.syncCursorColumn ?? 'sync_revision';
}

function gamificationOrderingValue(row: Record<string, unknown>, column: string): number {
  const value = row[column];
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    if (value.trim() !== '' && !Number.isNaN(Number(value))) return Number(value);
    return toEpochMs(value);
  }
  throw new Error(`Gamification-Zeile hat keinen gültigen Ordnungswert in ${column}.`);
}

/**
 * Eine bestätigte Serverzeile ersetzt die passende vorläufige Zeile (Design 13):
 * Provisional-Participation trägt Revision 0 und eine lokale ID; sie wird vor
 * dem Upsert der bestätigten Zeile anhand des fachlichen Schlüssels entfernt.
 */
async function removeProvisionalParticipationRows(
  txn: SqlDatabase,
  entity: Entity,
  remoteRow: Record<string, unknown>,
): Promise<void> {
  if (entity === 'gamification_personal_participation') {
    await txn.runAsync(
      `delete from gamification_personal_participation
        where owner_account_id = ? and id <> ? and participation_revision = 0`,
      [String(remoteRow.owner_account_id), String(remoteRow.id)],
    );
    return;
  }
  if (entity === 'gamification_household_participation') {
    await txn.runAsync(
      `delete from gamification_household_participation
        where owner_account_id = ? and household_id = ? and id <> ? and participation_revision = 0`,
      [String(remoteRow.owner_account_id), String(remoteRow.household_id), String(remoteRow.id)],
    );
  }
}

/**
 * Upsert einer Gamification-Remote-Zeile anhand ihrer technischen `id`.
 * Schreibt exakt die registrierten Spalten — keine generischen Sync-Spalten.
 */
export async function upsertGamificationRow(
  txn: SqlDatabase,
  entity: Entity,
  remoteRow: Record<string, unknown>,
): Promise<void> {
  const meta = metaOf(entity);
  await removeProvisionalParticipationRows(txn, entity, remoteRow);
  const columns = meta.columns;
  const jsonObjectColumns = new Set(meta.jsonObjectColumns ?? []);
  const values = columns.map((column) =>
    toSqlParam(remoteRow[column], jsonObjectColumns.has(column)),
  );
  const placeholders = columns.map(() => '?').join(', ');
  const updateAssignments = columns.map((column) => `${column} = excluded.${column}`).join(', ');
  await txn.runAsync(
    `insert into ${meta.table} (${columns.join(', ')})
     values (${placeholders})
     on conflict(id) do update set ${updateAssignments}`,
    values,
  );
}

/**
 * Vergleicht die fachlichen Felder bei gleicher Revision. Technische Ordnungs-
 * und Cursor-Spalten (`id`, Revision, `sync_revision`) bleiben ausgenommen —
 * ebenso `updated_at`: die Server-Folds schreiben ihn bei jedem Lauf neu,
 * ohne die fachliche Revision zu erhoehen; er traegt also keine eigene
 * Standesaussage (Design 13).
 * Liefert die erste abweichende Spalte oder `null`.
 */
function gamificationMismatchColumn(
  meta: ReturnType<typeof metaOf>,
  orderingColumn: string,
  localRow: Record<string, unknown>,
  remoteRow: Record<string, unknown>,
  ignoredColumns?: ReadonlySet<string>,
): string | null {
  const jsonObjectColumns = new Set(meta.jsonObjectColumns ?? []);
  for (const column of meta.columns) {
    if (
      column === 'id' ||
      column === orderingColumn ||
      column === 'sync_revision' ||
      column === 'updated_at' ||
      ignoredColumns?.has(column) === true
    ) {
      continue;
    }
    const expected = toSqlParam(remoteRow[column], jsonObjectColumns.has(column));
    const actual = (localRow[column] ?? null) as SqlParam;
    if (column.endsWith('_at') && typeof actual === 'string' && typeof expected === 'string') {
      const actualMs = Date.parse(actual);
      const expectedMs = Date.parse(expected);
      if (!Number.isNaN(actualMs) && !Number.isNaN(expectedMs) && actualMs === expectedMs) {
        continue;
      }
    }
    if (!Object.is(actual, expected)) return column;
  }
  return null;
}

const PROVISIONAL_PARTICIPATION_COLUMNS: ReadonlySet<string> = new Set(['state']);

/** Offenes Participation-Overlay: der lokale Zustand gilt bis zur hoeheren Server-Revision. */
async function hasPendingParticipationOverlay(
  txn: SqlDatabase,
  entityId: string,
): Promise<boolean> {
  const row = await txn.getFirstAsync<{ n: number }>(
    `select count(*) as n from outbox
      where op = 'gamification_participation' and entity_id = ?`,
    [entityId],
  );
  return (row?.n ?? 0) > 0;
}

/**
 * Revision-Apply (Design 13): die höhere Serverrevision gewinnt unabhängig von
 * Zeitstempeln, eine niedrigere wird ignoriert, gleiche Revision verlangt
 * gleiche fachliche Felder. Vorläufige Zeilen (Revision 0) verlieren immer.
 */
async function applyGamificationRemoteRow(
  txn: SqlDatabase,
  entity: GamificationEntity,
  remoteRow: Record<string, unknown> & { id: string },
): Promise<'written' | 'local-wins'> {
  const meta = metaOf(entity);
  const orderingColumn = gamificationOrderingColumn(meta);
  const remoteOrdering = gamificationOrderingValue(remoteRow, orderingColumn);

  const local = await txn.getFirstAsync<Record<string, unknown>>(
    `select * from ${meta.table} where id = ?`,
    [remoteRow.id],
  );

  if (local === null) {
    await upsertGamificationRow(txn, entity, remoteRow);
    return 'written';
  }

  const localOrdering = gamificationOrderingValue(local, orderingColumn);
  if (remoteOrdering > localOrdering) {
    // Personal-Reset-Fold (Grok-Review #1): eine gestiegene Reset-Revision
    // loescht die lokalen Projektionen des Accounts, bevor die neue Zeile
    // angewendet wird — der Server hat sie bereits entfernt.
    if (entity === 'gamification_personal_participation') {
      const remoteReset = remoteRow.personal_reset_revision;
      const localReset = local.personal_reset_revision;
      if (
        typeof remoteReset === 'number' &&
        typeof localReset === 'number' &&
        remoteReset > localReset
      ) {
        await resetGamificationPersonalMirror(
          txn,
          String(remoteRow.owner_account_id ?? local.owner_account_id),
        );
      }
    }
    await upsertGamificationRow(txn, entity, remoteRow);
    return 'written';
  }
  if (remoteOrdering < localOrdering) return 'local-wins';

  const provisionalParticipation =
    (entity === 'gamification_personal_participation' ||
      entity === 'gamification_household_participation') &&
    (await hasPendingParticipationOverlay(txn, remoteRow.id));
  const mismatch = gamificationMismatchColumn(
    meta,
    orderingColumn,
    local,
    remoteRow,
    provisionalParticipation ? PROVISIONAL_PARTICIPATION_COLUMNS : undefined,
  );
  if (mismatch !== null) {
    throw new GamificationIntegrityError(entity, remoteRow.id, mismatch);
  }
  return 'local-wins';
}
