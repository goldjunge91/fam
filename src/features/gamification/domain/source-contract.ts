import {
  cloneJsonObject,
  createPayloadDigest,
  isPayloadDigest,
  type JsonObject,
  type PayloadDigest,
  PayloadValidationError,
} from './payload-digest';

export {
  cloneJsonObject,
  createPayloadDigest,
  isPayloadDigest,
  type JsonObject,
  type JsonObject as GamificationPayload,
  type JsonPrimitive,
  type JsonValue,
  type PayloadDigest,
  PayloadValidationError,
} from './payload-digest';

export const GAMIFICATION_SCOPE_TYPES = ['household', 'account'] as const;
export type GamificationScopeType = (typeof GAMIFICATION_SCOPE_TYPES)[number];

export const GAMIFICATION_SOURCE_TYPES = [
  'cooking_session_completed',
  'shopping_run_completed',
  'meal_plan_completed',
  'inventory_consumed',
  'inventory_wasted',
  'recipe_contributed',
  'private_meal_log_saved',
] as const;
export type GamificationSourceType = (typeof GAMIFICATION_SOURCE_TYPES)[number];

export const GAMIFICATION_SOURCE_ACTIONS = ['complete', 'reverse', 'restore'] as const;
export type GamificationSourceAction = (typeof GAMIFICATION_SOURCE_ACTIONS)[number];

export const GAMIFICATION_SOURCE_STATES = ['absent', 'active', 'reversed'] as const;
export type GamificationSourceState = (typeof GAMIFICATION_SOURCE_STATES)[number];
export type GamificationOutcomeState = Exclude<GamificationSourceState, 'absent'>;

export const PARTICIPATION_STATES = ['enabled', 'disabled'] as const;
export type ParticipationState = (typeof PARTICIPATION_STATES)[number];

export interface GamificationSourceContract {
  readonly scopeType: GamificationScopeType;
  readonly ownerType: GamificationScopeType;
}

const SOURCE_SCOPE_MATRIX_LITERAL = {
  cooking_session_completed: { scopeType: 'household', ownerType: 'household' },
  shopping_run_completed: { scopeType: 'household', ownerType: 'household' },
  meal_plan_completed: { scopeType: 'household', ownerType: 'household' },
  inventory_consumed: { scopeType: 'household', ownerType: 'household' },
  inventory_wasted: { scopeType: 'household', ownerType: 'household' },
  recipe_contributed: { scopeType: 'household', ownerType: 'household' },
  private_meal_log_saved: { scopeType: 'account', ownerType: 'account' },
} as const satisfies Readonly<Record<GamificationSourceType, GamificationSourceContract>>;

export const GAMIFICATION_SOURCE_SCOPE_MATRIX: Readonly<
  Record<GamificationSourceType, GamificationSourceContract>
> = Object.freeze(SOURCE_SCOPE_MATRIX_LITERAL);

export const SOURCE_SCOPE_MATRIX = GAMIFICATION_SOURCE_SCOPE_MATRIX;

export type StableGamificationId = string & { readonly __brand: 'StableGamificationId' };
export type OperationId = string & { readonly __brand: 'OperationId' };
export type SourceCompletionId = string & { readonly __brand: 'SourceCompletionId' };
export type LogicalSourceKey = string & { readonly __brand: 'LogicalSourceKey' };
export type UtcTimestamp = string & { readonly __brand: 'UtcTimestamp' };
export type DomainDay = string & { readonly __brand: 'DomainDay' };

export type GamificationContractErrorCode =
  | 'invalid_scope'
  | 'invalid_owner'
  | 'unsupported_source_type'
  | 'invalid_id'
  | 'invalid_timestamp'
  | 'invalid_domain_day'
  | 'invalid_action'
  | 'invalid_transition'
  | 'invalid_revision'
  | 'invalid_participation'
  | 'invalid_payload'
  | 'invalid_logical_source_key'
  | 'invalid_payload_digest'
  | 'operation_payload_mismatch';

