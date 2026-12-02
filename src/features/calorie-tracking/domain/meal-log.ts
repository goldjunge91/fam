import * as Crypto from 'expo-crypto';

import {
  assertDomainDay,
  assertOperationId,
  assertSourceCompletionId,
  assertStableGamificationId,
  assertUtcTimestamp,
  createGamificationOperation,
  createPayloadDigest,
  createSourceReference,
  type DomainDay,
  type GamificationOperation,
  type GamificationSourceAction,
  type GamificationSourceState,
  type LogicalSourceKey,
  type OperationId,
  type PayloadDigest,
  type SourceCompletionId,
  type StableGamificationId,
  type UtcTimestamp,
} from '@/features/gamification/domain';

export const PRIVATE_MEAL_LOG_SOURCE_TYPE = 'private_meal_log_saved' as const;
export const MEAL_LOG_COMMAND_ACTIONS = ['save', 'delete', 'restore'] as const;
export type MealLogCommandAction = (typeof MEAL_LOG_COMMAND_ACTIONS)[number];

export const MEAL_LOG_MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealLogMealType = (typeof MEAL_LOG_MEAL_TYPES)[number];

export const MEAL_LOG_UNITS = ['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion'] as const;
export type MealLogUnit = (typeof MEAL_LOG_UNITS)[number];

export type MealLogId = SourceCompletionId;
export type MealLogState = Exclude<GamificationSourceState, 'absent'>;
export type MealLogCommandKind = GamificationSourceAction | 'edit';

export type MealLogEntryInput = {
  readonly id: string;
  readonly loggedOn: string;
  readonly loggedAt?: string;
  readonly mealType: MealLogMealType;
  readonly name: string;
  readonly quantity: number;
  readonly unit: MealLogUnit;
  readonly kcal: number | null;
  readonly proteinG: number | null;
  readonly carbsG: number | null;
  readonly fatG: number | null;
  readonly fiberG?: number | null;
  readonly productId?: string | null;
  readonly childProfileId: string | null;
  readonly active?: boolean;
  readonly deletedAt?: string | null;
};

export type MealLogEntry = Omit<MealLogEntryInput, 'childProfileId'> & {
  readonly childProfileId: null;
  readonly mealLogId: MealLogId;
  readonly loggedAt: UtcTimestamp;
  readonly fiberG: number | null;
  readonly productId: string | null;
};

export type MealLogQualification =
  | 'complete'
  | 'draft'
  | 'empty'
  | 'child'
  | 'inactive'
  | 'partial'
  | 'entry';

export type MealLogQualificationInput = {
  readonly entries: readonly MealLogEntryInput[];
  readonly status?: 'draft' | 'ready';
  readonly isPartial?: boolean;
  readonly entryAction?: boolean;
};

export class MealLogDomainError extends Error {
  constructor(
    readonly code: Exclude<MealLogQualification, 'complete'> | 'invalid_action' | 'invalid_state',
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'MealLogDomainError';
  }
}

export type MealLogIdentity = {
  readonly mealLogId: MealLogId;
  readonly operationId: OperationId;
};

export type CreateMealLogIdentityFactory = () => string;

export function createMealLogIdentity(
  idFactory: CreateMealLogIdentityFactory = () => Crypto.randomUUID(),
): MealLogIdentity {
  const mealLogId = assertSourceCompletionId(idFactory());
  const operationId = assertOperationId(idFactory());
  if ((mealLogId as string) === (operationId as string)) {
    throw new MealLogDomainError(
      'invalid_state',
      'Meal-Log-ID und Operation-ID müssen verschieden sein.',
    );
  }
  return Object.freeze({ mealLogId, operationId });
}

export function classifyMealLogSave(input: MealLogQualificationInput): MealLogQualification {
  if (input.entryAction) return 'entry';
  if (input.status === 'draft') return 'draft';
  if (input.isPartial) return 'partial';
  if (input.entries.length === 0) return 'empty';
  if (input.entries.some(({ childProfileId }) => childProfileId !== null)) return 'child';
  if (
    input.entries.some(
      ({ active, deletedAt }) =>
        active === false || (deletedAt !== undefined && deletedAt !== null),
    )
  ) {
    return 'inactive';
  }
  return 'complete';
}

export function isQualifyingMealLog(input: MealLogQualificationInput): boolean {
  return classifyMealLogSave(input) === 'complete';
}

