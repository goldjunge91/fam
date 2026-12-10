import { markLegacyMigrationDecidedLocally } from '@/features/gamification/domain/legacy';
import type { EnqueueMutationInput } from '@/lib/db/outbox';
import { enqueueMutationsInExclusiveTransaction } from '@/lib/db/outbox';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import type { GamificationCommandPayload, GamificationRpcName } from '@/lib/sync/gamification-push';

/**
 * Atomare Outbox-Mutationen der Gamification (Requirement 19.2).
 * Jeder Enqueue schreibt fachliche lokale Zeilen und den Outbox-Eintrag in
 * derselben SQLite-Transaktion. Source-Domains haengen den Eintrag ueber
 * `gamificationCommandMutation` in ihre bestehende atomare Transaktion an.
 * expo-crypto wird wie ueberall im Sync-Pfad lazy geladen: der statische
 * Import-Graph bleibt frei von RN-Modulen (Integrationstests).
 */

function loadCrypto(): typeof import('expo-crypto') {
  try {
    return require('expo-crypto') as typeof import('expo-crypto');
  } catch (error) {
    throw new Error('expo-crypto fehlt im installierten Development Build.', { cause: error });
  }
}

export type GamificationCommandMutationInput = {
  readonly operationId: string;
  readonly rpc: GamificationRpcName;
  readonly args: Record<string, unknown>;
  /** Lokale Bestaetigungsaktion nach der Serverantwort (siehe gamification-push). */
  readonly confirm?: GamificationCommandPayload['confirm'];
  /** Outbox-Schluessel; Default: Command-Ledger mit der Operation ID. */
  readonly entity?: Entity;
  readonly entityId?: string;
  readonly now?: number;
};

/**
 * Baut den Outbox-Eintrag eines Gamification-Commands. Source- und Challenge-
 * Operationen werden niemals coalesced (Design 12.3): die Operation ID bleibt
 * als eigene Historie erhalten.
 */
export function gamificationCommandMutation(
  input: GamificationCommandMutationInput,
): EnqueueMutationInput {
  const payload: GamificationCommandPayload = {
    operationId: input.operationId,
    rpc: input.rpc,
    args: input.args,
    ...(input.confirm === undefined ? {} : { confirm: input.confirm }),
  };
  return {
    entity: input.entity ?? 'gamification_command_results',
    entityId: input.entityId ?? input.operationId,
    op: 'gamification_command',
    payload: payload as unknown as Record<string, unknown>,
    // Source-Evidence und lokale Zeilen schreibt die aufrufende Domain in
    // derselben Transaktion — der Command selbst besitzt keine Mirror-Zeile.
    applyLocally: async () => undefined,
    ...(input.now === undefined ? {} : { now: input.now }),
  };
}

/** Haengt einen Gamification-Command als eigenstaendige atomare Mutation an die Outbox. */
export async function enqueueGamificationCommand(
  db: SqlDatabase,
  input: GamificationCommandMutationInput,
): Promise<void> {
  const mutation = gamificationCommandMutation(input);
  await enqueueMutationsInExclusiveTransaction(db, async () => [mutation]);
}

export type EnqueueGamificationTimezoneInput = {
  readonly scopeType: 'account' | 'household';
  readonly scopeId: string;
  readonly timezoneName: string;
  readonly operationId: string;
};

function timezoneScopeIdOf(payload: string): string | null {
  const parsed: unknown = JSON.parse(payload);
  if (parsed === null || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  if (record.rpc !== 'set_gamification_timezone') return null;
  const args = record.args;
  if (args === null || typeof args !== 'object' || Array.isArray(args)) return null;
  const scopeId = (args as Record<string, unknown>).p_scope_id;
  return typeof scopeId === 'string' ? scopeId : null;
}

/**
 * Zeitzone vor dem Participation-Enable.
 * Leerer Name wirft, bevor etwas in die Outbox geht.
 * Eine lokale Versionszeile oder ein offener Command derselben Scope-Id:
 * kein zweiter Eintrag. Die Tabelle ist append-only, deshalb keine
 * provisorische Zeile.
 */
export async function enqueueGamificationTimezoneIfNeeded(
  db: SqlDatabase,
  input: EnqueueGamificationTimezoneInput,
): Promise<void> {
  if (input.timezoneName === '') {
    throw new Error('Keine Zeitzone verfügbar.');
  }

  const entity: Entity =
    input.scopeType === 'account'
      ? 'gamification_account_timezone_versions'
      : 'gamification_household_timezone_versions';

  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    const existing =
      input.scopeType === 'account'
        ? await txn.getFirstAsync<{ id: string }>(
            `select id from gamification_account_timezone_versions
              where owner_account_id = ?
              limit 1`,
            [input.scopeId],
          )
        : await txn.getFirstAsync<{ id: string }>(
            `select id from gamification_household_timezone_versions
              where household_id = ?
              limit 1`,
            [input.scopeId],
          );
    if (existing !== null) return [];

    const pending = await txn.getAllAsync<{ payload: string }>(
      `select payload from outbox where op = 'gamification_command'`,
    );
    if (pending.some((row) => timezoneScopeIdOf(row.payload) === input.scopeId)) return [];

    return [
      gamificationCommandMutation({
        operationId: input.operationId,
        rpc: 'set_gamification_timezone',
        args: {
          p_scope_type: input.scopeType,
          p_scope_id: input.scopeId,
          p_timezone_name: input.timezoneName,
        },
        entity,
        entityId: input.scopeId,
      }),
    ];
  });
}

