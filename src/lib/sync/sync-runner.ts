import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';

import {
  correlationSeriesRootQueryKey,
  medicationLogsRootQueryKey,
  symptomLogsRootQueryKey,
} from '@/features/glp1/domain/query-keys';
import { getSupabase, serverClock } from '@/lib/backend/supabase/remote-client';
import { GAMIFICATION_ENTITIES, type GamificationEntity, metaOf } from '@/lib/db/entities';
import { getDatabase } from '@/lib/db/local-client';
import { onOutboxChanged } from '@/lib/db/outbox';
import {
  resolveConfirmedShoppingRunConflicts,
  retryFailedOutboxEntries,
} from '@/lib/db/outbox-retry';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import { startPerformanceSpan } from '@/lib/observability/performance';
import { activeAccountId } from '@/lib/sync/active-account';
import { isSyncAbortError } from '@/lib/sync/cancellation';
import { gamificationInvalidationQueryKeys } from '@/lib/sync/gamification-query-invalidation';
import { removeLostHouseholdQueries } from '@/lib/sync/household-access-cleanup';
import { startNetworkReconnectTrigger } from '@/lib/sync/network-trigger';
import { type RealtimeSubscribeState, subscribeHouseholdRealtime } from '@/lib/sync/realtime';
import { type SyncRunResult, syncHousehold } from '@/lib/sync/remote-sync-engine';
import { beginAccountSyncRun, registerAccountSyncStopper } from '@/lib/sync/remote-sync-gate';
import { addDiagnosticStep, reportError, trackEvent } from '@/lib/telemetry';
import { debugWarn } from '../observability/debug-log';

export { serverClock };

type ActiveSync = {
  scopeKey: string;
  pending: boolean;
  promise: Promise<SyncRunResult | null>;
};

let activeSync: ActiveSync | null = null;
let foregroundSyncSuspended = false;
let foregroundSyncAbortController = new AbortController();

/** Verhindert neue Foreground-Läufe und verwirft einen vorgemerkten Folgelauf. */
export function suspendForegroundSync(): void {
  foregroundSyncSuspended = true;
  foregroundSyncAbortController.abort();
  if (activeSync) activeSync.pending = false;
}

/** Gibt Foreground-Syncs nach der vollständig aktiven App-Transition wieder frei. */
export function resumeForegroundSync(): void {
  if (!foregroundSyncSuspended) return;
  foregroundSyncSuspended = false;
  foregroundSyncAbortController = new AbortController();
  if (activeSync) activeSync.pending = true;
}

let lastSyncResultSummary: {
  timestamp: number;
  pushedCount: number;
  pulledCount: number;
  hasErrors: boolean;
  lastError?: string;
} | null = null;

export function getLastSyncInfo() {
  return lastSyncResultSummary;
}

export function syncRunHasErrors(result: SyncRunResult | null): boolean {
  if (result === null) return true;
  return (
    result.push.outcomes.some((outcome) => 'error' in outcome && Boolean(outcome.error)) ||
    result.pull.some((outcome) => Boolean(outcome.error))
  );
}

let lastRealtimeStatus: RealtimeSubscribeState | null = null;

export function getLastRealtimeStatus() {
  return lastRealtimeStatus;
}

let realtimeStatusChangeCount = 0;
let realtimeReconnectCount = 0;

export function getRealtimeDiagnostics() {
  return { statusChangeCount: realtimeStatusChangeCount, reconnectCount: realtimeReconnectCount };
}

export type RealtimeLatencySample = {
  timestamp: number;
  entity: Entity;
  op: 'insert' | 'update' | 'delete';
  latencyMs: number | null;
};

const MAX_LATENCY_SAMPLES = 20;
const realtimeLatencySamples: RealtimeLatencySample[] = [];

export function getRealtimeLatencySamples(): readonly RealtimeLatencySample[] {
  return realtimeLatencySamples;
}