function assertAccountId(accountId: string): StableGamificationId {
  return assertStableGamificationId(accountId, 'Account ID');
}

function assertMealLogId(mealLogId: string): MealLogId {
  return assertSourceCompletionId(mealLogId) as MealLogId;
}

function assertOperation(operationId: string): OperationId {
  return assertOperationId(operationId);
}

function assertTimezoneRevision(value: number | undefined): number {
  const revision = value ?? 1;
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new MealLogDomainError('invalid_state', 'Timezone Revision muss positiv sein.');
  }
  return revision;
}

function assertMealType(mealType: string): MealLogMealType {
  if (!MEAL_LOG_MEAL_TYPES.includes(mealType as MealLogMealType)) {
    throw new MealLogDomainError('invalid_state', 'Mahlzeittyp ist nicht erlaubt.');
  }
  return mealType as MealLogMealType;
}

function assertUnit(unit: string): MealLogUnit {
  if (!MEAL_LOG_UNITS.includes(unit as MealLogUnit)) {
    throw new MealLogDomainError('invalid_state', 'Einheit ist nicht erlaubt.');
  }
  return unit as MealLogUnit;
}

function assertNullableNumber(value: number | null | undefined, field: string): number | null {
  if (value === undefined || value === null) return null;
  if (!Number.isFinite(value) || value < 0) {
    throw new MealLogDomainError('invalid_state', `${field} muss null oder nicht negativ sein.`);
  }
  return value;
}

function assertEntry(input: MealLogEntryInput, occurredAt: UtcTimestamp): void {
  assertStableGamificationId(input.id, 'Food-Entry-ID');
  assertDomainDay(input.loggedOn);
  if (input.loggedAt !== undefined) assertUtcTimestamp(input.loggedAt, 'Food-Entry-Zeitpunkt');
  assertMealType(input.mealType);
  assertUnit(input.unit);
  if (input.name.trim().length === 0) {
    throw new MealLogDomainError('invalid_state', 'Food Entry benötigt einen Namen.');
  }
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    throw new MealLogDomainError('invalid_state', 'Food Entry benötigt eine positive Menge.');
  }
  if (input.childProfileId !== null) {
    throw new MealLogDomainError(
      'child',
      'Ein privates Meal Log darf keine Child-Position enthalten.',
    );
  }
  assertNullableNumber(input.kcal, 'kcal');
  assertNullableNumber(input.proteinG, 'Protein');
  assertNullableNumber(input.carbsG, 'Kohlenhydrate');
  assertNullableNumber(input.fatG, 'Fett');
  assertNullableNumber(input.fiberG, 'Ballaststoffe');
  if (input.deletedAt !== undefined && input.deletedAt !== null) {
    throw new MealLogDomainError(
      'inactive',
      'Ein gelöschter Food Entry ist keine aktive Position.',
    );
  }
  if (input.active === false) {
    throw new MealLogDomainError('inactive', 'Ein inaktiver Food Entry ist keine aktive Position.');
  }
  if (input.loggedAt === undefined && occurredAt.length === 0) {
    throw new MealLogDomainError('invalid_state', 'Food Entry benötigt einen Zeitpunkt.');
  }
}

function toEntry(
  input: MealLogEntryInput,
  mealLogId: MealLogId,
  occurredAt: UtcTimestamp,
): MealLogEntry {
  assertEntry(input, occurredAt);
  return Object.freeze({
    id: assertStableGamificationId(input.id, 'Food-Entry-ID'),
    mealLogId,
    loggedOn: assertDomainDay(input.loggedOn),
    loggedAt: assertUtcTimestamp(input.loggedAt ?? occurredAt, 'Food-Entry-Zeitpunkt'),
    mealType: assertMealType(input.mealType),
    name: input.name.trim(),
    quantity: input.quantity,
    unit: assertUnit(input.unit),
    kcal: assertNullableNumber(input.kcal, 'kcal'),
    proteinG: assertNullableNumber(input.proteinG, 'Protein'),
    carbsG: assertNullableNumber(input.carbsG, 'Kohlenhydrate'),
    fatG: assertNullableNumber(input.fatG, 'Fett'),
    fiberG: assertNullableNumber(input.fiberG, 'Ballaststoffe'),
    productId: input.productId ?? null,
    childProfileId: null,
  });
}

