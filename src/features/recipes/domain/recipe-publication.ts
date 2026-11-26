import * as Crypto from 'expo-crypto';

import {
  assertOperationId,
  assertSourceCompletionId,
  createGamificationOperation,
  type GamificationOperation,
  type GamificationSourceAction,
  type GamificationSourceState,
  type OperationId,
  type SourceCompletionId,
  stateAfterSourceAction,
} from '@/features/gamification/domain';
import type { SqlDatabase } from '@/lib/db/types';

export const RECIPE_PUBLICATION_SOURCE_TYPE = 'recipe_contributed' as const;
export type RecipePublicationState = Exclude<GamificationSourceState, 'absent'>;
export type RecipePublicationId = SourceCompletionId;

export type RecipePublicationIdentity = {
  readonly publicationId: RecipePublicationId;
  readonly operationId: OperationId;
};

export type RecipePublicationSnapshotInput = {
  readonly recipeId: string;
  readonly householdId: string;
  readonly actorAccountId?: string | null;
  readonly title: string;
  readonly instructions?: string | null;
  readonly components: readonly RecipePublicationComponentInput[];
  readonly items: readonly RecipePublicationItemInput[];
  readonly steps: readonly RecipePublicationStepInput[];
  readonly templateCopyUnchanged?: boolean;
};

export type RecipePublicationComponentInput = {
  readonly id: string;
  readonly name: string;
  readonly active?: boolean;
};

export type RecipePublicationItemInput = {
  readonly id: string;
  readonly componentId: string;
  readonly productId?: string | null;
  readonly subComponentId?: string | null;
  readonly quantity?: number | null;
  readonly unit?: string | null;
  readonly active?: boolean;
};

export type RecipePublicationStepInput = {
  readonly id: string;
  readonly text: string;
  readonly timerMinutes?: number | null;
  readonly active?: boolean;
};

export type RecipePublicationSnapshot = Omit<
  RecipePublicationSnapshotInput,
  'components' | 'items' | 'steps'
> & {
  readonly components: readonly RecipePublicationComponentInput[];
  readonly items: readonly RecipePublicationItemInput[];
  readonly steps: readonly RecipePublicationStepInput[];
};

export type RecipePublicationAttemptKind =
  | 'complete'
  | 'root'
  | 'draft'
  | 'partial_failure'
  | 'preview'
  | 'edit'
  | 'template_copy';

type RecipePublicationAttemptInputKind = RecipePublicationAttemptKind | 'final';

export type RecipePublicationSourceCommand = GamificationOperation;

export type RecipePublicationEvidence = {
  readonly id: string;
  readonly publicationId: RecipePublicationId;
  readonly recipeId: string;
  readonly householdId: string;
  readonly actorAccountId: string | null;
  readonly title: string;
  readonly componentIds: readonly string[];
  readonly itemIds: readonly string[];
  readonly stepIds: readonly string[];
  readonly snapshot: RecipePublicationSnapshot;
  readonly sourceType: typeof RECIPE_PUBLICATION_SOURCE_TYPE;
  readonly logicalSourceKey: string;
  readonly payloadDigest: string;
  readonly operationId: OperationId;
  readonly state: RecipePublicationState;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly createdAt: string;
};

