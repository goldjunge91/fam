import {
  assertOperationId,
  assertSourceCompletionId,
  assertStableGamificationId,
  assertUtcTimestamp,
  GAMIFICATION_SOURCE_TYPES,
  type GamificationOperation,
  type GamificationScopeType,
  type GamificationSourceAction,
  type GamificationSourceState,
  type GamificationSourceType,
  type OperationId,
  retryGamificationOperation,
  type SourceCompletionId,
  type StableGamificationId,
  stateAfterSourceAction,
  type UtcTimestamp,
} from './source-contract';

export * from './source-contract';

export const GAMIFICATION_OUTCOME_STATUSES = [
  'confirmed',
  'provisional',
  'rejected',
  'unavailable',
] as const;
export type GamificationOutcomeStatus = (typeof GAMIFICATION_OUTCOME_STATUSES)[number];

export type GamificationContractValidationCode =
  | 'invalid_status'
  | 'invalid_participation'
  | 'invalid_transition';

export class GamificationContractValidationError extends Error {
  constructor(
    readonly code: GamificationContractValidationCode,
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'GamificationContractValidationError';
  }
}

export function assertGamificationOutcomeStatus(value: unknown): GamificationOutcomeStatus {
  if (!GAMIFICATION_OUTCOME_STATUSES.includes(value as GamificationOutcomeStatus)) {
    throw new GamificationContractValidationError(
      'invalid_status',
      'Der Gamification-Status ist nicht erlaubt.',
    );
  }
  return value as GamificationOutcomeStatus;
}

export type SourceCompletionIdAuthority = 'client' | 'server';
export type SourceEvidenceOwner = 'household' | 'account';

export interface GamificationSourceDefinition {
  readonly sourceType: GamificationSourceType;
  readonly scopeType: GamificationScopeType;
  readonly ownerType: GamificationScopeType;
  readonly completionIdAuthority: SourceCompletionIdAuthority;
  readonly completionIdBasis: string;
  readonly evidenceOwner: SourceEvidenceOwner;
  readonly completionEvidence: string;
  readonly counteractions: readonly GamificationSourceAction[];
  readonly excludedTriggers: readonly string[];
}

const SOURCE_DEFINITION_LITERAL = {
  cooking_session_completed: {
    sourceType: 'cooking_session_completed',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'client',
    completionIdBasis: 'Cooking Session ID',
    evidenceOwner: 'household',
    completionEvidence: 'Persisted cooking session with explicit final-step completion.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: [
      'opening',
      'remount',
      'step change',
      'background return',
      'finished screen without evidence',
    ],
  },
  shopping_run_completed: {
    sourceType: 'shopping_run_completed',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'client',
    completionIdBasis: 'Shopping Run ID',
    evidenceOwner: 'household',
    completionEvidence: 'Persisted non-empty atomic shopping transfer.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: [
      'checked item',
      'empty run',
      'failed transfer',
      'shopping history reconstruction',
    ],
  },
  meal_plan_completed: {
    sourceType: 'meal_plan_completed',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'server',
    completionIdBasis: 'Server-authoritative Meal Plan Completion ID',
    evidenceOwner: 'household',
    completionEvidence: 'Server-locked completed Meal Plan with an active entry.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: ['entry edit', 'entry save', 'copy', 'week expiry', 'empty plan'],
  },
  inventory_consumed: {
    sourceType: 'inventory_consumed',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'client',
    completionIdBasis: 'Consume Operation ID',
    evidenceOwner: 'household',
    completionEvidence:
      'Committed positive consume operation with reason consume. Optional payload expiry_date qualifies a rescue within 3 UTC days. A payload without that date is not a rescue.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: ['delete', 'waste', 'move', 'open', 'inbound', 'correction'],
  },
  inventory_wasted: {
    sourceType: 'inventory_wasted',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'client',
    completionIdBasis: 'Waste Transaction ID',
    evidenceOwner: 'household',
    completionEvidence: 'Committed waste transaction with reason expired, spoiled, or other.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: ['delete', 'consume', 'move', 'open', 'inbound', 'correction'],
  },
  recipe_contributed: {
    sourceType: 'recipe_contributed',
    scopeType: 'household',
    ownerType: 'household',
    completionIdAuthority: 'client',
    completionIdBasis: 'Recipe Publication ID',
    evidenceOwner: 'household',
    completionEvidence: 'Complete atomic publication snapshot.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: ['draft', 'preview', 'partial save', 'edit', 'unchanged template copy'],
  },
  private_meal_log_saved: {
    sourceType: 'private_meal_log_saved',
    scopeType: 'account',
    ownerType: 'account',
    completionIdAuthority: 'client',
    completionIdBasis: 'Meal-Log-ID',
    evidenceOwner: 'account',
    completionEvidence: 'Saved whole Meal Log with at least one active adult position.',
    counteractions: ['reverse', 'restore'],
    excludedTriggers: ['single Food Entry row', 'child profile position', 'empty log', 'draft log'],
  },
} as const satisfies Record<GamificationSourceType, GamificationSourceDefinition>;

