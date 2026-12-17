import {
  REALTIME_SUBSCRIBE_STATES,
  type RealtimeChannel,
  type RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import { toEpochMs } from '@/lib/sync/cursor';
import {
  GAMIFICATION_DEPLOYED_PULL_ENTITIES,
  GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES,
} from '@/lib/sync/gamification-sync-metadata';
import { applyRemoteRow, deleteMirrorRow } from '@/lib/sync/mirror-write';
import { pullHousehold } from '@/lib/sync/pull';
import { clockCeiling, type ServerClock } from '@/lib/sync/server-clock';
import { reportError, reportWarning } from '@/lib/telemetry';

const REALTIME_TABLES: readonly Entity[] = [
  'fridge_items',
  'shopping_list_items',
  'shopping_history',
  'restock_feedback',
  'shopping_category_preferences',
  'purchase_receipts',
  'purchase_receipt_items',
];

export type RealtimeRowEvent = {
  entity: Entity;
  op: 'insert' | 'update' | 'delete';
  id: string;

  latencyMs: number | null;
};

type SubscribeHouseholdRealtimeDeps = {
  db: SqlDatabase;
  supabase: TypedSupabaseClient;
  householdIds: readonly string[];
  /**
   * Households mit aktiver lokaler Household Participation. Nur fuer sie
   * werden Gamification-Realtime-Hinweise abonniert (Requirement 13.10 und
   * 19.27): die Server-RLS laesst die Tabellen sonst nicht lesen, und ein
   * nicht lesbarer Abo-Tisch blockiert die Event-Zustellung des Channels.
   */
  gamificationHouseholdIds?: readonly string[];
  serverClock: ServerClock;
  /** Query-Cache-Invalidierung o.ae. — Sache des Aufrufers (Epic 4/5), hier nur ein Hook. */
  onRowApplied?: (event: RealtimeRowEvent) => void;

  onReconnectResyncNeeded: () => Promise<void>;

  onStatusChange?: (householdId: string, status: RealtimeSubscribeState) => void;
  now?(): number;
};

export type RealtimeSubscribeState = `${REALTIME_SUBSCRIBE_STATES}`;

function eventTypeToOp(
  eventType: RealtimePostgresChangesPayload<never>['eventType'],
): 'insert' | 'update' | 'delete' {
  if (eventType === 'INSERT') return 'insert';
  if (eventType === 'DELETE') return 'delete';
  return 'update';
}

export function subscribeHouseholdRealtime(
  deps: SubscribeHouseholdRealtimeDeps,
): () => Promise<void> {
  const channels: RealtimeChannel[] = [];

  for (const householdId of deps.householdIds) {
    let hasDisconnected = false;

    const topic = `household:${householdId}`;

    // Einen stehengebliebenen Channel zu diesem Topic zuerst abraeumen.
    //
    // `supabase.channel(topic)` legt nichts Neues an, wenn zu dem Topic schon
    // etwas registriert ist — es gibt die vorhandene Instanz zurueck
    // (`RealtimeClient.channel()`). Ist die bereits subscribt, wirft das
    // `channel.on('postgres_changes', …)` weiter unten mit "cannot add
    // `postgres_changes` callbacks … after `subscribe()`".
    //
    // Stehen bleiben kann einer, wenn das Modul mit der unsubscribe-Closure
    // ersetzt wird, der Supabase-Client aber weiterlebt — im Dev-Build bei
    // jedem Fast Refresh. Die Cleanup-Funktion dieses Aufrufs laeuft dann nie.
    // `removeChannel()` nimmt den Channel synchron aus der Registry (der
    // await darin betrifft nur das Leave zum Server), deshalb genuegt hier
    // fire-and-forget: die naechste Zeile bekommt garantiert eine frische
    // Instanz.
    for (const stale of deps.supabase.getChannels()) {
      if (stale.topic === `realtime:${topic}`) {
        void deps.supabase.removeChannel(stale);
      }
    }

    const channel = deps.supabase.channel(topic);

    for (const entity of REALTIME_TABLES) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: entity, filter: `household_id=eq.${householdId}` },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          void handlePayload(deps, entity, payload).catch((error) => {
            reportError(error, {
              operation: 'realtime.apply',
              entity,
              error_code: 'realtime_apply_failed',
            });
          });
        },
      );
    }

    // Gamification-Household-Projektionen: Realtime bleibt nur ein Hinweis
    // (Design 2 und 11.3). Er loest einen scoped Pull aus — nie ein direktes
    // Mirror-Apply — und danach die Query-Invalidierung ueber denselben Hook.
    // Private Account-Entities erscheinen niemals in Household-Kanaelen.
    // Abonniert wird nur die deployte Flaeche und nur bei aktiver lokaler
    // Participation (Req. 13.10/19.27).
    const gamificationRealtimeEnabled =
      deps.gamificationHouseholdIds?.includes(householdId) === true;
    for (const entity of GAMIFICATION_HOUSEHOLD_REALTIME_ENTITIES.filter(
      (entity) =>
        gamificationRealtimeEnabled && GAMIFICATION_DEPLOYED_PULL_ENTITIES.includes(entity),
    )) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: entity, filter: `household_id=eq.${householdId}` },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          void handleGamificationHint(deps, householdId, entity, payload).catch((error) => {
            reportError(error, {
              operation: 'realtime.gamification_hint',
              entity,
              error_code: 'realtime_gamification_hint_failed',
            });
          });
        },
      );
    }

    channel.subscribe((status) => {
      deps.onStatusChange?.(householdId, status);

      if (
        status === REALTIME_SUBSCRIBE_STATES.CHANNEL_ERROR ||
        status === REALTIME_SUBSCRIBE_STATES.TIMED_OUT
      ) {
        hasDisconnected = true;
        return;
      }

      if (status === REALTIME_SUBSCRIBE_STATES.SUBSCRIBED && hasDisconnected) {
        hasDisconnected = false;
        void deps.onReconnectResyncNeeded().catch((error) => {
          reportError(error, {
            operation: 'realtime.reconnect_sync',
            error_code: 'realtime_reconnect_sync_failed',
          });
        });
      }
    });

    channels.push(channel);
  }

  return async () => {
    // Sequenziell und abgewartet: Erst wenn `removeChannel` durch ist, ist der
    // Channel aus der Registry des Clients raus und das Topic wieder frei.
    for (const channel of channels) {
      await deps.supabase.removeChannel(channel);
    }
  };
}

