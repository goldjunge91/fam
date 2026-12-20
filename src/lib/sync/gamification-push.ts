import {
  challengeCompletionFeedbackKeysForCommand,
  completionFeedbackKeyForCommand,
} from '@/features/gamification/api/completion-feedback';
import { clearLegacyStreakMarker } from '@/features/gamification/domain/legacy';
import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { metaOf } from '@/lib/db/entities';
import { deleteOutboxEntries, recordOutboxOutcome } from '@/lib/db/outbox';
import type { Entity, SqlDatabase } from '@/lib/db/types';
import { rememberCompletionFeedbackCandidate } from '@/lib/storage/installation-feedback-store';
import { activeAccountId } from '@/lib/sync/active-account';
import { backoffDelayMs, classifyError, MAX_ATTEMPTS } from '@/lib/sync/backoff';
import { throwIfSyncAborted } from '@/lib/sync/cancellation';
import type { CoalescedEntry } from '@/lib/sync/coalesce';
import type { PushOutcome } from '@/lib/sync/push';
import { hasConfirmedPurchase } from '@/lib/sync/shopping-history-conflict';

/**
 * Push-Dispatcher der Gamification-Commands (Design 5 und 12.3).
 * Alle Gamification-Writes laufen ueber die kontrollierten RPC-Grenzen —
 * niemals ueber direkte Tabellen-Writes (Requirement 19.4 und 22.6).
 */

/** Registrierte RPC-Grenzen der Sources und der Command-Boundary. Inventory
 * laeuft ueber den Bestands-Push (inventory-push) zu seinen eigenen RPCs. */
export type GamificationRpcName =
  | 'apply_gamification_command'
  | 'complete_cooking_session'
  | 'apply_shopping_run'
  | 'apply_shopping_run_with_history'
  | 'set_meal_plan_completion'
  | 'publish_recipe'
  | 'save_private_meal_log'
  | 'set_gamification_timezone';

export type GamificationCommandPayload = {
  readonly operationId: string;
  readonly rpc: GamificationRpcName;
  readonly args: Record<string, unknown>;
  /**
   * Lokale Bestaetigungsaktion nach serverbestaetigter Antwort (Design 14 und
   * 12.2.4): dieselbe SQLite-Transaktion, die den Outbox-Eintrag schliesst,
   * schreibt den bestaetigten Stand in die lokale Zeile.
   */
  readonly confirm?:
    | { readonly type: 'meal_plan_completion'; readonly mealPlanId: string }
    | { readonly type: 'private_meal_log_evidence'; readonly evidenceId: string }
    | { readonly type: 'legacy_migration' };
};

type RpcResponse = {
  data: unknown;
  error: { code?: string; message: string } | null;
  status: number;
};

type GamificationRpc = (
  functionName: GamificationRpcName,
  args: Record<string, unknown>,
) => PromiseLike<RpcResponse>;

export type GamificationPushResult = {
  outcome: PushOutcome;
  stop: boolean;
};

/**
 * Ergebniscode der Command-Boundary. `accepted`, `noop` und
 * `projection_pending` gelten als serverbestaetigt (Design 4.3 und 5.4):
 * der Source-Fachvorgang bleibt bei einem Projection-Fehler bestehen.
 */
const CONFIRMED_RESULT_CODES = new Set(['accepted', 'noop', 'projection_pending']);

function resultCodeOf(data: unknown): string | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (row === null || typeof row !== 'object') return null;
  const record = row as Record<string, unknown>;
  const code = record.resultCode ?? record.result_code;
  return typeof code === 'string' ? code : null;
}

function assertConfirmedResult(data: unknown): void {
  const code = resultCodeOf(data);
  // Source-RPCs liefern fachliche Ergebniszeilen ohne resultCode-Feld.
  if (code === null) return;
  if (!CONFIRMED_RESULT_CODES.has(code)) {
    throw new GamificationRejectedError(`Der Server lehnte den Command ab: ${code}.`);
  }
}

