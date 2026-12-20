/**
 * Unit-Tests fuer gamification-push.ts.
 * Testet die oeffentlichen und exportierten Hilfsfunktionen:
 * executeGamificationRpc (Fehlerklassifizierung), applyGamificationPush
 * (happy path, transient error, rejection).
 */

import { challengeCompletionFeedbackKeysForCommand } from '@/features/gamification/api/completion-feedback';
import { clearLegacyStreakMarker } from '@/features/gamification/domain/legacy';
import { deleteOutboxEntries, recordOutboxOutcome } from '@/lib/db/outbox';
import { rememberCompletionFeedbackCandidate } from '@/lib/storage/installation-feedback-store';
import type { CoalescedEntry } from '@/lib/sync/coalesce';
import {
  applyGamificationPush,
  executeGamificationRpc,
  type GamificationCommandPayload,
  GamificationRejectedError,
  GamificationTransientError,
} from '@/lib/sync/gamification-push';

// --------- Mocks ---------------------------------------------------------

jest.mock('@/features/gamification/api/completion-feedback', () => ({
  challengeCompletionFeedbackKeysForCommand: jest.fn(() => []),
  completionFeedbackKeyForCommand: jest.fn(() => null),
}));
jest.mock('@/features/gamification/domain/legacy', () => ({
  clearLegacyStreakMarker: jest.fn(),
}));
jest.mock('@/lib/storage/installation-feedback-store', () => ({
  rememberCompletionFeedbackCandidate: jest.fn(),
}));
jest.mock('@/lib/sync/active-account', () => ({
  activeAccountId: jest.fn(() => 'account-1'),
}));
jest.mock('@/lib/sync/cancellation', () => ({
  throwIfSyncAborted: jest.fn(),
}));
jest.mock('@/lib/db/outbox', () => ({
  deleteOutboxEntries: jest.fn(async () => undefined),
  recordOutboxOutcome: jest.fn(async () => undefined),
}));
jest.mock('@/lib/sync/gamification-reconcile', () => ({
  resetGamificationPersonalMirror: jest.fn(async () => undefined),
}));

// --------- Typen & Doubles -----------------------------------------------

type RpcFn = (
  name: string,
  args: Record<string, unknown>,
) => Promise<{
  data: unknown;
  error: { code?: string; message: string } | null;
  status: number;
}>;

function makeHistoryQuery(rows: unknown[], error: { message: string } | null = null) {
  return {
    data: rows,
    error,
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    abortSignal: jest.fn().mockReturnThis(),
  };
}

function makeSupabase(
  overrides: Partial<{
    rpcFn: RpcFn;
    historyRows: unknown[];
    historyError: { message: string };
  }> = {},
): {
  rpc: RpcFn;
  from: jest.Mock;
} {
  const rpcFn = overrides.rpcFn ?? (async () => ({ data: null, error: null, status: 200 }));
  const historyQuery = makeHistoryQuery(
    overrides.historyRows ?? [],
    overrides.historyError ?? null,
  );
  return {
    rpc: rpcFn,
    from: jest.fn(() => historyQuery),
  };
}

function makeDb() {
  const getFirstAsync = jest.fn(async () => null);
  const getAllAsync = jest.fn(async () => []);
  const runAsync = jest.fn(async () => undefined);
  const withExclusiveTransactionAsync = jest.fn(async (fn: (txn: unknown) => Promise<void>) => {
    await fn({ getFirstAsync, getAllAsync, runAsync });
  });
  return { getFirstAsync, getAllAsync, runAsync, withExclusiveTransactionAsync };
}

function cookingPayload(action = 'complete'): GamificationCommandPayload {
  return {
    operationId: 'op-1',
    rpc: 'complete_cooking_session',
    args: {
      p_action: action,
      p_household_id: 'hh-1',
      p_cooking_session_id: 'session-1',
    },
  };
}

function makeEntry(
  payload: GamificationCommandPayload,
  op: CoalescedEntry['op'] = 'gamification_command',
  entity: CoalescedEntry['entity'] = 'gamification_personal_participation',
): CoalescedEntry {
  return {
    op,
    entity,
    entityId: 'row-1',
    sourceIds: [1],
    payload: payload as unknown as Record<string, unknown>,
    sequence: 1,
  };
}

// --------- executeGamificationRpc ----------------------------------------

