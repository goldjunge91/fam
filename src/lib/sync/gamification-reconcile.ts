import { GAMIFICATION_ENTITIES, metaOf } from '@/lib/db/entities';
import { deleteOutboxEntries, recordOutboxOutcome } from '@/lib/db/outbox';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';

/**
 * Clientseitiger Reconciliation-Fold (Design 13 und 15).
 * Drei deterministische, idempotente Schritte: Provisional-Fold (Rejected
 * entfernen), Membership-Scope-Purge (Design 16) und Outbox-Stopp bei
 * verlorener Mitgliedschaft. Source-Domain-Ergebnisse bleiben immer
 * unangetastet (Requirement 19.17).
 */

const GAMIFICATION_ENTITY_SET: ReadonlySet<Entity> = new Set(GAMIFICATION_ENTITIES);

const GAMIFICATION_HOUSEHOLD_SCOPED_ENTITIES = GAMIFICATION_ENTITIES.filter(
  (entity) => metaOf(entity).scope === 'household',
);

const PROVISIONAL_PARTICIPATION_ENTITIES = [
  'gamification_personal_participation',
  'gamification_household_participation',
] as const;

/**
 * Rejected-Fold: Provisional-Participation (Revision 0) ohne zugehoerigen
 * Outbox-Overlay wird entfernt — der Server hat sie entweder abgelehnt oder
 * bereits bestaetigt; den bestaetigten Stand liefert der nachfolgende Pull.
 * Ein zweiter Lauf mit denselben Eingaben aendert keine Zeile (Req. 20.16).
 */
export async function reconcileGamificationProvisional(
  db: SqlDatabase,
  signal?: AbortSignal,
): Promise<void> {
  throwIfSyncAborted(signal);
  const pendingOverlays = await db.getAllAsync<{ entity_id: string }>(
    `select entity_id from outbox where op = 'gamification_participation'`,
    undefined,
  );
  const pendingIds = new Set(pendingOverlays.map((row) => row.entity_id));

  await db.withExclusiveTransactionAsync(
    async (txn) => {
      for (const entity of PROVISIONAL_PARTICIPATION_ENTITIES) {
        const staleRows = await txn.getAllAsync<{ id: string }>(
          `select id from ${entity} where participation_revision = 0`,
        );
        for (const row of staleRows) {
          if (pendingIds.has(row.id)) continue;
          await txn.runAsync(`delete from ${entity} where id = ? and participation_revision = 0`, [
            row.id,
          ]);
        }
      }

      const rejectedTimezoneRows = await txn.getAllAsync<{ id: number }>(
        `select id from outbox
          where entity = 'gamification_household_timezone_versions'
            and op = 'gamification_command'
            and attempts >= ?
            and last_error_kind = 'permanent'
            and last_error = '42501: gamification_household_admin_required'
            and json_valid(payload)
            and json_extract(payload, '$.rpc') = 'set_gamification_timezone'
            and json_extract(payload, '$.args.p_scope_type') = 'household'
            and json_extract(payload, '$.args.p_scope_id') = entity_id`,
        [MAX_ATTEMPTS],
      );
      const rejectedTimezoneIds = rejectedTimezoneRows.map((row) => row.id);
      await deleteOutboxEntries(txn, rejectedTimezoneIds, 'discarded');

      const duplicateLegacyDecisionRows = await txn.getAllAsync<{ id: number }>(
        `select id from outbox
          where entity = 'gamification_legacy_migrations'
            and op = 'gamification_command'
            and attempts >= ?
            and last_error_kind = 'permanent'
            and last_error = '22023: gamification_legacy_decision_exists'
            and json_valid(payload)
            and json_extract(payload, '$.rpc') = 'apply_gamification_command'
            and json_extract(payload, '$.confirm.type') = 'legacy_migration'
            and json_extract(payload, '$.args.p_command.kind') in ('legacy.import', 'legacy.restart')`,
        [MAX_ATTEMPTS],
      );
      await deleteOutboxEntries(
        txn,
        duplicateLegacyDecisionRows.map((row) => row.id),
        'discarded',
      );
    },
    { signal },
  );
}