let realtimeLatencySampleVersion = 0;

export function getRealtimeLatencySampleVersion() {
  return realtimeLatencySampleVersion;
}

function recordRealtimeLatency(
  entity: Entity,
  op: 'insert' | 'update' | 'delete',
  latencyMs: number | null,
) {
  realtimeLatencySamples.push({ timestamp: Date.now(), entity, op, latencyMs });
  if (realtimeLatencySamples.length > MAX_LATENCY_SAMPLES) {
    realtimeLatencySamples.shift();
  }
  realtimeLatencySampleVersion += 1;
}

const GAMIFICATION_ENTITY_SET: ReadonlySet<Entity> = new Set(GAMIFICATION_ENTITIES);

function isGamificationEntity(entity: Entity): entity is GamificationEntity {
  return GAMIFICATION_ENTITY_SET.has(entity);
}

/**
 * Gamification-Invalidierung (Design 11.3): Push-Antwort, Pull-Seitencommit
 * und Realtime-Hinweis nutzen dieselbe Mapping-Funktion. Account-Entities
 * invalidieren nur Account-Praefixe, Household-Entities nur Household-Praefixe.
 */
function invalidateGamificationQueries(
  queryClient: QueryClient,
  entity: GamificationEntity,
  householdId: string,
) {
  const accountId = activeAccountId();
  if (accountId === null) return;
  const scope = metaOf(entity).scope === 'household' ? { accountId, householdId } : { accountId };
  for (const queryKey of gamificationInvalidationQueryKeys(entity, scope)) {
    queryClient.invalidateQueries({ queryKey });
  }
}

function invalidateEntityQueries(queryClient: QueryClient, entity: Entity, householdId: string) {
  if (
    entity === 'restock_feedback' ||
    entity === 'gamification_household_timezone_versions' ||
    entity === 'transactions' ||
    entity === 'shopping_list_items' ||
    entity === 'fridge_items' ||
    entity === 'products'
  ) {
    queryClient.invalidateQueries({ queryKey: ['shopping_history', householdId] });
  }
  if (isGamificationEntity(entity)) {
    invalidateGamificationQueries(queryClient, entity, householdId);
    return;
  }
  if (entity === 'medication_logs') {
    queryClient.invalidateQueries({ queryKey: medicationLogsRootQueryKey });
    queryClient.invalidateQueries({ queryKey: correlationSeriesRootQueryKey });
    return;
  }
  if (entity === 'symptom_logs') {
    queryClient.invalidateQueries({ queryKey: symptomLogsRootQueryKey });
    return;
  }

  queryClient.invalidateQueries({ queryKey: [entity, householdId] });
  if (entity === 'fridge_items') {
    queryClient.invalidateQueries({ queryKey: ['fridge_items_grouped', householdId] });
  }

  if (entity === 'meal_plans') {
    queryClient.invalidateQueries({ queryKey: ['meal-plan', householdId] });
  }

  if (entity === 'meal_plan_entries') {
    queryClient.invalidateQueries({ queryKey: ['meal-plan-entries'] });
    queryClient.invalidateQueries({ queryKey: ['meal-plan-entries-range', householdId] });
    queryClient.invalidateQueries({ queryKey: ['meal-plan-shopping-needs'] });
  }

  if (
    entity === 'recipes' ||
    entity === 'recipe_components' ||
    entity === 'recipe_component_items' ||
    entity === 'recipe_steps' ||
    entity === 'recipe_step_images' ||
    entity === 'recipe_step_ingredients'
  ) {
    queryClient.invalidateQueries({ queryKey: ['recipes', householdId] });
    queryClient.invalidateQueries({ queryKey: ['recipe-detail'] });
    queryClient.invalidateQueries({ queryKey: ['meal-plan-entries'] });
    queryClient.invalidateQueries({ queryKey: ['meal-plan-entries-range', householdId] });
    queryClient.invalidateQueries({ queryKey: ['meal-plan-shopping-needs'] });
    queryClient.invalidateQueries({ queryKey: ['recipe-shopping-needs'] });
  }

  if (entity === 'products' || entity === 'fridge_items' || entity === 'shopping_list_items') {
    queryClient.invalidateQueries({ queryKey: ['meal-plan-shopping-needs'] });
    queryClient.invalidateQueries({ queryKey: ['recipe-shopping-needs'] });
  }
}