// ------------------------------------------------------------ Participation

export type GamificationParticipationScope = 'personal' | { readonly householdId: string };

export type EnqueueGamificationParticipationInput = {
  readonly accountId: string;
  readonly scope: GamificationParticipationScope;
  readonly action: 'enable' | 'disable';
  readonly operationId: string;
  /** ISO-Zeitpunkt des lokalen Overlays; Default: jetzt. */
  readonly occurredAt?: string;
  readonly idFactory?: () => string;
};

type ParticipationRow = {
  readonly id: string;
  readonly participation_revision: number;
  readonly personal_reset_revision?: number;
  readonly sync_revision: number;
  readonly created_at: string;
};

function participationCommand(
  scope: GamificationParticipationScope,
  action: 'enable' | 'disable',
): Record<string, unknown> {
  if (scope === 'personal') return { kind: `personal_participation.${action}` };
  return { kind: `household_participation.${action}`, householdId: scope.householdId };
}

/**
 * Participation-Opt-in/-Opt-out als atomare Outbox-Mutation (Design 7.1).
 * Der Pending-Overlay stoppt neue lokale Sammlung sofort. Dieselbe
 * Transaktion schreibt den Zielzustand in den Spiegel: ohne bestaetigte
 * Zeile als Revision 0, mit bestaetigter Zeile bleibt die Revision stehen
 * und nur der Zustand wechselt (Review #7). Der Pull ersetzt das Overlay
 * anhand des fachlichen Schluessels (Revision-Apply, Design 13). Nur das
 * letzte ungesendete Overlay zaehlt.
 */
export async function enqueueGamificationParticipation(
  db: SqlDatabase,
  input: EnqueueGamificationParticipationInput,
): Promise<void> {
  const personal = input.scope === 'personal';
  const entity: Entity = personal
    ? 'gamification_personal_participation'
    : 'gamification_household_participation';
  const householdId = personal ? null : input.scope.householdId;
  const targetState = input.action === 'enable' ? 'enabled' : 'disabled';
  const command = participationCommand(input.scope, input.action);
  const occurredAt = input.occurredAt ?? new Date().toISOString();
  const idFactory = input.idFactory ?? (() => loadCrypto().randomUUID());

  await enqueueMutationsInExclusiveTransaction(db, async (txn) => {
    const existing = personal
      ? await txn.getFirstAsync<ParticipationRow>(
          `select id, participation_revision, personal_reset_revision, sync_revision, created_at
             from gamification_personal_participation where owner_account_id = ?`,
          [input.accountId],
        )
      : await txn.getFirstAsync<ParticipationRow>(
          `select id, participation_revision, sync_revision, created_at
             from gamification_household_participation
            where owner_account_id = ? and household_id = ?`,
          [input.accountId, householdId as string],
        );

    const rowId = existing?.id ?? idFactory();

    if (personal) {
      await txn.runAsync(
        `insert into gamification_personal_participation
           (id, owner_account_id, state, participation_revision, last_operation_id,
            effective_at, personal_reset_revision, sync_revision, created_at, updated_at)
         values (?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
         on conflict(id) do update set
           state = excluded.state,
           participation_revision = case
             when gamification_personal_participation.participation_revision >= 1
               then gamification_personal_participation.participation_revision
             else 0
           end,
           last_operation_id = case
             when gamification_personal_participation.participation_revision >= 1
               then gamification_personal_participation.last_operation_id
             else excluded.last_operation_id
           end,
           effective_at = case
             when gamification_personal_participation.participation_revision >= 1
               then gamification_personal_participation.effective_at
             else excluded.effective_at
           end,
           updated_at = excluded.updated_at`,
        [
          rowId,
          input.accountId,
          targetState,
          input.operationId,
          occurredAt,
          existing?.personal_reset_revision ?? 0,
          existing?.sync_revision ?? 1,
          existing?.created_at ?? occurredAt,
          occurredAt,
        ],
      );
    } else {
      await txn.runAsync(
        `insert into gamification_household_participation
           (id, owner_account_id, household_id, state, participation_revision,
            last_operation_id, effective_at, sync_revision, created_at, updated_at)
         values (?, ?, ?, ?, 0, ?, ?, ?, ?, ?)
         on conflict(id) do update set
           state = excluded.state,
           participation_revision = case
             when gamification_household_participation.participation_revision >= 1
               then gamification_household_participation.participation_revision
             else 0
           end,
           last_operation_id = case
             when gamification_household_participation.participation_revision >= 1
               then gamification_household_participation.last_operation_id
             else excluded.last_operation_id
           end,
           effective_at = case
             when gamification_household_participation.participation_revision >= 1
               then gamification_household_participation.effective_at
             else excluded.effective_at
           end,
           updated_at = excluded.updated_at`,
        [
          rowId,
          input.accountId,
          householdId as string,
          targetState,
          input.operationId,
          occurredAt,
          existing?.sync_revision ?? 1,
          existing?.created_at ?? occurredAt,
          occurredAt,
        ],
      );
    }

    const payload: GamificationCommandPayload = {
      operationId: input.operationId,
      rpc: 'apply_gamification_command',
      args: { p_operation_id: input.operationId, p_command: command },
    };
    return [
      {
        entity,
        entityId: rowId,
        op: 'gamification_participation' as const,
        payload: payload as unknown as Record<string, unknown>,
        applyLocally: async () => undefined,
      },
    ];
  });
}

