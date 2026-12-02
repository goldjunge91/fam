import * as Crypto from 'expo-crypto';

import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';

import {
  createMealPlanCompletionCommand,
  executeMealPlanCompletionCommand,
  MealPlanCommandError,
  type MealPlanCompletionAction,
  setMealPlanCompletion,
} from './meal-plan-command';

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));

const result = {
  household_id: 'household-1',
  meal_plan_id: 'plan-1',
  week_start_date: '2026-09-07',
  completion_id: 'completion-1',
  completion_state: 'completed' as const,
  completed_at: '2026-09-08T10:00:00.000Z',
  completion_revision: 1,
  source_state: 'active' as const,
  logical_source_key: 'household:household-1:meal_plan_completed:completion-1',
  source_type: 'meal_plan_completed' as const,
  operation_id: 'operation-1',
  updated_at: '2026-09-08T10:00:00.000Z',
};

describe('Meal-Plan-Completion-Command', () => {
  it('creates the operation ID before the first remote attempt', () => {
    expect(
      createMealPlanCompletionCommand(
        {
          household_id: 'household-1',
          meal_plan_id: 'plan-1',
          week_start_date: '2026-09-07',
          action: 'complete',
        },
        {
          idFactory: () => 'operation-1',
          now: () => '2026-09-08T10:00:00.000Z',
        },
      ),
    ).toEqual({
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-1',
      occurred_at: '2026-09-08T10:00:00.000Z',
    });
  });

  it('reuses the complete command payload for a retry', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-1',
      occurred_at: '2026-09-08T10:00:00.000Z',
    });

    await setMealPlanCompletion(command, client);
    await executeMealPlanCompletionCommand(command, client);

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0]).toEqual(rpc.mock.calls[1]);
    expect(rpc.mock.calls[0]?.[1]).toEqual({
      p_operation_id: 'operation-1',
      p_household_id: 'household-1',
      p_meal_plan_id: 'plan-1',
      p_week_start_date: '2026-09-07',
      p_action: 'complete',
      p_occurred_at: '2026-09-08T10:00:00.000Z',
    });
  });

  it('sendet Reopen und Re-complete als getrennte Gegenwege', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const base = {
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
    };

    await setMealPlanCompletion(
      createMealPlanCompletionCommand({
        ...base,
        action: 'reopen',
        operation_id: 'operation-reopen',
        occurred_at: '2026-09-09T10:00:00.000Z',
      }),
      client,
    );
    await setMealPlanCompletion(
      createMealPlanCompletionCommand({
        ...base,
        action: 'recomplete',
        operation_id: 'operation-recomplete',
        occurred_at: '2026-09-10T10:00:00.000Z',
      }),
      client,
    );

    expect(rpc.mock.calls.map(([, args]) => args.p_action)).toEqual(['reopen', 'recomplete']);
    expect(rpc.mock.calls[0]?.[1]).not.toHaveProperty('p_completion_id');
    expect(rpc.mock.calls[1]?.[1]).not.toHaveProperty('p_completion_id');
  });

  it('übernimmt bei parallelen Geräteaufrufen denselben serverseitigen Abschluss', async () => {
    const rpc = jest
      .fn()
      .mockImplementation(async (_functionName: string, args: { p_operation_id: string }) => ({
        data: [{ ...result, operation_id: args.p_operation_id }],
        error: null,
        status: 200,
      }));
    const client = { rpc } as unknown as TypedSupabaseClient;
    const firstCommand = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-device-a',
      occurred_at: '2026-09-08T10:00:00.000Z',
    });
    const secondCommand = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-device-b',
      occurred_at: '2026-09-08T10:01:00.000Z',
    });

    const [firstResult, secondResult] = await Promise.all([
      setMealPlanCompletion(firstCommand, client),
      setMealPlanCompletion(secondCommand, client),
    ]);

    expect(firstResult.completion_id).toBe(secondResult.completion_id);
    expect(firstResult.logical_source_key).toBe(secondResult.logical_source_key);
    expect(firstResult.operation_id).not.toBe(secondResult.operation_id);
    expect(rpc.mock.calls.map(([, args]) => args.p_operation_id)).toEqual(
      expect.arrayContaining(['operation-device-a', 'operation-device-b']),
    );
  });

  it('returns the server completion ID and logical source key', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'recomplete',
      operation_id: 'operation-restore',
      occurred_at: '2026-09-09T10:00:00.000Z',
    });

    await expect(setMealPlanCompletion(command, client)).resolves.toEqual(result);
    expect(rpc).toHaveBeenCalledWith(
      'set_meal_plan_completion',
      expect.objectContaining({ p_action: 'recomplete' }),
    );
  });

  it('surfaces a permanent server rejection without changing the command', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: null,
      error: { code: '22023', message: 'Ein leerer Meal Plan kann nicht abgeschlossen werden' },
      status: 400,
    });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'empty-plan',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-empty',
      occurred_at: '2026-09-08T10:00:00.000Z',
    });

    await expect(setMealPlanCompletion(command, client)).rejects.toEqual(
      new MealPlanCommandError('22023', 'Ein leerer Meal Plan kann nicht abgeschlossen werden'),
    );
  });

  it('surfaces week expiry as a permanent completion rejection', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: null,
      error: { code: '22023', message: 'Meal-Plan-Woche ist abgelaufen' },
      status: 400,
    });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createMealPlanCompletionCommand({
      household_id: 'household-1',
      meal_plan_id: 'expired-plan',
      week_start_date: '2026-09-07',
      action: 'complete',
      operation_id: 'operation-expired',
      occurred_at: '2026-09-15T10:00:00.000Z',
    });

    await expect(setMealPlanCompletion(command, client)).rejects.toEqual(
      new MealPlanCommandError('22023', 'Meal-Plan-Woche ist abgelaufen'),
    );
    expect(rpc).toHaveBeenCalledWith(
      'set_meal_plan_completion',
      expect.objectContaining({
        p_operation_id: 'operation-expired',
        p_action: 'complete',
        p_occurred_at: '2026-09-15T10:00:00.000Z',
      }),
    );
  });

  it('lehnt eine unbekannte Aktion vor dem ersten RPC ab', () => {
    expect(() =>
      createMealPlanCompletionCommand({
        household_id: 'household-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-09-07',
        action: 'delete' as MealPlanCompletionAction,
      }),
    ).toThrow(
      new MealPlanCommandError('invalid_action', 'Meal-Plan-Completion-Aktion ist nicht erlaubt.'),
    );
  });

  it('friert das Command-Payload für Retry-Sicherheit ein', () => {
    const command = createMealPlanCompletionCommand(
      {
        household_id: 'household-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-09-07',
        action: 'complete',
      },
      {
        idFactory: () => 'operation-1',
        now: () => '2026-09-08T10:00:00.000Z',
      },
    );

    expect(Object.isFrozen(command)).toBe(true);
  });

  it('vergibt für fachlich neue Vorgänge jeweils neue Operation IDs', () => {
    const randomUUID = Crypto.randomUUID as jest.Mock;
    randomUUID.mockReturnValueOnce('uuid-first').mockReturnValueOnce('uuid-second');
    const base = {
      household_id: 'household-1',
      meal_plan_id: 'plan-1',
      week_start_date: '2026-09-07',
      action: 'complete' as const,
    };

    const first = createMealPlanCompletionCommand(base);
    const second = createMealPlanCompletionCommand(base);

    expect(first.operation_id).toBe('uuid-first');
    expect(second.operation_id).toBe('uuid-second');
    expect(first.operation_id).not.toBe(second.operation_id);
  });
});
