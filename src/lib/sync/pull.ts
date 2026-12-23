import * as Network from 'expo-network';
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import {
  ALL_ENTITIES,
  GAMIFICATION_ENTITIES,
  type GamificationEntity,
  metaOf,
} from '@/lib/db/entities';
import {
  readSyncState,
  recordSyncError,
  type SyncCursor,
  writeSyncCursor,
} from '@/lib/db/sync-state';
import type { Entity, SqlDatabase, SyncCursorColumn } from '@/lib/db/types';
import { activeAccountId } from '@/lib/sync/active-account';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';
import { EPOCH_START } from '@/lib/sync/cursor';
import {
  purgeDisabledHouseholdMirrors,
  purgeGamificationHouseholdScopes,
} from '@/lib/sync/gamification-reconcile';
import {
  GAMIFICATION_DEPLOYED_PULL_ENTITIES,
  gamificationCursorScope,
} from '@/lib/sync/gamification-sync-metadata';
import { purgeLostHouseholdContent } from '@/lib/sync/household-access-cleanup';
import { applyRemoteRow, GamificationIntegrityError } from '@/lib/sync/mirror-write';
import { addDiagnosticStep, reportError, reportWarning } from '@/lib/telemetry';

/** Unter `config.toml`s `max_rows = 1000`. */
const PAGE_SIZE = 500;

const MIN_UUID = '00000000-0000-0000-0000-000000000000';

type PullResponse = {
  data: unknown;
  error: { code?: string; message: string } | null;
};