function getSyncScopeKey(householdIds: string[]) {
  return [...new Set(householdIds)].sort().join('\u0000');
}

export async function triggerHouseholdSync(
  householdIds: string[],
  retryFailed = false,
  queryClient?: QueryClient,
): Promise<SyncRunResult | null> {
  if (foregroundSyncSuspended || !householdIds || householdIds.length === 0) return null;

  const scopeKey = getSyncScopeKey(householdIds);
  if (activeSync) {
    if (activeSync.scopeKey !== scopeKey) return null;
    return activeSync.promise;
  }

  const nextActiveSync: ActiveSync = {
    scopeKey,
    pending: false,
    promise: Promise.resolve(null),
  };
  const promise = (async () => {
    let result: SyncRunResult | null = null;
    do {
      nextActiveSync.pending = false;
      result = await performHouseholdSync(householdIds, retryFailed, queryClient);
    } while (nextActiveSync.pending && !foregroundSyncSuspended);
    return result;
  })();
  nextActiveSync.promise = promise;
  activeSync = nextActiveSync;

  try {
    return await promise;
  } finally {
    if (activeSync === nextActiveSync) activeSync = null;
  }
}

export function triggerHouseholdSyncAfterOutboxMutation(
  householdIds: string[],
  queryClient?: QueryClient,
) {
  if (foregroundSyncSuspended) return Promise.resolve(null);
  const scopeKey = getSyncScopeKey(householdIds);
  if (activeSync?.scopeKey === scopeKey) activeSync.pending = true;
  return triggerHouseholdSync(householdIds, false, queryClient);
}

