import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, Press, Surface, Txt } from '@/constants/ui';
import { requestRecipeShoppingMode } from '@/features/ai-assistant/recipe-shopping-mode';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { EXPIRY_BAR_TONE, type ExpiryInfo, getExpiryInfo } from '@/features/inventory/expiry';
import { useInventoryItems } from '@/features/inventory/use-inventory-items';
import { usePremium } from '@/features/premium/premium-provider';
import { formatAmount } from '@/lib/format/package-size';

import { selectCookableItems } from '../cookable-items';
import { buildHandoverMessage } from '../handover-message';

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.space.lg,
    paddingTop: theme.space.md,
    paddingBottom: theme.space.xxxl,
  },
  intro: {
    gap: theme.space.xs,
    paddingBottom: theme.space.lg,
  },
  list: {
    flex: 1,
  },
  row: {
    minHeight: theme.controlSizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    paddingVertical: theme.space.sm,
    borderBottomWidth: theme.borderWidth.base,
    borderBottomColor: theme.border,
  },
  expiryBar: {
    width: 5,
    alignSelf: 'stretch',
    borderRadius: theme.radius.xs,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: theme.space.xs,
  },
  checkbox: {
    width: theme.controlSizes.touchTarget,
    height: theme.controlSizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    borderWidth: theme.borderWidth.base,
    borderColor: theme.border,
  },
  checkboxSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  footer: {
    gap: theme.space.lg,
    paddingTop: theme.space.lg,
  },
  action: {
    alignSelf: 'stretch',
  },
  status: {
    gap: theme.space.md,
    padding: theme.space.lg,
  },
  centered: {
    alignItems: 'center',
  },
}));

/** MHD-Text der Zeile, gespiegelt vom Vorrats-Screen (heute, morgen, in X Tagen). */
function expiryCopy(
  expiry: ExpiryInfo,
  t: (key: string, options?: Record<string, unknown>) => string,
): string {
  if (expiry.daysLeft === null) return t('dashboard.chefKoch.expiry.none');
  if (expiry.daysLeft < 0) {
    return t('dashboard.chefKoch.expiry.expired', { count: Math.abs(expiry.daysLeft) });
  }
  if (expiry.daysLeft === 0) return t('dashboard.chefKoch.expiry.today');
  if (expiry.daysLeft === 1) return t('dashboard.chefKoch.expiry.tomorrow');
  return t('dashboard.chefKoch.expiry.inDays', { days: expiry.daysLeft });
}

