import { Image } from 'expo-image';
import { purgeAssistantThreadsForHouseholds } from '@/features/ai-assistant/data/assistant-storage';
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { SqlDatabase } from '@/lib/db/types';
import { reconcileGamificationProvisional } from '@/lib/sync/gamification-reconcile';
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
  if (accountId) {
    const membership = await pullHousehold({
      db: deps.db,
      supabase: deps.supabase,
      householdIds: [],
      entities: ['households'],
      accountId,
      clockCeilingMs: clockCeiling(deps.serverClock, nowMs),
      serverNowMs: deps.serverClock.serverNowMs,
      onHouseholdAccessLost: async (ids) => {
        await purgeAssistantThreadsForHouseholds(accountId, ids);
        // Expo Image speichert Haushaltsbilder standardmaessig auch auf dem Datentraeger.
        await Promise.allSettled([
          Promise.resolve().then(() => Image.clearDiskCache()),
          Promise.resolve().then(() => Image.clearMemoryCache()),
        ]);
        await deps.onHouseholdAccessLost?.(ids);
      },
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
    clockCeilingMs: clockCeiling(deps.serverClock, nowMs),
    serverNowMs: deps.serverClock.serverNowMs,
    ...(deps.signal ? { signal: deps.signal } : {}),
  });

  return { push, pull };
}
