import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { radius, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { Button, IconButton, Press, Txt } from '@/constants/ui';
import { useSheetShadowStyle } from '@/hooks/use-sheet-shadow-style';
import { formatAmount, formatPackageHint } from '@/lib/format/package-size';
import { debugLog } from '@/lib/observability/debug-log';
import { formatExpiryDate, formatExpiryStatus, getExpiryInfo } from '../expiry';
import { formatStateSubtitle, type InventoryItemGroup, sumLotQuantities } from '../grouped-items';
import { conflictStyles, InventoryConflictPanel } from './inventory-item-group-conflict-panel';
import { InventoryItemGroupIosView } from './inventory-item-group-ios-view';
import type { InventoryItemGroupSheetProps } from './inventory-item-group-sheet.types';

export { formatStateSubtitle };

const androidStyles = StyleSheet.create((theme) => ({
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
    paddingBottom: theme.space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    flexShrink: 1,
    gap: theme.space.xs,
  },
  stateSummary: {
    flexDirection: 'row',
    gap: theme.space.md,
  },
  stateCard: {
    flex: 1,
    gap: theme.space.xs,
    padding: theme.space.lg,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
  },
  stateCardOpen: {
    borderWidth: theme.borderWidth.base,
    borderColor: theme.warning,
    backgroundColor: withAlpha(theme.warning, 0.16),
  },
  uppercase: {
    textTransform: 'uppercase',
  },
  historyButton: {
    alignSelf: 'flex-start',
  },
  lotsContent: {
    paddingBottom: theme.space.md,
  },
  lotRow: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  lotStatus: {
    width: 5,
    height: 42,
    borderRadius: theme.radius.s,
  },
  lotCopy: {
    flex: 1,
    gap: theme.space.xs,
  },
  lotAmount: {
    fontVariant: ['tabular-nums'],
  },
  lotChevron: {
    marginLeft: theme.space.xs,
  },
}));
export function InventoryItemGroupSheet({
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
  const sheetStyle = useSheetShadowStyle();
  const { colors } = useTheme();
  const [activeConflictLotId, setActiveConflictLotId] = useState<string | null>(null);
  const lastGroupRef = useRef<InventoryItemGroup | null>(null);
  const groupId = group?.id ?? null;
  const lotCount = group?.lots.length ?? 0;
  const hasGroup = Boolean(group);

  useEffect(() => {
    if (!__DEV__ || !visible) return;
    debugLog('[InventorySheet] inventory.group-sheet.open', {
      sheetId: 'inventory.group-sheet',
      groupId,
      lotCount,
      hasGroup,
      platform: Platform.OS,
    });
  }, [groupId, hasGroup, lotCount, visible]);

  if (group) {
    lastGroupRef.current = group;
  }
  const displayGroup = group ?? lastGroupRef.current;
  const isVisible = visible && Boolean(group);

  if (!displayGroup) return null;

  const sealedLots = displayGroup.lots.filter((lot) => !lot.opened_at);
  const openedLots = displayGroup.lots.filter((lot) => !!lot.opened_at);
  const activeConflict = activeConflictLotId
    ? (conflictsByLotId?.get(activeConflictLotId) ?? null)
    : null;

  if (Platform.OS === 'ios') {
    return (
      <InventoryItemGroupIosView
        visible={isVisible}
        group={displayGroup}
        onClose={onClose}
        onDismissFinished={onDismissFinished}
        onSelectLot={onSelectLot}
        onHistory={onHistory}
        onQuickOpen={onQuickOpen}
        onQuickConsume={onQuickConsume}
        quickActionLoading={quickActionLoading}
        conflictsByLotId={conflictsByLotId}
        onDiscardConflict={onDiscardConflict}
        onReconfirmConflict={onReconfirmConflict}
        resolvingConflictItemId={resolvingConflictItemId}
      />
    );
  }

  return (
    <Modal
      visible={isVisible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      onDismiss={onDismissFinished}>
      <View style={StyleSheet.absoluteFill}>
        <Press
          style={conflictStyles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('inventory.group.detailsClose')}
        />
        <View style={[conflictStyles.sheet, sheetStyle]}>
          <View style={conflictStyles.handle} />

          <View style={androidStyles.header}>
            <View style={androidStyles.headerCopy}>
              <Txt
                variant="title"
                numberOfLines={1}
                ellipsizeMode="tail"
                accessibilityLabel={displayGroup.name}>
                {displayGroup.name}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('inventory.group.total', {
                  amount: formatAmount(displayGroup.quantity, displayGroup.unit, t, i18n.language),
                })}{' '}
                · {t('inventory.group.lotsCount', { count: displayGroup.lots.length })}
              </Txt>
            </View>
            <IconButton
              icon="x"
              onPress={onClose}
              accessibilityLabel={t('inventory.group.close')}
              bg={colors.danger}
              color={colors.onDanger}
              size={45}
              iconSize={24}
              style={{ borderRadius: radius.lg }}
            />
          </View>

          <View style={androidStyles.stateSummary}>
            {sealedLots.length > 0 ? (
              <View style={androidStyles.stateCard}>
                <Txt
                  variant="caption"
                  tone="secondary"
                  weight="700"
                  style={androidStyles.uppercase}>
                  {t('inventory.group.sealed')}
                </Txt>
                <Txt variant="body" weight="700">
                  {formatAmount(sumLotQuantities(sealedLots), displayGroup.unit, t, i18n.language)}
                </Txt>
                <Txt variant="caption" tone="secondary">
                  {formatStateSubtitle(sealedLots, t)}
                </Txt>
              </View>
            ) : null}
            {openedLots.length > 0 ? (
              <View style={[androidStyles.stateCard, androidStyles.stateCardOpen]}>
                <Txt
                  variant="caption"
                  tone="secondary"
                  weight="700"
                  style={androidStyles.uppercase}>
                  {t('inventory.group.opened')}
                </Txt>
                <Txt variant="body" weight="700">
                  {formatAmount(sumLotQuantities(openedLots), displayGroup.unit, t, i18n.language)}
                </Txt>
                <Txt variant="caption" tone="secondary">
                  {formatStateSubtitle(openedLots, t)}
                </Txt>
              </View>
            ) : null}
          </View>

          <Txt variant="caption" tone="secondary" weight="700" style={androidStyles.uppercase}>
            {t('inventory.group.lotsHeading')}
          </Txt>

          <Button
            title={t('inventory.group.history')}
            variant="secondary"
            size="sm"
            onPress={onHistory}
            accessibilityLabel={t('inventory.group.historyAccessibility', {
              name: displayGroup.name,
            })}
            style={androidStyles.historyButton}
          />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={androidStyles.lotsContent}>
            {displayGroup.lots.map((lot) => {
              // Konflikt-Los: eigene Zeile statt der normalen MHD-Zeile
              // darunter, die fuer diesen Fall unveraendert (auskommentiert
              // nichts) bestehen bleibt.
              const conflict = conflictsByLotId?.get(lot.id);
              if (conflict) {
                return (
                  <Press
                    key={lot.id}
                    onPress={() => setActiveConflictLotId(lot.id)}
                    accessibilityRole="button"
                    accessibilityLabel={t('inventory.group.conflictAccessibility', {
                      name: displayGroup.name,
                      error: conflict.lastError,
                    })}
                    style={androidStyles.lotRow}>
                    <View style={[androidStyles.lotStatus, { backgroundColor: colors.danger }]} />
                    <View style={androidStyles.lotCopy}>
                      <Txt variant="body" weight="700">
                        {t('inventory.actions.mhd')}{' '}
                        {formatExpiryDate(lot.expiry_date, i18n.language, t)}
                      </Txt>
                      <Txt variant="caption" tone="danger" weight="700" numberOfLines={1}>
                        {t('inventory.group.conflict')}
                      </Txt>
                    </View>
                    <Txt
                      variant="body"
                      weight="700"
                      tone="danger"
                      style={{
                        fontVariant: ['tabular-nums'],
                        textDecorationLine: 'line-through',
                      }}>
                      {formatAmount(lot.quantity, lot.unit, t, i18n.language)}
                    </Txt>
                    <Txt variant="body" tone="secondary">
                      ›
                    </Txt>
                  </Press>
                );
              }

              const packageHint = formatPackageHint(
                lot.package_size,
                lot.package_size_unit,
                t,
                i18n.language,
              );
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
                  key={lot.id}
                  onPress={() => onSelectLot(lot)}
                  accessibilityRole="button"
                  accessibilityLabel={`${displayGroup.name}, ${amount}, ${t('inventory.actions.mhd')} ${expiryDate}, ${location}`}
                  style={androidStyles.lotRow}>
                  <View style={[androidStyles.lotStatus, { backgroundColor: statusColor }]} />
                  <View style={androidStyles.lotCopy}>
                    <Txt variant="body" weight="700">
                      {t('inventory.actions.mhd')} {expiryDate}
                    </Txt>
                    <Txt variant="caption" tone="secondary" numberOfLines={1}>
                      {lot.opened_at
                        ? t('inventory.actions.opened')
                        : t('inventory.actions.sealed')}{' '}
                      · {formatExpiryStatus(lot, new Date(), t)} · {location}
                      {packageHint ? ` · ${packageHint}` : ''}
                    </Txt>
                  </View>
                  <Txt variant="body" weight="700" style={androidStyles.lotAmount}>
                    {amount}
                  </Txt>
                  <Txt variant="body" tone="secondary">
                    ›
                  </Txt>
                </Press>
              );
            })}
          </ScrollView>
        </View>
      </View>
      <InventoryConflictPanel
        visible={activeConflict !== null}
        itemName={displayGroup.name}
        unit={displayGroup.unit}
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