/** Ein konkurrierender Abschluss hat die Listenposition verändert.
 * Nur unbestätigte Zugänge ohne Folgeänderungen zurücknehmen. Der fehlgeschlagene
 * Auftrag bewahrt den gesamten Entwurf für die Konfliktanzeige.
 */
async function undoUnconfirmedPurchase(txn: SqlDatabase, runId: string): Promise<boolean> {
  const draft = await txn.getFirstAsync<{ household_id: string }>(
    'select household_id from shopping_history where shopping_run_id = ? and _dirty = 1 limit 1',
    [runId],
  );
  if (!draft) return true;
  const changed = await txn.getFirstAsync(
    `select 1 from shopping_history h where h.shopping_run_id = ? and (
       h._dirty = 0 or h.sync_sequence is not null
       or exists (select 1 from transactions t where t.fridge_item_id = h.inventory_item_id and t.id <> h.transaction_id)
       or exists (select 1 from outbox o where o.entity_id in (h.inventory_item_id, h.shopping_item_id))
     ) limit 1`,
    [runId],
  );
  if (changed) return false;
  const restored = await txn.runAsync(
    `update shopping_list_items set deleted_at = null, _dirty = 0, updated_at = 0
     where _dirty = 1 and deleted_at is not null
       and id in (select shopping_item_id from shopping_history where shopping_run_id = ?)`,
    [runId],
  );
  if (restored.changes > 0) {
    // Der letzte Abruf konnte fremde Änderungen hinter der vorläufigen Löschung überspringen.
    await txn.runAsync(
      `update sync_state set last_synced_at = null, last_synced_id = null, last_run_at = null
       where entity = 'shopping_list_items' and scope = ?`,
      [`household:${draft.household_id}`],
    );
  }
  await txn.runAsync(
    'delete from transactions where _dirty = 1 and id in (select transaction_id from shopping_history where shopping_run_id = ?)',
    [runId],
  );
  await txn.runAsync(
    'delete from fridge_items where _dirty = 1 and id in (select inventory_item_id from shopping_history where shopping_run_id = ?)',
    [runId],
  );
  await txn.runAsync('delete from shopping_history where shopping_run_id = ?', [runId]);
  await txn.runAsync('delete from shopping_run_operations where shopping_run_id = ?', [runId]);
  await txn.runAsync('delete from shopping_run_evidence where shopping_run_id = ?', [runId]);
  await txn.runAsync('delete from shopping_runs where id = ?', [runId]);
  return true;
}

/** Fachlich abgelehnter Command — Provisional entfernen, Source-Ergebnis bleibt. */
export class GamificationRejectedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GamificationRejectedError';
  }
}

/**
 * Ruft die registrierte RPC-Grenze auf und validiert das Ergebnis.
 * Fehlerklassen (Design 4.3): retrybar bei Netzwerk/5xx, permanent bei
 * Auth/Membership/Payload-Verletzungen, Konflikt bei abweichendem Digest.
 */