async function performHouseholdSync(
  householdIds: string[],
  retryFailed = false,
  queryClient?: QueryClient,
): Promise<SyncRunResult | null> {
  const finishAccountSyncRun = beginAccountSyncRun();
  if (!finishAccountSyncRun || foregroundSyncSuspended) {
    finishAccountSyncRun?.();
    return null;
  }
  const signal = foregroundSyncAbortController.signal;
  const finishPerformance = startPerformanceSpan('sync.run', {
    household_count: householdIds.length,
    retry_failed: retryFailed,
  });
  addDiagnosticStep('sync.run.started', { operation: 'sync.run' });
  try {
    const db = await getDatabase({ kind: 'foreground', signal });
    if (foregroundSyncSuspended || signal.aborted) {
      finishPerformance('completed', { cancelled: true });
      return null;
    }
    const resolvedShoppingConflicts = await resolveConfirmedShoppingRunConflicts(db, signal);
    if (signal.aborted) {
      finishPerformance('completed', { cancelled: true });
      return null;
    }
    if (resolvedShoppingConflicts > 0 && queryClient) {
      for (const householdId of householdIds) {
        invalidateEntityQueries(queryClient, 'shopping_history', householdId);
      }
    }
    if (retryFailed) {
      await retryFailedOutboxEntries(db, undefined, signal);
      if (signal.aborted) {
        finishPerformance('completed', { cancelled: true });
        return null;
      }
    }
    if (foregroundSyncSuspended || signal.aborted) {
      finishPerformance('completed', { cancelled: true });
      return null;
    }
    const supabase = getSupabase();
    const result = await syncHousehold({
      db,
      supabase,
      serverClock,
      householdIds,
      accountId: activeAccountId() ?? undefined,
      onHouseholdAccessLost: async (ids) => {
        if (queryClient) removeLostHouseholdQueries(queryClient, ids);
      },
      signal,
    });

    const pushedCount = result.push.outcomes.filter((o) => o.kind === 'pushed').length;
    const syncedOutboxCount = result.push.outcomes.reduce(
      (count, outcome) => count + (outcome.kind === 'pushed' ? outcome.sourceIds.length : 0),
      0,
    );
    const pulledCount = result.pull.reduce((acc, p) => acc + (p.rowsWritten || 0), 0);
    const firstErr = result.push.outcomes.find((o) => 'error' in o && o.error);
    const firstPullErr = result.pull.find((outcome) => outcome.error);

    // Nur 'failed-permanent' meldet sich hier — die Outbox-Zeile bekommt
    // `nextAttemptAtMs = MAX_SAFE_INTEGER` und taucht deshalb in keinem
    // weiteren Lauf erneut in `outcomes` auf (siehe push.ts), also kein Risiko
    // wiederholter Meldungen fuer denselben Fehler bei jedem 20s-Poll.
    // 'failed-transient' (Netzwerk-Hickser, automatischer Retry) ist bewusst
    // ausgenommen, sonst wuerde das Sentry-Kontingent bei laengerer
    // Offline-Phase durchlaufen.
    for (const outcome of result.push.outcomes) {
      if (outcome.kind !== 'failed-permanent') continue;
      reportError(new Error(outcome.error), {
        operation: 'sync.push',
        entity: outcome.entity ?? 'unknown',
        error_code: 'sync_push_permanent',
        outbox_count: outcome.sourceIds.length,
      });
    }

    const hasErrors = Boolean(firstErr || firstPullErr);
    const lastError = firstErr && 'error' in firstErr ? firstErr.error : firstPullErr?.error;

    if (firstErr && 'error' in firstErr) {
      debugWarn('[SyncRunner] sync.run.failed details', {
        source: 'push',
        kind: firstErr.kind,
        entity: firstErr.entity,
        error: firstErr.error,
      });
    } else if (firstPullErr) {
      debugWarn('[SyncRunner] sync.run.failed details', {
        source: 'pull',
        entity: firstPullErr.entity,
        ...(firstPullErr.errorCode ? { error_code: firstPullErr.errorCode } : {}),
        error: firstPullErr.error,
      });
    }

    lastSyncResultSummary = {
      timestamp: Date.now(),
      pushedCount,
      pulledCount,
      hasErrors,
      lastError,
    };

    trackEvent(hasErrors ? 'sync.run.failed' : 'sync.run.completed', {
      operation: 'sync.run',
      outcome: hasErrors ? 'failed' : 'completed',
      pushed_count: pushedCount,
      pulled_count: pulledCount,
      ...(lastError ? { error_message: lastError } : {}),
    });
    finishPerformance(hasErrors ? 'failed' : 'completed', {
      error_count: Number(hasErrors),
      pulled_count: pulledCount,
      pushed_count: pushedCount,
    });
    if (syncedOutboxCount > 0) {
      addDiagnosticStep('outbox.mutation.synced', {
        operation: 'outbox.sync',
        outcome: 'completed',
        outbox_count: syncedOutboxCount,
      });
    }

    if (queryClient) {
      const changedEntities = new Set<Entity>();
      for (const outcome of result.push.outcomes) {
        if (outcome.kind === 'pushed' && outcome.entity) changedEntities.add(outcome.entity);
      }
      for (const pull of result.pull) {
        if (pull.rowsWritten > 0) changedEntities.add(pull.entity);
      }
      for (const householdId of householdIds) {
        for (const entity of changedEntities) {
          invalidateEntityQueries(queryClient, entity, householdId);
        }
      }
    }

    notifyGamificationChannelReconcile();
    return result;
  } catch (err) {
    if (signal.aborted || isSyncAbortError(err)) {
      finishPerformance('completed', { cancelled: true });
      return null;
    }
    finishPerformance('failed');
    reportError(err, { operation: 'sync.run', error_code: 'sync_run_failed' });
    debugWarn('[SyncRunner] Sync fehlgeschlagen:', err);
    return null;
  } finally {
    finishAccountSyncRun();
  }
}

