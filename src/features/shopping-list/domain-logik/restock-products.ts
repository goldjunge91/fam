import { isLikelyBarcode } from '@/features/product-search/product-parsing';
import type { Tables } from '@/lib/database.types';
import { resolveKnownUnit } from '@/lib/units';
import { normalizePreferenceName } from '../preferences/normalize-preference-name';

export type RestockProduct = Pick<
  Tables<'products'>,
  | 'id'
  | 'barcode'
  | 'name'
  | 'source'
  | 'off_category_tags'
  | 'off_last_modified_at'
  | 'fat_g_per_100'
  | 'sugar_g_per_100'
>;

/** Bestätigte Dezimalmengen aus der Historie, keine Tausendstel aus dem Vorrat. */
export function comparablePurchaseAmount(
  row: Pick<Tables<'shopping_history'>, 'quantity' | 'unit' | 'package_size' | 'package_size_unit'>,
) {
  const packs = resolveKnownUnit(row.unit) === 'package';
  const unit = resolveKnownUnit(packs ? row.package_size_unit : row.unit);
  const quantity = packs ? row.quantity * (row.package_size ?? 0) : row.quantity;
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  switch (unit) {
    case 'kg':
      return { quantity: quantity * 1000, unit: 'g' } as const;
    case 'l':
      return { quantity: quantity * 1000, unit: 'ml' } as const;
    case 'g':
    case 'ml':
    case 'piece':
      return { quantity, unit };
    default:
      return null;
  }
}

// Diese Oberbegriffe ändern weder die Sorte noch die Verträglichkeit.
const generalMilkTags = new Set([
  'en:dairies',
  'en:milks-liquid-and-powder',
  'en:milks',
  'en:foods',
]);

/** Auch frühere Variantensperren behalten bei neuen Oberbegriffen ihre Wirkung. */
export function restockHideKey(key: string) {
  const prefix = 'variant:milk:';
  if (!key.startsWith(prefix)) return key;
  try {
    const parts: unknown = JSON.parse(key.slice(prefix.length));
    if (!Array.isArray(parts) || !Array.isArray(parts[3])) return key;
    parts[3] = parts[3].filter((tag: string) => !generalMilkTags.has(tag));
    return prefix + JSON.stringify(parts);
  } catch {
    return key;
  }
}

// Eine Regalgruppe wie „Milch“ unterscheidet weder Sorte noch Fettgehalt.
// Nur explizite Merkmale aus dem gemeinsamen Produktspiegel verwenden.
function milkVariant(product: RestockProduct): string | null {
  const name = normalizePreferenceName(product.name);
  const tags = product.off_category_tags;
  const match = /^(haltbare|frische) vollmilch (\d[.,]\d)\s*%(?: fett)?$/.exec(name);
  if (!match || !tags.includes('en:whole-milks')) return null;

  const uht = match[1] === 'haltbare';
  if (tags.includes('en:uht-milks') !== uht || tags.includes('en:fresh-milks') === uht) return null;
  const fat = Number(match[2].replace(',', '.'));
  if (product.fat_g_per_100 !== null && product.fat_g_per_100 !== fat) return null;

  // Zusätzliche Merkmale wie Laktosefreiheit müssen ebenfalls übereinstimmen.
  return JSON.stringify([match[1], fat, product.sugar_g_per_100, [...new Set(tags)].sort()]);
}

/** Innerhalb eines Haushalts immer denselben Katalogstand für Liste, Einkauf und Bestand nutzen. */
export function restockProductKey(
  item: { product_id?: string | null; name: string },
  product?: RestockProduct | null,
): string | null {
  if (!item.product_id) {
    const name = normalizePreferenceName(item.name);
    return name ? `text:${name}` : null;
  }
  if (
    product?.id === item.product_id &&
    product.source === 'off' &&
    product.off_last_modified_at &&
    product.barcode &&
    isLikelyBarcode(product.barcode)
  ) {
    const variant = milkVariant(product);
    if (variant) return `variant:milk:${variant}`;
  }
  return `product:${item.product_id}`;
}