export async function executeGamificationRpc(
  supabase: TypedSupabaseClient,
  payload: GamificationCommandPayload,
  signal?: AbortSignal,
): Promise<unknown> {
  throwIfSyncAborted(signal);
  const rpc = supabase.rpc.bind(supabase) as unknown as GamificationRpc;
  const response = await rpc(payload.rpc, payload.args);
  throwIfSyncAborted(signal);

  if (response.error) {
    const rawStatus = response.status;
    // postgrest-js liefert bei einem echten Netzwerkfehler status: 0.
    const status = rawStatus === 0 ? null : rawStatus;
    const kind = classifyError(status);
    const code = response.error.code;
    const message = `${code ?? 'gamification_command_failed'}: ${response.error.message}`;
    if (kind === 'transient') {
      throw new GamificationTransientError(message);
    }
    const {
      p_action: action,
      p_shopping_run_id: runId,
      p_household_id: householdId,
    } = payload.args;
    if (
      message === '22023: shopping_run_invalid_transition' &&
      payload.rpc === 'apply_shopping_run' &&
      (action === 'reverse' || action === 'restore') &&
      typeof runId === 'string' &&
      typeof householdId === 'string'
    ) {
      // Ein anderes Mitglied kann denselben Zielzustand bereits bestätigt haben.
      const request = supabase
        .from('shopping_runs')
        .select('state')
        .eq('household_id', householdId)
        .eq('id', runId);
      if (signal) request.abortSignal(signal);
      const result = await request.maybeSingle();
      throwIfSyncAborted(signal);
      if (result.error && classifyError(result.status || null) === 'transient') {
        throw new GamificationTransientError(result.error.message);
      }
      if (result.data?.state === (action === 'reverse' ? 'reversed' : 'active'))
        return { resultCode: 'noop' };
    }
    throw new GamificationRejectedError(message);
  }

  assertConfirmedResult(response.data);
  return response.data;
}

/** Retrybarer Fehler — dieselbe Operation wird spaeter erneut gesendet. */
export class GamificationTransientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GamificationTransientError';
  }
}

/**
 * Dreht den optimistischen Meal-Plan-Completion-Stand bei einer Ablehnung um
 * (Rejected-Fold, Requirement 19.16). Der naechste Pull korrigiert die
 * Fachfelder autoritativ.
 */
async function revertMealPlanCompletionProvisional(
  txn: SqlDatabase,
  payload: GamificationCommandPayload,
  nowMs: number,
): Promise<void> {
  if (payload.confirm?.type !== 'meal_plan_completion') return;
  const revertState = payload.args.p_action === 'reopen' ? 'completed' : 'open';
  await txn.runAsync(
    `update meal_plans set completion_state = ?, completed_at = ?, updated_at = ? where id = ?`,
    [
      revertState,
      revertState === 'open'
        ? null
        : typeof payload.args.p_occurred_at === 'string'
          ? payload.args.p_occurred_at
          : null,
      nowMs,
      payload.confirm.mealPlanId,
    ],
  );
}

type MealPlanCompletionRpcResult = {
  readonly completion_state?: string;
  readonly completion_id?: string;
  readonly completed_at?: string | null;
  readonly completion_revision?: number;
  readonly updated_at?: string;
};

function rpcResultRow(data: unknown): Record<string, unknown> | null {
  const row = Array.isArray(data) ? data[0] : data;
  return row !== null && typeof row === 'object' && !Array.isArray(row)
    ? (row as Record<string, unknown>)
    : null;
}

/**
 * Schreibt die lokale Bestaetigung einer serverbestaetigten Antwort (Design 14):
 * Meal-Plan-Pending-Referenzen wechseln auf die Server-ID, private Evidence
 * markiert ihre bestaetigte Projektion. Fehlende Felder sind kein Fehler —
 * der Pull konvergiert denselben Stand (Report statt Retry-Schleife).
 */
async function applyGamificationPushConfirm(
  txn: SqlDatabase,
  confirm: GamificationCommandPayload['confirm'],
  data: unknown,
  nowMs: number,
  report: (message: string) => void,
): Promise<void> {
  if (!confirm) return;

  if (confirm.type === 'meal_plan_completion') {
    const result = rpcResultRow(data) as MealPlanCompletionRpcResult | null;
    if (
      result === null ||
      typeof result.completion_state !== 'string' ||
      typeof result.completion_revision !== 'number'
    ) {
      report('meal_plan_completion confirm ohne vollstaendiges Ergebnis');
      return;
    }
    const updatedAtMs =
      typeof result.updated_at === 'string' ? Date.parse(result.updated_at) : Number.NaN;
    await txn.runAsync(
      `update meal_plans
          set completion_state = ?, completion_id = ?, completed_at = ?,
              completion_revision = ?, updated_at = ?
        where id = ?`,
      [
        result.completion_state,
        typeof result.completion_id === 'string' ? result.completion_id : null,
        typeof result.completed_at === 'string' ? result.completed_at : null,
        result.completion_revision,
        Number.isFinite(updatedAtMs) ? updatedAtMs : nowMs,
        confirm.mealPlanId,
      ],
    );
    return;
  }

  if (confirm.type === 'private_meal_log_evidence') {
    // private_meal_log_evidence: die lokale Evidence markiert die Bestaetigung.
    await txn.runAsync(
      `update gamification_private_evidence
          set projection_state = 'projection_confirmed'
        where id = ? and projection_state = 'projection_pending'`,
      [confirm.evidenceId],
    );
    return;
  }

  // legacy_migration: der lokale Legacy-Wert wird erst jetzt geloescht
  // (bestaetigte Synchronisation, Task 16.1).
  clearLegacyStreakMarker();
}