/**
 * Gamification-Realtime-Hinweis: scoped Pull der betroffenen Projektion,
 * danach Invalidierung ueber den gemeinsamen `onRowApplied`-Hook. Household-
 * Views bleiben ohne aktive Membership und Participation leer (RLS); der
 * Pull ist damit nie ein Datenleck, sondern hoert auf die Servergrenze.
 */
async function handleGamificationHint(
  deps: SubscribeHouseholdRealtimeDeps,
  householdId: string,
  entity: Entity,
  payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
): Promise<void> {
  if (payload.errors && payload.errors.length > 0) {
    reportWarning('Gamification-Realtime-Payload enthielt Fehler.', {
      operation: 'realtime.payload',
      entity,
      error_code: 'realtime_payload_error',
    });
    await deps.onReconnectResyncNeeded();
    return;
  }

  const nowMs = deps.now?.() ?? Date.now();
  await pullHousehold({
    db: deps.db,
    supabase: deps.supabase,
    householdIds: [householdId],
    clockCeilingMs: clockCeiling(deps.serverClock, nowMs),
    serverNowMs: deps.serverClock.serverNowMs,
    entities: [entity],
  });

  const id =
    payload.eventType === 'DELETE'
      ? (payload.old as { id?: string }).id
      : (payload.new as { id?: string }).id;
  deps.onRowApplied?.({
    entity,
    op: eventTypeToOp(payload.eventType),
    id: typeof id === 'string' ? id : '',
    latencyMs: null,
  });
}

async function handlePayload(
  deps: SubscribeHouseholdRealtimeDeps,
  entity: Entity,
  payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
): Promise<void> {
  // Ein Ereignis enthält nur eine Position. Erst der Pull sieht den ganzen Einkauf.
  if (entity === 'shopping_history') {
    await deps.onReconnectResyncNeeded();
    return;
  }
  // Kann bei replica identity full eigentlich nicht vorkommen, aber ein
  // Payload mit errors ist nicht vertrauenswuerdig — lieber vollstaendig
  // nachziehen als eine kaputte Teilzeile anzuwenden.
  if (payload.errors && payload.errors.length > 0) {
    reportWarning('Realtime-Payload enthielt Fehler.', {
      operation: 'realtime.payload',
      entity,
      error_code: 'realtime_payload_error',
    });
    await deps.onReconnectResyncNeeded();
    return;
  }

  const op = eventTypeToOp(payload.eventType);
  const nowMs = deps.now?.() ?? Date.now();
  let latencyMs: number | null = null;

  await deps.db.withExclusiveTransactionAsync(async (txn) => {
    if (op === 'delete') {
      const id = (payload.old as { id?: string }).id;
      if (typeof id !== 'string') return;
      await deleteMirrorRow(txn, entity, id);
      return;
    }

    const row = payload.new as { id: string; updated_at: string; deleted_at?: string | null };
    await applyRemoteRow(txn, entity, row, clockCeiling(deps.serverClock, nowMs));
    // Ankunft minus Server-Commit-Zeit — die eigentliche Ende-zu-Ende-Latenz,
    // die der Nutzer als "wie lange bis eine Aenderung ankommt" erlebt.
    latencyMs = nowMs - toEpochMs(row.updated_at);
  });

  const id =
    op === 'delete' ? (payload.old as { id?: string }).id : (payload.new as { id?: string }).id;
  if (typeof id === 'string') {
    deps.onRowApplied?.({ entity, op, id, latencyMs });
  }
}