export class GamificationContractError extends Error {
  constructor(
    readonly code: GamificationContractErrorCode,
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'GamificationContractError';
  }
}

const STABLE_ID_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9._~-]{0,127})$/;
const UTC_TIMESTAMP_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const DOMAIN_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new GamificationContractError('invalid_id', `${field} muss eine Zeichenkette sein.`);
  }
  return value;
}

export function assertStableGamificationId(value: unknown, field = 'ID'): StableGamificationId {
  const id = readString(value, field);
  if (!STABLE_ID_PATTERN.test(id)) {
    throw new GamificationContractError(
      'invalid_id',
      `${field} muss ein nicht leeres stabiles ID-Format ohne ':' oder Steuerzeichen verwenden.`,
    );
  }
  return id as StableGamificationId;
}

export function assertOperationId(value: unknown): OperationId {
  return assertStableGamificationId(value, 'Operation ID') as unknown as OperationId;
}

export function assertSourceCompletionId(value: unknown): SourceCompletionId {
  return assertStableGamificationId(value, 'Source Completion ID') as unknown as SourceCompletionId;
}

function assertScopeType(value: unknown, field = 'Scope Type'): GamificationScopeType {
  if (value !== 'household' && value !== 'account') {
    throw new GamificationContractError('invalid_scope', `${field} ist nicht erlaubt.`);
  }
  return value;
}

export function assertGamificationSourceType(value: unknown): GamificationSourceType {
  if (!GAMIFICATION_SOURCE_TYPES.includes(value as GamificationSourceType)) {
    throw new GamificationContractError(
      'unsupported_source_type',
      'Source Type ist nicht erlaubt.',
    );
  }
  return value as GamificationSourceType;
}

function assertOwnerType(value: unknown): GamificationScopeType {
  if (value !== 'household' && value !== 'account') {
    throw new GamificationContractError('invalid_owner', 'Owner Type ist nicht erlaubt.');
  }
  return value;
}

export function assertUtcTimestamp(value: unknown, field = 'Zeitstempel'): UtcTimestamp {
  if (typeof value !== 'string' || !UTC_TIMESTAMP_PATTERN.test(value)) {
    throw new GamificationContractError(
      'invalid_timestamp',
      `${field} muss UTC im ISO-Format sein.`,
    );
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new GamificationContractError(
      'invalid_timestamp',
      `${field} ist kein gültiger Zeitpunkt.`,
    );
  }
  const normalized = date.toISOString();
  const expected = value.includes('.') ? value : value.replace('Z', '.000Z');
  if (normalized !== expected) {
    throw new GamificationContractError(
      'invalid_timestamp',
      `${field} ist kein gültiger Zeitpunkt.`,
    );
  }
  return normalized as UtcTimestamp;
}