/**
 * Migration Decision des Legacy Streaks (Task 16.1): genau eine Entscheidung
 * je Account. Die Bereinigung des lokalen Werts folgt erst nach
 * bestaetigter Synchronisation ueber den Confirm-Hook.
 */
export type EnqueueLegacyMigrationDecisionInput = {
  readonly operationId: string;
  readonly decision: 'import' | 'restart';
  readonly snapshot?: { readonly count: number; readonly best: number; readonly lastDate: string };
};

export async function enqueueLegacyMigrationDecision(
  db: SqlDatabase,
  input: EnqueueLegacyMigrationDecisionInput,
): Promise<void> {
  const command =
    input.decision === 'import'
      ? {
          kind: 'legacy.import',
          payload: {
            count: input.snapshot?.count ?? 0,
            best: input.snapshot?.best ?? 0,
            lastDate: input.snapshot?.lastDate ?? null,
          },
        }
      : { kind: 'legacy.restart' };

  await enqueueGamificationCommand(db, {
    operationId: input.operationId,
    rpc: 'apply_gamification_command',
    args: { p_operation_id: input.operationId, p_command: command },
    entity: 'gamification_legacy_migrations',
    entityId: input.operationId,
    confirm: { type: 'legacy_migration' },
  });
  // Grok-Review #6: die Versiegelung greift ab der Entscheidung — Lese- und
  // Schreibpfad des Legacy-Werts stoppen lokal (Task 16.1).
  markLegacyMigrationDecidedLocally();
}

/**
 * Liest die aktuell bekannte Timezone-Revision eines Households aus dem lokalen
 * Spiegel (Design 7.3: offline gilt die letzte lokale Version vorlaeufig).
 */
export async function loadLatestHouseholdTimezoneRevision(
  txn: SqlDatabase,
  householdId: string,
): Promise<number> {
  const row = await txn.getFirstAsync<{ timezone_revision: number }>(
    `select timezone_revision from gamification_household_timezone_versions
      where household_id = ?
      order by effective_at desc, timezone_revision desc
      limit 1`,
    [householdId],
  );
  return row?.timezone_revision ?? 1;
}

export async function loadHouseholdTimezoneVersionAt(
  txn: SqlDatabase,
  householdId: string,
  occurredAt: string,
): Promise<{ timezoneName: string; timezoneRevision: number } | null> {
  const row = await txn.getFirstAsync<{
    timezone_name: string;
    timezone_revision: number;
  }>(
    `select timezone_name, timezone_revision from gamification_household_timezone_versions
      where household_id = ? and effective_at <= ?
      order by effective_at desc, timezone_revision desc
      limit 1`,
    [householdId, occurredAt],
  );
  if (row === null) return null;
  return { timezoneName: row.timezone_name, timezoneRevision: row.timezone_revision };
}

/** Liest die aktuell bekannte Timezone-Revision des Accounts aus dem lokalen Spiegel. */
export async function loadLatestAccountTimezoneRevision(
  txn: SqlDatabase,
  accountId: string,
): Promise<number> {
  const row = await txn.getFirstAsync<{ timezone_revision: number }>(
    `select timezone_revision from gamification_account_timezone_versions
      where owner_account_id = ?
      order by effective_at desc, timezone_revision desc
      limit 1`,
    [accountId],
  );
  return row?.timezone_revision ?? 1;
}
