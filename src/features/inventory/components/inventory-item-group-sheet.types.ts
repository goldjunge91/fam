import type { FridgeItemConflict } from '@/lib/db/outbox-conflicts';
import type { InventoryItemGroup } from '../grouped-items';
import type { LocalInventoryItem } from '../use-inventory-items';

export type InventoryItemGroupSheetProps = {
  visible: boolean;
  group: InventoryItemGroup | null;
  onClose: () => void;
  onDismissFinished?: () => void;
  onSelectLot: (lot: LocalInventoryItem) => void;
  onHistory: () => void;
  onQuickOpen?: (lot: LocalInventoryItem) => void;
  onQuickConsume?: (lot: LocalInventoryItem) => void;
  quickActionLoading?: boolean;
  /** Dauerhaft gescheiterte Mengen-Konflikte, keyed by MHD-Los-id (`lot.id`). */
  conflictsByLotId?: Map<string, FridgeItemConflict>;
  onDiscardConflict?: (conflict: FridgeItemConflict) => void;
  onReconfirmConflict?: (conflict: FridgeItemConflict) => void;
  /** itemId des Konflikts, dessen Aufloesung gerade laeuft (Buttons deaktivieren). */
  resolvingConflictItemId?: string | null;
};
