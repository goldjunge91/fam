import type { TFunction } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { BackButton } from '@/components/layout/back-button';
import { radius, space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button, Card, IconButton, MIN_TOUCH_SIZE, Press, Txt } from '@/constants/ui';
import type { FridgeItemConflict } from '@/lib/db/outbox-conflicts';
import { formatAmount, formatPackageHint } from '@/lib/format/package-size';
import { formatExpiryDate, formatExpiryStatus, getExpiryInfo } from '../expiry';
import { formatStateSubtitle, type InventoryItemGroup, sumLotQuantities } from '../grouped-items';
import type { LocalInventoryItem } from '../use-inventory-items';
import { InventoryConflictPanel } from './inventory-item-group-conflict-panel';
import type { InventoryItemGroupSheetProps } from './inventory-item-group-sheet.types';

export function InventoryItemGroupIosView({
  visible,
  group,
  onClose,
  onDismissFinished,
  onSelectLot,
  onHistory,
  onQuickOpen,
  onQuickConsume,
  quickActionLoading = false,
  conflictsByLotId,
  onDiscardConflict,
  onReconfirmConflict,
  resolvingConflictItemId,
}: InventoryItemGroupSheetProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = groupStyles;
  const [activeConflictLotId, setActiveConflictLotId] = useState<string | null>(null);
  const sealedLots = group?.lots.filter((lot) => !lot.opened_at) ?? [];
  const openedLots = group?.lots.filter((lot) => !!lot.opened_at) ?? [];
  const activeConflict = activeConflictLotId
    ? (conflictsByLotId?.get(activeConflictLotId) ?? null)
    : null;

  if (!group) return null;

  const topInset = insets.top > 0 ? insets.top : space.xl;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
      onDismiss={onDismissFinished}>
      <View style={styles.root}>
        <View
          style={[
            styles.safeArea,
            {
              paddingTop: topInset,
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
          ]}>
          <View style={styles.header}>
            <View style={styles.headerSide}>
              <BackButton label={t('inventory.group.back')} variant="header" onPress={onClose} />
            </View>
            <View style={styles.headerTitle}>
              <Txt
                variant="heading"
                center
                numberOfLines={1}
                ellipsizeMode="tail"
                accessibilityLabel={group.name}>
                {group.name}
              </Txt>
            </View>
            <View style={[styles.headerSide, styles.headerRight]}>
              {/* Schließen-Button im Sheet beim ersten Klick auf ein Lebensmittel. */}
              <IconButton
                icon="x"
                onPress={onClose}
                accessibilityLabel={t('inventory.group.detailsClose')}
                bg={colors.danger}
                color={colors.onDanger}
                size={40}
                iconSize={22}
                style={{ borderRadius: radius.lg }}
              />
            </View>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.content,
              { paddingBottom: Math.max(insets.bottom, space.xl) },
            ]}
            showsVerticalScrollIndicator={false}>
            <View style={styles.detailLead}>
              <Txt variant="title">
                {t('inventory.group.total', {
                  amount: formatAmount(group.quantity, group.unit, t, i18n.language),
                })}
              </Txt>
              <Txt variant="label" tone="secondary" style={styles.detailSubtitle}>
                {t('inventory.group.lotsCount', { count: group.lots.length })} ·{' '}
                {group.lots[0]?.location_name ?? t('inventory.actions.noLocation')}
              </Txt>
            </View>

            <View style={styles.stateSummary} accessibilityLabel={t('inventory.group.overview')}>
              <IosStateCard
                label={t('inventory.group.sealed')}
                amount={sumLotQuantities(sealedLots)}
                unit={group.unit}
                hint={
                  sealedLots.length
                    ? formatStateSubtitle(sealedLots, t)
                    : t('inventory.group.noEntries')
                }
                disabled={!sealedLots.length}
                onPress={sealedLots.length ? () => onSelectLot(sealedLots[0]) : undefined}
                styles={styles}
                colors={colors}
                t={t}
                locale={i18n.language}
              />
              <IosStateCard
                label={t('inventory.group.opened')}
                amount={sumLotQuantities(openedLots)}
                unit={group.unit}
                hint={
                  openedLots.length
                    ? formatStateSubtitle(openedLots, t)
                    : t('inventory.group.noEntries')
                }
                disabled={!openedLots.length}
                onPress={openedLots.length ? () => onSelectLot(openedLots[0]) : undefined}
                actionLabel={
                  openedLots.length
                    ? t('inventory.group.quickConsume', {
                        amount: formatAmount(1, openedLots[0].unit, t, i18n.language),
                      })
                    : sealedLots.length
                      ? t('inventory.group.quickOpen', {
                          amount: formatAmount(1, sealedLots[0].unit, t, i18n.language),
                        })
                      : undefined
                }
                onAction={
                  openedLots.length
                    ? () => onQuickConsume?.(openedLots[0])
                    : sealedLots.length
                      ? () => onQuickOpen?.(sealedLots[0])
                      : undefined
                }
                actionLoading={quickActionLoading}
                styles={styles}
                colors={colors}
                t={t}
                locale={i18n.language}
                tone="open"
              />
            </View>

            <Txt variant="label" tone="secondary" weight="700" style={styles.sectionLabel}>
              {t('inventory.group.lotsHeading')}
            </Txt>

            <View>
              {group.lots.map((lot) => {
                const conflict = conflictsByLotId?.get(lot.id);
                return (
                  <IosLotRow
                    key={lot.id}
                    group={group}
                    lot={lot}
                    conflict={conflict ?? null}
                    onPress={() => (conflict ? setActiveConflictLotId(lot.id) : onSelectLot(lot))}
                    styles={styles}
                    colors={colors}
                    t={t}
                    i18n={i18n}
                  />
                );
              })}
            </View>

            <Button
              title={t('inventory.group.history')}
              variant="secondary"
              size="sm"
              onPress={onHistory}
              accessibilityLabel={t('inventory.group.historyAccessibility', { name: group.name })}
              style={styles.historyButton}
            />
            <Txt variant="caption" tone="secondary" style={styles.helperText}>
              {t('inventory.group.helper')}
            </Txt>
          </ScrollView>
        </View>
      </View>
      <InventoryConflictPanel
        visible={activeConflict !== null}
        itemName={group.name}
        unit={group.unit}
        conflict={activeConflict}
        onClose={() => setActiveConflictLotId(null)}
        onDiscard={(conflict) => {
          onDiscardConflict?.(conflict);
          setActiveConflictLotId(null);
        }}
        onReconfirm={(conflict) => {
          onReconfirmConflict?.(conflict);
          setActiveConflictLotId(null);
        }}
        resolving={resolvingConflictItemId === activeConflict?.itemId}
      />
    </Modal>
  );
}
function IosStateCard({
  label,
  amount,
  unit,
  hint,
  disabled,
  onPress,
  actionLabel,
  onAction,
  actionLoading = false,
  styles,
  colors,
  t,
  locale,
  tone = 'sealed',
}: {
  label: string;
  amount: number;
  unit: string;
  hint: string;
  disabled: boolean;
  onPress?: () => void;
  actionLabel?: string;
  onAction?: () => void;
  actionLoading?: boolean;
  styles: typeof groupStyles;
  colors: ReturnType<typeof useTheme>['colors'];
  t: TFunction;
  locale: string;
  tone?: 'sealed' | 'open';
}) {
  return (
    <Card
      padded={false}
      style={[
        styles.stateCard,
        tone === 'open' && {
          backgroundColor: withAlpha(colors.warning, 0.12),
          borderColor: withAlpha(colors.warning, 0.4),
        },
      ]}>
      <Press
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={t('inventory.group.stateShow', {
          label,
          amount: formatAmount(amount, unit, t, locale),
        })}
        accessibilityState={{ disabled }}
        containerStyle={{ flex: 1 }}
        style={[styles.stateCardMain, disabled && styles.disabledStateCard]}>
        <Txt variant="label" tone="secondary" weight="700">
          {label}
        </Txt>
        <Txt variant="body" weight="800" style={styles.stateValue}>
          {formatAmount(amount, unit, t, locale)}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {hint}
        </Txt>
      </Press>
      {actionLabel && onAction ? (
        <Press
          onPress={onAction}
          disabled={actionLoading}
          accessibilityRole="button"
          accessibilityLabel={actionLabel.replace(' ›', '')}
          accessibilityState={{ busy: actionLoading, disabled: actionLoading }}
          style={[styles.stateCardAction, { borderTopColor: colors.border }]}
          haptic="medium">
          <Txt variant="label" color={colors.accent} weight="800">
            {actionLoading ? t('inventory.group.updating') : actionLabel}
          </Txt>
        </Press>
      ) : null}
    </Card>
  );
}

