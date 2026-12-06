import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { rs } from '@/components/theme/index';
import { Button, Card, Press, Surface, Txt } from '@/constants/ui';
import { getExpiryInfo } from '@/features/inventory/expiry';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';
import type { ExpiringFlowStage } from '../hooks/use-expiring-food-flow';

type AssistantExpiringFoodPickerProps = {
  stage: Exclude<ExpiringFlowStage, 'idle'>;
  items: LocalInventoryItem[];
  selectedItemIds: string[];
  isSending: boolean;
  onClearSelection: () => void;
  onSelectAll: () => void;
  onToggleItem: (itemId: string) => void;
};

const styles = StyleSheet.create((theme) => ({
  flow: {
    gap: theme.space.sm,
    marginBottom: theme.space.md,
  },
  picker: {
    gap: theme.space.sm,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
  itemCopy: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  items: {
    gap: theme.space.xs,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    paddingVertical: theme.space.xs,
  },
  checkbox: {
    width: rs(24),
    height: rs(24),
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.base,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  date: {
    marginTop: theme.space.xs,
  },
  avatar: {
    width: rs(40),
    height: rs(40),
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.space.xs,
  },
  messageRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.space.sm,
  },
  messageStack: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: theme.space.xs,
  },
  messageBubble: {
    maxWidth: '100%',
    borderRadius: theme.radius.lg,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.md,
    backgroundColor: theme.backgroundElement,
  },
}));

/** Renders the checking state and picker for soon-to-expire inventory. */
export function AssistantExpiringFoodPicker({
  stage,
  items,
  selectedItemIds,
  isSending,
  onClearSelection,
  onSelectAll,
  onToggleItem,
}: AssistantExpiringFoodPickerProps) {
  const { t, i18n } = useTranslation();
  const message =
    stage === 'checking' ? t('aiAssistant.flow.checking') : t('aiAssistant.flow.selecting');

  return (
    <View style={styles.flow}>
      <View style={styles.messageRow}>
        <Surface tone="soft" style={styles.avatar}>
          <Txt variant="glyph" tone="accent" weight="700">
            ✦
          </Txt>
        </Surface>
        <View style={styles.messageStack}>
          <View style={styles.messageBubble}>
            <Txt variant="body" tone="primary">
              {message}
            </Txt>
          </View>
        </View>
      </View>
      {stage === 'selecting' && items.length > 1 ? (
        <Card style={styles.picker}>
          <View style={styles.pickerHeader}>
            <View style={styles.itemCopy}>
              <Txt variant="label" weight="700">
                {t('aiAssistant.flow.expiringTitle')}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('aiAssistant.flow.expiringHint')}
              </Txt>
            </View>
            <Txt variant="caption" tone="secondary">
              {t('aiAssistant.flow.selectedCount', {
                selected: selectedItemIds.length,
                total: items.length,
              })}
            </Txt>
          </View>
          <View style={styles.actions}>
            <Button
              title={t('aiAssistant.flow.selectAll')}
              disabled={isSending}
              onPress={onSelectAll}
              variant="secondary"
              size="sm"
              flat
            />
            <Button
              title={t('aiAssistant.flow.clearSelection')}
              disabled={isSending || selectedItemIds.length === 0}
              onPress={onClearSelection}
              variant="secondary"
              size="sm"
              flat
            />
          </View>
          <View style={styles.items}>
            {items.map((item) => {
              const selected = selectedItemIds.includes(item.id);
              const expiry = getExpiryInfo(item.expiry_date, new Date());
              const locale = i18n.language.startsWith('en') ? 'en-US' : 'de-DE';
              return (
                <Press
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: selected, disabled: isSending }}
                  accessibilityLabel={item.name}
                  disabled={isSending}
                  onPress={() => onToggleItem(item.id)}
                  style={styles.item}>
                  <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                    {selected ? (
                      <Txt tone="onAccent" weight="700">
                        ✓
                      </Txt>
                    ) : null}
                  </View>
                  <View style={styles.itemCopy}>
                    <Txt variant="body" weight="600" numberOfLines={1}>
                      {item.name}
                    </Txt>
                    <Txt
                      variant="caption"
                      tone={expiry.bucket === 'expired' ? 'danger' : 'secondary'}
                      style={styles.date}>
                      {formatExpiryDate(item.expiry_date, locale, t)} ·{' '}
                      {formatExpiryStatus(expiry.daysLeft, t)}
                    </Txt>
                  </View>
                </Press>
              );
            })}
          </View>
        </Card>
      ) : null}
    </View>
  );
}

/** Formats an inventory expiry date in the active app language. */
function formatExpiryDate(value: string | null | undefined, locale: string, t: TFunction): string {
  if (!value) return t('aiAssistant.flow.expiry.withoutDate');
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Formats days left as the assistant's localized expiry status. */
function formatExpiryStatus(daysLeft: number | null, t: TFunction): string {
  if (daysLeft === null) return t('aiAssistant.flow.expiry.withoutDate');
  if (daysLeft < 0) {
    const days = Math.abs(daysLeft);
    return days === 1
      ? t('aiAssistant.flow.expiry.expiredYesterday')
      : t('aiAssistant.flow.expiry.expiredDays', { count: days });
  }
  if (daysLeft === 0) return t('aiAssistant.flow.expiry.today');
  return t('aiAssistant.flow.expiry.daysRemaining', { count: daysLeft });
}