function gamificationPayloadHouseholdId(payloadJson: string): string | null {
  try {
    const payload = JSON.parse(payloadJson) as {
      args?: {
        p_household_id?: unknown;
        p_scope_type?: unknown;
        p_scope_id?: unknown;
        p_command?: { householdId?: unknown };
      };
    };
    const args = payload.args;
    const direct = args?.p_household_id ?? args?.p_command?.householdId;
    if (typeof direct === 'string') return direct;
    // set_gamification_timezone traegt die Household-Id nur als p_scope_id.
    if (args?.p_scope_type === 'household' && typeof args.p_scope_id === 'string') {
      return args.p_scope_id;
    }
    return null;
  } catch {
    return null;
  }
}

/** Persoenliche Projektionen des Reset-Vertrags (43): identisch zur
 * Server-Loeschliste, ohne private Meal Logs, Food Entries, die Migration
 * Decision und die Participation-Historie. */
const PERSONAL_RESET_MIRROR_ENTITIES = [
  'gamification_private_challenge_inputs',
  'gamification_private_challenge_instances',
  'gamification_xp_grants',
  'gamification_achievement_states',
  'gamification_personal_contributions',
  'gamification_personal_active_days',
  'gamification_protection_days',
  'gamification_protection_grants',
  'gamification_personal_streaks',
  'gamification_private_evidence',
  'gamification_private_source_outcomes',
] as const;

/**
 * Personal-Reset-Fold des Spiegels (Grok-Review #1): eine gestiegene
 * `personal_reset_revision` loescht dieselben lokalen Projektionen, die der
 * Server beim Reset entfernt. Private Meal Logs, die Migration Decision (der
 * Pull liefert den genullten Snapshot) und die Interval-Historie bleiben —
 * der Server beweist beides weiter. Idempotent: nur veraenderte Zeilen.
 */
export async function resetGamificationPersonalMirror(
  txn: SqlDatabase,
  accountId: string,
): Promise<void> {
  for (const entity of PERSONAL_RESET_MIRROR_ENTITIES) {
    const scopeColumn =
      entity === 'gamification_private_source_outcomes' ? 'scope_id' : 'owner_account_id';
    await txn.runAsync(`delete from ${entity} where ${scopeColumn} = ?`, [accountId]);
  }
}

/**
 * Membership-Scope-Purge (Design 16, Requirement 19.22): nach dem autoritativen
 * Membership-Abgleich werden die Gamification-Spiegel der entfernten Scopes
 * geloescht — Household-Views, Household-Cursor und wartende Gamification-
 * Outbox-Befehle dieser Scopes.
 *
 * Account-Scope-Zeilen (Contributions, Grants) bleiben lokal. Der Server
 * loescht sie beim Austritt oder Rauswurf nicht; die Owner-RLS liest sie
 * weiter. Ihr Cursor `account:<accountId>` wird hier nicht zurueckgesetzt,
 * deshalb holt der Pull geloeschte Zeilen nicht zurueck (Review R2).
 * `deletedHouseholdIds` nennt die Haushalte, deren Server-Loeschung die
 * Zeilen wirklich entfernt hat — nur dort folgt der Spiegel.
 * Die Participation-Zeile folgt nur `deletedHouseholdIds`. Ein reiner
 * Austritt behaelt sie. Intervalle werden hier nicht geloescht.
 *
 * Disable purgt die Household-Scopes und setzt deren Cursor zurueck
 * (`purgeDisabledHouseholdMirrors`). Dieser Membership-Purge laeuft dabei
 * nicht. Tombstones bleiben draussen.
 */
async function deleteHouseholdScopeMirrors(
  txn: SqlDatabase,
  householdIds: readonly string[],
  reason: 'membership' | 'participation',
): Promise<void> {
  if (householdIds.length === 0) return;
  const placeholders = householdIds.map(() => '?').join(', ');
  for (const entity of GAMIFICATION_HOUSEHOLD_SCOPED_ENTITIES) {
    // Die Einkaufsprognose benötigt die Zeitzone bis zum Austritt aus dem Haushalt.
    if (reason === 'participation' && entity === 'gamification_household_timezone_versions')
      continue;
    const meta = metaOf(entity);
    await txn.runAsync(`delete from ${meta.table} where household_id in (${placeholders})`, [
      ...householdIds,
    ]);
    for (const householdId of householdIds) {
      await txn.runAsync(`delete from sync_state where entity = ? and scope = ?`, [
        entity,
        `household:${householdId}`,
      ]);
    }
  }
}