describe('executeGamificationRpc', () => {
  it('gibt die Serverdaten zurueck bei Erfolg', async () => {
    const data = { result_code: 'accepted' };
    const supabase = makeSupabase({
      rpcFn: async () => ({ data, error: null, status: 200 }),
    });

    const result = await executeGamificationRpc(supabase as never, cookingPayload());
    expect(result).toEqual(data);
  });

  it('wirft GamificationTransientError bei 5xx', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { message: 'server down' },
        status: 500,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).rejects.toBeInstanceOf(GamificationTransientError);
  });

  it('wirft GamificationTransientError bei status 0 (Netzwerkfehler)', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { message: 'network error' },
        status: 0,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).rejects.toBeInstanceOf(GamificationTransientError);
  });

  it('wirft GamificationRejectedError bei 4xx', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: 'P0001', message: 'forbidden' },
        status: 400,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).rejects.toBeInstanceOf(GamificationRejectedError);
  });

  it('wirft GamificationRejectedError bei abgelehntem resultCode', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: { result_code: 'rejected' },
        error: null,
        status: 200,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).rejects.toBeInstanceOf(GamificationRejectedError);
  });

  it('akzeptiert Serverantwort ohne resultCode (Source-RPCs)', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: { cooking_session_id: 'x' },
        error: null,
        status: 200,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).resolves.toBeDefined();
  });

  it('akzeptiert projection_pending als bestaetigt', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: [{ result_code: 'projection_pending' }],
        error: null,
        status: 200,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).resolves.toBeDefined();
  });

  it('akzeptiert noop als bestaetigt', async () => {
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: { result_code: 'noop' },
        error: null,
        status: 200,
      }),
    });

    await expect(
      executeGamificationRpc(supabase as never, cookingPayload()),
    ).resolves.toBeDefined();
  });

  it('rejects unknown result codes and accepts array-wrapped acknowledgements', async () => {
    const rejected = makeSupabase({
      rpcFn: async () => ({
        data: { resultCode: 'stale_operation' },
        error: null,
        status: 200,
      }),
    });
    await expect(
      executeGamificationRpc(rejected as never, cookingPayload()),
    ).rejects.toBeInstanceOf(GamificationRejectedError);

    const accepted = makeSupabase({
      rpcFn: async () => ({
        data: [{ resultCode: 'accepted' }],
        error: null,
        status: 200,
      }),
    });
    await expect(executeGamificationRpc(accepted as never, cookingPayload())).resolves.toEqual([
      { resultCode: 'accepted' },
    ]);
  });
});

// --------- applyGamificationPush -----------------------------------------