export function assertDomainDay(value: unknown): DomainDay {
  if (typeof value !== 'string' || !DOMAIN_DAY_PATTERN.test(value)) {
    throw new GamificationContractError('invalid_domain_day', 'Domain Day muss YYYY-MM-DD sein.');
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (date.toISOString().slice(0, 10) !== value) {
    throw new GamificationContractError(
      'invalid_domain_day',
      'Domain Day ist kein gültiger Kalendertag.',
    );
  }
  return value as DomainDay;
}

export interface GamificationScope {
  readonly scopeType: GamificationScopeType;
  readonly scopeId: StableGamificationId;
}

export interface GamificationOwner {
  readonly ownerType: GamificationScopeType;
  readonly ownerId: StableGamificationId;
}

export interface GamificationSourceReferenceInput {
  readonly scopeType: string;
  readonly scopeId: string;
  readonly ownerType: string;
  readonly ownerId: string;
  readonly sourceType: string;
  readonly sourceCompletionId: string;
}

export interface GamificationSourceReference {
  readonly scopeType: GamificationScopeType;
  readonly scopeId: StableGamificationId;
  readonly ownerType: GamificationScopeType;
  readonly ownerId: StableGamificationId;
  readonly scope: GamificationScope;
  readonly owner: GamificationOwner;
  readonly sourceType: GamificationSourceType;
  readonly sourceCompletionId: SourceCompletionId;
  readonly logicalSourceKey: LogicalSourceKey;
}

export interface LogicalSourceKeyInput {
  readonly scopeType: string;
  readonly scopeId: string;
  readonly sourceType: string;
  readonly sourceCompletionId: string;
}

export function createLogicalSourceKey(input: LogicalSourceKeyInput): LogicalSourceKey {
  const sourceType = assertGamificationSourceType(input.sourceType);
  const scopeType = assertScopeType(input.scopeType);
  const scopeId = assertStableGamificationId(input.scopeId, 'Scope ID');
  const sourceCompletionId = assertSourceCompletionId(input.sourceCompletionId);
  const expectedScopeType = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType].scopeType;

  if (scopeType !== expectedScopeType) {
    throw new GamificationContractError(
      'invalid_scope',
      `${sourceType} darf nur den Scope ${expectedScopeType} verwenden.`,
    );
  }

  return `${scopeType}:${scopeId}:${sourceType}:${sourceCompletionId}` as LogicalSourceKey;
}

export function createSourceReference(
  input: GamificationSourceReferenceInput,
): GamificationSourceReference {
  const sourceType = assertGamificationSourceType(input.sourceType);
  const scopeType = assertScopeType(input.scopeType);
  const scopeId = assertStableGamificationId(input.scopeId, 'Scope ID');
  const ownerType = assertOwnerType(input.ownerType);
  const ownerId = assertStableGamificationId(input.ownerId, 'Owner ID');
  const sourceCompletionId = assertSourceCompletionId(input.sourceCompletionId);
  const contract = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType];

  if (scopeType !== contract.scopeType) {
    throw new GamificationContractError(
      'invalid_scope',
      `${sourceType} darf nur den Scope ${contract.scopeType} verwenden.`,
    );
  }
  if (ownerType !== contract.ownerType || ownerId !== scopeId) {
    throw new GamificationContractError(
      'invalid_owner',
      'Owner Type und Owner ID müssen dem Source Scope entsprechen.',
    );
  }

  const scope = Object.freeze({ scopeType, scopeId });
  const owner = Object.freeze({ ownerType, ownerId });
  const logicalSourceKey = createLogicalSourceKey({
    scopeType,
    scopeId,
    sourceType,
    sourceCompletionId,
  });

  return Object.freeze({
    scopeType,
    scopeId,
    ownerType,
    ownerId,
    scope,
    owner,
    sourceType,
    sourceCompletionId,
    logicalSourceKey,
  });
}

export function assertGamificationSourceAction(value: unknown): GamificationSourceAction {
  if (!GAMIFICATION_SOURCE_ACTIONS.includes(value as GamificationSourceAction)) {
    throw new GamificationContractError('invalid_action', 'Source Action ist nicht erlaubt.');
  }
  return value as GamificationSourceAction;
}

export function assertAllowedSourceAction(
  currentState: GamificationSourceState,
  action: unknown,
): GamificationSourceAction {
  if (!GAMIFICATION_SOURCE_STATES.includes(currentState)) {
    throw new GamificationContractError('invalid_transition', 'Outcome State ist nicht erlaubt.');
  }
  const validatedAction = assertGamificationSourceAction(action);
  if (
    (currentState === 'absent' && validatedAction !== 'complete') ||
    (currentState === 'active' && validatedAction !== 'reverse') ||
    (currentState === 'reversed' && validatedAction !== 'restore')
  ) {
    throw new GamificationContractError(
      'invalid_transition',
      `${validatedAction} ist aus ${currentState} nicht erlaubt.`,
    );
  }
  return validatedAction;
}

export function stateAfterSourceAction(
  currentState: GamificationSourceState,
  action: unknown,
): GamificationOutcomeState {
  const validatedAction = assertAllowedSourceAction(currentState, action);
  return validatedAction === 'reverse' ? 'reversed' : 'active';
}

