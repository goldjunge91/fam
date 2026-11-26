import * as Crypto from 'expo-crypto';

import {
  assertDomainDay,
  assertOperationId,
  assertStableGamificationId,
  assertUtcTimestamp,
  createGamificationOperation,
  type DomainDay,
  type GamificationOperation,
  type GamificationSourceAction,
  type OperationId,
  type StableGamificationId,
  type UtcTimestamp,
} from '@/features/gamification/domain';
import { getSupabase, type TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import { getEncryptedAccountStorage } from '@/lib/storage/local-account-storage';

export const COOKING_SESSION_EVIDENCE_STORAGE_KEY = 'fam.gamification.cooking-sessions.v1';
export const COOKING_SESSION_SOURCE_TYPE = 'cooking_session_completed' as const;

export type CookingSessionState = 'active' | 'completed' | 'reopened';
export type CookingSessionCommandDelivery = 'pending' | 'accepted';

export type CookingSessionCompletionEvidence = {
  readonly evidenceId: StableGamificationId;
  readonly sessionId: StableGamificationId;
  readonly householdId: StableGamificationId;
  readonly recipeId: StableGamificationId;
  readonly startedAt: UtcTimestamp;
  readonly completedAt: UtcTimestamp;
  readonly domainDay: DomainDay;
  readonly timezoneRevision: number;
};

export type CookingSessionSourceCommand = {
  readonly kind: 'complete_cooking_session';
  readonly action: GamificationSourceAction;
  readonly operation: GamificationOperation;
  readonly evidence: CookingSessionCompletionEvidence;
  readonly timezoneRevision: number;
};

export type CookingSessionCommand = CookingSessionSourceCommand;

export type CookingSessionCommandResult = {
  readonly status: 'accepted' | 'pending';
};

type CookingSessionRpcResponse = {
  readonly data:
    | { readonly resultCode?: string; readonly result_code?: string }
    | readonly { readonly resultCode?: string; readonly result_code?: string }[]
    | null;
  readonly error: { readonly code?: string; readonly message: string } | null;
};

type CookingSessionRpc = (
  functionName: 'complete_cooking_session',
  args: {
    readonly p_operation_id: string;
    readonly p_household_id: string;
    readonly p_cooking_session_id: string;
    readonly p_recipe_id: string;
    readonly p_action: 'complete' | 'reopen' | 'recomplete';
    readonly p_evidence_id: string;
    readonly p_started_at: string;
    readonly p_completed_at: string;
    readonly p_domain_day: string;
    readonly p_timezone_revision: number;
    readonly p_payload: Record<string, unknown>;
  },
) => PromiseLike<CookingSessionRpcResponse>;

export type CookingSessionCommandRecord = {
  readonly command: CookingSessionSourceCommand;
  readonly delivery: CookingSessionCommandDelivery;
};

export type CookingSessionRecord = {
  readonly sessionId: StableGamificationId;
  readonly householdId: StableGamificationId;
  readonly recipeId: StableGamificationId;
  readonly startedAt: UtcTimestamp;
  readonly state: CookingSessionState;
  readonly completionEvidence: CookingSessionCompletionEvidence | null;
  readonly completionOperation: GamificationOperation | null;
  readonly reversalOperation: GamificationOperation | null;
  readonly restorationOperation: GamificationOperation | null;
  readonly commands: readonly CookingSessionCommandRecord[];
};

export type CookingSessionPersistenceState = {
  readonly version: 1;
  readonly currentSessionByRecipe: Readonly<Record<string, string>>;
  readonly sessions: Readonly<Record<string, CookingSessionRecord>>;
};

export interface CookingSessionPersistence {
  load(): Promise<CookingSessionPersistenceState>;
  save(state: CookingSessionPersistenceState): Promise<void>;
}

export type CookingSessionCommandDispatcher = (
  command: CookingSessionSourceCommand,
) => Promise<CookingSessionCommandResult | undefined>;

export type CreateCookingSessionDomainOptions = {
  readonly accountId: string;
  readonly persistence?: CookingSessionPersistence;
  readonly dispatchCommand?: CookingSessionCommandDispatcher;
  readonly idFactory?: () => string;
  readonly now?: () => Date;
};

export type StartCookingSessionInput = {
  readonly householdId: string;
  readonly recipeId: string;
  readonly timeZone?: string;
};

export type CompleteCookingSessionInput = {
  readonly sessionId: string;
  readonly completedAt?: string;
  readonly domainDay?: string;
  readonly timeZone?: string;
  readonly timezoneRevision?: number;
};

export type CookingSessionActionInput = {
  readonly sessionId: string;
};

const EMPTY_PERSISTENCE_STATE: CookingSessionPersistenceState = Object.freeze({
  version: 1,
  currentSessionByRecipe: Object.freeze({}),
  sessions: Object.freeze({}),
});

function clonePersistenceState(
  state: CookingSessionPersistenceState,
): CookingSessionPersistenceState {
  return JSON.parse(JSON.stringify(state)) as CookingSessionPersistenceState;
}

function assertAccountId(accountId: string): StableGamificationId {
  return assertStableGamificationId(accountId, 'Account ID');
}

function assertSessionId(sessionId: string): StableGamificationId {
  return assertStableGamificationId(sessionId, 'Cooking Session ID');
}

function assertRecipeId(recipeId: string): StableGamificationId {
  return assertStableGamificationId(recipeId, 'Recipe ID');
}

function assertHouseholdId(householdId: string): StableGamificationId {
  return assertStableGamificationId(householdId, 'Household ID');
}

function assertTimezoneRevision(value: number | undefined): number {
  const revision = value ?? 1;
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new Error('Timezone Revision muss positiv und ganzzahlig sein.');
  }
  return revision;
}

