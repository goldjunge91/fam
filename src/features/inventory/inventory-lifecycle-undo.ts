import type { InventoryTransactionType } from './inventory-lifecycle';

const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

export type InventoryUndoMode = 'undo' | 'manual-correction';

export function inventoryUndoMode(createdAt: string | Date, now: Date): InventoryUndoMode {
  const createdAtDate = createdAt instanceof Date ? createdAt : new Date(createdAt);
  if (Number.isNaN(createdAtDate.getTime()))
    throw new Error('Die Buchung hat kein gültiges Datum.');
  if (createdAtDate.getTime() > now.getTime()) {
    throw new Error('Buchungen aus der Zukunft können nicht rückgängig gemacht werden.');
  }
  return canUndoTransaction(createdAtDate, now) ? 'undo' : 'manual-correction';
}

export function undoTransactionNotes(
  mode: InventoryUndoMode,
  _type?: InventoryTransactionType,
): string {
  if (mode === 'manual-correction') return '[Manual correction]';
  return '[Undone] Gegenbuchung';
}

export function canUndoTransaction(createdAt: Date, now: Date): boolean {
  const age = now.getTime() - createdAt.getTime();
  return age >= 0 && age <= UNDO_WINDOW_MS;
}

export function inverseTransactionType(type: InventoryTransactionType): InventoryTransactionType {
  if (type === 'in') return 'out';
  return 'in';
}