const gamificationChannelReconciles = new Set<() => void>();

/** Registriert den Channel-Abgleich nach einem normalen Sync (Review #10). */
export function registerGamificationChannelReconcile(reconcile: () => void): () => void {
  gamificationChannelReconciles.add(reconcile);
  return () => {
    gamificationChannelReconciles.delete(reconcile);
  };
}

function notifyGamificationChannelReconcile(): void {
  for (const reconcile of gamificationChannelReconciles) reconcile();
}

let activeSyncEngineIntervals = 0;

export function getActiveSyncEngineIntervalCount() {
  return activeSyncEngineIntervals;
}

const OUTBOX_DEBOUNCE_MS = 800;

const OUTBOX_MAX_WAIT_MS = 4_000;

export function useSyncEngine(
  householdId: string | undefined,
  onSyncCompleted?: () => Promise<void>,
) {
  const householdIdRef = useRef(householdId);
  householdIdRef.current = householdId;
  const queryClient = useQueryClient();
  const syncAndNotify = useCallback(
    async (id: string) => {
      const result = await triggerHouseholdSync([id], false, queryClient);
      if (result && !syncRunHasErrors(result)) await onSyncCompleted?.();
    },
    [onSyncCompleted, queryClient],
  );

  useEffect(() => {
    if (!householdId) return;

    // 1. Initialer Sync beim App-Start / Haushalt-Laden
    if (AppState.currentState === 'active') {
      void syncAndNotify(householdId).catch(() => undefined);
    }

    // 2. Periodischer Timer (alle 20 Sekunden) — Fallback, falls Punkt 4
    //    aus irgendeinem Grund nicht feuert (z.B. verpasste Events).
    activeSyncEngineIntervals += 1;
    const interval = setInterval(() => {
      if (householdIdRef.current && AppState.currentState === 'active') {
        void syncAndNotify(householdIdRef.current).catch(() => undefined);
      }
    }, 20000);

    // 3. Sync bei AppState -> 'active'
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && householdIdRef.current) {
        void syncAndNotify(householdIdRef.current).catch(() => undefined);
      }
    });

    // 4. Sync bei lokaler Aenderung — sonst wartet ein frisch enqueueter
    // Outbox-Eintrag im schlimmsten Fall auf den naechsten 20s-Poll-Tick, was
    // sich als traege Synchronisierung zeigt, obwohl der lokale
    // Schreibvorgang laengst durch ist. Leading-Edge + gedeckeltes
    // Trailing-Debounce, nicht reines Trailing-Debounce: eine einzelne
    // Aenderung (der Normalfall, und exakt das von #70 AC1 verlangte
    // "unter einer Sekunde") loest sofort einen Push aus, statt ihn immer um
    // `OUTBOX_DEBOUNCE_MS` zu verzoegern. Erst ab dem ZWEITEN Schreibvorgang
    // im selben Schwung (z.B. Einkauf mit 30-100 Zeilen abschliessen) wird
    // gebuendelt: ein Trailing-Sync nach Ruhephase statt einem Sync pro Zeile.
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let burstStartedAt: number | null = null;
    let writesInBurst = 0;
    let outboxEffectCancelled = false;

    const flushDebouncedSync = () => {
      debounceTimer = null;
      burstStartedAt = null;
      writesInBurst = 0;
      if (householdIdRef.current) {
        void syncAndNotify(householdIdRef.current).catch(() => undefined);
      }
    };

    const unsubscribeOutbox = onOutboxChanged(() => {
      const now = Date.now();
      writesInBurst += 1;

      if (writesInBurst === 1) {
        burstStartedAt = now;
        if (householdIdRef.current) {
          // Fire-and-forget: `triggerHouseholdSync` gibt `null` zurueck, wenn
          // Wenn bereits ein Lauf aktiv ist, markiert triggerHouseholdSync
          // denselben Scope als pending und der aktive Lauf führt danach
          // garantiert einen abschließenden Folge-Lauf aus.
          triggerHouseholdSyncAfterOutboxMutation([householdIdRef.current], queryClient).then(
            (result) => {
              if (result && !syncRunHasErrors(result))
                void onSyncCompleted?.().catch(() => undefined);
              if (
                result === null &&
                !outboxEffectCancelled &&
                writesInBurst === 1 &&
                !debounceTimer &&
                householdIdRef.current
              ) {
                debounceTimer = setTimeout(flushDebouncedSync, OUTBOX_DEBOUNCE_MS);
              }
            },
          );
        }
        return;
      }

      if (debounceTimer) clearTimeout(debounceTimer);

      if (now - (burstStartedAt as number) >= OUTBOX_MAX_WAIT_MS) {
        flushDebouncedSync();
        return;
      }
      debounceTimer = setTimeout(flushDebouncedSync, OUTBOX_DEBOUNCE_MS);
    });

    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      activeSyncEngineIntervals -= 1;
      outboxEffectCancelled = true;
      clearInterval(interval);
      subscription.remove();
      if (debounceTimer) clearTimeout(debounceTimer);
      unsubscribeOutbox();
    };
    const unregisterAccountStopper = registerAccountSyncStopper(stop);

    return () => {
      unregisterAccountStopper();
      stop();
    };
  }, [householdId, queryClient, syncAndNotify, onSyncCompleted]);
}