export interface PersonalParticipationReference {
  readonly kind: 'personal';
  readonly accountId: StableGamificationId;
  readonly operationId: OperationId;
  readonly revision: number;
  readonly state: ParticipationState;
  readonly effectiveAt: UtcTimestamp;
}

export interface HouseholdParticipationReference {
  readonly kind: 'household';
  readonly accountId: StableGamificationId;
  readonly householdId: StableGamificationId;
  readonly operationId: OperationId;
  readonly revision: number;
  readonly state: ParticipationState;
  readonly effectiveAt: UtcTimestamp;
}

export type ParticipationReference =
  | PersonalParticipationReference
  | HouseholdParticipationReference;

function assertParticipationState(value: unknown): ParticipationState {
  if (!PARTICIPATION_STATES.includes(value as ParticipationState)) {
    throw new GamificationContractError(
      'invalid_participation',
      'Participation State ist nicht erlaubt.',
    );
  }
  return value as ParticipationState;
}

function assertPositiveRevision(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new GamificationContractError(
      'invalid_revision',
      `${field} muss positiv und ganzzahlig sein.`,
    );
  }
  return value;
}

export function validateParticipationReference(input: unknown): ParticipationReference {
  if (!isRecord(input)) {
    throw new GamificationContractError('invalid_participation', 'Participation-Referenz fehlt.');
  }

  const kind = input.kind;
  const accountId = assertStableGamificationId(input.accountId, 'Account ID');
  const operationId = assertOperationId(input.operationId);
  let revision: number;
  try {
    revision = assertPositiveRevision(input.revision, 'Participation Revision');
  } catch (error) {
    if (error instanceof GamificationContractError && error.code === 'invalid_revision') {
      throw new GamificationContractError('invalid_participation', error.message);
    }
    throw error;
  }
  const state = assertParticipationState(input.state);
  const effectiveAt = assertUtcTimestamp(input.effectiveAt, 'Participation Effective At');

  if (kind === 'personal') {
    return Object.freeze({ kind, accountId, operationId, revision, state, effectiveAt });
  }
  if (kind === 'household') {
    const householdId = assertStableGamificationId(input.householdId, 'Household ID');
    return Object.freeze({
      kind,
      accountId,
      householdId,
      operationId,
      revision,
      state,
      effectiveAt,
    });
  }

  throw new GamificationContractError(
    'invalid_participation',
    'Participation Type ist nicht erlaubt.',
  );
}

export function validateParticipationReferences(input: unknown): readonly ParticipationReference[] {
  if (!Array.isArray(input)) {
    throw new GamificationContractError(
      'invalid_participation',
      'Participation-Referenzen müssen eine Liste sein.',
    );
  }

  const references = input.map(validateParticipationReference);
  const seen = new Set<string>();
  for (const reference of references) {
    const key =
      reference.kind === 'personal'
        ? `personal:${reference.accountId}`
        : `household:${reference.accountId}:${reference.householdId}`;
    if (seen.has(key)) {
      throw new GamificationContractError(
        'invalid_participation',
        'Eine Participation-Referenz darf pro Schlüssel nur einmal vorkommen.',
      );
    }
    seen.add(key);
  }
  return Object.freeze(references);
}

export function validateSourceParticipation(
  source: Pick<GamificationSourceReference, 'scopeType' | 'scopeId'>,
  input: unknown,
): readonly ParticipationReference[] {
  const references = validateParticipationReferences(input);
  for (const reference of references) {
    if (source.scopeType === 'account') {
      if (reference.kind !== 'personal' || reference.accountId !== source.scopeId) {
        throw new GamificationContractError(
          'invalid_participation',
          'Private Source Outcomes dürfen nur die passende Personal Participation referenzieren.',
        );
      }
      continue;
    }

    if (reference.kind === 'household' && reference.householdId !== source.scopeId) {
      throw new GamificationContractError(
        'invalid_participation',
        'Household Participation muss zum Source Household gehören.',
      );
    }
  }
  return references;
}