/** Stellt den bestaetigten Zustand wieder her, wenn der Server das Overlay ablehnt. */
async function restoreConfirmedParticipationState(
  txn: SqlDatabase,
  entity: Entity,
  rowId: string,
  payload: GamificationCommandPayload,
): Promise<void> {
  if (
    entity !== 'gamification_personal_participation' &&
    entity !== 'gamification_household_participation'
  ) {
    return;
  }
  const command = payload.args.p_command;
  const kind =
    command !== null && typeof command === 'object' && 'kind' in command
      ? (command as { kind?: unknown }).kind
      : undefined;
  const written =
    kind === 'personal_participation.enable' || kind === 'household_participation.enable'
      ? 'enabled'
      : kind === 'personal_participation.disable' || kind === 'household_participation.disable'
        ? 'disabled'
        : null;
  if (written === null) return;
  const previous = written === 'enabled' ? 'disabled' : 'enabled';
  await txn.runAsync(
    `update ${metaOf(entity).table}
        set state = ?
      where id = ? and participation_revision >= 1 and state = ?`,
    [previous, rowId, written],
  );
}

/** Entfernt die vorlaeufige Participation-Zeile nach einer Server-Ablehnung. */
async function removeProvisionalParticipationRow(
  txn: SqlDatabase,
  entity: Entity,
  rowId: string,
): Promise<void> {
  if (
    entity !== 'gamification_personal_participation' &&
    entity !== 'gamification_household_participation'
  ) {
    return;
  }
  const meta = metaOf(entity);
  // Nur echte Provisional-Zeilen (Revision 0) loeschen — eine zwischenzeitlich
  // per Pull bestaetigte Zeile bleibt unangetastet.
  await txn.runAsync(`delete from ${meta.table} where id = ? and participation_revision = 0`, [
    rowId,
  ]);
}

/**
 * Wendet einen Gamification-Outbox-Eintrag an (Ops `gamification_command` und
 * `gamification_participation`). Bei Bestaetigung wird die Outbox-Zeile als
 * 'pushed' geschlossen; die bestaetigte Serverzeile uebernimmt der Pull
 * (Revision-Apply, Design 13) — bei Participation ersetzt er die Provisional-
 * Zeile. Bei permanenter Ablehnung wird die Provisional-Zeile entfernt;
 * Source-Domain-Ergebnisse bleiben immer erhalten (Design 4.3).
 */