function recipeKey(householdId: StableGamificationId, recipeId: StableGamificationId): string {
  return `${householdId}:${recipeId}`;
}

function currentIso(now: () => Date): UtcTimestamp {
  return assertUtcTimestamp(now().toISOString(), 'Zeitpunkt');
}

function domainDayFor(
  occurredAt: UtcTimestamp,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): DomainDay {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(occurredAt));
    const values = new Map(parts.map(({ type, value }) => [type, value]));
    return assertDomainDay(`${values.get('year')}-${values.get('month')}-${values.get('day')}`);
  } catch {
    return assertDomainDay(occurredAt.slice(0, 10));
  }
}

function sourceInput(record: CookingSessionRecord) {
  return {
    scopeType: 'household' as const,
    scopeId: record.householdId,
    ownerType: 'household' as const,
    ownerId: record.householdId,
    sourceType: COOKING_SESSION_SOURCE_TYPE,
    sourceCompletionId: record.sessionId,
  };
}

function operationFor(
  record: CookingSessionRecord,
  evidence: CookingSessionCompletionEvidence,
  action: GamificationSourceAction,
  accountId: StableGamificationId,
  idFactory: () => string,
  now: () => Date,
): GamificationOperation {
  return createGamificationOperation({
    action,
    currentState: action === 'complete' ? 'absent' : action === 'reverse' ? 'active' : 'reversed',
    source: sourceInput(record),
    occurredAt: evidence.completedAt,
    domainDay: evidence.domainDay,
    createdAt: currentIso(now),
    actorAccountId: accountId,
    idFactory: () => assertOperationId(idFactory()),
    payload: {
      evidenceId: evidence.evidenceId,
      cookingSessionId: evidence.sessionId,
      householdId: evidence.householdId,
      recipeId: evidence.recipeId,
      startedAt: evidence.startedAt,
      completedAt: evidence.completedAt,
      domainDay: evidence.domainDay,
      timezoneRevision: evidence.timezoneRevision,
      sourceType: COOKING_SESSION_SOURCE_TYPE,
    },
  });
}

function assertDistinctOperationAndEvidence(
  operation: GamificationOperation,
  evidence: CookingSessionCompletionEvidence,
): void {
  if (operation.operationId.toString() === evidence.evidenceId.toString()) {
    throw new Error('Evidence ID und Operation ID müssen verschieden sein.');
  }
}