export type OperationIdFactory = () => string;

function defaultOperationIdFactory(): string {
  const cryptoApi = globalThis.crypto as (Crypto & { randomUUID?: () => string }) | undefined;
  if (!cryptoApi || typeof cryptoApi.randomUUID !== 'function') {
    throw new GamificationContractError(
      'invalid_id',
      'Keine kryptografische ID-Quelle verfügbar. Übergib eine Operation ID Factory.',
    );
  }
  return cryptoApi.randomUUID();
}

export function createOperationId(
  factory: OperationIdFactory = defaultOperationIdFactory,
): OperationId {
  return assertOperationId(factory());
}

export interface CreateGamificationOperationInput {
  readonly action: string;
  readonly source: GamificationSourceReferenceInput;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly payload?: unknown;
  readonly createdAt?: string;
  readonly actorAccountId?: string;
  readonly currentState?: GamificationSourceState;
  readonly idFactory?: OperationIdFactory;
}

export interface GamificationOperation {
  readonly operationId: OperationId;
  readonly action: GamificationSourceAction;
  readonly source: GamificationSourceReference;
  readonly occurredAt: UtcTimestamp;
  readonly domainDay: DomainDay;
  readonly payload: JsonObject;
  readonly payloadDigest: PayloadDigest;
  readonly createdAt: UtcTimestamp;
  readonly actorAccountId?: StableGamificationId;
}

function cloneOperationPayload(value: unknown): JsonObject {
  try {
    return cloneJsonObject(value);
  } catch (error) {
    if (error instanceof PayloadValidationError) {
      throw new GamificationContractError('invalid_payload', error.message);
    }
    throw error;
  }
}

function sourceForDigest(source: GamificationSourceReference): JsonObject {
  return {
    scopeType: source.scopeType,
    scopeId: source.scopeId,
    ownerType: source.ownerType,
    ownerId: source.ownerId,
    sourceType: source.sourceType,
    sourceCompletionId: source.sourceCompletionId,
    logicalSourceKey: source.logicalSourceKey,
  };
}

function operationDigest(
  action: GamificationSourceAction,
  source: GamificationSourceReference,
  occurredAt: UtcTimestamp,
  domainDay: DomainDay,
  payload: JsonObject,
): PayloadDigest {
  return createPayloadDigest({
    action,
    source: sourceForDigest(source),
    occurredAt,
    domainDay,
    payload,
  });
}

export function createGamificationOperation(
  input: CreateGamificationOperationInput,
): GamificationOperation {
  const operationId = createOperationId(input.idFactory);
  const action = assertGamificationSourceAction(input.action);
  const source = createSourceReference(input.source);
  const occurredAt = assertUtcTimestamp(input.occurredAt, 'Occurred At');
  const domainDay = assertDomainDay(input.domainDay);
  const createdAt = assertUtcTimestamp(input.createdAt ?? new Date().toISOString(), 'Created At');
  const payload = cloneOperationPayload(input.payload ?? {});

  if (input.currentState !== undefined) {
    assertAllowedSourceAction(input.currentState, action);
  }

  const actorAccountId =
    input.actorAccountId === undefined
      ? undefined
      : assertStableGamificationId(input.actorAccountId, 'Actor Account ID');
  const payloadDigest = operationDigest(action, source, occurredAt, domainDay, payload);

  return Object.freeze({
    operationId,
    action,
    source,
    occurredAt,
    domainDay,
    payload,
    payloadDigest,
    createdAt,
    ...(actorAccountId === undefined ? {} : { actorAccountId }),
  });
}