/**
 * Disable-Purge ohne Tombstones. Ein Haushalt ist betroffen, wenn seine
 * Participation `disabled` ist und das Intervall mit der hoechsten
 * `start_revision` ein `ended_at` hat. Ein aelteres beendetes Intervall
 * loest nichts aus, sobald ein hoeheres offenes Intervall steht.
 *
 * Geloescht werden nur Household-Scope-Spiegel und die Cursor
 * `household:<id>`. Contributions, Grants, Participation, Intervalle und
 * die Outbox bleiben.
 */
export async function purgeDisabledHouseholdMirrors(
  db: SqlDatabase,
  signal?: AbortSignal,
): Promise<void> {
  throwIfSyncAborted(signal);
  const rows = await db.getAllAsync<{ household_id: string }>(
    `select distinct p.household_id as household_id
       from gamification_household_participation p
      where p.state = 'disabled'
        and exists (
          select 1
            from gamification_household_intervals any_interval
           where any_interval.household_id = p.household_id
        )
        and not exists (
          select 1
            from gamification_household_intervals open_latest
           where open_latest.household_id = p.household_id
             and open_latest.ended_at is null
             and open_latest.start_revision = (
               select max(older.start_revision)
                 from gamification_household_intervals older
                where older.household_id = p.household_id
             )
        )`,
  );
  const householdIds = rows.map((row) => row.household_id);
  if (householdIds.length === 0) return;

  throwIfSyncAborted(signal);
  await db.withExclusiveTransactionAsync(
    async (txn) => {
      await deleteHouseholdScopeMirrors(txn, householdIds, 'participation');
    },
    { signal },
  );
}

export async function purgeGamificationHouseholdScopes(
  db: SqlDatabase,
  removedHouseholdIds: readonly string[],
  signal?: AbortSignal,
  deletedHouseholdIds: readonly string[] = [],
): Promise<void> {
  if (removedHouseholdIds.length === 0) return;
  throwIfSyncAborted(signal);

  const deletedPlaceholders = deletedHouseholdIds.map(() => '?').join(', ');
  const stoppedOutboxIds: number[] = [];

  await db.withExclusiveTransactionAsync(
    async (txn) => {
      if (deletedHouseholdIds.length > 0) {
        // Erst die verlinkten Grants, dann die Contributions (gleiche
        // Retention wie die Server-Loeschung in 43).
        await txn.runAsync(
          `delete from gamification_xp_grants
            where contribution_id in (
              select id from gamification_personal_contributions
              where household_id in (${deletedPlaceholders})
            )`,
          [...deletedHouseholdIds],
        );
        await txn.runAsync(
          `delete from gamification_personal_contributions
            where household_id in (${deletedPlaceholders})`,
          [...deletedHouseholdIds],
        );
        await txn.runAsync(
          `delete from gamification_household_participation
            where household_id in (${deletedPlaceholders})`,
          [...deletedHouseholdIds],
        );
      }
      await deleteHouseholdScopeMirrors(txn, removedHouseholdIds, 'membership');

      const pending = await txn.getAllAsync<{ id: number; entity: string; payload: string }>(
        `select id, entity, payload from outbox
          where op in ('gamification_command', 'gamification_participation')`,
      );
      const lost = new Set(removedHouseholdIds);
      for (const row of pending) {
        if (!GAMIFICATION_ENTITY_SET.has(row.entity as Entity)) continue;
        const householdId = gamificationPayloadHouseholdId(row.payload);
        if (householdId !== null && lost.has(householdId)) stoppedOutboxIds.push(row.id);
      }
    },
    { signal },
  );

  // recordOutboxOutcome oeffnet seine eigene Transaktion — bewusst ausserhalb.
  if (stoppedOutboxIds.length > 0) {
    throwIfSyncAborted(signal);
    await recordOutboxOutcome(
      db,
      stoppedOutboxIds,
      {
        attempts: MAX_ATTEMPTS,
        lastError: 'membership_lost',
        kind: 'permanent',
        nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
      },
      { signal },
    );
  }
}