function commandFor(
  action: GamificationSourceAction,
  operation: GamificationOperation,
  evidence: CookingSessionCompletionEvidence,
): CookingSessionSourceCommand {
  return Object.freeze({
    kind: 'complete_cooking_session',
    action,
    operation,
    evidence,
    timezoneRevision: evidence.timezoneRevision,
  });
}

function findCommand(
  record: CookingSessionRecord,
  operationId: OperationId,
): CookingSessionCommandRecord | undefined {
  return record.commands.find(({ command }) => command.operation.operationId === operationId);
}

function replaceCommand(
  record: CookingSessionRecord,
  operationId: OperationId,
  delivery: CookingSessionCommandDelivery,
): CookingSessionRecord {
  return {
    ...record,
    commands: record.commands.map((entry) =>
      entry.command.operation.operationId === operationId ? { ...entry, delivery } : entry,
    ),
  };
}

function withCommand(
  record: CookingSessionRecord,
  command: CookingSessionSourceCommand,
): CookingSessionRecord {
  return {
    ...record,
    commands: [...record.commands, { command, delivery: 'pending' }],
  };
}

function hasPendingCommand(record: CookingSessionRecord): boolean {
  return record.commands.some(({ delivery }) => delivery === 'pending');
}

function recordWithSession(
  state: CookingSessionPersistenceState,
  record: CookingSessionRecord,
): CookingSessionPersistenceState {
  return {
    ...state,
    sessions: { ...state.sessions, [record.sessionId]: record },
  };
}

function getStoredSession(
  state: CookingSessionPersistenceState,
  sessionId: StableGamificationId,
): CookingSessionRecord {
  const record = state.sessions[sessionId];
  if (!record) throw new Error('Cooking Session nicht gefunden.');
  return record;
}

export async function executeCookingSessionCommand(
  command: CookingSessionSourceCommand,
  client: TypedSupabaseClient = getSupabase(),
): Promise<CookingSessionCommandResult> {
  const rpc = client.rpc.bind(client) as unknown as CookingSessionRpc;
  const action =
    command.action === 'reverse'
      ? 'reopen'
      : command.action === 'restore'
        ? 'recomplete'
        : 'complete';
  const response = await rpc('complete_cooking_session', {
    p_operation_id: command.operation.operationId,
    p_household_id: command.evidence.householdId,
    p_cooking_session_id: command.evidence.sessionId,
    p_recipe_id: command.evidence.recipeId,
    p_action: action,
    p_evidence_id: command.evidence.evidenceId,
    p_started_at: command.evidence.startedAt,
    p_completed_at: command.evidence.completedAt,
    p_domain_day: command.evidence.domainDay,
    p_timezone_revision: command.timezoneRevision,
    p_payload: command.operation.payload,
  });

  if (response.error) {
    throw new Error(
      `${response.error.code ?? 'cooking_session_command_failed'}: ${response.error.message}`,
    );
  }

  const result = Array.isArray(response.data) ? response.data[0] : response.data;
  const resultCode = result?.resultCode ?? result?.result_code;
  if (!resultCode) {
    throw new Error('Der Cooking-Session-Command lieferte kein Ergebnis.');
  }

  return { status: resultCode === 'projection_pending' ? 'pending' : 'accepted' };
}

async function loadPersistence(
  persistence: CookingSessionPersistence,
): Promise<CookingSessionPersistenceState> {
  const state = await persistence.load();
  if (state.version !== 1) throw new Error('Unbekannte Cooking-Session-Evidence-Version.');
  return state;
}

function accepted(result: CookingSessionCommandResult | undefined): boolean {
  return result === undefined || result.status === 'accepted';
}

export function createMemoryCookingSessionPersistence(
  initialState: CookingSessionPersistenceState = EMPTY_PERSISTENCE_STATE,
): CookingSessionPersistence {
  let state = clonePersistenceState(initialState);
  return {
    async load() {
      return clonePersistenceState(state);
    },
    async save(nextState) {
      state = clonePersistenceState(nextState);
    },
  };
}

