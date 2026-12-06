import {
  assertOperationId,
  assertStableGamificationId,
  assertUtcTimestamp,
  type OperationId,
  type ParticipationState,
  type StableGamificationId,
  type UtcTimestamp,
} from './source-contract';

export interface ParticipationIntervalInput {
  readonly startRevision: number;
  readonly startedAt: string;
  readonly endedAt?: string;
  readonly timezoneRevision: number;
}

export interface ParticipationInterval {
  readonly startRevision: number;
  readonly startedAt: UtcTimestamp;
  readonly endedAt?: UtcTimestamp;
  readonly timezoneRevision: number;
}

export interface ConfirmedParticipationRevision {
  readonly operationId: string;
  readonly state: ParticipationState;
  readonly revision: number;
  readonly effectiveAt: string;
  readonly intervals: readonly ParticipationIntervalInput[];
}

export interface PersonalParticipation {
  readonly kind: 'personal';
  readonly accountId: StableGamificationId;
  readonly state: ParticipationState;
  readonly revision: number;
  readonly operationId?: OperationId;
  readonly effectiveAt?: UtcTimestamp;
  readonly intervals: readonly ParticipationInterval[];
}

export interface HouseholdParticipation {
  readonly kind: 'household';
  readonly accountId: StableGamificationId;
  readonly householdId: StableGamificationId;
  readonly state: ParticipationState;
  readonly revision: number;
  readonly operationId?: OperationId;
  readonly effectiveAt?: UtcTimestamp;
  readonly intervals: readonly ParticipationInterval[];
}

export type Participation = PersonalParticipation | HouseholdParticipation;

export interface TimezoneOwner {
  readonly kind: 'account' | 'household';
  readonly id: string;
}

export interface TimezoneRevision {
  readonly owner: Readonly<{
    readonly kind: 'account' | 'household';
    readonly id: StableGamificationId;
  }>;
  readonly timezoneName: string;
  readonly effectiveAt: UtcTimestamp;
  readonly revision: number;
}

export interface AppendTimezoneRevisionInput {
  readonly owner: TimezoneOwner;
  readonly timezoneName: string;
  readonly effectiveAt: string;
}

export class ParticipationValidationError extends Error {
  constructor(
    readonly code: 'invalid_participation' | 'invalid_timezone_revision',
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'ParticipationValidationError';
  }
}

function assertParticipationState(value: unknown): ParticipationState {
  if (value !== 'enabled' && value !== 'disabled') {
    throw new ParticipationValidationError(
      'invalid_participation',
      'Participation State ist nicht erlaubt.',
    );
  }
  return value;
}

function assertEffectiveAt(value: unknown): UtcTimestamp {
  try {
    return assertUtcTimestamp(value, 'Participation Effective At');
  } catch (error) {
    throw new ParticipationValidationError(
      'invalid_participation',
      error instanceof Error ? error.message : 'Participation Effective At ist ungültig.',
    );
  }
}

function assertPositiveRevision(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new ParticipationValidationError(
      'invalid_participation',
      `${field} muss eine positive ganze Zahl sein.`,
    );
  }
  return value;
}

function normalizeIntervalHistory(
  input: readonly ParticipationIntervalInput[],
): readonly ParticipationInterval[] {
  if (!Array.isArray(input)) {
    throw new ParticipationValidationError(
      'invalid_participation',
      'Participation Intervalle müssen eine Liste sein.',
    );
  }

  const intervals = input.map((value) => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Participation Interval ist ungültig.',
      );
    }
    const interval = value as Record<string, unknown>;
    const startRevision = assertPositiveRevision(interval.startRevision, 'Start Revision');
    const startedAt = assertEffectiveAt(interval.startedAt);
    const timezoneRevision = assertPositiveRevision(interval.timezoneRevision, 'Timezone Revision');
    const endedAt =
      interval.endedAt === undefined ? undefined : assertEffectiveAt(interval.endedAt);
    if (endedAt !== undefined && endedAt < startedAt) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Participation Interval endet nicht vor seinem Start.',
      );
    }

    const normalized = { startRevision, startedAt, timezoneRevision };
    return endedAt === undefined ? normalized : { ...normalized, endedAt };
  });

  intervals.sort((first, second) => first.startRevision - second.startRevision);
  for (let index = 1; index < intervals.length; index += 1) {
    if (intervals[index - 1]?.startRevision === intervals[index]?.startRevision) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Participation Interval Revision darf nur einmal vorkommen.',
      );
    }
  }
  return Object.freeze(intervals);
}

function normalizeConfirmedRevision(input: ConfirmedParticipationRevision): Omit<
  ConfirmedParticipationRevision,
  'intervals'
