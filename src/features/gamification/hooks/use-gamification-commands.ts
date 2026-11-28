import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';

import {
  isLegacyMigrationDecidedLocally,
  readLegacyStreakSnapshot,
} from '@/features/gamification/domain/legacy';
import {
  gamificationHouseholdParticipationQueryKey,
  gamificationParticipationQueryKey,
} from '@/features/gamification/domain/query-keys';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { getDatabase } from '@/lib/db/local-client';
import {
  enqueueGamificationCommand,
  enqueueGamificationParticipation,
  enqueueLegacyMigrationDecision,
} from '@/lib/sync/gamification-outbox';

/**
 * Sichtbare Gamification-Aktionen und ihre Gegenwege (Task 18.2).
 * Jede Aktion laeuft als autorisierter Command ueber die Outbox —
 * niemals als direkter Write in Projektionen oder Source-Tabellen.
 */

type ParticipationTarget =
  | { readonly scope: 'personal' }
  | { readonly scope: 'household'; readonly householdId: string };

async function ensureAccountTimezone(accountId: string): Promise<void> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    `select id from gamification_account_timezone_versions where owner_account_id = ? limit 1`,
    [accountId],
  );
  if (existing !== null) return;

  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!deviceTimezone) {
    throw new Error('Keine Zeitzone verfügbar.');
  }
  const { error } = await getSupabase().rpc('set_gamification_timezone', {
    p_scope_type: 'account',
    p_scope_id: accountId,
    p_timezone_name: deviceTimezone,
  });
  if (error) throw new Error(error.message);
}

async function ensureHouseholdTimezone(householdId: string): Promise<void> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{ id: string }>(
    `select id from gamification_household_timezone_versions where household_id = ? limit 1`,
    [householdId],
  );
  if (existing !== null) return;

  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (!deviceTimezone) {
    throw new Error('Keine Zeitzone verfügbar.');
  }
  const { error } = await getSupabase().rpc('set_gamification_timezone', {
    p_scope_type: 'household',
    p_scope_id: householdId,
    p_timezone_name: deviceTimezone,
  });
  if (error) throw new Error(error.message);
}

export function useGamificationParticipationCommands(accountId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidate = (householdId?: string) => {
    if (!accountId) return;
    queryClient.invalidateQueries({ queryKey: gamificationParticipationQueryKey(accountId) });
    if (householdId !== undefined) {
      queryClient.invalidateQueries({
        queryKey: gamificationHouseholdParticipationQueryKey(accountId, householdId),
      });
    }
    queryClient.invalidateQueries({ queryKey: ['sync-status'] });
  };

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: {
      readonly action: 'enable' | 'disable';
      readonly target: ParticipationTarget;
    }) => {
      if (!accountId) throw new Error('Kein aktiver Account.');
      const db = await getDatabase();
      if (input.action === 'enable') {
        if (input.target.scope === 'personal') {
          await ensureAccountTimezone(accountId);
        } else {
          await ensureHouseholdTimezone(input.target.householdId);
        }
      }
      await enqueueGamificationParticipation(db, {
        accountId,
        scope:
          input.target.scope === 'personal'
            ? 'personal'
            : { householdId: input.target.householdId },
        action: input.action,
        operationId: Crypto.randomUUID(),
      });
      if (input.action === 'enable' && input.target.scope === 'personal') {
        await enqueueLegacyMigrationDecisionOnce(db);
      }
    },
    onSettled: (_data, _error, input) => {
      invalidate(input?.target.scope === 'household' ? input.target.householdId : undefined);
    },
  });
}

/** Eine Legacy-Entscheidung je Account, ausgeloest beim persoenlichen Opt-in. */
async function enqueueLegacyMigrationDecisionOnce(db: Awaited<ReturnType<typeof getDatabase>>) {
  const existing = await db.getFirstAsync<{ id: string }>(
    `select id from outbox
      where op = 'gamification_command' and entity = 'gamification_legacy_migrations'
      limit 1`,
  );
  const decided = await db.getFirstAsync<{ id: string }>(
    `select id from gamification_legacy_migrations limit 1`,
  );
  if (existing !== null || decided !== null || isLegacyMigrationDecidedLocally()) return;
  const snapshot = readLegacyStreakSnapshot();
  await enqueueLegacyMigrationDecision(db, {
    operationId: Crypto.randomUUID(),
    decision: snapshot === null ? 'restart' : 'import',
    ...(snapshot === null ? {} : { snapshot }),
  });
}

export type GamificationChallengeCommandInput = {
  readonly kind:
    | 'private_challenge.start'
    | 'private_challenge.leave'
    | 'private_challenge.reset'
    | 'household_challenge.activate'
    | 'household_challenge.cancel'
    | 'household_challenge.reset';
  readonly instanceId: string;
  readonly householdId?: string;
};

export function useGamificationChallengeCommands(accountId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async (input: GamificationChallengeCommandInput) => {
      if (!accountId) throw new Error('Kein aktiver Account.');
      const operationId = Crypto.randomUUID();
      const db = await getDatabase();
      await enqueueGamificationCommand(db, {
        operationId,
        rpc: 'apply_gamification_command',
        args: {
          p_operation_id: operationId,
          p_command: { kind: input.kind, instanceId: input.instanceId },
        },
        entity:
          input.kind.startsWith('private_challenge') === true
            ? 'gamification_private_challenge_instances'
            : 'gamification_household_challenge_instances',
        entityId: input.instanceId,
      });
    },
    onSettled: (_data, _error, input) => {
      if (!accountId) return;
      if (input?.kind.startsWith('private_challenge') === true) {
        queryClient.invalidateQueries({
          queryKey: ['gamification', 'private-challenges', accountId],
        });
      }
      if (input?.householdId !== undefined) {
        queryClient.invalidateQueries({
          queryKey: ['gamification', 'household-challenges', input.householdId],
        });
      }
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}

export function useGamificationPersonalReset(accountId: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      if (!accountId) throw new Error('Kein aktiver Account.');
      const operationId = Crypto.randomUUID();
      const db = await getDatabase();
      await enqueueGamificationCommand(db, {
        operationId,
        rpc: 'apply_gamification_command',
        args: {
          p_operation_id: operationId,
          p_command: { kind: 'personal_progress.reset' },
        },
        entity: 'gamification_personal_participation',
        entityId: operationId,
      });
    },
    onSettled: () => {
      if (!accountId) return;
      queryClient.invalidateQueries({ queryKey: gamificationParticipationQueryKey(accountId) });
      queryClient.invalidateQueries({ queryKey: ['gamification', 'personal', accountId] });
      queryClient.invalidateQueries({ queryKey: ['sync-status'] });
    },
  });
}