function IosLotRow({
  group,
  lot,
  conflict = null,
  onPress,
  styles,
  colors,
  t,
  i18n,
}: {
  group: InventoryItemGroup;
  lot: LocalInventoryItem;
  conflict?: FridgeItemConflict | null;
  onPress: () => void;
  styles: typeof groupStyles;
  colors: ReturnType<typeof useTheme>['colors'];
  t: TFunction;
  i18n: { language: string };
}) {
  // Konflikt-Los: eigene Zeile statt der normalen Rueckgabe darunter, die
  // fuer diesen Fall unveraendert bestehen bleibt.
  if (conflict) {
    return (
      <Press
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={t('inventory.group.conflictAccessibility', {
          name: group.name,
          error: conflict.lastError,
        })}
        style={styles.lotRow}>
        <View style={[styles.lotStatus, { backgroundColor: colors.danger }]} />
        <View style={styles.lotCopy}>
          <View style={styles.lotTitleLine}>
            <Txt variant="body" weight="800" numberOfLines={1} style={styles.lotTitle}>
              {t('inventory.actions.mhd')} {formatExpiryDate(lot.expiry_date, i18n.language, t)}
            </Txt>
            <Txt
              variant="body"
              weight="800"
              tone="danger"
              style={[styles.lotAmount, { textDecorationLine: 'line-through' }]}>
              {formatAmount(lot.quantity, lot.unit, t, i18n.language)}
            </Txt>
          </View>
          <Txt variant="caption" tone="danger" weight="700" numberOfLines={1}>
            {t('inventory.group.conflict')}
          </Txt>
        </View>
      </Press>
    );
  }

  const packageHint = formatPackageHint(lot.package_size, lot.package_size_unit, t, i18n.language);
  const location = lot.location_name ?? t('inventory.actions.noLocation');
  const amount = formatAmount(lot.quantity, lot.unit, t, i18n.language);
  const expiryDate = formatExpiryDate(lot.expiry_date, i18n.language, t);
  const expiry = getExpiryInfo(lot.expiry_date, new Date(), t);
  const statusColor =
    expiry.themeColor === 'danger'
      ? colors.danger
      : lot.opened_at || expiry.themeColor === 'warning'
        ? colors.warning
        : colors.success;

  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${group.name}, ${amount}, ${t('inventory.actions.mhd')} ${expiryDate}, ${location}`}
      style={styles.lotRow}>
      <View style={[styles.lotStatus, { backgroundColor: statusColor }]} />
      <View style={styles.lotCopy}>
        <View style={styles.lotTitleLine}>
          <Txt variant="body" weight="800" numberOfLines={1} style={styles.lotTitle}>
            {t('inventory.actions.mhd')} {expiryDate}
          </Txt>
          <Txt variant="body" weight="800" style={styles.lotAmount}>
            {amount}
          </Txt>
        </View>
        <Txt variant="caption" tone="secondary" numberOfLines={1}>
          {lot.opened_at ? t('inventory.actions.opened') : t('inventory.actions.sealed')} ·{' '}
          {formatExpiryStatus(lot, new Date(), t)} · {location}
          {packageHint ? ` · ${packageHint}` : ''}
        </Txt>
      </View>
      <Txt variant="heading" tone="secondary" style={styles.lotChevron}>
        ›
      </Txt>
    </Press>
  );
}

const groupStyles = StyleSheet.create((theme) => ({
  root: { flex: 1, backgroundColor: theme.background },
  safeArea: { flex: 1 },
  header: {
    minHeight: 64,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSide: {
    flex: 1,
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    flexShrink: 0,
    alignItems: 'flex-start',
  },
  headerTitle: { flex: 1, minWidth: 0, flexShrink: 1 },
  headerRight: { alignItems: 'flex-end' },
  scroll: { flex: 1 },
  content: { paddingHorizontal: space.lg, paddingBottom: space.xxxl },
  detailLead: {
    paddingBottom: space.lg,
    marginBottom: space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  detailSubtitle: { marginTop: space.xs },
  stateSummary: {
    flexDirection: 'row',
    gap: space.md,
    marginBottom: space.xxl,
  },
  stateCard: {
    flex: 1,
    minHeight: 116,
    overflow: 'hidden',
    borderRadius: radius.lg,
  },
  stateCardMain: {
    flex: 1,
    minHeight: 116,
    padding: space.md,
    justifyContent: 'center',
  },
  disabledStateCard: { opacity: 0.58 },
  stateValue: { marginTop: space.xs, marginBottom: space.md },
  stateCardAction: {
    minHeight: 44,
    paddingHorizontal: space.md,
    justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    backgroundColor: withAlpha(theme.accent, 0.08),
  },
  sectionLabel: {
    marginBottom: space.sm,
    textTransform: 'uppercase',
  },
  lotRow: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  lotStatus: {
    width: 4,
    marginVertical: space.md,
    marginRight: space.md,
    borderRadius: theme.radius.s,
  },
  lotCopy: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingVertical: space.md,
  },
  lotTitleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space.sm,
  },
  lotTitle: { flex: 1 },
  lotAmount: { fontVariant: ['tabular-nums'] },
  lotChevron: { alignSelf: 'center', marginLeft: space.sm },
  historyButton: { alignSelf: 'flex-start', marginTop: space.lg },
  helperText: { marginTop: space.sm },
}));
