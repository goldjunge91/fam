import {
  foldInventoryConsumedRescue,
  type InventoryConsumedPayload,
  inventoryConsumedPayload,
} from '@/features/gamification/domain/source-contract';
import { isPositiveIntegerThousandths } from '@/lib/inventory-quantity';

export const INVENTORY_CONSUME_REASON = 'consume' as const;
export const INVENTORY_CONSUME_ACTIONS = ['consume', 'undo', 'redo'] as const;
export type InventoryConsumeAction = (typeof INVENTORY_CONSUME_ACTIONS)[number];

export type InventoryConsumeSourceAction = 'complete' | 'reverse' | 'restore';

export type InventoryTransactionClassification =
  | 'consume'
  | 'delete'
  | 'waste'
  | 'move'
  | 'open'
  | 'inbound'
  | 'correction'
  | 'other';

export type InventoryConsumeIds = {
  readonly operationId: string;
  readonly consumeOperationId: string;
};

export type InventoryConsumeCompletionInput = {
  readonly type: string;
  readonly reason?: string | null;
  readonly quantity: unknown;
  readonly consumeOperationId?: string | null;
  readonly consumeAction?: string | null;
  readonly committed?: boolean;
};

export type InventoryConsumeEvidenceInput = InventoryConsumeCompletionInput & {
  readonly operationId: string | null;
  readonly itemId: string;
  readonly householdId: string;
  readonly expiryDate?: string | null;
  readonly occurredAt?: string | null;
};

export type InventoryConsumeEvidence = {
  readonly sourceType: 'inventory_consumed';
  readonly sourceCompletionId: string;
  readonly operationId: string;
  readonly itemId: string;
  readonly householdId: string;
  readonly quantity: number;
  readonly sourceAction: InventoryConsumeSourceAction;
  readonly occurredAt: string | null;
  readonly payload: InventoryConsumedPayload;
  readonly rescued: boolean;
};

function requireId(value: string | null | undefined, label: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label} muss eine nicht leere ID sein.`);
  }
  return value;
}

export function createInventoryConsumeIds(idFactory: () => string): InventoryConsumeIds {
  const operationId = requireId(idFactory(), 'Operation ID');
  const consumeOperationId = requireId(idFactory(), 'Consume Operation ID');
  if (operationId === consumeOperationId) {
    throw new Error('Operation ID und Consume Operation ID müssen verschieden sein.');
  }
  return Object.freeze({ operationId, consumeOperationId });
}

function isConsumeAction(
  value: unknown,
): value is Extract<InventoryConsumeAction, 'consume' | 'redo'> {
  return value === 'consume' || value === 'redo';
}

export function isInventoryConsumeCompletion(input: InventoryConsumeCompletionInput): boolean {
  return (
    input.committed === true &&
    input.type === 'out' &&
    input.reason === INVENTORY_CONSUME_REASON &&
    isPositiveIntegerThousandths(input.quantity) &&
    typeof input.consumeOperationId === 'string' &&
    input.consumeOperationId.trim().length > 0 &&
    isConsumeAction(input.consumeAction)
  );
}

function sourceActionForConsumeAction(
  action: Extract<InventoryConsumeAction, 'consume' | 'redo'>,
): InventoryConsumeSourceAction {
  return action === 'consume' ? 'complete' : 'restore';
}

export function createInventoryConsumeEvidence(
  input: InventoryConsumeEvidenceInput,
): InventoryConsumeEvidence | null {
  if (!isInventoryConsumeCompletion(input)) return null;
  if (input.operationId?.trim() === input.consumeOperationId?.trim()) return null;
  const consumeAction = input.consumeAction as Extract<InventoryConsumeAction, 'consume' | 'redo'>;
  const payload = inventoryConsumedPayload(input.expiryDate);
  const occurredAt = typeof input.occurredAt === 'string' ? input.occurredAt : null;
  return Object.freeze({
    sourceType: 'inventory_consumed' as const,
    sourceCompletionId: requireId(input.consumeOperationId as string, 'Consume Operation ID'),
    operationId: requireId(input.operationId, 'Operation ID'),
    itemId: requireId(input.itemId, 'Bestands-ID'),
    householdId: requireId(input.householdId, 'Household-ID'),
    quantity: input.quantity as number,
    sourceAction: sourceActionForConsumeAction(consumeAction),
    occurredAt,
    payload,
    rescued: foldInventoryConsumedRescue({ occurredAt, payload }).rescued,
  });
}

export function classifyInventoryTransaction(input: {
  readonly type: string;
  readonly reason?: string | null;
  readonly operationId?: string | null;
}): InventoryTransactionClassification {
  if (input.reason === INVENTORY_CONSUME_REASON && input.type === 'out') return 'consume';
  if (input.reason === 'delete') return 'delete';
  if (input.type === 'waste') return 'waste';
  if (input.type === 'open') return 'open';
  if (input.operationId) return 'move';
  if (input.reason === 'correction') return 'correction';
  if (input.type === 'in') return 'inbound';
  return 'other';
}
