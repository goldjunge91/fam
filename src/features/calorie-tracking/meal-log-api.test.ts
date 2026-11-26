import type { TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';

import {
  createPrivateMealLogCommand,
  executePrivateMealLogCommand,
  type MealLogEntryInput,
  type PrivateMealLogCommandResult,
  privateMealLogsQueryKey,
} from './api';

const entry: MealLogEntryInput = {
  id: 'entry-1',
  loggedOn: '2026-09-08',
  loggedAt: '2026-09-08T10:00:00.000Z',
  mealType: 'lunch',
  name: 'Salat',
  quantity: 1,
  unit: 'portion',
  kcal: 320,
  proteinG: 12,
  carbsG: 35,
  fatG: 14,
  fiberG: null,
  productId: null,
  childProfileId: null,
};

const secondEntry: MealLogEntryInput = {
  ...entry,
  id: 'entry-2',
  name: 'Brot',
  quantity: 2,
  kcal: 180,
};

const result: PrivateMealLogCommandResult = {
  owner_account_id: 'account-1',
  meal_log_id: 'meal-log-1',
  state: 'active',
  logged_on: '2026-09-08',
  saved_at: '2026-09-08T10:00:00.000Z',
  domain_day: '2026-09-08',
  save_revision: 1,
  source_state: 'active',
  source_type: 'private_meal_log_saved',
  command_kind: 'complete',
  source_occurred_at: '2026-09-08T10:00:00.000Z',
  source_domain_day: '2026-09-08',
  logical_source_key: 'account:account-1:private_meal_log_saved:meal-log-1',
  operation_id: 'operation-1',
  entry_ids: ['entry-1'],
  updated_at: '2026-09-08T10:00:00.000Z',
};

describe('Private-Meal-Log-API', () => {
  it('uses the account-scoped Meal Log Query Key', () => {
    expect(privateMealLogsQueryKey('account-1')).toEqual(['meal-logs', 'account-1']);
  });

  it('sends one whole-log payload with stable IDs and no household scope', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      mealLogId: 'meal-log-1',
      operationId: 'operation-1',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry, secondEntry],
    });

    await expect(executePrivateMealLogCommand(command, client)).resolves.toEqual(result);
    expect(rpc).toHaveBeenCalledWith('save_private_meal_log', {
      p_operation_id: 'operation-1',
      p_meal_log_id: 'meal-log-1',
      p_action: 'save',
      p_occurred_at: '2026-09-08T10:00:00.000Z',
      p_domain_day: '2026-09-08',
      p_timezone_revision: 1,
      p_logged_on: '2026-09-08',
      p_entries: [
        expect.objectContaining({
          id: 'entry-1',
          meal_log_id: 'meal-log-1',
          child_profile_id: null,
        }),
        expect.objectContaining({
          id: 'entry-2',
          meal_log_id: 'meal-log-1',
          child_profile_id: null,
        }),
      ],
    });
  });

  it('reuses the same command payload for a retry', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      mealLogId: 'meal-log-1',
      operationId: 'operation-1',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry],
    });

    await executePrivateMealLogCommand(command, client);
    await executePrivateMealLogCommand(command, client);

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0]).toEqual(rpc.mock.calls[1]);
  });

  it('returns a permanent command error without changing the command', async () => {
    const rpc = jest.fn().mockResolvedValue({
      data: null,
      error: {
        code: '22023',
        message: 'Ein Whole-Log-Save benötigt mindestens eine aktive Position',
      },
      status: 400,
    });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const command = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      mealLogId: 'meal-log-1',
      operationId: 'operation-empty',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry],
    });

    await expect(executePrivateMealLogCommand(command, client)).rejects.toThrow(
      '22023: Ein Whole-Log-Save benötigt mindestens eine aktive Position',
    );
  });

  it('rejects empty, draft, and child logs before an RPC can be sent', () => {
    const input = {
      accountId: 'account-1',
      action: 'save' as const,
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry],
      mealLogId: 'meal-log-invalid',
      operationId: 'operation-invalid',
    };

    expect(() => createPrivateMealLogCommand({ ...input, entries: [] })).toThrow('empty:');
    expect(() => createPrivateMealLogCommand({ ...input, status: 'draft' })).toThrow('draft:');
    expect(() =>
      createPrivateMealLogCommand({
        ...input,
        entries: [{ ...entry, childProfileId: 'child-1' }],
      }),
    ).toThrow('child:');
  });

  it('keeps one source key through edit, delete, and restore commands', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const saved = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'absent',
      mealLogId: 'meal-log-1',
      operationId: 'operation-save',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry, secondEntry],
    });
    const edited = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'active',
      mealLogId: saved.mealLogId,
      operationId: 'operation-edit',
      occurredAt: '2026-09-08T10:05:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [{ ...entry, name: 'Geänderter Salat' }, secondEntry],
    });
    const deleted = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'delete',
      currentState: 'active',
      mealLogId: saved.mealLogId,
      operationId: 'operation-delete',
      occurredAt: '2026-09-08T12:00:00.000Z',
      domainDay: '2026-09-08',
    });
    const restored = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'restore',
      currentState: 'reversed',
      mealLogId: saved.mealLogId,
      operationId: 'operation-restore',
      occurredAt: '2026-09-08T13:00:00.000Z',
      domainDay: '2026-09-08',
    });

    expect(edited.commandKind).toBe('edit');
    expect(edited.sourceOperation).toBeUndefined();
    expect(edited.source.logicalSourceKey).toBe(saved.source.logicalSourceKey);
    expect(deleted.source.logicalSourceKey).toBe(saved.source.logicalSourceKey);
    expect(restored.source.logicalSourceKey).toBe(saved.source.logicalSourceKey);

    await executePrivateMealLogCommand(saved, client);
    await executePrivateMealLogCommand(edited, client);
    await executePrivateMealLogCommand(deleted, client);
    await executePrivateMealLogCommand(restored, client);

    expect(rpc.mock.calls.map(([, args]) => args.p_action)).toEqual([
      'save',
      'save',
      'delete',
      'restore',
    ]);
    expect(rpc.mock.calls[0]?.[1].p_entries).toHaveLength(2);
    expect(rpc.mock.calls[1]?.[1].p_entries).toHaveLength(2);
    expect(rpc.mock.calls[2]?.[1].p_entries).toEqual([]);
    expect(rpc.mock.calls[3]?.[1].p_entries).toEqual([]);
  });

  it('sends the same Meal-Log-ID from two devices with distinct operation IDs', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [result], error: null, status: 200 });
    const client = { rpc } as unknown as TypedSupabaseClient;
    const deviceA = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'absent',
      mealLogId: 'meal-log-shared',
      operationId: 'operation-device-a',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry],
    });
    const deviceB = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'absent',
      mealLogId: 'meal-log-shared',
      operationId: 'operation-device-b',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry],
    });

    expect(deviceA.mealLogId).toBe(deviceB.mealLogId);
    expect(deviceA.operationId).not.toBe(deviceB.operationId);
    expect(deviceA.source.logicalSourceKey).toBe(deviceB.source.logicalSourceKey);
    expect(deviceA.entries[0]?.mealLogId).toBe(deviceB.entries[0]?.mealLogId);
    expect(deviceA.entries[0]).not.toHaveProperty('householdId');

    await executePrivateMealLogCommand(deviceA, client);
    await executePrivateMealLogCommand(deviceB, client);

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0]?.[1].p_meal_log_id).toBe('meal-log-shared');
    expect(rpc.mock.calls[1]?.[1].p_meal_log_id).toBe('meal-log-shared');
    expect(rpc.mock.calls[0]?.[1].p_operation_id).not.toBe(rpc.mock.calls[1]?.[1].p_operation_id);
  });
});
