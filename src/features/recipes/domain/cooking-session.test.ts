import {
  type CookingSessionCommand,
  type CookingSessionPersistence,
  createCookingSessionDomain,
  createMemoryCookingSessionPersistence,
  executeCookingSessionCommand,
} from './cooking-session';

const mockGetEncryptedAccountStorage = jest.fn();

jest.mock('@/lib/storage/local-account-storage', () => ({
  getEncryptedAccountStorage: (userId: string) => mockGetEncryptedAccountStorage(userId),
}));

function createDomain(
  persistence: CookingSessionPersistence,
  dispatchCommand: (command: CookingSessionCommand) => Promise<{ status: 'accepted' | 'pending' }>,
  ids: string[] = ['session-1', 'evidence-1', 'operation-1', 'operation-2', 'operation-3'],
) {
  return createCookingSessionDomain({
    accountId: 'account-1',
    persistence,
    dispatchCommand,
    idFactory: () => {
      const id = ids.shift();
      if (!id) throw new Error('Test-ID fehlt.');
      return id;
    },
    now: () => new Date('2026-09-04T10:00:00.000Z'),
  });
}

describe('Cooking Session Domain', () => {
  it('bewahrt die Session-ID beim Remount und speichert Evidence vor dem Command', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      const state = await persistence.load();
      expect(state.sessions[command.evidence.sessionId]?.completionEvidence).toEqual(
        command.evidence,
      );
      commands.push(command);
      return { status: 'accepted' as const };
    });

    const firstDomain = createDomain(persistence, dispatchCommand);
    const started = await firstDomain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    const remountedDomain = createDomain(persistence, dispatchCommand, [
      'unused-session',
      'unused-evidence',
      'unused-operation',
    ]);
    const remounted = await remountedDomain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    expect(remounted.sessionId).toBe(started.sessionId);
    expect(commands).toHaveLength(0);

    const completed = await remountedDomain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    expect(completed.state).toBe('completed');
    expect(completed.completionEvidence).toEqual(
      expect.objectContaining({
        sessionId: started.sessionId,
        householdId: 'household-1',
        recipeId: 'recipe-1',
        completedAt: '2026-09-04T10:30:00.000Z',
      }),
    );
    expect(commands[0]?.operation.action).toBe('complete');
    expect(commands[0]?.operation.source.sourceType).toBe('cooking_session_completed');
    expect(commands[0]?.operation.source.scopeId).toBe('household-1');
  });

  it('erzeugt beim Öffnen, Remount und ohne Evidence keinen Source-Befehl', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const dispatchCommand = jest.fn(async () => ({ status: 'accepted' as const }));
    const firstDomain = createDomain(persistence, dispatchCommand);
    const started = await firstDomain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    const remountedDomain = createDomain(persistence, dispatchCommand, [
      'unused-session',
      'unused-evidence',
      'unused-operation',
    ]);
    const remounted = await remountedDomain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    expect(remounted.sessionId).toBe(started.sessionId);
    expect(remounted.state).toBe('active');
    expect(remounted.completionEvidence).toBeNull();
    await expect(remountedDomain.reopenSession({ sessionId: started.sessionId })).rejects.toThrow(
      'ohne Abschluss-Evidence',
    );
    await expect(
      remountedDomain.recompleteSession({ sessionId: started.sessionId }),
    ).rejects.toThrow('ohne Abschluss-Evidence');
    expect(dispatchCommand).not.toHaveBeenCalled();
  });

  it('führt Reopen als Reversal und Re-complete als Restoration derselben Quelle aus', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      commands.push(command);
      return { status: 'accepted' as const };
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });
    const reopened = await domain.reopenSession({ sessionId: started.sessionId });
    const restored = await domain.recompleteSession({ sessionId: started.sessionId });

    expect(reopened.state).toBe('reopened');
    expect(restored.state).toBe('completed');
    expect(commands.map(({ operation }) => operation.action)).toEqual([
      'complete',
      'reverse',
      'restore',
    ]);
    expect(commands[1]?.operation.source.logicalSourceKey).toBe(
      commands[0]?.operation.source.logicalSourceKey,
    );
    expect(commands[2]?.operation.source.logicalSourceKey).toBe(
      commands[0]?.operation.source.logicalSourceKey,
    );
    expect(commands[1]?.operation.operationId).not.toBe(commands[0]?.operation.operationId);
    expect(commands[2]?.operation.operationId).not.toBe(commands[1]?.operation.operationId);
    expect(commands[1]?.evidence.sessionId).toBe(started.sessionId);
    expect(commands[2]?.evidence.sessionId).toBe(started.sessionId);
    expect(commands[1]?.evidence.evidenceId).toBe(commands[0]?.evidence.evidenceId);
    expect(commands[2]?.evidence.evidenceId).toBe(commands[0]?.evidence.evidenceId);
  });

  it('verwendet dieselbe Completion-Operation bei einem Retry nach einem Transportfehler', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    let attempts = 0;
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      commands.push(command);
      attempts += 1;
      if (attempts === 1) throw new Error('Transport verloren');
      return { status: 'accepted' as const };
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });
    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    expect(dispatchCommand).toHaveBeenCalledTimes(2);
    expect(commands[1]?.operation.operationId).toBe(commands[0]?.operation.operationId);
    expect(commands[1]?.operation.source.logicalSourceKey).toBe(
      commands[0]?.operation.source.logicalSourceKey,
    );
    expect(commands[1]?.evidence.sessionId).toBe(started.sessionId);
    expect(commands[1]?.evidence.evidenceId).toBe(commands[0]?.evidence.evidenceId);
  });

  it('behält bei parallelen Geräten eine logische Source-Outcome-Quelle', async () => {
    const deviceAPersistence = createMemoryCookingSessionPersistence();
    const projectedOutcomes = new Map<string, CookingSessionCommand>();
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      projectedOutcomes.set(command.operation.source.logicalSourceKey, command);
      return { status: 'accepted' as const };
    });
    const deviceA = createDomain(deviceAPersistence, dispatchCommand, [
      'session-1',
      'evidence-a',
      'operation-a',
    ]);
    const deviceAStarted = await deviceA.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    const deviceB = createDomain(
      createMemoryCookingSessionPersistence(await deviceAPersistence.load()),
      dispatchCommand,
      ['evidence-b', 'operation-b'],
    );
    const deviceBStarted = await deviceB.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    await Promise.all([
      deviceA.completeSession({
        sessionId: deviceAStarted.sessionId,
        completedAt: '2026-09-04T10:30:00.000Z',
        domainDay: '2026-09-04',
      }),
      deviceB.completeSession({
        sessionId: deviceBStarted.sessionId,
        completedAt: '2026-09-04T10:30:00.000Z',
        domainDay: '2026-09-04',
      }),
    ]);

    expect(deviceBStarted.sessionId).toBe(deviceAStarted.sessionId);
    expect(dispatchCommand).toHaveBeenCalledTimes(2);
    expect(
      new Set(dispatchCommand.mock.calls.map(([command]) => command.operation.operationId)),
    ).toEqual(new Set(['operation-a', 'operation-b']));
    expect(
      new Set(dispatchCommand.mock.calls.map(([command]) => command.evidence.sessionId)),
    ).toEqual(new Set(['session-1']));
    expect(projectedOutcomes.has('household:household-1:cooking_session_completed:session-1')).toBe(
      true,
    );
    expect(projectedOutcomes.size).toBe(1);
  });

  it('erzeugt nach einem bestätigten Abschluss später eine neue Session-ID', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const domain = createDomain(persistence, async () => ({ status: 'accepted' as const }), [
      'session-1',
      'evidence-1',
      'operation-1',
      'session-2',
    ]);
    const first = await domain.startSession({ householdId: 'household-1', recipeId: 'recipe-1' });
    await domain.completeSession({
      sessionId: first.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    const later = await domain.startSession({ householdId: 'household-1', recipeId: 'recipe-1' });

    expect(later.sessionId).toBe('session-2');
    expect(later.sessionId).not.toBe(first.sessionId);
  });

  it('bewahrt Source-Erfolg bei projection_pending und wiederholt denselben Payload', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      commands.push(command);
      return { status: commands.length === 1 ? ('pending' as const) : ('accepted' as const) };
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    const first = await domain.completeSession({ sessionId: started.sessionId });
    const retried = await domain.completeSession({ sessionId: started.sessionId });

    expect(first.state).toBe('completed');
    expect(first.commands[0]?.delivery).toBe('pending');
    expect(retried.commands[0]?.delivery).toBe('accepted');
    expect(commands[1]?.operation.operationId).toBe(commands[0]?.operation.operationId);
    expect(commands[1]?.operation.payloadDigest).toBe(commands[0]?.operation.payloadDigest);
    expect(commands[1]?.operation.payload).toEqual(commands[0]?.operation.payload);
  });

  it('sendet den Source-Command mit der RPC-Aktion und akzeptiert projection_pending', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    let command: CookingSessionCommand | undefined;
    const domain = createDomain(persistence, async (next) => {
      command = next;
      return { status: 'accepted' as const };
    });
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    await domain.completeSession({ sessionId: started.sessionId });

    const rpc = jest.fn(async () => ({
      data: { resultCode: 'projection_pending' },
      error: null,
    }));
    const client = { rpc } as unknown as Parameters<typeof executeCookingSessionCommand>[1];
    await expect(
      executeCookingSessionCommand(command as CookingSessionCommand, client),
    ).resolves.toEqual({
      status: 'pending',
    });
    expect(rpc).toHaveBeenCalledWith(
      'complete_cooking_session',
      expect.objectContaining({
        p_action: 'complete',
        p_household_id: 'household-1',
        p_cooking_session_id: 'session-1',
        p_payload: command?.operation.payload,
      }),
    );
  });
});

