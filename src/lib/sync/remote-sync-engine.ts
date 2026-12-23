import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { SqlDatabase } from '@/lib/db/types';
import { reconcileGamificationProvisional } from '@/lib/sync/gamification-reconcile';
import { purgeLostHouseholdCaches } from '@/lib/sync/household-access-cleanup';
import { type PullOutcome, pullHousehold } from '@/lib/sync/pull';
import { type PushResult, pushOutbox } from '@/lib/sync/push';
import { clockCeiling, type ServerClock } from '@/lib/sync/server-clock';

export type SyncRunResult = {
  push: PushResult;
  pull: PullOutcome[];
};

export async function syncHousehold(deps: {
  db: SqlDatabase;
  supabase: TypedSupabaseClient;
  serverClock: ServerClock;
  householdIds: readonly string[];
  accountId?: string;
  onHouseholdAccessLost?: (householdIds: readonly string[]) => Promise<void>;
  now?(): number;
  signal?: AbortSignal;
}): Promise<SyncRunResult> {
  const nowMs = deps.now ? deps.now() : Date.now();
  let householdIds = deps.householdIds;

  const accountId = deps.accountId;
  const onHouseholdAccessLost = accountId
    ? async (ids: readonly string[]) => {
        await purgeLostHouseholdCaches(accountId, ids);
        await deps.onHouseholdAccessLost?.(ids);
      }
    : deps.onHouseholdAccessLost;
  if (accountId) {
    const membership = await pullHousehold({
      db: deps.db,
      supabase: deps.supabase,
      householdIds: [],
      entities: ['households'],
      accountId,
      clockCeilingMs: clockCeiling(deps.serverClock, nowMs),
      serverNowMs: deps.serverClock.serverNowMs,
      onHouseholdAccessLost,
      ...(deps.signal ? { signal: deps.signal } : {}),
    });
    if (!membership.some((outcome) => outcome.error)) {
      const current = await deps.db.getAllAsync<{ id: string }>('select id from households');
      const allowed = new Set(current.map((row) => row.id));
      householdIds = deps.householdIds.filter((id) => allowed.has(id));
    }
  }

  const push = await pushOutbox({
    db: deps.db,
    supabase: deps.supabase,
    now: () => nowMs,
    ...(deps.signal ? { signal: deps.signal } : {}),
  });

  // Clientseitiger Reconciliation-Fold (Design 15): nach dem Push, vor dem
  // Pull — abgelehnte Provisional-Zustaende werden entfernt, bevor der
  // autoritative Stand eintrifft. Idempotent bei jedem Lauf.
  await reconcileGamificationProvisional(deps.db, deps.signal);

  const pull = await pullHousehold({
    db: deps.db,
    supabase: deps.supabase,
    householdIds,
    accountId,
    onHouseholdAccessLost,
    clockCeilingMs: clockCeiling(deps.serverClock, nowMs),
    serverNowMs: deps.serverClock.serverNowMs,
    ...(deps.signal ? { signal: deps.signal } : {}),
  });

  return { push, pull };
}