export type RecipePublicationRecord = {
  readonly publicationId: RecipePublicationId;
  readonly recipeId: string;
  readonly householdId: string;
  readonly actorAccountId: string | null;
  readonly completionOperationId: OperationId;
  readonly lastOperationId: OperationId;
  readonly state: RecipePublicationState;
  readonly sourceRevision: number;
  readonly logicalSourceKey: string;
  readonly payloadDigest: string;
  readonly projectionState: 'projection_pending' | 'projection_confirmed' | 'projection_failed';
  readonly timezoneRevision: number;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type RecipePublicationOperationRecord = {
  readonly operationId: OperationId;
  readonly publicationId: RecipePublicationId;
  readonly recipeId: string;
  readonly householdId: string;
  readonly action: GamificationSourceAction;
  readonly resultingState: RecipePublicationState;
  readonly logicalSourceKey: string;
  readonly payloadDigest: string;
  readonly evidenceId: string;
  readonly sourceRevision: number;
  readonly occurredAt: string;
  readonly createdAt: string;
};

export type RecipePublicationCounteractionInput = {
  readonly publicationId: string;
  readonly householdId: string;
  readonly action: Extract<GamificationSourceAction, 'reverse' | 'restore'>;
  readonly operationId: string;
  readonly actorAccountId?: string | null;
  readonly createdAt: string;
};

function requireId(value: string, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label} muss eine nicht leere ID sein.`);
  }
  return value;
}

function active(value: boolean | undefined): boolean {
  return value !== false;
}

function hasOneValidTarget(item: RecipePublicationItemInput): boolean {
  const hasProduct = typeof item.productId === 'string' && item.productId.trim().length > 0;
  const hasSubComponent =
    typeof item.subComponentId === 'string' && item.subComponentId.trim().length > 0;
  return Number(hasProduct) + Number(hasSubComponent) === 1;
}

function hasCompleteQuantityAndUnit(item: RecipePublicationItemInput): boolean {
  return (
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    typeof item.unit === 'string' &&
    item.unit.trim().length > 0
  );
}

export function createRecipePublicationIdentity(
  idFactory: () => string = Crypto.randomUUID,
): RecipePublicationIdentity {
  const publicationId = assertSourceCompletionId(idFactory());
  const operationId = assertOperationId(idFactory());
  if (String(publicationId) === String(operationId)) {
    throw new Error('Publication ID und Operation ID müssen verschieden sein.');
  }
  return Object.freeze({ publicationId, operationId });
}

export function isCompleteRecipePublication(input: RecipePublicationSnapshotInput): boolean {
  if (input.templateCopyUnchanged === true || input.title.trim().length === 0) return false;

  const activeComponents = input.components.filter(
    (component) => active(component.active) && component.name.trim().length > 0,
  );
  if (activeComponents.length === 0) return false;

  const activeComponentIds = new Set(activeComponents.map(({ id }) => id));
  const activeItems = input.items.filter((item) => active(item.active));
  if (activeItems.length === 0) return false;
  if (
    activeItems.some(
      (item) =>
        !activeComponentIds.has(item.componentId) ||
        !hasOneValidTarget(item) ||
        !hasCompleteQuantityAndUnit(item),
    )
  )
    return false;
  if (
    activeComponents.some(
      (component) => !activeItems.some((item) => item.componentId === component.id),
    )
  )
    return false;

  const activeSteps = input.steps.filter((step) => active(step.active));
  return activeSteps.length > 0 && activeSteps.every((step) => step.text.trim().length > 0);
}

export function classifyRecipePublicationAttempt(input: {
  readonly kind: RecipePublicationAttemptInputKind;
  readonly snapshot: RecipePublicationSnapshotInput;
}): RecipePublicationAttemptKind {
  if (input.kind === 'final' || input.kind === 'complete') {
    return isCompleteRecipePublication(input.snapshot) ? 'complete' : 'partial_failure';
  }
  return input.kind;
}

function snapshotForStorage(input: RecipePublicationSnapshotInput): RecipePublicationSnapshot {
  return Object.freeze({
    recipeId: requireId(input.recipeId, 'Recipe ID'),
    householdId: requireId(input.householdId, 'Household ID'),
    actorAccountId: input.actorAccountId ?? null,
    title: input.title.trim(),
    instructions: input.instructions?.trim() || null,
    components: Object.freeze(
      input.components.map((component) =>
        Object.freeze({
          id: requireId(component.id, 'Component ID'),
          name: component.name.trim(),
          ...(component.active === false ? { active: false } : {}),
        }),
      ),
    ),
    items: Object.freeze(
      input.items.map((item) =>
        Object.freeze({
          id: requireId(item.id, 'Item ID'),
          componentId: requireId(item.componentId, 'Component ID'),
          productId: item.productId ?? null,
          subComponentId: item.subComponentId ?? null,
          quantity: item.quantity ?? null,
          unit: item.unit?.trim() || null,
          ...(item.active === false ? { active: false } : {}),
        }),
      ),
    ),
    steps: Object.freeze(
      input.steps.map((step) =>
        Object.freeze({
          id: requireId(step.id, 'Preparation Step ID'),
          text: step.text.trim(),
          timerMinutes: step.timerMinutes ?? null,
          ...(step.active === false ? { active: false } : {}),
        }),
      ),
    ),
    ...(input.templateCopyUnchanged === true ? { templateCopyUnchanged: true } : {}),
  });
}

function commandPayload(snapshot: RecipePublicationSnapshot, publicationId: string) {
  return {
    publicationId,
    recipeId: snapshot.recipeId,
    householdId: snapshot.householdId,
    title: snapshot.title,
    snapshot,
  };
}

export function createRecipePublicationSourceCommand(input: {
  readonly action: GamificationSourceAction;
  readonly currentState: GamificationSourceState;
  readonly identity: RecipePublicationIdentity;
  readonly snapshot: RecipePublicationSnapshotInput;
  readonly occurredAt: string;
  readonly domainDay: string;
  readonly createdAt?: string;
  readonly actorAccountId?: string | null;
}): RecipePublicationSourceCommand {
  const snapshot = snapshotForStorage(input.snapshot);
  if (input.action === 'complete' && !isCompleteRecipePublication(snapshot)) {
    throw new Error('Eine Recipe Publication benötigt vollständige Abschluss-Evidence.');
  }

  return createGamificationOperation({
    action: input.action,
    currentState: input.currentState,
    source: {
      scopeType: 'household',
      scopeId: snapshot.householdId,
      ownerType: 'household',
      ownerId: snapshot.householdId,
      sourceType: RECIPE_PUBLICATION_SOURCE_TYPE,
      sourceCompletionId: input.identity.publicationId,
    },
    occurredAt: input.occurredAt,
    domainDay: input.domainDay,
    createdAt: input.createdAt,
    actorAccountId: input.actorAccountId ?? snapshot.actorAccountId ?? undefined,
    payload: commandPayload(snapshot, input.identity.publicationId),
    idFactory: () => input.identity.operationId,
  });
}

export function recipePublicationEvidenceId(publicationId: string): string {
  return `${requireId(publicationId, 'Publication ID')}-evidence`;
}

export function createRecipePublicationEvidence(input: {
  readonly command: RecipePublicationSourceCommand;
  readonly snapshot: RecipePublicationSnapshotInput;
  readonly createdAt: string;
}): RecipePublicationEvidence {
  const snapshot = snapshotForStorage(input.snapshot);
  const state = stateAfterSourceAction('absent', 'complete');
  return Object.freeze({
    id: recipePublicationEvidenceId(input.command.source.sourceCompletionId),
    publicationId: input.command.source.sourceCompletionId,
    recipeId: snapshot.recipeId,
    householdId: snapshot.householdId,
    actorAccountId: snapshot.actorAccountId ?? null,
    title: snapshot.title,
    componentIds: snapshot.components.map(({ id }) => id),
    itemIds: snapshot.items.map(({ id }) => id),
    stepIds: snapshot.steps.map(({ id }) => id),
    snapshot,
    sourceType: RECIPE_PUBLICATION_SOURCE_TYPE,
    logicalSourceKey: input.command.source.logicalSourceKey,
    payloadDigest: input.command.payloadDigest,
    operationId: input.command.operationId,
    state,
    occurredAt: input.command.occurredAt,
    domainDay: input.command.domainDay,
    createdAt: input.createdAt,
  });
}

export function createRecipePublicationRecord(input: {
  readonly command: RecipePublicationSourceCommand;
  readonly actorAccountId?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}): RecipePublicationRecord {
  return Object.freeze({
    publicationId: input.command.source.sourceCompletionId,
    recipeId: input.command.payload.recipeId as string,
    householdId: input.command.source.scopeId,
    actorAccountId: input.actorAccountId ?? input.command.actorAccountId ?? null,
    completionOperationId: input.command.operationId,
    lastOperationId: input.command.operationId,
    state: 'active',
    sourceRevision: 1,
    logicalSourceKey: input.command.source.logicalSourceKey,
    payloadDigest: input.command.payloadDigest,
    projectionState: 'projection_pending',
    timezoneRevision: 1,
    occurredAt: input.command.occurredAt,
    domainDay: input.command.domainDay,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  });
}

export function createRecipePublicationOperationRecord(input: {
  readonly command: RecipePublicationSourceCommand;
  readonly evidenceId: string;
  readonly currentState: GamificationSourceState;
  readonly sourceRevision?: number;
}): RecipePublicationOperationRecord {
  return Object.freeze({
    operationId: input.command.operationId,
    publicationId: input.command.source.sourceCompletionId,
    recipeId: input.command.payload.recipeId as string,
    householdId: input.command.source.scopeId,
    action: input.command.action,
    resultingState: stateAfterSourceAction(input.currentState, input.command.action),
    logicalSourceKey: input.command.source.logicalSourceKey,
    payloadDigest: input.command.payloadDigest,
    evidenceId: input.evidenceId,
    sourceRevision: input.sourceRevision ?? 1,
    occurredAt: input.command.occurredAt,
    createdAt: input.command.createdAt,
  });
}

export async function persistRecipePublicationCompletion(
  txn: SqlDatabase,
  input: {
    readonly command: RecipePublicationSourceCommand;
    readonly snapshot: RecipePublicationSnapshotInput;
    readonly actorAccountId?: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
  },
): Promise<void> {
  const snapshot = snapshotForStorage(input.snapshot);
  const evidence = createRecipePublicationEvidence({
    command: input.command,
    snapshot,
    createdAt: input.createdAt,
  });
  const record = createRecipePublicationRecord({
    command: input.command,
    actorAccountId: input.actorAccountId,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  });
  const operation = createRecipePublicationOperationRecord({
    command: input.command,
    evidenceId: evidence.id,
    currentState: 'absent',
  });

  await txn.runAsync(
    `insert into recipe_publications
      (id, recipe_id, household_id, actor_account_id, source_type,
       completion_operation_id, last_operation_id, state, source_revision,
       logical_source_key, payload_digest, projection_state, timezone_revision,
       occurred_at, domain_day, created_at, updated_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      record.publicationId,
      record.recipeId,
      record.householdId,
      record.actorAccountId,
      RECIPE_PUBLICATION_SOURCE_TYPE,
      record.completionOperationId,
      record.lastOperationId,
      record.state,
      record.sourceRevision,
      record.logicalSourceKey,
      record.payloadDigest,
      record.projectionState,
      record.timezoneRevision,
      record.occurredAt,
      record.domainDay,
      record.createdAt,
      record.updatedAt,
    ],
  );
  await txn.runAsync(
    `insert into recipe_publication_evidence
      (id, publication_id, recipe_id, household_id, actor_account_id, title,
       component_ids, item_ids, step_ids, snapshot, source_type,
       logical_source_key, payload_digest, operation_id, state, occurred_at,
       domain_day, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      evidence.id,
      evidence.publicationId,
      evidence.recipeId,
      evidence.householdId,
      evidence.actorAccountId,
      evidence.title,
      JSON.stringify(evidence.componentIds),
      JSON.stringify(evidence.itemIds),
      JSON.stringify(evidence.stepIds),
      JSON.stringify(evidence.snapshot),
      evidence.sourceType,
      evidence.logicalSourceKey,
      evidence.payloadDigest,
      evidence.operationId,
      evidence.state,
      evidence.occurredAt,
      evidence.domainDay,
      evidence.createdAt,
    ],
  );
  await persistRecipePublicationOperation(txn, operation);
}

async function persistRecipePublicationOperation(
  txn: SqlDatabase,
  operation: RecipePublicationOperationRecord,
): Promise<void> {
  await txn.runAsync(
    `insert into recipe_publication_operations
      (id, publication_id, recipe_id, household_id, action, resulting_state,
       logical_source_key, payload_digest, evidence_id, occurred_at, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      operation.operationId,
      operation.publicationId,
      operation.recipeId,
      operation.householdId,
      operation.action,
      operation.resultingState,
      operation.logicalSourceKey,
      operation.payloadDigest,
      operation.evidenceId,
      operation.occurredAt,
      operation.createdAt,
    ],
  );
}