describe('Cooking Session Gegenweg und Fehlergrenzen', () => {
  it('verwendet bei einem Reopen-Retry denselben Reversal-Befehl', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    let reopenAttempts = 0;
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      commands.push(command);
      if (command.action === 'reverse') {
        reopenAttempts += 1;
        if (reopenAttempts === 1) throw new Error('Transport verloren');
      }
      return { status: 'accepted' as const };
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    const failed = await domain.reopenSession({ sessionId: started.sessionId });
    const retried = await domain.reopenSession({ sessionId: started.sessionId });

    expect(failed.commands[failed.commands.length - 1]?.delivery).toBe('pending');
    expect(retried.commands[retried.commands.length - 1]?.delivery).toBe('accepted');
    const reversals = commands.filter(({ action }) => action === 'reverse');
    expect(reversals).toHaveLength(2);
    expect(reversals[1]?.operation.operationId).toBe(reversals[0]?.operation.operationId);
    expect(reversals[1]?.operation.payloadDigest).toBe(reversals[0]?.operation.payloadDigest);
    expect(reversals[1]?.operation.payload).toEqual(reversals[0]?.operation.payload);
    expect(reversals[1]?.operation.source.logicalSourceKey).toBe(
      'household:household-1:cooking_session_completed:session-1',
    );
  });

  it('verwendet bei einem Re-complete-Retry denselben Restoration-Befehl', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const commands: CookingSessionCommand[] = [];
    let recompleteAttempts = 0;
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      commands.push(command);
      if (command.action === 'restore') {
        recompleteAttempts += 1;
        if (recompleteAttempts === 1) throw new Error('Transport verloren');
      }
      return { status: 'accepted' as const };
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });
    await domain.reopenSession({ sessionId: started.sessionId });

    const failed = await domain.recompleteSession({ sessionId: started.sessionId });
    const retried = await domain.recompleteSession({ sessionId: started.sessionId });

    expect(failed.state).toBe('completed');
    expect(failed.commands[failed.commands.length - 1]?.delivery).toBe('pending');
    expect(retried.commands[retried.commands.length - 1]?.delivery).toBe('accepted');
    const restorations = commands.filter(({ action }) => action === 'restore');
    expect(restorations).toHaveLength(2);
    expect(restorations[1]?.operation.operationId).toBe(restorations[0]?.operation.operationId);
    expect(restorations[1]?.operation.payloadDigest).toBe(restorations[0]?.operation.payloadDigest);
    expect(restorations[1]?.operation.payload).toEqual(restorations[0]?.operation.payload);
    expect(restorations[1]?.evidence.evidenceId).toBe(commands[0]?.evidence.evidenceId);
  });

  it('bewahrt Abschluss und Evidence bei einem fehlgeschlagenen Gamification-Write', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const dispatchCommand = jest.fn(async () => {
      throw new Error('Gamification nicht erreichbar');
    });
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    const completed = await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    expect(completed.state).toBe('completed');
    expect(completed.completionEvidence).not.toBeNull();
    expect(completed.commands[0]?.delivery).toBe('pending');

    // Der Source-Abschluss und seine Evidence bleiben trotz des Fehlers dauerhaft gespeichert.
    const stored = await persistence.load();
    const storedRecord = stored.sessions[started.sessionId];
    expect(storedRecord?.state).toBe('completed');
    expect(storedRecord?.completionEvidence).toEqual(completed.completionEvidence);
    expect(storedRecord?.completionOperation?.operationId).toBe(
      completed.completionOperation?.operationId,
    );
  });

  it('nutzt beim Wiedereintritt in eine geöffnete Session dieselbe Session-ID', async () => {
    const persistence = createMemoryCookingSessionPersistence();
    const dispatchCommand = jest.fn(async () => ({ status: 'accepted' as const }));
    const domain = createDomain(persistence, dispatchCommand);
    const started = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    await domain.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });
    await domain.reopenSession({ sessionId: started.sessionId });
    const dispatchCount = dispatchCommand.mock.calls.length;

    // Ein Reopen ist kein neuer Kochvorgang: der Wiedereintritt behält die logische Quelle.
    const reentered = await domain.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });

    expect(reentered.sessionId).toBe(started.sessionId);
    expect(reentered.state).toBe('reopened');
    expect(dispatchCommand).toHaveBeenCalledTimes(dispatchCount);
  });

  it('behält auf dem Gegenweg über zwei Geräte eine logische Quelle', async () => {
    const deviceAPersistence = createMemoryCookingSessionPersistence();
    const projectedOutcomes = new Map<string, CookingSessionCommand>();
    let reopenAttempts = 0;
    const dispatchCommand = jest.fn(async (command: CookingSessionCommand) => {
      if (command.action === 'reverse') {
        reopenAttempts += 1;
        if (reopenAttempts === 1) throw new Error('Transport verloren');
      }
      projectedOutcomes.set(command.operation.source.logicalSourceKey, command);
      return { status: 'accepted' as const };
    });
    const deviceA = createDomain(deviceAPersistence, dispatchCommand, [
      'session-1',
      'evidence-a',
      'operation-a',
    ]);
    const started = await deviceA.startSession({
      householdId: 'household-1',
      recipeId: 'recipe-1',
    });
    await deviceA.completeSession({
      sessionId: started.sessionId,
      completedAt: '2026-09-04T10:30:00.000Z',
      domainDay: '2026-09-04',
    });

    const deviceB = createDomain(
      createMemoryCookingSessionPersistence(await deviceAPersistence.load()),
      dispatchCommand,
      ['operation-b'],
    );
    const failed = await deviceB.reopenSession({ sessionId: started.sessionId });
    const retried = await deviceB.reopenSession({ sessionId: started.sessionId });

    expect(failed.commands[failed.commands.length - 1]?.delivery).toBe('pending');
    expect(retried.commands[retried.commands.length - 1]?.delivery).toBe('accepted');
    expect(projectedOutcomes.size).toBe(1);
    expect(
      projectedOutcomes.get('household:household-1:cooking_session_completed:session-1')?.action,
    ).toBe('reverse');
    const reversals = dispatchCommand.mock.calls.filter(
      ([command]) => command.action === 'reverse',
    );
    expect(new Set(reversals.map(([command]) => command.operation.operationId))).toEqual(
      new Set(['operation-b']),
    );
    expect(
      new Set(dispatchCommand.mock.calls.map(([command]) => command.evidence.evidenceId)),
    ).toEqual(new Set(['evidence-a']));
  });

  it('schlägt bei beschädigter oder unbekannter Evidence fehl und erzeugt keine Projektion', async () => {
    const dispatchCommand = jest.fn(async () => ({ status: 'accepted' as const }));
    const corruptedStorage = {
      getString: () => 'kein-json',
      set: jest.fn(),
      remove: jest.fn(),
    };
    mockGetEncryptedAccountStorage.mockResolvedValue(corruptedStorage);
    const corruptedDomain = createCookingSessionDomain({
      accountId: 'account-1',
      dispatchCommand,
    });

    await expect(
      corruptedDomain.startSession({ householdId: 'household-1', recipeId: 'recipe-1' }),
    ).rejects.toThrow('beschädigt');

    const unknownVersionStorage = {
      getString: () => JSON.stringify({ version: 2 }),
      set: jest.fn(),
      remove: jest.fn(),
    };
    mockGetEncryptedAccountStorage.mockResolvedValue(unknownVersionStorage);
    const unknownVersionDomain = createCookingSessionDomain({
      accountId: 'account-1',
      dispatchCommand,
    });

    await expect(
      unknownVersionDomain.startSession({ householdId: 'household-1', recipeId: 'recipe-1' }),
    ).rejects.toThrow('unbekannte Version');
    expect(dispatchCommand).not.toHaveBeenCalled();
    expect(corruptedStorage.set).not.toHaveBeenCalled();
    expect(unknownVersionStorage.set).not.toHaveBeenCalled();
  });
});