export function retryGamificationOperation(
  operation: GamificationOperation,
  payload: unknown = operation.payload,
): GamificationOperation {
  const retryPayload = cloneOperationPayload(payload);
  const retryDigest = operationDigest(
    operation.action,
    operation.source,
    operation.occurredAt,
    operation.domainDay,
    retryPayload,
  );
  if (retryDigest !== operation.payloadDigest) {
    throw new GamificationContractError(
      'operation_payload_mismatch',
      'Eine Operation ID darf nicht mit einem anderen Payload wiederverwendet werden.',
    );
  }
  return operation;
}

export const createOperation = createGamificationOperation;
export const retryOperation = retryGamificationOperation;

export interface AcceptedOutcome {
  readonly scopeType: GamificationScopeType;
  readonly scopeId: StableGamificationId;
  readonly ownerType: GamificationScopeType;
  readonly ownerId: StableGamificationId;
  readonly sourceType: GamificationSourceType;
  readonly sourceCompletionId: SourceCompletionId;
  readonly logicalSourceKey: LogicalSourceKey;
  readonly occurredAt: UtcTimestamp;
  readonly domainDay: DomainDay;
  readonly state: GamificationOutcomeState;
  readonly sourceRevision: number;
  readonly operationId: OperationId;
  readonly payloadDigest: PayloadDigest;
  readonly acceptedAt: UtcTimestamp;
  readonly participation: readonly ParticipationReference[];
}

export interface CreateAcceptedOutcomeInput {
  readonly previousState: GamificationSourceState;
  readonly sourceRevision: number;
  readonly acceptedAt: string;
  readonly participation?: readonly unknown[];
}

export function createAcceptedOutcome(
  operation: GamificationOperation,
  input: CreateAcceptedOutcomeInput,
): AcceptedOutcome {
  const state = stateAfterSourceAction(input.previousState, operation.action);
  const sourceRevision = assertPositiveRevision(input.sourceRevision, 'Source Revision');
  const acceptedAt = assertUtcTimestamp(input.acceptedAt, 'Accepted At');
  const participation = validateSourceParticipation(operation.source, input.participation ?? []);

  return assertProjectableOutcome({
    scopeType: operation.source.scopeType,
    scopeId: operation.source.scopeId,
    ownerType: operation.source.ownerType,
    ownerId: operation.source.ownerId,
    sourceType: operation.source.sourceType,
    sourceCompletionId: operation.source.sourceCompletionId,
    logicalSourceKey: operation.source.logicalSourceKey,
    occurredAt: operation.occurredAt,
    domainDay: operation.domainDay,
    state,
    sourceRevision,
    operationId: operation.operationId,
    payloadDigest: operation.payloadDigest,
    acceptedAt,
    participation,
  });
}

export function assertProjectableOutcome(input: unknown): AcceptedOutcome {
  if (!isRecord(input)) {
    throw new GamificationContractError('invalid_logical_source_key', 'Source Outcome fehlt.');
  }

  const source = createSourceReference({
    scopeType: readString(input.scopeType, 'Scope Type'),
    scopeId: readString(input.scopeId, 'Scope ID'),
    ownerType: readString(input.ownerType, 'Owner Type'),
    ownerId: readString(input.ownerId, 'Owner ID'),
    sourceType: readString(input.sourceType, 'Source Type'),
    sourceCompletionId: readString(input.sourceCompletionId, 'Source Completion ID'),
  });
  const logicalSourceKey = readString(input.logicalSourceKey, 'Logical Source Key');
  if (logicalSourceKey !== source.logicalSourceKey) {
    throw new GamificationContractError(
      'invalid_logical_source_key',
      'Logical Source Key passt nicht zu Scope, Source Type und Completion ID.',
    );
  }

  const state = input.state;
  if (state !== 'active' && state !== 'reversed') {
    throw new GamificationContractError('invalid_transition', 'Outcome State ist nicht erlaubt.');
  }
  const sourceRevision = assertPositiveRevision(input.sourceRevision, 'Source Revision');
  const operationId = assertOperationId(input.operationId);
  const payloadDigest = input.payloadDigest;
  if (!isPayloadDigest(payloadDigest)) {
    throw new GamificationContractError('invalid_payload_digest', 'Payload Digest ist ungültig.');
  }
  const occurredAt = assertUtcTimestamp(input.occurredAt, 'Occurred At');
  const domainDay = assertDomainDay(input.domainDay);
  const acceptedAt = assertUtcTimestamp(input.acceptedAt, 'Accepted At');
  const participation = validateSourceParticipation(source, input.participation ?? []);

  return Object.freeze({
    scopeType: source.scopeType,
    scopeId: source.scopeId,
    ownerType: source.ownerType,
    ownerId: source.ownerId,
    sourceType: source.sourceType,
    sourceCompletionId: source.sourceCompletionId,
    logicalSourceKey: source.logicalSourceKey,
    occurredAt,
    domainDay,
    state,
    sourceRevision,
    operationId,
    payloadDigest,
    acceptedAt,
    participation,
  });
}