type GenericQuery<T> = {
  then<TResult1 = T, TResult2 = never>(
    onfulfilled?: ((value: T) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2>;
  select(columns?: string): GenericQuery<T>;
  in(column: string, values: readonly string[]): GenericQuery<T>;
  or(filter: string): GenericQuery<T>;
  order(column: string, options: { ascending: boolean }): GenericQuery<T>;
  limit(count: number): GenericQuery<T>;
  abortSignal?(signal: AbortSignal): GenericQuery<T>;
};

export type PullOutcome = {
  entity: Entity;
  pagesFetched: number;
  rowsWritten: number;
  rowsSkippedAsLocalWins: number;
  error?: string;
  errorCode?: string;
  errorWasPreviouslyRecorded?: boolean;
};

function isJwtIssuedInFuture(error: { code?: string; message: string }): boolean {
  return /jwt[^\n]*issued[^\n]*future/i.test(`${error.code ?? ''} ${error.message}`);
}

async function getNetworkState(): Promise<'online' | 'offline' | 'unknown'> {
  try {
    const state = await Network.getNetworkStateAsync();
    if (state.isConnected === false || state.isInternetReachable === false) return 'offline';
    if (state.isConnected === true || state.isInternetReachable === true) return 'online';
  } catch {
    // Netzwerkdiagnose ist best effort und darf den Sync nicht beeinflussen.
  }
  return 'unknown';
}

/** Numerische Server-Ordnungen starten bei 0, Zeitstempel-Cursor vor jeder echten Zeit. */
const NUMERIC_CURSOR_COLUMNS: ReadonlySet<SyncCursorColumn> = new Set([
  'sync_sequence',
  'sync_revision',
  'participation_revision',
  'projection_revision',
]);

function initialCursor(cursorColumn: SyncCursorColumn = 'updated_at'): SyncCursor {
  return {
    lastSyncedAt: NUMERIC_CURSOR_COLUMNS.has(cursorColumn) ? '0' : EPOCH_START,
    lastSyncedId: MIN_UUID,
  };
}

export function buildOrFilter(cursor: SyncCursor, cursorColumn: SyncCursorColumn): string {
  return `${cursorColumn}.gt.${cursor.lastSyncedAt},and(${cursorColumn}.eq.${cursor.lastSyncedAt},id.gt.${cursor.lastSyncedId})`;
}

type RemoteRow = Record<string, unknown> & {
  id: string;
  updated_at?: string;
  created_at?: string;
  sync_sequence?: number;
  deleted_at?: string | null;
};

function cursorValue(row: RemoteRow, cursorColumn: SyncCursorColumn) {
  const value = row[cursorColumn];
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(`Remote-Zeile hat keinen gültigen ${cursorColumn}-Cursorwert.`);
  }
  return String(value);
}

const GAMIFICATION_PULL_ENTITIES: ReadonlySet<Entity> = new Set(GAMIFICATION_ENTITIES);

/** Cursor-Scope (Design 11.2): Gamification trennt Account- und Household-Cursor. */
function cursorScopeOf(entity: Entity, accountId: string | null, householdId: string | null) {
  if (!GAMIFICATION_PULL_ENTITIES.has(entity)) {
    return householdId === null ? 'default' : `household:${householdId}`;
  }
  if (accountId === null) {
    throw new Error(`${entity} benoetigt einen aktiven Account fuer den Cursor-Scope.`);
  }
  return gamificationCursorScope(
    entity as GamificationEntity,
    householdId === null ? { accountId } : { accountId, householdId },
  );
}

async function pullEntity(
  db: SqlDatabase,
  supabase: TypedSupabaseClient,
  entity: Entity,
  householdIds: readonly string[],
  accountId: string | null,
  clockCeilingMs: number,
  diagnostics: {
    retryCount: number;
    suppressJwtWarning: boolean;
    serverNowMs?: () => number | null;
  },
  signal?: AbortSignal,
): Promise<PullOutcome> {
  const meta = metaOf(entity);
  const outcome: PullOutcome = {
    entity,
    pagesFetched: 0,
    rowsWritten: 0,
    rowsSkippedAsLocalWins: 0,
  };
  throwIfSyncAborted(signal);

  // Push-only-Entities haben keinen Pull-Cursor und keine Remote-Spiegelzeile.
  if (meta.pushOnly) return outcome;

  for (const householdId of meta.scope === 'household' ? householdIds : [null]) {
    throwIfSyncAborted(signal);
    const syncStateScope = cursorScopeOf(entity, accountId, householdId);
    const scopeHouseholdIds = householdId === null ? householdIds : [householdId];
    throwIfSyncAborted(signal);
    const state = await readSyncState(db, entity, syncStateScope);
    throwIfSyncAborted(signal);
    const { cursor: storedCursor, lastError: previousError } = state;

    // Haushalte immer vollständig laden: Beitritte ändern die RLS-Sichtbarkeit ohne Zeilen-Update.
    const cursorColumn = meta.syncCursorColumn ?? 'updated_at';
    let cursor =
      entity === 'households'
        ? initialCursor(cursorColumn)
        : (storedCursor ?? initialCursor(cursorColumn));
    let cursorWritten = false;
    let pendingPurchase: RemoteRow[] = [];

    for (;;) {
      throwIfSyncAborted(signal);
      // Minimierte Safe-Pull-Views (Design 12.2.1) ersetzen die Basistabelle.
      const remoteTable = meta.remoteTable ?? meta.table;
      let query = (
        supabase.from(remoteTable as never) as unknown as GenericQuery<PullResponse>
      ).select('*');
      if (meta.scope === 'household') query = query.in('household_id', scopeHouseholdIds);
      query = query
        .or(buildOrFilter(cursor, cursorColumn))
        .order(cursorColumn, { ascending: true })
        .order('id', { ascending: true })
        .limit(PAGE_SIZE);
      if (signal) query = query.abortSignal?.(signal) ?? query;

      const { data, error } = (await query) as {
        data: RemoteRow[] | null;
        error: { code?: string; message: string } | null;
      };
      throwIfSyncAborted(signal);

      if (error) {
        await recordSyncError(db, entity, error.message, syncStateScope);
        outcome.error = error.message;
        outcome.errorCode = error.code;
        outcome.errorWasPreviouslyRecorded = error.message === previousError;
        const jwtIssuedInFuture = isJwtIssuedInFuture(error);
        // Wiederholte identische Fehler nicht erneut an Sentry senden.
        if (
          (error.message !== previousError || diagnostics.retryCount > 0) &&
          !(jwtIssuedInFuture && diagnostics.suppressJwtWarning)
        ) {
          const serverNowMs = diagnostics.serverNowMs?.();
          reportWarning(`Sync-Pull fehlgeschlagen: ${error.message}`, {
            operation: 'sync.pull',
            entity,
            error_code: jwtIssuedInFuture
              ? 'jwt_issued_in_future'
              : (error.code ?? 'sync_pull_failed'),
            retry_count: diagnostics.retryCount,
            network_state: await getNetworkState(),
            ...(serverNowMs === null || serverNowMs === undefined
              ? {}
              : { clock_skew_ms: Date.now() - serverNowMs }),
          });
        }
        break;
      }

      const fetched = data ?? [];
      const more = fetched.length === PAGE_SIZE;
      const page = pendingPurchase.length ? pendingPurchase.concat(fetched) : fetched;
      outcome.pagesFetched += 1;

      if (page.length === 0) break;

      const tail = page[page.length - 1];
      cursor = { lastSyncedAt: cursorValue(tail, cursorColumn), lastSyncedId: tail.id };
      // Der Server schreibt die Positionen eines Einkaufs in Folge. Die letzte
      // Gruppe einer vollen Seite kann auf der nächsten Seite weitergehen.
      if (entity === 'shopping_history' && more && tail.shopping_run_id) {
        let start = page.length - 1;
        while (start > 0 && page[start - 1].shopping_run_id === tail.shopping_run_id) start--;
        pendingPurchase = page.splice(start);
        if (!page.length) continue;
      } else {
        pendingPurchase = [];
      }

      const last = page[page.length - 1];

      throwIfSyncAborted(signal);
      try {
        await db.withExclusiveTransactionAsync(
          async (txn) => {
            throwIfSyncAborted(signal);
            for (const row of page) {
              throwIfSyncAborted(signal);
              const result = await applyRemoteRow(txn, entity, row, clockCeilingMs);
              if (result === 'written') outcome.rowsWritten += 1;
              else outcome.rowsSkippedAsLocalWins += 1;
            }

            // Cursor erst nach dem vollständigen Seiten-Commit vorrücken; Wiederholung bleibt idempotent.
            throwIfSyncAborted(signal);
            const nextCursor = {
              lastSyncedAt: cursorValue(last, cursorColumn),
              lastSyncedId: last.id,
            };
            await writeSyncCursor(txn, entity, nextCursor, Date.now(), syncStateScope);
            cursorWritten = true;
          },
          { signal },
        );
      } catch (error) {
        // Gleiche Revision mit abweichenden Feldern (Design 13): der Scope wird
        // auf den Anfangscursor zurückgesetzt, der nächste Lauf refetcht
        // vollständig. Der Fehler bleibt im Sync-State und in Sentry sichtbar.
        if (error instanceof GamificationIntegrityError) {
          const resetCursor = initialCursor(cursorColumn);
          await writeSyncCursor(db, entity, resetCursor, Date.now(), syncStateScope);
          await recordSyncError(db, entity, error.message, syncStateScope);
          outcome.error = error.message;
          outcome.errorCode = 'gamification_integrity';
          reportError(error, {
            operation: 'sync.pull',
            entity,
            error_code: 'gamification_integrity',
          });
          break;
        }
        throw error;
      }

      if (!more) break;
    }

    if (outcome.error) break;

    // Ein leerer erster Pull etabliert den Start-Cursor; ein leerer erfolgreicher
    // Pull nach einem Fehler loescht den Fehlerzustand. Ein bereits erfolgreicher
    // unveraenderter Pull bleibt dagegen ein echtes No-Op ohne SQLite-Write.
    if (!cursorWritten && (storedCursor === null || previousError !== null)) {
      throwIfSyncAborted(signal);
      await writeSyncCursor(db, entity, cursor, Date.now(), syncStateScope);
      throwIfSyncAborted(signal);
    }
  }

  return outcome;
}

/** Account-ID der aktiven Supabase-Session als Fallback ohne registrierten Resolver. */
async function sessionAccountId(supabase: TypedSupabaseClient): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Haushalte, deren Contributions der Account nicht mehr lesen kann.
 * Eine Zeile heisst Austritt: der Spiegel behaelt sie. Keine Zeile und kein
 * Fehler heisst Server-Loeschung: der Household-Delete-Pfad raeumt lokal auf.
 * Ein Lesefehler laesst die Zeilen stehen.
 */
async function householdIdsMissingReadableContributions(
  supabase: TypedSupabaseClient,
  householdIds: readonly string[],
  signal?: AbortSignal,
): Promise<string[]> {
  const deleted: string[] = [];
  for (const householdId of householdIds) {
    throwIfSyncAborted(signal);
    let query = (
      supabase.from('gamification_personal_contributions') as unknown as GenericQuery<PullResponse>
    )
      .select('id')
      .in('household_id', [householdId])
      .limit(1);
    if (signal) query = query.abortSignal?.(signal) ?? query;
    const { data, error } = await query;
    if (error || !data) continue;
    if ((data as { id: string }[]).length === 0) deleted.push(householdId);
  }
  return deleted;
}

async function reconcileHouseholdOrphans(
  db: SqlDatabase,
  supabase: TypedSupabaseClient,
  signal?: AbortSignal,
  onHouseholdAccessLost?: (householdIds: readonly string[]) => Promise<void>,
) {
  throwIfSyncAborted(signal);
  let query = (supabase.from('households') as unknown as GenericQuery<PullResponse>).select('id');
  if (signal) query = query.abortSignal?.(signal) ?? query;
  const { data, error } = await query;
  throwIfSyncAborted(signal);
  if (error || !data) return;

  const remoteIds = new Set<string>((data as { id: string }[]).map((r) => r.id));

  throwIfSyncAborted(signal);
  const localRows = await db.getAllAsync<{ id: string }>('select id from households');
  throwIfSyncAborted(signal);
  const orphanIds = localRows.map((r) => r.id).filter((id) => !remoteIds.has(id));

  if (orphanIds.length > 0) {
    throwIfSyncAborted(signal);
    await onHouseholdAccessLost?.(orphanIds);
    throwIfSyncAborted(signal);
    await purgeLostHouseholdContent(db, orphanIds, signal);
    // Design 16 / Requirement 19.22: Household-Spiegel folgen der Membership.
    // Contributions bleiben, solange der Account sie noch lesen kann. Eine
    // leere Antwort heisst: der Server hat sie geloescht (Household-Delete).
    const deletedHouseholdIds = await householdIdsMissingReadableContributions(
      supabase,
      orphanIds,
      signal,
    );
    await purgeGamificationHouseholdScopes(db, orphanIds, signal, deletedHouseholdIds);
  }
}

async function reconcileOrphans(
  db: SqlDatabase,
  supabase: TypedSupabaseClient,
  entity: Entity,
  householdIds: readonly string[],
  signal?: AbortSignal,
  onHouseholdAccessLost?: (householdIds: readonly string[]) => Promise<void>,
) {
  throwIfSyncAborted(signal);
  if (entity === 'households')
    return reconcileHouseholdOrphans(db, supabase, signal, onHouseholdAccessLost);

  const meta = metaOf(entity);
  if (meta.pushOnly || meta.appendOnly || meta.scope !== 'household' || householdIds.length === 0)
    return;

  // Gamification-Household-Projektionen duerfen nicht per Orphan-Delete entfernt
  // werden: ihre Safe-Pull-Views blenden Zeilen bei Opt-out oder Membership-Verlust
  // serverseitig aus (RLS) — ein leeres View-Ergebnis ist kein Loeschbeweis.
  // Ihr Entfernen folgt dem Scope-Purge (Design 16), nicht dem Orphan-Pfad.
  if (GAMIFICATION_PULL_ENTITIES.has(entity)) return;

  // 1. Remote-IDs von Supabase fuer den Haushalt laden
  let query = (supabase.from(meta.table as never) as unknown as GenericQuery<PullResponse>)
    .select('id')
    .in('household_id', householdIds);
  if (signal) query = query.abortSignal?.(signal) ?? query;
  const { data, error } = await query;
  throwIfSyncAborted(signal);

  if (error || !data) return;

  const remoteIds = new Set<string>((data as { id: string }[]).map((r) => r.id));

  // 2. Lokale Outbox-IDs fuer diese Entity laden (lokal ungepushte Zeilen nicht loeschen)
  throwIfSyncAborted(signal);
  const pendingOutbox = await db.getAllAsync<{ entity_id: string }>(
    'select entity_id from outbox where entity = ?',
    [entity],
  );
  throwIfSyncAborted(signal);
  const pendingIds = new Set<string>(pendingOutbox.map((o) => o.entity_id));

  // 3. Lokale SQLite-IDs fuer die Haushalte laden
  throwIfSyncAborted(signal);
  const localRows = await db.getAllAsync<{ id: string }>(
    `select id from ${meta.table} where household_id in (${householdIds.map(() => '?').join(',')})`,
    [...householdIds],
  );
  throwIfSyncAborted(signal);

  // 4. Verwaiste Zeilen finden (lokal vorhanden, aber in Supabase geloescht & nicht in Outbox)
  const orphanIds = localRows
    .map((r) => r.id)
    .filter((id) => !remoteIds.has(id) && !pendingIds.has(id));

  if (orphanIds.length > 0) {
    throwIfSyncAborted(signal);
    // Ein offener Einkaufsabschluss versendet alle Zugänge unter einer gemeinsamen Auftrags-ID.
    const pendingPurchases =
      entity === 'fridge_items'
        ? `and id not in (
           select e.inventory_item_id from shopping_run_evidence e
           join outbox o on o.entity_id = e.operation_id
           where o.entity = 'gamification_source_operations'
         )`
        : '';
    await db.runAsync(
      `delete from ${meta.table} where id in (${orphanIds.map(() => '?').join(',')}) ${pendingPurchases}`,
      orphanIds,
    );
  }
}

export async function pullHousehold(deps: {
  db: SqlDatabase;
  supabase: TypedSupabaseClient;
  householdIds: readonly string[];
  clockCeilingMs: number;
  serverNowMs?: () => number | null;
  entities?: readonly Entity[];
  /** Account des geoeffneten lokalen Stores; Default: aktiver DB-Account. */
  accountId?: string;
  signal?: AbortSignal;
  onHouseholdAccessLost?: (householdIds: readonly string[]) => Promise<void>;
}): Promise<PullOutcome[]> {
  const householdIds = [...new Set(deps.householdIds)].sort();
  // Pull-Reihenfolge (Design 11.1): bestehender Bestand, dann die deployte
  // Gamification-Flaeche — globale Definitionen, Account-Scope, Household-Scope.
  const entities = (
    deps.entities ?? [...ALL_ENTITIES, ...GAMIFICATION_DEPLOYED_PULL_ENTITIES]
  ).filter((entity) => !metaOf(entity).pushOnly);
  const accountId = deps.accountId ?? activeAccountId() ?? (await sessionAccountId(deps.supabase));
  if (accountId === null && entities.some((entity) => GAMIFICATION_PULL_ENTITIES.has(entity))) {
    throw new Error('Gamification-Pull benoetigt einen aktiven Account.');
  }
  throwIfSyncAborted(deps.signal);

  const run = async (
    runEntities: readonly Entity[],
    retryCount: number,
    suppressJwtWarning: boolean,
  ): Promise<PullOutcome[]> => {
    const outcomes: PullOutcome[] = [];
    for (const entity of runEntities) {
      throwIfSyncAborted(deps.signal);
      const serverNowMs = deps.serverNowMs?.();
      const outcome = await pullEntity(
        deps.db,
        deps.supabase,
        entity,
        householdIds,
        accountId,
        serverNowMs ?? deps.clockCeilingMs,
        { retryCount, suppressJwtWarning, serverNowMs: deps.serverNowMs },
        deps.signal,
      );
      outcomes.push(outcome);
      if (outcome.error) break;
      // Participation und Intervalle stehen vor den Household-Scopes.
      // Ein Teillauf ohne dieses Entity purgt nicht. Tombstones bleiben draussen.
      if (entity === 'gamification_household_intervals') {
        await purgeDisabledHouseholdMirrors(deps.db, deps.signal);
      }
      await reconcileOrphans(
        deps.db,
        deps.supabase,
        entity,
        householdIds,
        deps.signal,
        deps.onHouseholdAccessLost,
      );
    }
    return outcomes;
  };

  const initialOutcomes = await run(entities, 0, true);
  const failedIndex = initialOutcomes.findIndex(
    (outcome) =>
      outcome.error !== undefined &&
      isJwtIssuedInFuture({ code: outcome.errorCode, message: outcome.error }),
  );
  if (failedIndex === -1) {
    throwIfSyncAborted(deps.signal);
    return initialOutcomes;
  }

  throwIfSyncAborted(deps.signal);
  const failed = initialOutcomes[failedIndex];
  const serverNowMs = deps.serverNowMs?.();
  const context = {
    operation: 'auth.session.refresh',
    entity: failed.entity,
    error_code: 'jwt_issued_in_future',
    retry_count: 0,
    network_state: await getNetworkState(),
    ...(serverNowMs === null || serverNowMs === undefined
      ? {}
      : { clock_skew_ms: Date.now() - serverNowMs }),
  };

  addDiagnosticStep('auth.session.refresh_started', { ...context, outcome: 'started' });
  throwIfSyncAborted(deps.signal);
  const { error: refreshError } = await deps.supabase.auth.refreshSession();
  throwIfSyncAborted(deps.signal);
  if (refreshError) {
    if (!failed.errorWasPreviouslyRecorded) {
      reportWarning(`Session-Aktualisierung fehlgeschlagen: ${refreshError.message}`, {
        ...context,
        error_code: refreshError.code ?? 'auth_session_refresh_failed',
      });
      reportWarning(`Sync-Pull fehlgeschlagen: ${failed.error}`, context);
    }
    return initialOutcomes;
  }

  addDiagnosticStep('auth.session.refresh_completed', {
    ...context,
    outcome: 'completed',
    retry_count: 1,
  });
  const retryOutcomes = await run(entities.slice(failedIndex), 1, false);
  return [...initialOutcomes.slice(0, failedIndex), ...retryOutcomes];
}