export async function applyGamificationPush(
  db: SqlDatabase,
  supabase: TypedSupabaseClient,
  entry: CoalescedEntry,
  nowMs: number,
  currentAttempts: number,
  signal?: AbortSignal,
): Promise<GamificationPushResult> {
  throwIfSyncAborted(signal);
  const payload = entry.payload as unknown as GamificationCommandPayload;
  if (
    typeof payload.operationId !== 'string' ||
    typeof payload.rpc !== 'string' ||
    payload.args === null ||
    typeof payload.args !== 'object'
  ) {
    const message = 'Der Gamification-Outbox-Eintrag ist ungueltig.';
    await recordOutboxOutcome(
      db,
      entry.sourceIds,
      {
        attempts: MAX_ATTEMPTS,
        lastError: message,
        kind: 'permanent',
        nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
      },
      { signal },
    );
    return {
      outcome: {
        kind: 'failed-permanent',
        entity: entry.entity,
        entityId: entry.entityId,
        sourceIds: entry.sourceIds,
        error: message,
      },
      stop: false,
    };
  }

  let data: unknown;
  try {
    data = await executeGamificationRpc(supabase, payload, signal);
  } catch (error) {
    if (error instanceof GamificationTransientError) {
      const nextAttempts = currentAttempts + 1;
      const terminal = nextAttempts >= MAX_ATTEMPTS;
      throwIfSyncAborted(signal);
      await recordOutboxOutcome(
        db,
        entry.sourceIds,
        {
          attempts: nextAttempts,
          lastError: error.message,
          kind: 'transient',
          nextAttemptAtMs: terminal
            ? Number.MAX_SAFE_INTEGER
            : nowMs + backoffDelayMs(currentAttempts),
        },
        { signal },
      );
      throwIfSyncAborted(signal);
      return {
        outcome: {
          kind: 'failed-transient',
          entity: entry.entity,
          entityId: entry.entityId,
          sourceIds: entry.sourceIds,
          error: error.message,
        },
        // Netz ist verdaechtig — der naechste Eintrag wuerde vermutlich
        // ebenso scheitern. Abbrechen erhaelt die Erstellungsreihenfolge.
        stop: true,
      };
    }
    if (error instanceof GamificationRejectedError) {
      throwIfSyncAborted(signal);
      const command = payload.args.p_command;
      const commandKind =
        command !== null && typeof command === 'object' && 'kind' in command
          ? command.kind
          : undefined;
      const duplicateLegacyDecision =
        error.message === '22023: gamification_legacy_decision_exists' &&
        payload.rpc === 'apply_gamification_command' &&
        entry.entity === 'gamification_legacy_migrations' &&
        payload.confirm?.type === 'legacy_migration' &&
        (commandKind === 'legacy.import' || commandKind === 'legacy.restart');
      const inventoryConflict =
        payload.rpc === 'apply_shopping_run' &&
        (payload.args.p_action === 'reverse' || payload.args.p_action === 'restore') &&
        error.message === '22023: shopping_run_inventory_conflict';
      const conflictedShoppingRunId =
        typeof payload.args.p_shopping_run_id === 'string' ? payload.args.p_shopping_run_id : null;
      const shoppingRunSourceConflict =
        payload.rpc === 'apply_shopping_run_with_history' &&
        payload.args.p_action === 'complete' &&
        conflictedShoppingRunId !== null &&
        error.message === '23505: shopping_history_source_conflict';
      const duplicateShoppingRun =
        shoppingRunSourceConflict && (await hasConfirmedPurchase(supabase, payload.args, signal));

      let discarded = false;
      await db.withExclusiveTransactionAsync(
        async (txn) => {
          throwIfSyncAborted(signal);
          if (shoppingRunSourceConflict) {
            // Die abgelehnte Buchung zurücknehmen. Bei Folgeänderungen bleibt der Auftrag offen.
            const safe = await undoUnconfirmedPurchase(txn, conflictedShoppingRunId);
            if (!safe || !duplicateShoppingRun) return;
          } else if (!duplicateLegacyDecision && !inventoryConflict) {
            await restoreConfirmedParticipationState(txn, entry.entity, entry.entityId, payload);
            await removeProvisionalParticipationRow(txn, entry.entity, entry.entityId);
            await revertMealPlanCompletionProvisional(txn, payload, nowMs);
            return;
          }
          await txn.runAsync(
            `update outbox_history set last_error = ?, last_error_kind = 'permanent'
             where entity = ? and entity_id = ? and completed_at is null`,
            [error.message, entry.entity, entry.entityId],
          );
          await deleteOutboxEntries(txn, entry.sourceIds, 'discarded');
          discarded = true;
        },
        { signal },
      );
      if (discarded) {
        return {
          outcome: {
            kind: 'discarded',
            entity: entry.entity,
            entityId: entry.entityId,
            sourceIds: entry.sourceIds,
          },
          stop: false,
        };
      }
      throwIfSyncAborted(signal);
      await recordOutboxOutcome(
        db,
        entry.sourceIds,
        {
          attempts: MAX_ATTEMPTS,
          lastError: error.message,
          kind: 'permanent',
          nextAttemptAtMs: Number.MAX_SAFE_INTEGER,
        },
        { signal },
      );
      throwIfSyncAborted(signal);
      return {
        outcome: {
          kind: 'failed-permanent',
          entity: entry.entity,
          entityId: entry.entityId,
          sourceIds: entry.sourceIds,
          error: error.message,
        },
        // Eine abgelehnte Zeitzone stoppt den Flush. Sonst laeuft der
        // Enable im selben Lauf weiter und trifft timezone_required.
        stop: payload.rpc === 'set_gamification_timezone',
      };
    }
    throw error;
  }

  // Bestaetigt: lokale Confirm-Aktion und Outbox-Abschluss in einer Transaktion.
  throwIfSyncAborted(signal);
  await db.withExclusiveTransactionAsync(
    async (txn) => {
      throwIfSyncAborted(signal);
      await applyGamificationPushConfirm(txn, payload.confirm, data, nowMs, () => undefined);
      if (payload.rpc === 'apply_shopping_run_with_history') {
        const runId = payload.args.p_shopping_run_id;
        if (typeof runId !== 'string') throw new Error('Einkaufs-ID fehlt.');
        await txn.runAsync('update shopping_history set _dirty = 0 where shopping_run_id = ?', [
          runId,
        ]);
        await txn.runAsync(
          `update shopping_list_items set _dirty = 0 where id in
           (select shopping_item_id from shopping_history where shopping_run_id = ?)
           and not exists (select 1 from outbox where entity = 'shopping_list_items' and entity_id = shopping_list_items.id)`,
          [runId],
        );
        await txn.runAsync(
          `update transactions set _dirty = 0 where id in
           (select transaction_id from shopping_history where shopping_run_id = ?)`,
          [runId],
        );
        await txn.runAsync(
          `update fridge_items set _dirty = 0 where id in
           (select inventory_item_id from shopping_history where shopping_run_id = ?)
           and not exists (select 1 from outbox where entity = 'fridge_items' and entity_id = fridge_items.id)`,
          [runId],
        );
      }
      throwIfSyncAborted(signal);
      await deleteOutboxEntries(txn, entry.sourceIds, 'pushed');
    },
    { signal },
  );

  // Feedback-Kandidat vormerken (Design 14 Schritt 6, Task 16.2): nur neue
  // lokale Completions — Pull, Retry, Realtime und Outbox Replay erzeugen
  // keinen. Feedback-Fehler veraendern den Push-Erfolg nicht.
  if (entry.op === 'gamification_command') {
    try {
      const accountId = activeAccountId();
      if (accountId !== null) {
        const feedbackKey = completionFeedbackKeyForCommand(payload, data, accountId);
        if (feedbackKey !== null) {
          await rememberCompletionFeedbackCandidate(feedbackKey);
        }
        const challengeFeedbackKeys = challengeCompletionFeedbackKeysForCommand(
          payload,
          data,
          accountId,
        );
        for (const challengeFeedbackKey of challengeFeedbackKeys) {
          await rememberCompletionFeedbackCandidate(challengeFeedbackKey);
        }
      }
    } catch {
      /* Feedback ist niemals ein Push-Fehler (Design 18.2). */
    }
  }
  return {
    outcome: {
      kind: 'pushed',
      entity: entry.entity,
      entityId: entry.entityId,
      sourceIds: entry.sourceIds,
    },
    stop: false,
  };
}