function entryPayload(entry: MealLogEntry): Record<string, unknown> {
  return {
    id: entry.id,
    meal_log_id: entry.mealLogId,
    logged_on: entry.loggedOn,
    logged_at: entry.loggedAt,
    meal_type: entry.mealType,
    name: entry.name,
    quantity: entry.quantity,
    unit: entry.unit,
    kcal: entry.kcal,
    protein_g: entry.proteinG,
    carbs_g: entry.carbsG,
    fat_g: entry.fatG,
    fiber_g: entry.fiberG,
    product_id: entry.productId,
    child_profile_id: null,
  };
}

export type CreatePrivateMealLogCommandInput = {
  readonly accountId: string;
  readonly action: MealLogCommandAction;
  readonly currentState?: GamificationSourceState;
  readonly mealLogId?: string;
  readonly operationId?: string;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly timezoneRevision?: number;
  readonly loggedOn?: string;
  readonly entries?: readonly MealLogEntryInput[];
  readonly status?: 'draft' | 'ready';
  readonly isPartial?: boolean;
  readonly entryAction?: boolean;
  readonly createdAt?: string;
  readonly idFactory?: CreateMealLogIdentityFactory;
};

export type PrivateMealLogCommand = {
  readonly kind: 'save_private_meal_log';
  readonly action: MealLogCommandAction;
  readonly commandKind: MealLogCommandKind;
  readonly accountId: StableGamificationId;
  readonly mealLogId: MealLogId;
  readonly operationId: OperationId;
  readonly occurredAt: UtcTimestamp;
  readonly domainDay: DomainDay;
  readonly timezoneRevision: number;
  readonly loggedOn: DomainDay | null;
  readonly entries: readonly MealLogEntry[];
  readonly source: ReturnType<typeof createSourceReference>;
  readonly sourceOperation: GamificationOperation | undefined;
  readonly payloadDigest: PayloadDigest;
  readonly resultingSourceState: MealLogState;
  readonly createsSourceOutcome: boolean;
};

function commandPayload(
  command: Pick<
    PrivateMealLogCommand,
    | 'action'
    | 'mealLogId'
    | 'occurredAt'
    | 'domainDay'
    | 'timezoneRevision'
    | 'loggedOn'
    | 'entries'
  >,
) {
  return {
    action: command.action,
    mealLogId: command.mealLogId,
    occurredAt: command.occurredAt,
    domainDay: command.domainDay,
    timezoneRevision: command.timezoneRevision,
    loggedOn: command.loggedOn,
    entries: command.entries.map(entryPayload),
  };
}

