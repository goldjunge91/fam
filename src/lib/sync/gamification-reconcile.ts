import { GAMIFICATION_ENTITIES, metaOf } from '@/lib/db/entities';
import { recordOutboxOutcome } from '@/lib/db/outbox';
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
    },
    { signal },
  );
}

function gamificationPayloadHouseholdId(payloadJson: string): string | null {
  try {
    const payload = JSON.parse(payloadJson) as {
      args?: { p_household_id?: unknown; p_command?: { householdId?: unknown } };
    };
    const householdId = payload.args?.p_household_id ?? payload.args?.p_command?.householdId;
    return typeof householdId === 'string' ? householdId : null;
  } catch {
    return null;
  }
}

/**
 * Membership-Scope-Purge (Design 16, Requirement 19.22): nach dem autoritativen
 * Membership-Abgleich werden die Gamification-Spiegel der entfernten Scopes
 * geloescht — Household-Views, Household-Cursor und wartende Gamification-
 * Outbox-Befehle dieser Scopes. Account-eigene Participation-Zeilen und
 * Contribution-Historie bleiben bewusst erhalten.
 */
export async function purgeGamificationHouseholdScopes(
  db: SqlDatabase,
  removedHouseholdIds: readonly string[],
  signal?: AbortSignal,
): Promise<void> {
  if (removedHouseholdIds.length === 0) return;
  throwIfSyncAborted(signal);

  const placeholders = removedHouseholdIds.map(() => '?').join(', ');
  const stoppedOutboxIds: number[] = [];

  await db.withExclusiveTransactionAsync(
    async (txn) => {
      for (const entity of GAMIFICATION_HOUSEHOLD_SCOPED_ENTITIES) {
        const meta = metaOf(entity);
        await txn.runAsync(`delete from ${meta.table} where household_id in (${placeholders})`, [
          ...removedHouseholdIds,
        ]);
        for (const householdId of removedHouseholdIds) {
          await txn.runAsync(`delete from sync_state where entity = ? and scope = ?`, [
            entity,
            `household:${householdId}`,
          ]);
        }
      }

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