> & {
  readonly operationId: OperationId;
  readonly effectiveAt: UtcTimestamp;
  readonly intervals: readonly ParticipationInterval[];
} {
  return Object.freeze({
    operationId: assertOperationId(input.operationId),
    state: assertParticipationState(input.state),
    revision: assertPositiveRevision(input.revision, 'Participation Revision'),
    effectiveAt: assertEffectiveAt(input.effectiveAt),
    intervals: normalizeIntervalHistory(input.intervals),
  });
}

function mergeIntervalHistory(
  current: readonly ParticipationInterval[],
  incoming: readonly ParticipationInterval[],
): readonly ParticipationInterval[] {
  const merged = new Map<number, ParticipationInterval>();
  for (const interval of [...current, ...incoming]) {
    const existing = merged.get(interval.startRevision);
    if (existing === undefined) {
      merged.set(interval.startRevision, interval);
      continue;
    }
    if (
      existing.startedAt !== interval.startedAt ||
      existing.timezoneRevision !== interval.timezoneRevision
    ) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Eine bestätigte Participation Interval Revision widerspricht der Historie.',
      );
    }
    if (
      existing.endedAt !== undefined &&
      interval.endedAt !== undefined &&
      existing.endedAt !== interval.endedAt
    ) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Eine bestätigte Participation Interval Revision besitzt zwei Endzeiten.',
      );
    }
    if (existing.endedAt === undefined && interval.endedAt !== undefined) {
      merged.set(interval.startRevision, interval);
    }
  }

  return Object.freeze(
    [...merged.values()].sort((first, second) => first.startRevision - second.startRevision),
  );
}

function applyConfirmedParticipation(
  current: PersonalParticipation,
  input: ConfirmedParticipationRevision,
): PersonalParticipation;
function applyConfirmedParticipation(
  current: HouseholdParticipation,
  input: ConfirmedParticipationRevision,
): HouseholdParticipation;
function applyConfirmedParticipation(
  current: Participation,
  input: ConfirmedParticipationRevision,
): Participation {
  const incoming = normalizeConfirmedRevision(input);
  const intervals = mergeIntervalHistory(current.intervals, incoming.intervals);

  if (incoming.revision < current.revision) {
    return Object.freeze({ ...current, intervals });
  }
  if (incoming.revision === current.revision) {
    if (
      current.state !== incoming.state ||
      current.operationId !== incoming.operationId ||
      current.effectiveAt !== incoming.effectiveAt
    ) {
      throw new ParticipationValidationError(
        'invalid_participation',
        'Eine Participation Revision wurde mit widersprüchlichen Daten empfangen.',
      );
    }
    return Object.freeze({ ...current, intervals });
  }

  return Object.freeze({
    ...current,
    state: incoming.state,
    revision: incoming.revision,
    operationId: incoming.operationId,
    effectiveAt: incoming.effectiveAt,
    intervals,
  });
}

export function createPersonalParticipation(accountId: string): PersonalParticipation {
  return Object.freeze({
    kind: 'personal',
    accountId: assertStableGamificationId(accountId, 'Account ID'),
    state: 'disabled',
    revision: 0,
    intervals: Object.freeze([]),
  });
}

export function createHouseholdParticipation(
  accountId: string,
  householdId: string,
): HouseholdParticipation {
  return Object.freeze({
    kind: 'household',
    accountId: assertStableGamificationId(accountId, 'Account ID'),
    householdId: assertStableGamificationId(householdId, 'Household ID'),
    state: 'disabled',
    revision: 0,
    intervals: Object.freeze([]),
  });
}

export function foldPersonalParticipation(current: PersonalParticipation, at: string): boolean;
export function foldPersonalParticipation(
  current: PersonalParticipation,
  confirmed: ConfirmedParticipationRevision,
): PersonalParticipation;
export function foldPersonalParticipation(
  current: PersonalParticipation,
  atOrConfirmed: string | ConfirmedParticipationRevision,
): boolean | PersonalParticipation {
  if (typeof atOrConfirmed === 'string')
    return isPersonalParticipationActiveAt(current, atOrConfirmed);
  return applyConfirmedParticipation(current, atOrConfirmed);
}

export function foldHouseholdParticipation(current: HouseholdParticipation, at: string): boolean;
export function foldHouseholdParticipation(
  current: HouseholdParticipation,
  confirmed: ConfirmedParticipationRevision,
): HouseholdParticipation;
export function foldHouseholdParticipation(
  current: HouseholdParticipation,
  atOrConfirmed: string | ConfirmedParticipationRevision,
): boolean | HouseholdParticipation {
  if (typeof atOrConfirmed === 'string')
    return isHouseholdParticipationActiveAt(current, atOrConfirmed);
  return applyConfirmedParticipation(current, atOrConfirmed);
}

