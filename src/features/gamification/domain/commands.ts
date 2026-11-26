import {
  cloneJsonObject,
  createPayloadDigest,
  type JsonObject,
  type PayloadDigest,
} from './payload-digest';
import {
  assertDomainDay,
  assertGamificationSourceType,
  assertUtcTimestamp,
  GAMIFICATION_SOURCE_SCOPE_MATRIX,
  type GamificationScopeType,
  type OperationId,
  type StableGamificationId,
} from './source-contract';

export type ParticipationCommandKind =
  | 'personal_participation.enable'
  | 'personal_participation.disable'
  | 'household_participation.enable'
  | 'household_participation.disable';

export type SourceOutcomeCommandKind =
  | 'source_outcome.complete'
  | 'source_outcome.reverse'
  | 'source_outcome.restore';

export interface PersonalParticipationCommand {
  readonly kind: 'personal_participation.enable' | 'personal_participation.disable';
}

export interface HouseholdParticipationCommand {
  readonly kind: 'household_participation.enable' | 'household_participation.disable';
  readonly householdId: StableGamificationId;
}

export interface SourceOutcomeCommand {
  readonly kind: SourceOutcomeCommandKind;
  readonly scopeType: GamificationScopeType;
  readonly scopeId: StableGamificationId;
  readonly sourceType: ReturnType<typeof assertGamificationSourceType>;
  readonly sourceCompletionId: StableGamificationId;
  readonly occurredAt: ReturnType<typeof assertUtcTimestamp>;
  readonly domainDay: ReturnType<typeof assertDomainDay>;
  readonly timezoneRevision: number;
  readonly payload: JsonObject;
}

export type GamificationCommand =
  | PersonalParticipationCommand
  | HouseholdParticipationCommand
  | SourceOutcomeCommand;

export type GamificationCommandResultCode = 'accepted' | 'rejected' | 'noop' | 'projection_pending';

export interface GamificationCommandEnvelope {
  readonly operationId: OperationId;
  readonly command: GamificationCommand;
  readonly payloadDigest: PayloadDigest;
}

export interface GamificationCommandResult {
  readonly operationId: OperationId;
  readonly payloadDigest: PayloadDigest;
  readonly resultCode: GamificationCommandResultCode;
  readonly response: JsonObject;
}

export interface CreateGamificationCommandInput {
  readonly operationId: string;
  readonly command: unknown;
}

export interface ProjectionPendingResult extends GamificationCommandResult {
  readonly resultCode: 'projection_pending';
  readonly response: {
    readonly projectionState: 'projection_pending';
    readonly reason: string;
  };
}

export class GamificationCommandError extends Error {
  constructor(
    readonly code: 'invalid_payload' | 'operation_payload_mismatch',
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'GamificationCommandError';
  }
}

function invalidPayload(message: string): never {
  throw new GamificationCommandError('invalid_payload', message);
}

function objectPayload(value: unknown): JsonObject {
  try {
    return cloneJsonObject(value);
  } catch (error) {
    invalidPayload(error instanceof Error ? error.message : 'Payload ist ungültig.');
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== 'string') invalidPayload(`${field} fehlt.`);
  return value;
}

const UUID_WIRE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function assertWireUuid(value: unknown, field: string): StableGamificationId {
  const id = requireString(value, field);
  if (!UUID_WIRE_PATTERN.test(id)) invalidPayload(`${field} muss eine UUID sein.`);
  return id.toLowerCase() as StableGamificationId;
}

function assertWireOperationId(value: unknown): OperationId {
  return assertWireUuid(value, 'Operation ID') as unknown as OperationId;
}

function requirePositiveRevision(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    invalidPayload('Timezone Revision muss positiv und ganzzahlig sein.');
  }
  return value;
}

function assertKeys(
  object: JsonObject,
  required: readonly string[],
  optional: readonly string[] = [],
): void {
  const allowed = new Set([...required, ...optional]);
  for (const key of Object.keys(object)) {
    if (!allowed.has(key)) invalidPayload(`Unbekanntes Command-Feld: ${key}.`);
  }
  for (const key of required) {
    if (!(key in object)) invalidPayload(`Command-Feld fehlt: ${key}.`);
  }
}

