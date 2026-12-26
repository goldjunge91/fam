import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Press, Txt } from '@/constants/ui';
import { formatEuro } from '@/lib/format/format-currency';
import { formatAmount, formatPackageHint } from '@/lib/format/package-size';

import type { LocalShoppingItem } from '../../hooks/use-shopping-list';
import { shoppingListStyles } from './shopping-list-styles';

interface ShoppingItemRowProps {
  item: LocalShoppingItem;
  onDelete: () => void;
  onEdit: () => void;
  selectionMode?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  showPrice?: boolean;
}

export const ShoppingItemRow = memo(function ShoppingItemRow({
  item,
  onDelete,
  onEdit,
  selectionMode = false,
  selected = false,
  onSelect,
  showPrice = false,
}: ShoppingItemRowProps) {
  const { t, i18n } = useTranslation();
  const styles = shoppingListStyles;
  const isChecked = item.checked_at !== null;
  const packageHint = formatPackageHint(
    item.package_size,
    item.package_size_unit,
    t,
    i18n.language,
  );

  return (
    <View style={styles.itemRow}>
      <Press
        onPress={selectionMode ? onSelect : onEdit}
        onLongPress={selectionMode ? undefined : onDelete}
        accessibilityRole="button"
        accessibilityLabel={t('shoppingList.itemRow.actionAccessibility', {
          name: item.name,
          action: selectionMode ? t('shoppingList.itemRow.select') : t('shoppingList.itemRow.edit'),
        })}
        accessibilityHint={
          selectionMode
            ? t('shoppingList.itemRow.selectionHint')
            : t('shoppingList.itemRow.editHint')
        }
        accessibilityState={selectionMode ? { selected } : undefined}
        containerStyle={styles.itemMain}
        style={styles.itemMain}>
        {selectionMode ? (
          <View
            style={[
              styles.checkbox,
              selected ? styles.checkboxSelected : styles.checkboxUnselected,
            ]}
            accessibilityElementsHidden>
            {selected ? (
              <Txt tone="onAccent" weight="700">
                ✓
              </Txt>
            ) : null}
          </View>
        ) : null}
        <View style={styles.details}>
          <View style={styles.columns}>
            <Txt
              variant="body"
              weight="500"
              style={[styles.name, isChecked && styles.checkedName]}
              numberOfLines={1}>
              {item.name}
            </Txt>
            <View style={styles.trailingMeta}>
              <Txt
                variant="body"
                tone="primary"
                weight="600"
                style={styles.quantity}
                numberOfLines={1}>
                {formatAmount(item.quantity, item.unit, t, i18n.language)}
              </Txt>
              {showPrice && item.price_estimate != null ? (
                <Txt variant="caption" tone="secondary" style={styles.price} numberOfLines={1}>
                  {formatEuro(item.price_estimate)}
                </Txt>
              ) : null}
            </View>
          </View>
          {packageHint ? (
            <Txt variant="body" tone="secondary" numberOfLines={1}>
              {packageHint}
            </Txt>
          ) : null}
          {item.recipe_names.length > 0 ? (
            <Txt variant="body" tone="secondary" numberOfLines={1} style={styles.recipeHint}>
              🍽️ {item.recipe_names.join(', ')}
            </Txt>
          ) : null}
        </View>
      </Press>
    </View>
  );
});