export const GAMIFICATION_SOURCE_CONTRACTS: Readonly<
  Record<GamificationSourceType, GamificationSourceDefinition>
> = Object.freeze(SOURCE_DEFINITION_LITERAL);
export const GAMIFICATION_SOURCE_DEFINITIONS = Object.freeze(
  GAMIFICATION_SOURCE_TYPES.map((sourceType) => GAMIFICATION_SOURCE_CONTRACTS[sourceType]),
);

export const GAMIFICATION_SOURCE_REVERSE_STATES = [
  { action: 'complete', from: 'absent', to: 'active', counteraction: null },
  { action: 'reverse', from: 'active', to: 'reversed', counteraction: 'restore' },
  { action: 'restore', from: 'reversed', to: 'active', counteraction: 'reverse' },
] as const satisfies readonly {
  readonly action: GamificationSourceAction;
  readonly from: GamificationSourceState;
  readonly to: Exclude<GamificationSourceState, 'absent'>;
  readonly counteraction: GamificationSourceAction | null;
}[];

export function assertSourceTransition(
  currentState: GamificationSourceState,
  action: GamificationSourceAction,
): Exclude<GamificationSourceState, 'absent'> {
  try {
    return stateAfterSourceAction(currentState, action);
  } catch (error) {
    if (error instanceof Error) {
      throw new GamificationContractValidationError('invalid_transition', error.message);
    }
    throw error;
  }
}

export type ProjectionOwner = 'account' | 'household';
export type GamificationProjectionId =
  | 'personal_contributions'
  | 'personal_xp'
  | 'personal_achievements'
  | 'private_challenges'
  | 'household_challenges'
  | 'household_progress'
  | 'personal_streak'
  | 'personal_protection'
  | 'legacy_anchor';

export interface GamificationProjectionDefinition {
  readonly id: GamificationProjectionId;
  readonly owner: ProjectionOwner;
  readonly sourceTypes: readonly GamificationSourceType[];
  readonly directClientWrite: 'denied';
  readonly evidence: readonly ['schema', 'rls', 'sqlite', 'sync-reconciliation', 'query'];
}

const ALL_SOURCE_TYPES: readonly GamificationSourceType[] = GAMIFICATION_SOURCE_TYPES;
const HOUSEHOLD_SOURCE_TYPES: readonly GamificationSourceType[] = GAMIFICATION_SOURCE_TYPES.filter(
  (sourceType) => GAMIFICATION_SOURCE_CONTRACTS[sourceType].scopeType === 'household',
);
const PROJECTION_EVIDENCE = ['schema', 'rls', 'sqlite', 'sync-reconciliation', 'query'] as const;