function snapshotFromJson(value: string): RecipePublicationSnapshotInput {
  const parsed = JSON.parse(value) as RecipePublicationSnapshotInput;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Die Recipe-Publication-Evidence ist ungültig.');
  }
  return parsed;
}

export async function applyRecipePublicationCounteractionInTransaction(
  txn: SqlDatabase,
  input: RecipePublicationCounteractionInput,
): Promise<RecipePublicationSourceCommand> {
  const publication = await txn.getFirstAsync<{
    id: string;
    recipe_id: string;
    household_id: string;
    actor_account_id: string | null;
    state: RecipePublicationState;
    occurred_at: string;
    domain_day: string;
    created_at: string;
  }>(
    `select id, recipe_id, household_id, actor_account_id, state,
            occurred_at, domain_day, created_at
       from recipe_publications
      where id = ? and household_id = ?`,
    [input.publicationId, input.householdId],
  );
  if (!publication) throw new Error('Die Recipe Publication für die Gegenaktion fehlt.');

  const evidence = await txn.getFirstAsync<{ snapshot: string; id: string }>(
    `select id, snapshot from recipe_publication_evidence where publication_id = ?`,
    [publication.id],
  );
  if (!evidence) throw new Error('Die vollständige Recipe-Publication-Evidence fehlt.');

  const existingOperation = await txn.getFirstAsync<{
    publication_id: string;
    household_id: string;
    action: GamificationSourceAction;
    occurred_at: string;
    created_at: string;
  }>(
    `select publication_id, household_id, action, occurred_at, created_at
       from recipe_publication_operations where id = ?`,
    [input.operationId],
  );
  const snapshot = snapshotFromJson(evidence.snapshot);
  const currentState: GamificationSourceState = publication.state;

  if (existingOperation) {
    if (
      existingOperation.publication_id !== publication.id ||
      existingOperation.household_id !== publication.household_id ||
      existingOperation.action !== input.action
    ) {
      throw new Error('Die Operation ID gehört zu einem anderen Recipe-Publication-Befehl.');
    }
    return createRecipePublicationSourceCommand({
      action: input.action,
      currentState: input.action === 'reverse' ? 'active' : 'reversed',
      identity: {
        publicationId: assertSourceCompletionId(publication.id),
        operationId: assertOperationId(input.operationId),
      },
      snapshot,
      occurredAt: existingOperation.occurred_at,
      domainDay: publication.domain_day,
      createdAt: existingOperation.created_at,
      actorAccountId: input.actorAccountId ?? publication.actor_account_id,
    });
  }

  const expectedState = input.action === 'reverse' ? 'active' : 'reversed';
  if (currentState !== expectedState) {
    throw new Error(
      `Recipe Publication kann aus dem Zustand ${currentState} nicht mit ${input.action} geändert werden.`,
    );
  }

  const command = createRecipePublicationSourceCommand({
    action: input.action,
    currentState,
    identity: {
      publicationId: assertSourceCompletionId(publication.id),
      operationId: assertOperationId(input.operationId),
    },
    snapshot,
    occurredAt: publication.occurred_at,
    domainDay: publication.domain_day,
    createdAt: input.createdAt,
    actorAccountId: input.actorAccountId ?? publication.actor_account_id,
  });
  const operation = createRecipePublicationOperationRecord({
    command,
    evidenceId: evidence.id,
    currentState,
    sourceRevision: 1,
  });
  const nextState = operation.resultingState;

  await txn.runAsync(
    `update recipe_publications
        set state = ?, last_operation_id = ?, updated_at = ?
      where id = ? and household_id = ?`,
    [nextState, command.operationId, input.createdAt, publication.id, publication.household_id],
  );
  await txn.runAsync(
    `update recipe_publication_evidence
        set state = ?, operation_id = ?
      where publication_id = ?`,
    [nextState, command.operationId, publication.id],
  );
  await persistRecipePublicationOperation(txn, operation);
  return command;
}

export type RecipePublicationDomain = {
  readonly createIdentity: typeof createRecipePublicationIdentity;
  readonly isComplete: typeof isCompleteRecipePublication;
  readonly createCommand: typeof createRecipePublicationSourceCommand;
};

export const recipePublicationDomain: RecipePublicationDomain = Object.freeze({
  createIdentity: createRecipePublicationIdentity,
  isComplete: isCompleteRecipePublication,
  createCommand: createRecipePublicationSourceCommand,
});