/**
 * Bewertet, ob der Gamification-Channel aktiv sein soll (Grok-Review #10):
 * enabled Participation mit bestaetigter Revision im lokalen Spiegel — die
 * Server-RLS sperrt die Gamification-Tabellen sonst und blockiert den Channel.
 */
export async function resolveGamificationChannelDesired(
  db: SqlDatabase,
  accountId: string | null,
  householdId: string,
): Promise<boolean> {
  if (accountId === null) return false;
  const participation = await db.getFirstAsync<{
    state: string;
    participation_revision: number;
  }>(
    `select state, participation_revision
       from gamification_household_participation
      where owner_account_id = ? and household_id = ?`,
    [accountId, householdId],
  );
  return participation?.state === 'enabled' && participation.participation_revision >= 1;
}

export function useRealtimeSync(householdId: string | undefined) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!householdId) return;

    const onReconnect = async () => {
      realtimeReconnectCount += 1;
      await triggerHouseholdSync([householdId], false, queryClient);
    };

    let disposed = false;
    let isBackgrounded = AppState.currentState === 'background';
    let unsubscribeRealtime: (() => Promise<void>) | null = null;
    let channelGamificationEnabled = false;
    let transition = Promise.resolve();

    const reconcileRealtime = (catchUp = false) => {
      transition = transition
        .then(async () => {
          if (disposed) return;

          if (isBackgrounded) {
            const unsubscribe = unsubscribeRealtime;
            unsubscribeRealtime = null;
            lastRealtimeStatus = null;
            await unsubscribe?.();
            return;
          }

          // Participation-Wechsel erzwingt einen Channel-Neuaufbau: der Stand
          // der ersten Einrichtung gilt nicht dauerhaft (Grok-Review #10).
          if (unsubscribeRealtime) {
            const db = await getDatabase();
            const desiredGamification = await resolveGamificationChannelDesired(
              db,
              activeAccountId(),
              householdId,
            );
            if (desiredGamification !== channelGamificationEnabled) {
              const unsubscribe = unsubscribeRealtime;
              unsubscribeRealtime = null;
              lastRealtimeStatus = null;
              await unsubscribe();
            }
          }

          if (!unsubscribeRealtime) {
            const finishAccountSyncSetup = beginAccountSyncRun();
            if (!finishAccountSyncSetup) return;

            try {
              const db = await getDatabase();
              if (disposed || isBackgrounded) return;

              // Gamification-Realtime-Hinweise nur bei aktiver lokaler
              // Participation abonnieren (Req. 13.10/19.27): die Server-RLS
              // sperrt die Tabellen sonst — und ein unlesbarer Abo-Tisch
              // wuerde den ganzen Channel blockieren.
              const gamificationHouseholdIds: string[] = [];
              const accountId = activeAccountId();
              if (await resolveGamificationChannelDesired(db, accountId, householdId)) {
                gamificationHouseholdIds.push(householdId);
              }

              const supabase = getSupabase();
              const unsubscribe = subscribeHouseholdRealtime({
                db,
                supabase,
                householdIds: [householdId],
                gamificationHouseholdIds,
                serverClock,
                onReconnectResyncNeeded: onReconnect,
                onRowApplied: (event) => {
                  recordRealtimeLatency(event.entity, event.op, event.latencyMs);
                  invalidateEntityQueries(queryClient, event.entity, householdId);
                },
                onStatusChange: (_householdId, status) => {
                  lastRealtimeStatus = status;
                  realtimeStatusChangeCount += 1;
                  if (
                    status === 'SUBSCRIBED' ||
                    status === 'CHANNEL_ERROR' ||
                    status === 'TIMED_OUT'
                  ) {
                    addDiagnosticStep(`realtime.${status.toLowerCase()}`, {
                      operation: 'realtime.subscription',
                      outcome: status === 'SUBSCRIBED' ? 'completed' : 'failed',
                    });
                  }
                },
              });

              if (disposed || isBackgrounded) await unsubscribe();
              else {
                unsubscribeRealtime = unsubscribe;
                channelGamificationEnabled = gamificationHouseholdIds.length > 0;
              }
            } finally {
              finishAccountSyncSetup();
            }
          }

          // useSyncEngine also catches up on `active`; doing it here keeps this
          // Realtime lifecycle safe if its owner changes independently later.
          if (catchUp && !disposed && !isBackgrounded) await onReconnect();
        })
        .catch((error) => {
          if (!disposed) {
            reportError(error, {
              operation: 'realtime.setup',
              error_code: 'realtime_setup_failed',
            });
          }
        });
    };

    reconcileRealtime();
    const unregisterChannelReconcile = registerGamificationChannelReconcile(() => {
      reconcileRealtime();
    });
    const appStateSubscription = AppState.addEventListener('change', (nextState) => {
      const wasBackgrounded = isBackgrounded;
      isBackgrounded = nextState === 'background';
      reconcileRealtime(wasBackgrounded && nextState === 'active');
    });

    const stopNetworkTrigger = startNetworkReconnectTrigger({ onReconnect });
    const stop = async () => {
      if (disposed) return;
      disposed = true;
      isBackgrounded = true;
      unregisterChannelReconcile();
      appStateSubscription.remove();
      lastRealtimeStatus = null;
      stopNetworkTrigger();
      transition = transition.then(async () => {
        const unsubscribe = unsubscribeRealtime;
        unsubscribeRealtime = null;
        await unsubscribe?.();
      });
      await transition;
    };
    const unregisterAccountStopper = registerAccountSyncStopper(stop);

    return () => {
      unregisterAccountStopper();
      // Das Abmelden ist async (es wartet das Leave zum Server ab). Hier nicht
      // abgewartet — eine Cleanup-Funktion kann das nicht. Das ist unbedenklich:
      // Aus der Channel-Registry ist der Channel bereits synchron raus, und ein
      // spaeterer Aufbau auf demselben Topic raeumt ohnehin selbst auf (siehe
      // `subscribeHouseholdRealtime`).
      void stop();
    };
  }, [householdId, queryClient]);
}