export const GAMIFICATION_PROJECTION_DEFINITIONS: readonly GamificationProjectionDefinition[] = [
  {
    id: 'personal_contributions',
    owner: 'account',
    sourceTypes: HOUSEHOLD_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'personal_xp',
    owner: 'account',
    sourceTypes: ALL_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'personal_achievements',
    owner: 'account',
    sourceTypes: ALL_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'private_challenges',
    owner: 'account',
    sourceTypes: ALL_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'household_challenges',
    owner: 'household',
    sourceTypes: HOUSEHOLD_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'household_progress',
    owner: 'household',
    sourceTypes: HOUSEHOLD_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'personal_streak',
    owner: 'account',
    sourceTypes: ALL_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'personal_protection',
    owner: 'account',
    sourceTypes: ALL_SOURCE_TYPES,
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
  {
    id: 'legacy_anchor',
    owner: 'account',
    sourceTypes: [],
    directClientWrite: 'denied',
    evidence: PROJECTION_EVIDENCE,
  },
];

const EXCLUDED_INPUTS = [
  'weight_entry',
  'workout',
  'fasting_window',
  'medication',
  'symptom',
  'vital',
  'water_tracking',
  'child_profile',
  'app_open',
  'screen_view',
  'navigation',
  'tap',
  'local_ui_state',
  'recipe_edit',
  'food_entry_row',
  'shopping_history',
  'inventory_delete',
  'inventory_move',
  'inventory_correction',
  'category_level',
  'general_level',
  'leaderboard',
  'monetary_reward',
  'household_achievement',
  'notification_campaign',
  'historical_reconstruction',
] as const;

export const GAMIFICATION_EXCLUDED_INPUTS = Object.freeze(EXCLUDED_INPUTS);

export interface PersonalParticipationInterval {
  readonly kind: 'personal';
  readonly accountId: StableGamificationId;
  readonly revision: number;
  readonly operationId: OperationId;
  readonly startsAt: UtcTimestamp;
  readonly endsAt?: UtcTimestamp;
}

export interface HouseholdParticipationInterval {
  readonly kind: 'household';
  readonly accountId: StableGamificationId;
  readonly householdId: StableGamificationId;
  readonly revision: number;
  readonly operationId: OperationId;
  readonly startsAt: UtcTimestamp;
  readonly endsAt?: UtcTimestamp;
}

export type ParticipationInterval = PersonalParticipationInterval | HouseholdParticipationInterval;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function positiveRevision(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
    throw new GamificationContractValidationError(
      'invalid_participation',
      'Participation Revision muss positiv und ganzzahlig sein.',
    );
  }
  return value;
}

function participationTimestamp(value: unknown, field: string): UtcTimestamp {
  try {
    return assertUtcTimestamp(value, field);
  } catch (error) {
    const message = error instanceof Error ? error.message : `${field} ist ungültig.`;
    throw new GamificationContractValidationError('invalid_participation', message);
  }
}

export function validateParticipationInterval(input: unknown): ParticipationInterval {
  if (!isRecord(input)) {
    throw new GamificationContractValidationError(
      'invalid_participation',
      'Participation-Intervall fehlt.',
    );
  }

  const kind = input.kind;
  const accountId = assertStableGamificationId(input.accountId, 'Account ID');
  const revision = positiveRevision(input.revision);
  const operationId = assertOperationId(input.operationId);
  const startsAt = participationTimestamp(input.startsAt, 'Participation Starts At');
  const endsAt =
    input.endsAt === undefined
      ? undefined
      : participationTimestamp(input.endsAt, 'Participation Ends At');

  if (endsAt !== undefined && endsAt <= startsAt) {
    throw new GamificationContractValidationError(
      'invalid_participation',
      'Participation-Intervalle verwenden [start, end).',
    );
  }

  if (kind === 'personal') {
    return Object.freeze({
      kind,
      accountId,
      revision,
      operationId,
      startsAt,
      ...(endsAt ? { endsAt } : {}),
    });
  }

  if (kind === 'household') {
    const householdId = assertStableGamificationId(input.householdId, 'Household ID');
    return Object.freeze({
      kind,
      accountId,
      householdId,
      revision,
      operationId,
      startsAt,
      ...(endsAt ? { endsAt } : {}),
    });
  }

  throw new GamificationContractValidationError(
    'invalid_participation',
    'Participation-Intervall muss personal oder household sein.',
  );
}

export function isParticipationActiveAt(
  interval: ParticipationInterval,
  occurredAt: string,
): boolean {
  const timestamp = participationTimestamp(occurredAt, 'Participation Check At');
  return (
    timestamp >= interval.startsAt && (interval.endsAt === undefined || timestamp < interval.endsAt)
  );
}

export function assertRetryPayloadStable(
  operation: GamificationOperation,
  payload: unknown,
): GamificationOperation {
  return retryGamificationOperation(operation, payload);
}

export function assertStableCompletionId(value: unknown): SourceCompletionId {
  return assertSourceCompletionId(value);
}
