import { compareByExpiry, getExpiryInfo } from '@/features/inventory/expiry';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';

/** Nur Artikel mit verwertbarem Namen, Menge und Einheit kommen in die Auswahl. */
function cookable(item: LocalInventoryItem): boolean {
  return (
    item.name.trim().length > 0 &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    item.unit.trim().length > 0
  );
}

/**
 * Auswahlliste des Chef-Kochs: abgelaufene Artikel oben, danach aufsteigend
 * nach MHD, Artikel ohne MHD ans Ende. Rein und ohne React, damit die
 * Reihenfolge testbar bleibt (FlashList recycelt Zeilen, der Testbaum
 * spiegelt die Datenreihenfolge nicht).
 */
export function selectCookableItems(
  items: readonly LocalInventoryItem[],
  today: Date,
): LocalInventoryItem[] {
  return items
    .filter(cookable)
    .map((item) => ({ item, expiry: getExpiryInfo(item.expiry_date, today) }))
    .sort((a, b) => compareByExpiry(a.expiry, b.expiry))
    .map((entry) => entry.item);
}