export function createAccountCookingSessionPersistence(
  accountId: string,
): CookingSessionPersistence {
  const ownerId = assertAccountId(accountId);
  return {
    async load() {
      const storage = await getEncryptedAccountStorage(ownerId);
      const raw = storage.getString(COOKING_SESSION_EVIDENCE_STORAGE_KEY);
      if (!raw) return clonePersistenceState(EMPTY_PERSISTENCE_STATE);

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch (error) {
        throw new Error('Cooking-Session-Evidence ist beschädigt.', { cause: error });
      }
      if (
        parsed === null ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        (parsed as { version?: unknown }).version !== 1
      ) {
        throw new Error('Cooking-Session-Evidence besitzt eine unbekannte Version.');
      }
      return parsed as CookingSessionPersistenceState;
    },
    async save(state) {
      const storage = await getEncryptedAccountStorage(ownerId);
      storage.set(COOKING_SESSION_EVIDENCE_STORAGE_KEY, JSON.stringify(state));
    },
  };
}

export function createCookingSessionDomain(options: CreateCookingSessionDomainOptions) {
  const accountId = assertAccountId(options.accountId);
  const persistence = options.persistence ?? createAccountCookingSessionPersistence(accountId);
  const dispatchCommand = options.dispatchCommand ?? executeCookingSessionCommand;
  const idFactory = options.idFactory ?? (() => Crypto.randomUUID());
  const now = options.now ?? (() => new Date());
  let operationTail = Promise.resolve();

  function runExclusive<T>(task: () => Promise<T>): Promise<T> {
    const next = operationTail.then(task, task);
    operationTail = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async function deliver(
    state: CookingSessionPersistenceState,
    record: CookingSessionRecord,
    commandRecord: CookingSessionCommandRecord,
  ): Promise<CookingSessionRecord> {
    try {
      const result = await dispatchCommand(commandRecord.command);
      if (!accepted(result)) return record;
    } catch {
      return record;
    }

    const delivered = replaceCommand(
      record,
      commandRecord.command.operation.operationId,
      'accepted',
    );
    await persistence.save(recordWithSession(state, delivered));
    return delivered;
  }

  async function startSession(input: StartCookingSessionInput): Promise<CookingSessionRecord> {
    return runExclusive(async () => {
      const householdId = assertHouseholdId(input.householdId);
      const recipeId = assertRecipeId(input.recipeId);
      const state = await loadPersistence(persistence);
      const key = recipeKey(householdId, recipeId);
      const currentId = state.currentSessionByRecipe[key];
      const current = currentId ? state.sessions[currentId] : undefined;

      if (
        current &&
        (current.state === 'active' ||
          current.state === 'reopened' ||
          (current.state === 'completed' && hasPendingCommand(current)))
      ) {
        return current;
      }

      const sessionId = assertSessionId(idFactory());
      const record: CookingSessionRecord = {
        sessionId,
        householdId,
        recipeId,
        startedAt: currentIso(now),
        state: 'active',
        completionEvidence: null,
        completionOperation: null,
        reversalOperation: null,
        restorationOperation: null,
        commands: [],
      };
      await persistence.save({
        ...state,
        currentSessionByRecipe: { ...state.currentSessionByRecipe, [key]: sessionId },
        sessions: { ...state.sessions, [sessionId]: record },
      });
      return record;
    });
  }

  async function completeSession(
    input: CompleteCookingSessionInput,
  ): Promise<CookingSessionRecord> {
    return runExclusive(async () => {
      const sessionId = assertSessionId(input.sessionId);
      const state = await loadPersistence(persistence);
      const current = getStoredSession(state, sessionId);

      if (
        current.state === 'completed' &&
        current.completionOperation &&
        current.completionEvidence
      ) {
        const existingCommand = findCommand(current, current.completionOperation.operationId);
        if (existingCommand?.delivery === 'pending') {
          return deliver(state, current, existingCommand);
        }
        return current;
      }
      if (current.state !== 'active') {
        throw new Error('Cooking Session muss aktiv sein, bevor sie abgeschlossen wird.');
      }

      const completedAt = assertUtcTimestamp(
        input.completedAt ?? now().toISOString(),
        'Cooking-Abschlusszeitpunkt',
      );
      const evidence: CookingSessionCompletionEvidence = Object.freeze({
        evidenceId: assertStableGamificationId(idFactory(), 'Evidence ID'),
        sessionId: current.sessionId,
        householdId: current.householdId,
        recipeId: current.recipeId,
        startedAt: current.startedAt,
        completedAt,
        domainDay: assertDomainDay(input.domainDay ?? domainDayFor(completedAt, input.timeZone)),
        timezoneRevision: assertTimezoneRevision(input.timezoneRevision),
      });
      const operation = operationFor(current, evidence, 'complete', accountId, idFactory, now);
      assertDistinctOperationAndEvidence(operation, evidence);
      const command = commandFor('complete', operation, evidence);
      const provisional: CookingSessionRecord = withCommand(
        {
          ...current,
          state: 'completed',
          completionEvidence: evidence,
          completionOperation: operation,
        },
        command,
      );

      // Evidence and its retry anchor are durable before the command boundary.
      await persistence.save(recordWithSession(state, provisional));
      return deliver(
        recordWithSession(state, provisional),
        provisional,
        provisional.commands[provisional.commands.length - 1] as CookingSessionCommandRecord,
      );
    });
  }

  async function reopenSession(input: CookingSessionActionInput): Promise<CookingSessionRecord> {
    return runExclusive(async () => {
      const sessionId = assertSessionId(input.sessionId);
      const state = await loadPersistence(persistence);
      const current = getStoredSession(state, sessionId);
      if (!current.completionEvidence || !current.completionOperation) {
        throw new Error('Eine Cooking Session ohne Abschluss-Evidence kann nicht geöffnet werden.');
      }

      if (current.state === 'reopened' && current.reversalOperation) {
        const existingCommand = findCommand(current, current.reversalOperation.operationId);
        if (existingCommand?.delivery === 'pending')
          return deliver(state, current, existingCommand);
        return current;
      }
      if (current.state !== 'completed') {
        throw new Error('Nur ein abgeschlossener Kochvorgang kann geöffnet werden.');
      }

      const operation = operationFor(
        current,
        current.completionEvidence,
        'reverse',
        accountId,
        idFactory,
        now,
      );
      assertDistinctOperationAndEvidence(operation, current.completionEvidence);
      const command = commandFor('reverse', operation, current.completionEvidence);
      const provisional = withCommand(
        { ...current, state: 'reopened', reversalOperation: operation },
        command,
      );
      await persistence.save(recordWithSession(state, provisional));
      return deliver(
        recordWithSession(state, provisional),
        provisional,
        provisional.commands[provisional.commands.length - 1] as CookingSessionCommandRecord,
      );
    });
  }

  async function recompleteSession(
    input: CookingSessionActionInput,
  ): Promise<CookingSessionRecord> {
    return runExclusive(async () => {
      const sessionId = assertSessionId(input.sessionId);
      const state = await loadPersistence(persistence);
      const current = getStoredSession(state, sessionId);
      if (!current.completionEvidence || !current.completionOperation) {
        throw new Error(
          'Eine Cooking Session ohne Abschluss-Evidence kann nicht erneut abgeschlossen werden.',
        );
      }

      if (current.state === 'completed' && current.restorationOperation) {
        const existingCommand = findCommand(current, current.restorationOperation.operationId);
        if (existingCommand?.delivery === 'pending')
          return deliver(state, current, existingCommand);
        return current;
      }
      if (current.state !== 'reopened') {
        throw new Error('Nur ein geöffneter Kochvorgang kann erneut abgeschlossen werden.');
      }

      const operation = operationFor(
        current,
        current.completionEvidence,
        'restore',
        accountId,
        idFactory,
        now,
      );
      assertDistinctOperationAndEvidence(operation, current.completionEvidence);
      const command = commandFor('restore', operation, current.completionEvidence);
      const provisional = withCommand(
        { ...current, state: 'completed', restorationOperation: operation },
        command,
      );
      await persistence.save(recordWithSession(state, provisional));
      return deliver(
        recordWithSession(state, provisional),
        provisional,
        provisional.commands[provisional.commands.length - 1] as CookingSessionCommandRecord,
      );
    });
  }

  return Object.freeze({ startSession, completeSession, reopenSession, recompleteSession });
}

export type CookingSessionDomain = ReturnType<typeof createCookingSessionDomain>;
