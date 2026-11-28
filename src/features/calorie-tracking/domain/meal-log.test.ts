import {
  classifyMealLogSave,
  createMealLogIdentity,
  createPrivateMealLogCommand,
  isQualifyingMealLog,
  type MealLogEntryInput,
} from './meal-log';

const entry = (overrides: Partial<MealLogEntryInput> = {}): MealLogEntryInput => ({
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
  ...overrides,
});

describe('Private Meal Log Domain', () => {
  it('creates the Meal-Log-ID before the operation ID', () => {
    const ids = ['meal-log-1', 'operation-1'];

    expect(createMealLogIdentity(() => ids.shift() ?? 'missing')).toEqual({
      mealLogId: 'meal-log-1',
      operationId: 'operation-1',
    });
    expect(() => createMealLogIdentity(() => 'same-id')).toThrow('müssen verschieden sein');
  });

  it('groups every active adult position under one account source', () => {
    const command = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry(), entry({ id: 'entry-2', name: 'Brot' })],
      timezoneRevision: 3,
      idFactory: (() => {
        const ids = ['meal-log-1', 'operation-1'];
        return () => ids.shift() ?? 'missing';
      })(),
    });

    expect(command.source.sourceType).toBe('private_meal_log_saved');
    expect(command.source.scopeType).toBe('account');
    expect(command.source.scopeId).toBe('account-1');
    expect(command.source.sourceCompletionId).toBe('meal-log-1');
    expect(command.sourceOperation?.action).toBe('complete');
    expect(command.sourceOperation?.payload).toEqual(
      expect.objectContaining({ timezoneRevision: 3 }),
    );
    expect(command.entries).toEqual([
      expect.objectContaining({ id: 'entry-1', mealLogId: 'meal-log-1' }),
      expect.objectContaining({ id: 'entry-2', mealLogId: 'meal-log-1' }),
    ]);
  });

  it('rejects equal Meal-Log and Operation IDs on every command identity path', () => {
    const input = {
      accountId: 'account-1',
      action: 'save' as const,
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry()],
    };

    expect(() =>
      createPrivateMealLogCommand({
        ...input,
        mealLogId: 'same-id',
        operationId: 'same-id',
      }),
    ).toThrow('müssen verschieden sein');
    expect(() =>
      createPrivateMealLogCommand({
        ...input,
        mealLogId: 'same-id',
        idFactory: () => 'same-id',
      }),
    ).toThrow('müssen verschieden sein');
    expect(() =>
      createPrivateMealLogCommand({
        ...input,
        operationId: 'same-id',
        idFactory: () => 'same-id',
      }),
    ).toThrow('müssen verschieden sein');
  });

  it('rejects empty, draft, partial, inactive, and child logs', () => {
    expect(classifyMealLogSave({ entries: [] })).toBe('empty');
    expect(classifyMealLogSave({ entries: [entry()], status: 'draft' })).toBe('draft');
    expect(classifyMealLogSave({ entries: [entry()], isPartial: true })).toBe('partial');
    expect(classifyMealLogSave({ entries: [entry({ active: false })] })).toBe('inactive');
    expect(classifyMealLogSave({ entries: [entry({ childProfileId: 'child-1' })] })).toBe('child');
    expect(classifyMealLogSave({ entries: [entry()], entryAction: true })).toBe('entry');

    expect(isQualifyingMealLog({ entries: [entry()] })).toBe(true);
    expect(isQualifyingMealLog({ entries: [entry({ childProfileId: 'child-1' })] })).toBe(false);

    expect(() =>
      createPrivateMealLogCommand({
        accountId: 'account-1',
        action: 'save',
        occurredAt: '2026-09-08T10:00:00.000Z',
        domainDay: '2026-09-08',
        loggedOn: '2026-09-08',
        entries: [],
        mealLogId: 'meal-log-empty',
        operationId: 'operation-empty',
      }),
    ).toThrow('empty:');
    expect(() =>
      createPrivateMealLogCommand({
        accountId: 'account-1',
        action: 'save',
        occurredAt: '2026-09-08T10:00:00.000Z',
        domainDay: '2026-09-08',
        loggedOn: '2026-09-08',
        entries: [entry(), entry()],
        mealLogId: 'meal-log-duplicate',
        operationId: 'operation-duplicate',
      }),
    ).toThrow('Food-Entry-ID doppelt');
    expect(() =>
      createPrivateMealLogCommand({
        accountId: 'account-1',
        action: 'save',
        entryAction: true,
        occurredAt: '2026-09-08T10:00:00.000Z',
        domainDay: '2026-09-08',
        loggedOn: '2026-09-08',
        entries: [entry()],
        mealLogId: 'meal-log-entry',
        operationId: 'operation-entry',
      }),
    ).toThrow('entry:');
  });

  it('keeps one source ID through edit, delete, and restore', () => {
    const saved = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'absent',
      occurredAt: '2026-09-08T10:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry()],
      mealLogId: 'meal-log-1',
      operationId: 'operation-save',
    });
    const edited = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'save',
      currentState: 'active',
      occurredAt: '2026-09-08T11:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      entries: [entry({ name: 'Geänderter Salat' })],
      mealLogId: saved.mealLogId,
      operationId: 'operation-edit',
    });
    const deleted = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'delete',
      currentState: 'active',
      occurredAt: '2026-09-08T12:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      mealLogId: saved.mealLogId,
      operationId: 'operation-delete',
    });
    const restored = createPrivateMealLogCommand({
      accountId: 'account-1',
      action: 'restore',
      currentState: 'reversed',
      occurredAt: '2026-09-08T13:00:00.000Z',
      domainDay: '2026-09-08',
      loggedOn: '2026-09-08',
      mealLogId: saved.mealLogId,
      operationId: 'operation-restore',
    });

    expect(edited.sourceOperation).toBeUndefined();
    expect(edited.source.sourceCompletionId).toBe(saved.source.sourceCompletionId);
    expect(deleted.sourceOperation?.action).toBe('reverse');
    expect(restored.sourceOperation?.action).toBe('restore');
    expect(deleted.source.logicalSourceKey).toBe(saved.source.logicalSourceKey);
    expect(restored.source.logicalSourceKey).toBe(saved.source.logicalSourceKey);
  });

  it('classifies direct entry actions without a Meal-Log outcome', () => {
    expect(classifyMealLogSave({ entries: [entry()], entryAction: true })).toBe('entry');
  });

  it('rejects invalid state transitions and entry payloads on delete and restore', () => {
    const base = {
      accountId: 'account-1',
      occurredAt: '2026-09-08T12:00:00.000Z',
      domainDay: '2026-09-08',
      mealLogId: 'meal-log-1',
      operationId: 'operation-1',
    };

    expect(() =>
      createPrivateMealLogCommand({ ...base, action: 'delete', currentState: 'absent' }),
    ).toThrow('Nur ein aktives Meal Log kann gelöscht werden');
    expect(() =>
      createPrivateMealLogCommand({ ...base, action: 'restore', currentState: 'active' }),
    ).toThrow('Nur ein gelöschtes Meal Log kann restauriert werden');
    expect(() =>
      createPrivateMealLogCommand({
        ...base,
        action: 'save',
        currentState: 'reversed',
        loggedOn: '2026-09-08',
        entries: [entry()],
      }),
    ).toThrow('muss zuerst restauriert werden');
    expect(() =>
      createPrivateMealLogCommand({
        ...base,
        action: 'delete',
        currentState: 'active',
        entries: [entry()],
      }),
    ).toThrow('Delete und Restore benötigen keine Einzel-Entry-Aktion');
  });
});