export function createPrivateMealLogCommand(
  input: CreatePrivateMealLogCommandInput,
): PrivateMealLogCommand {
  if (!MEAL_LOG_COMMAND_ACTIONS.includes(input.action)) {
    throw new MealLogDomainError('invalid_action', 'Meal-Log-Aktion ist nicht erlaubt.');
  }

  const accountId = assertAccountId(input.accountId);
  const occurredAt = assertUtcTimestamp(input.occurredAt, 'Whole-Log-Save-Zeitpunkt');
  const domainDay = assertDomainDay(input.domainDay);
  const timezoneRevision = assertTimezoneRevision(input.timezoneRevision);
  const currentState = input.currentState ?? (input.action === 'save' ? 'absent' : undefined);

  let mealLogId: MealLogId;
  let operationId: OperationId;
  const idFactory = input.idFactory ?? (() => Crypto.randomUUID());
  if (input.mealLogId === undefined && input.operationId === undefined) {
    const identity = createMealLogIdentity(idFactory);
    mealLogId = identity.mealLogId;
    operationId = identity.operationId;
  } else {
    mealLogId = assertMealLogId(input.mealLogId ?? idFactory());
    operationId = assertOperation(input.operationId ?? idFactory());
  }

  if ((mealLogId as string) === (operationId as string)) {
    throw new MealLogDomainError(
      'invalid_state',
      'Meal-Log-ID und Operation-ID müssen verschieden sein.',
    );
  }

  const rawEntries = input.entries ?? [];
  const entryIds = new Set(rawEntries.map(({ id }) => id));
  if (entryIds.size !== rawEntries.length) {
    throw new MealLogDomainError(
      'invalid_state',
      'Ein Meal Log darf keine Food-Entry-ID doppelt enthalten.',
    );
  }
  const classification = classifyMealLogSave({
    entries: rawEntries,
    status: input.status,
    isPartial: input.isPartial,
    entryAction: input.entryAction,
  });

  if (input.action === 'save') {
    if (classification !== 'complete') {
      throw new MealLogDomainError(
        classification,
        'Nur ein vollständiger Whole-Log-Save darf ein Meal Log abschließen.',
      );
    }
    if (currentState === 'reversed') {
      throw new MealLogDomainError(
        'invalid_state',
        'Ein gelöschtes Meal Log muss zuerst restauriert werden.',
      );
    }
  } else if (input.action === 'delete') {
    if (currentState !== 'active') {
      throw new MealLogDomainError(
        'invalid_state',
        'Nur ein aktives Meal Log kann gelöscht werden.',
      );
    }
  } else if (currentState !== 'reversed') {
    throw new MealLogDomainError(
      'invalid_state',
      'Nur ein gelöschtes Meal Log kann restauriert werden.',
    );
  }

  const entries = Object.freeze(rawEntries.map((entry) => toEntry(entry, mealLogId, occurredAt)));
  if (input.action !== 'save' && entries.length > 0) {
    throw new MealLogDomainError(
      'invalid_state',
      'Delete und Restore benötigen keine Einzel-Entry-Aktion.',
    );
  }

  const source = createSourceReference({
    scopeType: 'account',
    scopeId: accountId,
    ownerType: 'account',
    ownerId: accountId,
    sourceType: PRIVATE_MEAL_LOG_SOURCE_TYPE,
    sourceCompletionId: mealLogId,
  });
  const commandKind: MealLogCommandKind =
    input.action === 'save'
      ? currentState === 'active'
        ? 'edit'
        : 'complete'
      : input.action === 'delete'
        ? 'reverse'
        : 'restore';
  const resultingSourceState: MealLogState = input.action === 'delete' ? 'reversed' : 'active';
  const loggedOn = input.loggedOn === undefined ? null : assertDomainDay(input.loggedOn);
  if (input.action === 'save' && loggedOn === null) {
    throw new MealLogDomainError(
      'invalid_state',
      'Ein Whole-Log-Save benötigt ein logisches Datum.',
    );
  }
  if (loggedOn !== null && entries.some((entry) => entry.loggedOn !== loggedOn)) {
    throw new MealLogDomainError(
      'partial',
      'Alle Food Entries müssen zum selben Meal Log gehören.',
    );
  }

  const provisionalCommand = {
    action: input.action,
    mealLogId,
    occurredAt,
    domainDay,
    timezoneRevision,
    loggedOn,
    entries,
  } as const;
  const payloadDigest = createPayloadDigest(commandPayload(provisionalCommand));
  const sourceOperation =
    commandKind === 'edit'
      ? undefined
      : createGamificationOperation({
          action: commandKind,
          currentState: currentState ?? 'absent',
          source,
          occurredAt,
          domainDay,
          createdAt: input.createdAt,
          actorAccountId: accountId,
          idFactory: () => operationId,
          payload: commandPayload(provisionalCommand),
        });

  return Object.freeze({
    kind: 'save_private_meal_log',
    action: input.action,
    commandKind,
    accountId,
    mealLogId,
    operationId,
    occurredAt,
    domainDay,
    timezoneRevision,
    loggedOn,
    entries,
    source,
    sourceOperation,
    payloadDigest,
    resultingSourceState,
    createsSourceOutcome: input.action === 'save' && currentState === 'absent',
  });
}

export function createPrivateMealLogSaveCommand(
  input: Omit<CreatePrivateMealLogCommandInput, 'action'>,
): PrivateMealLogCommand {
  return createPrivateMealLogCommand({ ...input, action: 'save' });
}

export function createPrivateMealLogDeleteCommand(
  input: Omit<CreatePrivateMealLogCommandInput, 'action'>,
): PrivateMealLogCommand {
  return createPrivateMealLogCommand({ ...input, action: 'delete' });
}

export function createPrivateMealLogRestoreCommand(
  input: Omit<CreatePrivateMealLogCommandInput, 'action'>,
): PrivateMealLogCommand {
  return createPrivateMealLogCommand({ ...input, action: 'restore' });
}

export const createMealLogCommand = createPrivateMealLogCommand;
export type { LogicalSourceKey };