export const validateAcceptedOutcome = assertProjectableOutcome;

/** Tage vor dem MHD, in denen ein Verbrauch als Rettung gilt. */
export const INVENTORY_CONSUMED_RESCUE_WINDOW_DAYS = 3;
export const INVENTORY_CONSUMED_EXPIRY_PAYLOAD_KEY = 'expiry_date';

const RESCUE_DAY_MS = 86_400_000;
const RESCUE_OCCURRED_AT_PATTERN = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d+))?Z$/;
const RESCUE_CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type InventoryConsumedPayload = {
  readonly expiry_date?: string;
};

function rescueMillisecondInstant(value: string): number | null {
  const match = RESCUE_OCCURRED_AT_PATTERN.exec(value);
  if (!match) return null;
  const fraction = (match[2] ?? '').slice(0, 3).padEnd(3, '0');
  const timestamp = `${match[1]}.${fraction}Z`;
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString() !== timestamp) return null;
  return parsed.getTime();
}

function rescueCalendarDate(value: unknown): string | null {
  if (typeof value !== 'string' || !RESCUE_CALENDAR_DATE_PATTERN.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) return null;
  return value;
}

function payloadExpiryDate(payload: unknown): string | null {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) return null;
  if (!Object.hasOwn(payload, INVENTORY_CONSUMED_EXPIRY_PAYLOAD_KEY)) return null;
  return rescueCalendarDate((payload as InventoryConsumedPayload).expiry_date);
}

/**
 * Payload eines inventory_consumed-Outcomes.
 * Ein fehlendes oder ungueltiges MHD wird weggelassen. Das ist keine Rettung
 * und kein Fehler.
 */
export function inventoryConsumedPayload(
  expiryDate: string | null | undefined,
): InventoryConsumedPayload {
  const expiry = rescueCalendarDate(expiryDate);
  return Object.freeze(expiry === null ? {} : { expiry_date: expiry });
}

/**
 * Qualifiziert rescued aus occurredAt und Payload.
 * Das Fenster ist [MHD minus 3 Tage, naechster UTC-Tag) und millisekundengenau.
 * Fehlendes Datum, ungueltiges Datum oder ungueltiges occurredAt ergeben
 * rescued=false und werfen nicht.
 */
export function foldInventoryConsumedRescue(input: {
  readonly occurredAt: unknown;
  readonly payload: unknown;
}): { readonly rescued: boolean } {
  const occurredAt =
    typeof input.occurredAt === 'string' ? rescueMillisecondInstant(input.occurredAt) : null;
  const expiry = payloadExpiryDate(input.payload);
  if (occurredAt === null || expiry === null) return Object.freeze({ rescued: false });
  const expiryStart = Date.parse(`${expiry}T00:00:00.000Z`);
  const windowStart = expiryStart - INVENTORY_CONSUMED_RESCUE_WINDOW_DAYS * RESCUE_DAY_MS;
  const expiryEnd = expiryStart + RESCUE_DAY_MS;
  return Object.freeze({
    rescued: occurredAt >= windowStart && occurredAt < expiryEnd,
  });
}
