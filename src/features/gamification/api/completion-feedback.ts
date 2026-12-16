import type { CompletionFeedbackKey } from '@/lib/storage/installation-feedback-store';

/**
 * Completion-Feedback-Adapter (Task 16.2): bildet bestaetigte Source
 * Commands auf ihren Logical Feedback Key ab. Nur aktivierende Aktionen
 * (complete/restore) merken Feedback vor; Reversals erzeugen nie Feedback.
 * Meal-Plan-Feedback wartet auf die endgueltige serververgebene Completion ID
 * (Design 14) — sie steht erst in der bestaetigten Antwort.
 */

export type GamificationCommandPayloadLike = {
  readonly operationId: string;
  readonly rpc: string;
  readonly args: Record<string, unknown>;
};

const ACTIVATING_ACTIONS = new Set(['complete', 'recomplete', 'restore']);
const HOUSEHOLD_COMPLETION_RPCS = new Set([
  'complete_cooking_session',
  'apply_shopping_run',
  'apply_shopping_run_with_history',
  'set_meal_plan_completion',
  'publish_recipe',
]);

function stringArg(args: Record<string, unknown>, key: string): string | null {
  const value = args[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function activatingActionOf(payload: GamificationCommandPayloadLike): boolean {
  const action = payload.args.p_action;
  return typeof action === 'string' && ACTIVATING_ACTIONS.has(action);
}

function resultCompletionId(data: unknown): string | null {
  const row = Array.isArray(data) ? data[0] : data;
  if (row === null || typeof row !== 'object') return null;
  const completionId = (row as Record<string, unknown>).completion_id;
  return typeof completionId === 'string' ? completionId : null;
}

/**
 * Der Feedback-Schluessel einer bestaetigten Completion oder `null`, wenn
 * die Aktion kein Feedback ausloesen darf (Reversal, fremde oder unbekannte
 * RPC, fehlende Server-ID beim Meal Plan).
 */
export function completionFeedbackKeyForCommand(
  payload: GamificationCommandPayloadLike,
  data: unknown,
  accountId: string,
): CompletionFeedbackKey | null {
  if (!activatingActionOf(payload)) return null;
  const householdId = stringArg(payload.args, 'p_household_id');

  switch (payload.rpc) {
    case 'complete_cooking_session': {
      const sessionId = stringArg(payload.args, 'p_cooking_session_id');
      if (householdId === null || sessionId === null) return null;
      return {
        accountId,
        scopeType: 'household',
        scopeId: householdId,
        sourceType: 'cooking_session_completed',
        sourceCompletionId: sessionId,
      };
    }
    case 'apply_shopping_run_with_history':
    case 'apply_shopping_run': {
      const runId = stringArg(payload.args, 'p_shopping_run_id');
      if (householdId === null || runId === null) return null;
      return {
        accountId,
        scopeType: 'household',
        scopeId: householdId,
        sourceType: 'shopping_run_completed',
        sourceCompletionId: runId,
      };
    }
    case 'set_meal_plan_completion': {
      const completionId = resultCompletionId(data);
      if (householdId === null || completionId === null) return null;
      return {
        accountId,
        scopeType: 'household',
        scopeId: householdId,
        sourceType: 'meal_plan_completed',
        sourceCompletionId: completionId,
      };
    }
    case 'publish_recipe': {
      const publicationId = stringArg(payload.args, 'p_publication_id');
      if (householdId === null || publicationId === null) return null;
      return {
        accountId,
        scopeType: 'household',
        scopeId: householdId,
        sourceType: 'recipe_contributed',
        sourceCompletionId: publicationId,
      };
    }
    case 'save_private_meal_log': {
      const mealLogId = stringArg(payload.args, 'p_meal_log_id');
      if (mealLogId === null) return null;
      return {
        accountId,
        scopeType: 'account',
        scopeId: accountId,
        sourceType: 'private_meal_log_saved',
        sourceCompletionId: mealLogId,
      };
    }
    default:
      // Inventory Consume reist ueber den Mengen-Push-Pfad (inventory-push):
      // sein Feedback baut completionFeedbackKeyForInventoryConsume nach der
      // Server-Bestaetigung.
      return null;
  }
}

/**
 * Feedback-Schluessel einer bestaetigten Inventory-Consume-Completion (N-3).
 * Der Mengen-Push ruft diesen Builder erst nach der Server-Bestaetigung.
 * Consume (complete) und Redo (restore) sind aktivierende Aktionen; ein Undo
 * erzeugt nie Feedback und erreicht diesen Builder nicht.
 */
export function completionFeedbackKeyForInventoryConsume(input: {
  readonly accountId: string;
  readonly householdId: string;
  readonly consumeOperationId: string;
}): CompletionFeedbackKey {
  return {
    accountId: input.accountId,
    scopeType: 'household',
    scopeId: input.householdId,
    sourceType: 'inventory_consumed',
    sourceCompletionId: input.consumeOperationId,
  };
}

/**
 * Challenge-Schluessel aus einer bestaetigten Source-RPC-Antwort.
 * Nur neu abgeschlossene Instanzen aus einer erfolgreichen Projektion zaehlen.
 */
export function challengeCompletionFeedbackKeysForCommand(
  payload: GamificationCommandPayloadLike,
  data: unknown,
  accountId: string,
): CompletionFeedbackKey[] {
  if (!activatingActionOf(payload) || !HOUSEHOLD_COMPLETION_RPCS.has(payload.rpc)) return [];
  const householdId = stringArg(payload.args, 'p_household_id');
  if (householdId === null || data === null || typeof data !== 'object') return [];

  const result = data as Record<string, unknown>;
  const response = result.response;
  if (result.resultCode !== 'accepted' || response === null || typeof response !== 'object') {
    return [];
  }

  const projection = response as Record<string, unknown>;
  if (projection.projectionState !== 'projection_confirmed') return [];
  const instanceIds = projection.newlyCompletedHouseholdChallengeInstanceIds;
  if (!Array.isArray(instanceIds)) return [];

  return instanceIds.flatMap((instanceId): CompletionFeedbackKey[] =>
    typeof instanceId === 'string' && instanceId.length > 0
      ? [
          {
            accountId,
            scopeType: 'household',
            scopeId: householdId,
            sourceType: 'household_challenge_completed',
            sourceCompletionId: instanceId,
          },
        ]
      : [],
  );
}