export function ChefKochScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const { activeHouseholdId } = useActiveHousehold();
  const { hasAI } = usePremium();
  const { data: inventory = [], isLoading: inventoryLoading } = useInventoryItems(
    activeHouseholdId ?? undefined,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Stabil pro Mount, damit das Memo der Sortierung greift.
  const today = useMemo(() => new Date(), []);
  const selectableItems = useMemo(() => selectCookableItems(inventory, today), [inventory, today]);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggleItem(itemId: string) {
    setSelectedIds((current) =>
      current.includes(itemId) ? current.filter((id) => id !== itemId) : [...current, itemId],
    );
  }

  // Übergabe an den Chef-Koch-Chat: die Auswahl geht dort sofort als
  // Nachricht und Lot-IDs geben dem Gateway Menge, MHD und genaue Auswahl.
  // newThread=1 sorgt dafür, dass jede Übergabe einen frischen Thread öffnet
  // statt den letzten Assistant-Thread weiterzuschreiben.
  function handOverToChefKoch() {
    if (selectedIds.length === 0) return;
    const selectedItems = selectableItems.filter((item) => selectedSet.has(item.id));
    const expiredItems = selectedItems.filter(
      (item) => getExpiryInfo(item.expiry_date, today).bucket === 'expired',
    );

    if (expiredItems.length > 0) {
      Alert.alert(
        t('dashboard.chefKoch.expiredWarning.title'),
        t('dashboard.chefKoch.expiredWarning.message', {
          items: expiredItems.map((item) => `${item.name} (${item.expiry_date})`).join(', '),
        }),
        [
          { text: t('dashboard.chefKoch.expiredWarning.cancel'), style: 'cancel' },
          {
            text: t('dashboard.chefKoch.expiredWarning.continue'),
            onPress: () =>
              openAssistant(selectedItems, t('dashboard.chefKoch.expiredWarning.acknowledgement')),
          },
        ],
      );
      return;
    }

    openAssistant(selectedItems);
  }

  function openAssistant(selectedItems: typeof selectableItems, mhdAcknowledgement?: string) {
    requestRecipeShoppingMode(t, (recipeShoppingMode) =>
      router.push({
        pathname: '/assistant',
        params: {
          initialMessage: buildHandoverMessage(
            selectedItems,
            {
              question: t('dashboard.chefKoch.handover.question'),
              items: (names) => t('dashboard.chefKoch.handover.items', { items: names.join(', ') }),
            },
            mhdAcknowledgement,
          ),
          newThread: '1',
          focusedInventoryLotIds: selectedItems.map((item) => item.id).join(','),
          recipeShoppingMode,
        },
      }),
    );
  }

  if (!hasAI) {
    return (
      <HubScreen
        header={{
          title: t('dashboard.chefKoch.title'),
          leading: <BackButton label={t('common.actions.back')} href="/" variant="header" />,
        }}>
        <Surface tone="soft" style={styles.status}>
          <Txt variant="body" tone="danger" accessibilityRole="alert">
            {t('dashboard.chefKoch.noAi')}
          </Txt>
        </Surface>
      </HubScreen>
    );
  }

  if (activeHouseholdId === null) {
    return (
      <HubScreen
        header={{
          title: t('dashboard.chefKoch.title'),
          leading: <BackButton label={t('common.actions.back')} href="/" variant="header" />,
        }}>
        <Surface tone="soft" style={styles.status}>
          <Txt variant="body">{t('dashboard.chefKoch.noHousehold')}</Txt>
        </Surface>
      </HubScreen>
    );
  }

  const emptyMessage = inventoryLoading
    ? null
    : selectableItems.length === 0
      ? t('dashboard.chefKoch.empty')
      : null;

  return (
    <HubScreen
      header={{
        title: t('dashboard.chefKoch.title'),
        leading: <BackButton label={t('common.actions.back')} href="/" variant="header" />,
      }}>
      <View style={styles.root}>
        <FlashList
          style={styles.list}
          contentContainerStyle={styles.content}
          data={selectableItems}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.intro}>
              <AccessibleHeading label={t('dashboard.chefKoch.entry')} />
              <Txt variant="body" tone="secondary">
                {t('dashboard.chefKoch.intro')}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('dashboard.chefKoch.selected', { count: selectedIds.length })}
              </Txt>
            </View>
          }
          ListEmptyComponent={
            inventoryLoading ? (
              <View style={[styles.status, styles.centered]}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : (
              <Surface tone="soft" style={styles.status}>
                <Txt variant="body">{emptyMessage}</Txt>
              </Surface>
            )
          }
          renderItem={({ item }) => {
            const selected = selectedSet.has(item.id);
            const expiry = getExpiryInfo(item.expiry_date, today);
            const expiryText = expiryCopy(expiry, t);
            const barTone = EXPIRY_BAR_TONE[expiry.bucket];
            const barColor = barTone === 'transparent' ? 'transparent' : colors[barTone];
            return (
              <Press
                accessibilityRole="checkbox"
                accessibilityLabel={`${item.name}, ${formatAmount(item.quantity, item.unit, t, i18n.language)}, ${expiryText}`}
                accessibilityState={{ checked: selected }}
                haptic="selection"
                onPress={() => toggleItem(item.id)}
                style={styles.row}>
                {/* MHD-Ampel: gleiche Farben und Grenzen wie der Vorrats-Screen. */}
                <View style={[styles.expiryBar, { backgroundColor: barColor }]} />
                <View style={styles.rowCopy}>
                  <Txt variant="body" weight="700">
                    {item.name}
                  </Txt>
                  <Txt variant="caption" tone="secondary">
                    {`${formatAmount(item.quantity, item.unit, t, i18n.language)} · ${expiryText}`}
                  </Txt>
                </View>
                <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
                  {selected ? (
                    <Txt variant="body" tone="onAccent">
                      ✓
                    </Txt>
                  ) : null}
                </View>
              </Press>
            );
          }}
          ListFooterComponent={
            <View style={styles.footer}>
              <Button
                title={t('dashboard.chefKoch.submit')}
                variant="accent"
                accentKey="ai-chef"
                full
                disabled={selectedIds.length === 0}
                onPress={handOverToChefKoch}
                style={styles.action}
              />
            </View>
          }
        />
      </View>
    </HubScreen>
  );
}