describe('applyGamificationPush', () => {
  beforeEach(() => {
    jest.mocked(challengeCompletionFeedbackKeysForCommand).mockReturnValue([]);
    jest.mocked(rememberCompletionFeedbackCandidate).mockClear();
    jest.mocked(deleteOutboxEntries).mockClear();
    jest.mocked(recordOutboxOutcome).mockClear();
  });

  it('liefert pushed-Outcome bei Erfolg', async () => {
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({ data: null, error: null, status: 200 }),
    });
    const entry = makeEntry(cookingPayload());

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );
    expect(result.outcome.kind).toBe('pushed');
    expect(result.stop).toBe(false);
  });

  it('merkt neu abgeschlossene Challenges nur nach erfolgreichem Push vor', async () => {
    const challengeFeedbackKey = {
      accountId: 'account-1',
      scopeType: 'household' as const,
      scopeId: 'household-1',
      sourceType: 'household_challenge_completed',
      sourceCompletionId: 'challenge-1',
    };
    jest.mocked(challengeCompletionFeedbackKeysForCommand).mockReturnValue([challengeFeedbackKey]);
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: {
          resultCode: 'accepted',
          response: {
            projectionState: 'projection_confirmed',
            newlyCompletedHouseholdChallengeInstanceIds: ['challenge-1'],
          },
        },
        error: null,
        status: 200,
      }),
    });

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry(cookingPayload()),
      Date.now(),
      0,
    );

    expect(result.outcome.kind).toBe('pushed');
    expect(rememberCompletionFeedbackCandidate).toHaveBeenCalledWith(challengeFeedbackKey);
  });

  it('liefert failed-transient-Outcome und stop=true bei Netzwerkfehler', async () => {
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { message: 'network' },
        status: 0,
      }),
    });
    const entry = makeEntry(cookingPayload());

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );
    expect(result.outcome.kind).toBe('failed-transient');
    expect(result.stop).toBe(true);
  });

  it('liefert failed-permanent-Outcome bei Rejection, stop=false fuer normalen Command', async () => {
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: 'P0001', message: 'forbidden' },
        status: 400,
      }),
    });
    const entry = makeEntry(cookingPayload());

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );
    expect(result.outcome.kind).toBe('failed-permanent');
    expect(result.stop).toBe(false);
  });

  it('schließt einen bestätigten konkurrierenden Einkauf als erledigten Konflikt ab', async () => {
    const db = makeDb();
    const payload: GamificationCommandPayload = {
      operationId: 'purchase-operation-1',
      rpc: 'apply_shopping_run_with_history',
      args: {
        p_action: 'complete',
        p_household_id: 'hh-1',
        p_shopping_run_id: 'run-1',
        p_history: [{ shopping_item_id: 'item-1' }],
      },
    };
    const entry = {
      ...makeEntry(payload),
      entity: 'gamification_source_operations' as const,
      entityId: 'purchase-operation-1',
    };
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: '23505', message: 'shopping_history_source_conflict' },
        status: 409,
      }),
      historyRows: [
        {
          household_id: 'hh-1',
          shopping_item_id: 'item-1',
          shopping_run_id: 'other-run',
          run_state: 'active',
        },
      ],
    });

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );

    expect(result).toEqual({
      outcome: {
        kind: 'discarded',
        entity: 'gamification_source_operations',
        entityId: 'purchase-operation-1',
        sourceIds: [1],
      },
      stop: false,
    });
    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining(
        "update outbox_history set last_error = ?, last_error_kind = 'permanent'",
      ),
      [
        '23505: shopping_history_source_conflict',
        'gamification_source_operations',
        'purchase-operation-1',
      ],
    );
    expect(deleteOutboxEntries).toHaveBeenCalledWith(expect.anything(), [1], 'discarded');
    expect(recordOutboxOutcome).not.toHaveBeenCalled();
    expect(supabase.from).toHaveBeenCalledWith('shopping_history');
  });

  it.each([
    { reason: 'fehlender Position', items: ['item-1'], historyError: undefined },
    { reason: 'Lesefehler', items: ['item-1', 'item-2'], historyError: { message: 'offline' } },
  ])('bewahrt den Einkauf bei $reason auf', async ({ items, historyError }) => {
    const db = makeDb();
    const payload: GamificationCommandPayload = {
      operationId: 'purchase-operation-1',
      rpc: 'apply_shopping_run_with_history',
      args: {
        p_action: 'complete',
        p_household_id: 'hh-1',
        p_shopping_run_id: 'run-1',
        p_history: [{ shopping_item_id: 'item-1' }, { shopping_item_id: 'item-2' }],
      },
    };
    const entry = {
      ...makeEntry(payload),
      entity: 'gamification_source_operations' as const,
      entityId: 'purchase-operation-1',
    };
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: '23505', message: 'shopping_history_source_conflict' },
        status: 409,
      }),
      ...(historyError ? { historyError } : {}),
      historyRows: items.map((shopping_item_id) => ({
        household_id: 'hh-1',
        shopping_item_id,
        shopping_run_id: 'other-run',
        run_state: 'active',
      })),
    });

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );

    expect(result.outcome.kind).toBe('failed-permanent');
    expect(deleteOutboxEntries).not.toHaveBeenCalled();
    expect(recordOutboxOutcome).toHaveBeenCalledWith(
      expect.anything(),
      [1],
      expect.objectContaining({
        kind: 'permanent',
        lastError: '23505: shopping_history_source_conflict',
      }),
      expect.anything(),
    );
  });

  it('stop=true bei Rejection einer Timezone-RPC', async () => {
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { message: 'forbidden' },
        status: 400,
      }),
    });
    const tzPayload: GamificationCommandPayload = {
      operationId: 'op-tz',
      rpc: 'set_gamification_timezone',
      args: { p_timezone: 'Europe/Berlin' },
    };
    const entry = makeEntry(tzPayload);

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      entry,
      Date.now(),
      0,
    );
    expect(result.outcome.kind).toBe('failed-permanent');
    expect(result.stop).toBe(true);
  });

  it('liefert failed-permanent-Outcome fuer ungueltigen Outbox-Eintrag', async () => {
    const db = makeDb();
    const supabase = makeSupabase();
    const badEntry: CoalescedEntry = {
      op: 'gamification_command',
      entity: 'gamification_personal_participation',
      entityId: 'row-1',
      sourceIds: [1],
      payload: { missing: 'required fields' } as unknown as Record<string, unknown>,
      sequence: 1,
    };

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      badEntry,
      Date.now(),
      0,
    );
    expect(result.outcome.kind).toBe('failed-permanent');
  });

  it('bestaetigt Meal-Plan-Completion mit normalisiertem Serverzeitstempel', async () => {
    const db = makeDb();
    const payload: GamificationCommandPayload = {
      operationId: 'op-meal-plan',
      rpc: 'set_meal_plan_completion',
      args: {},
      confirm: { type: 'meal_plan_completion', mealPlanId: 'meal-plan-1' },
    };
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: {
          completion_state: 'completed',
          completion_id: 'completion-1',
          completed_at: '2026-12-01T10:00:00.000Z',
          completion_revision: 2,
          updated_at: 'not-a-date',
        },
        error: null,
        status: 200,
      }),
    });

    await applyGamificationPush(db as never, supabase as never, makeEntry(payload), 1234, 0);

    expect(db.runAsync).toHaveBeenCalledWith(expect.stringContaining('update meal_plans'), [
      'completed',
      'completion-1',
      '2026-12-01T10:00:00.000Z',
      2,
      1234,
      'meal-plan-1',
    ]);
  });

  it('markiert private Evidence und löscht Legacy-Daten erst nach Bestätigung', async () => {
    const db = makeDb();
    const supabase = makeSupabase();

    await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry({
        operationId: 'op-evidence',
        rpc: 'save_private_meal_log',
        args: {},
        confirm: { type: 'private_meal_log_evidence', evidenceId: 'evidence-1' },
      }),
      Date.now(),
      0,
    );
    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('gamification_private_evidence'),
      ['evidence-1'],
    );

    await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry({
        operationId: 'op-legacy',
        rpc: 'apply_gamification_command',
        args: {},
        confirm: { type: 'legacy_migration' },
      }),
      Date.now(),
      0,
    );
    expect(clearLegacyStreakMarker).toHaveBeenCalled();
  });

  it('verwirft eine redundante Legacy-Entscheidung ohne lokale Fachdaten zu löschen', async () => {
    jest.mocked(clearLegacyStreakMarker).mockClear();
    jest.mocked(deleteOutboxEntries).mockClear();
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: '22023', message: 'gamification_legacy_decision_exists' },
        status: 400,
      }),
    });

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry(
        {
          operationId: 'legacy-duplicate',
          rpc: 'apply_gamification_command',
          args: { p_command: { kind: 'legacy.restart' } },
          confirm: { type: 'legacy_migration' },
        },
        'gamification_command',
        'gamification_legacy_migrations',
      ),
      Date.now(),
      0,
    );

    expect(result.outcome.kind).toBe('discarded');
    expect(clearLegacyStreakMarker).not.toHaveBeenCalled();
    expect(deleteOutboxEntries).toHaveBeenCalledWith(expect.anything(), [1], 'discarded');
    expect(db.runAsync).toHaveBeenCalledTimes(1);
    expect(db.runAsync).toHaveBeenCalledWith(expect.stringContaining('update outbox_history'), [
      '22023: gamification_legacy_decision_exists',
      'gamification_legacy_migrations',
      'row-1',
    ]);
  });

  it('behält andere Ablehnungen einer Legacy-Entscheidung als Fehler bei', async () => {
    jest.mocked(clearLegacyStreakMarker).mockClear();
    jest.mocked(deleteOutboxEntries).mockClear();
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: '22023', message: 'gamification_legacy_inconsistent' },
        status: 400,
      }),
    });

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry(
        {
          operationId: 'legacy-invalid',
          rpc: 'apply_gamification_command',
          args: { p_command: { kind: 'legacy.import' } },
          confirm: { type: 'legacy_migration' },
        },
        'gamification_command',
        'gamification_legacy_migrations',
      ),
      Date.now(),
      0,
    );

    expect(result.outcome.kind).toBe('failed-permanent');
    expect(clearLegacyStreakMarker).not.toHaveBeenCalled();
    expect(deleteOutboxEntries).not.toHaveBeenCalled();
  });

  it('stellt Participation nach permanenter Ablehnung wieder her und löscht Provisional-Zeile', async () => {
    const db = makeDb();
    const supabase = makeSupabase({
      rpcFn: async () => ({
        data: null,
        error: { code: 'P0001', message: 'not allowed' },
        status: 400,
      }),
    });
    const payload: GamificationCommandPayload = {
      operationId: 'op-opt-in',
      rpc: 'apply_gamification_command',
      args: { p_command: { kind: 'personal_participation.enable' } },
    };

    const result = await applyGamificationPush(
      db as never,
      supabase as never,
      makeEntry(payload),
      Date.now(),
      0,
    );

    expect(result.outcome.kind).toBe('failed-permanent');
    expect(db.runAsync).toHaveBeenCalledWith(expect.stringContaining('set state = ?'), [
      'disabled',
      'row-1',
      'enabled',
    ]);
    expect(db.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('participation_revision = 0'),
      ['row-1'],
    );
  });
});