export function isPersonalParticipationActiveAt(
  current: PersonalParticipation,
  at: string,
): boolean {
  const timestamp = assertEffectiveAt(at);
  return current.intervals.some(
    (interval) =>
      timestamp >= interval.startedAt &&
      (interval.endedAt === undefined || timestamp < interval.endedAt),
  );
}

export function isHouseholdParticipationActiveAt(
  current: HouseholdParticipation,
  at: string,
): boolean {
  const timestamp = assertEffectiveAt(at);
  return current.intervals.some(
    (interval) =>
      timestamp >= interval.startedAt &&
      (interval.endedAt === undefined || timestamp < interval.endedAt),
  );
}

export function isIanaTimezone(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim() !== value || value.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}

function assertTimezoneOwner(owner: TimezoneOwner): TimezoneRevision['owner'] {
  if (owner.kind !== 'account' && owner.kind !== 'household') {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Timezone Owner muss account oder household sein.',
    );
  }
  return Object.freeze({
    kind: owner.kind,
    id: assertStableGamificationId(owner.id, 'Timezone Owner ID'),
  });
}

function assertTimezoneName(value: unknown): string {
  if (!isIanaTimezone(value)) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Timezone muss eine gültige IANA-Zeitzone sein.',
    );
  }
  return value;
}

function assertTimezoneHistoryOwner(
  history: readonly TimezoneRevision[],
  owner: TimezoneRevision['owner'],
): void {
  for (const revision of history) {
    if (revision.owner.kind !== owner.kind || revision.owner.id !== owner.id) {
      throw new ParticipationValidationError(
        'invalid_timezone_revision',
        'Timezone-Historie darf nur einen Owner enthalten.',
      );
    }
  }
}

export function appendTimezoneRevision(
  history: readonly TimezoneRevision[],
  input: AppendTimezoneRevisionInput,
): readonly TimezoneRevision[] {
  const owner = assertTimezoneOwner(input.owner);
  const timezoneName = assertTimezoneName(input.timezoneName);
  const effectiveAt = assertEffectiveAt(input.effectiveAt);
  assertTimezoneHistoryOwner(history, owner);

  const previous = history.at(-1);
  if (previous !== undefined && effectiveAt <= previous.effectiveAt) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Timezone Effective At muss streng steigen.',
    );
  }
  const revision = previous === undefined ? 1 : previous.revision + 1;
  if (!Number.isSafeInteger(revision)) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Timezone Revision kann nicht weiter erhöht werden.',
    );
  }
  return Object.freeze([...history, Object.freeze({ owner, timezoneName, effectiveAt, revision })]);
}

export function resolveTimezoneVersion(
  history: readonly TimezoneRevision[],
  occurredAt: string,
): TimezoneRevision | undefined {
  const timestamp = assertEffectiveAt(occurredAt);
  let resolved: TimezoneRevision | undefined;
  for (const revision of history) {
    if (
      revision.effectiveAt <= timestamp &&
      (resolved === undefined || revision.revision > resolved.revision)
    ) {
      resolved = revision;
    }
  }
  return resolved;
}

function domainDayParts(timestamp: UtcTimestamp, timezoneName: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezoneName,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(timestamp));
  const values = new Map(parts.map(({ type, value }) => [type, value]));
  const year = values.get('year');
  const month = values.get('month');
  const day = values.get('day');
  if (year === undefined || month === undefined || day === undefined) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Domain Day konnte nicht berechnet werden.',
    );
  }
  return `${year}-${month}-${day}`;
}

export function calculateDomainDayAtTimezone(occurredAt: string, timezoneName: string): string {
  const timestamp = assertEffectiveAt(occurredAt);
  if (!isIanaTimezone(timezoneName)) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Timezone Name ist keine gültige IANA-Zeitzone.',
    );
  }
  return domainDayParts(timestamp, timezoneName);
}

export function calculateDomainDay(
  occurredAt: string,
  history: readonly TimezoneRevision[],
): string {
  const timestamp = assertEffectiveAt(occurredAt);
  const timezone = resolveTimezoneVersion(history, timestamp);
  if (timezone === undefined) {
    throw new ParticipationValidationError(
      'invalid_timezone_revision',
      'Für Occurred At existiert keine wirksame Timezone-Version.',
    );
  }
  return calculateDomainDayAtTimezone(timestamp, timezone.timezoneName);
}

export type { OperationId, StableGamificationId, UtcTimestamp } from './source-contract';