function normalizeCommand(value: unknown): GamificationCommand {
  const object = objectPayload(value);
  const kind = object.kind;
  if (typeof kind !== 'string') invalidPayload('Command benötigt einen kind-Discriminator.');

  switch (kind) {
    case 'personal_participation.enable':
    case 'personal_participation.disable':
      assertKeys(object, ['kind']);
      return Object.freeze({ kind });
    case 'household_participation.enable':
    case 'household_participation.disable': {
      assertKeys(object, ['kind', 'householdId']);
      const householdId = assertWireUuid(object.householdId, 'Household ID');
      return Object.freeze({ kind, householdId });
    }
    case 'source_outcome.complete':
    case 'source_outcome.reverse':
    case 'source_outcome.restore': {
      assertKeys(object, [
        'kind',
        'scopeType',
        'scopeId',
        'sourceType',
        'sourceCompletionId',
        'occurredAt',
        'domainDay',
        'timezoneRevision',
        'payload',
      ]);
      const scopeType = object.scopeType;
      if (scopeType !== 'account' && scopeType !== 'household') {
        invalidPayload('Source Scope Type ist nicht erlaubt.');
      }
      const scopeId = assertWireUuid(object.scopeId, 'Scope ID');
      const sourceType = assertGamificationSourceType(object.sourceType);
      const expectedScopeType = GAMIFICATION_SOURCE_SCOPE_MATRIX[sourceType].scopeType;
      if (scopeType !== expectedScopeType) {
        invalidPayload(`${sourceType} darf nur den Scope ${expectedScopeType} verwenden.`);
      }
      const sourceCompletionId = assertWireUuid(object.sourceCompletionId, 'Source Completion ID');
      const occurredAt = assertUtcTimestamp(object.occurredAt, 'Occurred At');
      const domainDay = assertDomainDay(object.domainDay);
      const timezoneRevision = requirePositiveRevision(object.timezoneRevision);
      const payload = objectPayload(object.payload);
      return Object.freeze({
        kind,
        scopeType,
        scopeId,
        sourceType,
        sourceCompletionId,
        occurredAt,
        domainDay,
        timezoneRevision,
        payload,
      });
    }
    default:
      invalidPayload(`Unbekannter Gamification Command: ${kind}.`);
  }
}

export function createCommandEnvelope(
  input: CreateGamificationCommandInput,
): GamificationCommandEnvelope {
  const operationId = assertWireOperationId(input.operationId);
  const command = normalizeCommand(input.command);
  return Object.freeze({ operationId, command, payloadDigest: createPayloadDigest(command) });
}

export function createGamificationCommand(
  input: CreateGamificationCommandInput,
): GamificationCommandEnvelope {
  return createCommandEnvelope(input);
}

export function retryCommandEnvelope(
  envelope: GamificationCommandEnvelope,
  command: unknown,
): GamificationCommandEnvelope {
  const retried = createCommandEnvelope({ operationId: envelope.operationId, command });
  if (retried.payloadDigest !== envelope.payloadDigest) {
    throw new GamificationCommandError(
      'operation_payload_mismatch',
      'Operation ID wurde mit einem anderen Payload wiederverwendet.',
    );
  }
  return envelope;
}

export function createProjectionPendingResult(
  envelope: GamificationCommandEnvelope,
  reason: string,
): ProjectionPendingResult {
  if (reason.trim().length === 0) {
    throw new GamificationCommandError('invalid_payload', 'Projection-Pending-Grund fehlt.');
  }
  return Object.freeze({
    operationId: envelope.operationId,
    payloadDigest: envelope.payloadDigest,
    resultCode: 'projection_pending',
    response: Object.freeze({ projectionState: 'projection_pending', reason }),
  });
}

export function createGamificationLockKey(accountId: string, command: unknown): string {
  const account = assertWireUuid(accountId, 'Account ID');
  const normalized = normalizeCommand(command);
  if (
    normalized.kind === 'personal_participation.enable' ||
    normalized.kind === 'personal_participation.disable'
  ) {
    return `gamification:participation:personal:${account}`;
  }
  if (
    normalized.kind === 'household_participation.enable' ||
    normalized.kind === 'household_participation.disable'
  ) {
    return `gamification:participation:household:${account}:${normalized.householdId}`;
  }
  if (
    normalized.kind === 'source_outcome.complete' ||
    normalized.kind === 'source_outcome.reverse' ||
    normalized.kind === 'source_outcome.restore'
  ) {
    return `gamification:source:${normalized.scopeType}:${normalized.scopeId}:${normalized.sourceType}:${normalized.sourceCompletionId}`;
  }
  return `gamification:command:${account}:${normalized.kind}`;
}

export interface InMemoryCommandLedger {
  apply(
    accountId: string,
    operationId: string,
    command: unknown,
    execute: (envelope: GamificationCommandEnvelope) => GamificationCommandResult,
  ): GamificationCommandResult;
}

export function createInMemoryCommandLedger(): InMemoryCommandLedger {
  const results = new Map<string, GamificationCommandResult>();

  return {
    apply(accountId, operationId, command, execute) {
      const account = assertWireUuid(accountId, 'Account ID');
      const envelope = createCommandEnvelope({ operationId, command });
      const key = `${account}:${envelope.operationId}`;
      const stored = results.get(key);
      if (stored) {
        if (stored.payloadDigest !== envelope.payloadDigest) {
          throw new GamificationCommandError(
            'operation_payload_mismatch',
            'Operation ID wurde mit einem anderen Payload wiederverwendet.',
          );
        }
        return stored;
      }
      const result = execute(envelope);
      if (result.operationId !== envelope.operationId) {
        invalidPayload('Command-Ergebnis verwendet eine falsche Operation ID.');
      }
      if (result.payloadDigest !== envelope.payloadDigest) {
        invalidPayload('Command-Ergebnis verwendet einen falschen Payload-Digest.');
      }
      results.set(key, result);
      return result;
    },
  };
}

export type { JsonObject, PayloadDigest } from './payload-digest';
export type { OperationId, StableGamificationId } from './source-contract';
