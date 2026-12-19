import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, Press, Row, Txt } from '@/constants/ui';
import { useSheetShadowStyle } from '@/hooks/use-sheet-shadow-style';
import type { FridgeItemConflict } from '@/lib/db/outbox-conflicts';
import { formatAmount } from '@/lib/format/package-size';
import { debugLog } from '@/lib/observability/debug-log';

export const conflictStyles = StyleSheet.create((theme) => ({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.scrim,
  },
  sheet: {
    position: 'absolute',
    left: theme.space.md,
    right: theme.space.md,
    bottom: theme.space.md,
    maxHeight: '86%',
    gap: theme.space.md,
    paddingHorizontal: theme.space.md,
    paddingTop: theme.space.md,
    borderRadius: theme.radius.famLarge,
    backgroundColor: theme.backgroundElement,
  },
  handle: {
    width: 42,
    height: 4,
    alignSelf: 'center',
    borderRadius: theme.radius.s,
    backgroundColor: theme.border,
  },
  conflictSummary: {
    gap: theme.space.xs,
    padding: theme.space.md,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
  },
  conflictError: {
    marginTop: theme.space.xs,
  },
}));

/**
 * Zeigt den dauerhaft gescheiterten Mengen-Konflikt eines MHD-Loses.
 * Verwerfen loescht blockierte Outbox-Zeilen und zeigt den Serverstand.
 * Erneutes Bestaetigen startet den Vorgang mit aktuellem Bestand neu.
 */
export function InventoryConflictPanel({
  visible,
  itemName,
  unit,
  conflict,
  onClose,
  onDiscard,
  onReconfirm,
  resolving,
}: {
  visible: boolean;
  itemName: string;
  unit: string;
  conflict: FridgeItemConflict | null;
  onClose: () => void;
  onDiscard: (conflict: FridgeItemConflict) => void;
  onReconfirm: (conflict: FridgeItemConflict) => void;
  resolving: boolean;
}) {
  const { t, i18n } = useTranslation();
  const sheetStyle = useSheetShadowStyle();
  const conflictItemId = conflict?.itemId ?? null;
  const hasConflict = Boolean(conflict);

  useEffect(() => {
    if (!__DEV__ || !visible) return;
    debugLog('[InventorySheet] inventory.conflict-modal.open', {
      sheetId: 'inventory.conflict-modal',
      itemId: conflictItemId,
      hasConflict,
    });
  }, [conflictItemId, hasConflict, visible]);

  if (!conflict) return null;
  const correction = conflict.correction;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={StyleSheet.absoluteFill}>
        <Press
          style={conflictStyles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('inventory.group.conflictClose')}
        />
        <View style={[conflictStyles.sheet, sheetStyle]}>
          <View style={conflictStyles.handle} />
          <AccessibleHeading label={itemName} />
          <Txt variant="caption" tone="secondary">
            {t('inventory.group.conflictTitle')}
          </Txt>

          <View style={conflictStyles.conflictSummary}>
            {correction ? (
              <>
                <Row justify="space-between">
                  <Txt variant="body" tone="secondary">
                    {t('inventory.group.yourCorrection')}
                  </Txt>
                  <Txt variant="body" weight="700">
                    {formatAmount(correction.new_quantity, unit, t, i18n.language)}
                  </Txt>
                </Row>
                <Row justify="space-between">
                  <Txt variant="body" tone="secondary">
                    {t('inventory.group.expectedValue')}
                  </Txt>
                  <Txt variant="body" weight="700">
                    {formatAmount(correction.expected_quantity, unit, t, i18n.language)}
                  </Txt>
                </Row>
              </>
            ) : null}
            <Txt variant="caption" tone="secondary" style={conflictStyles.conflictError}>
              {conflict.lastError}
            </Txt>
          </View>

          <Button
            title={t('inventory.group.discard')}
            variant="danger"
            icon="trash-2"
            loading={resolving}
            onPress={() => onDiscard(conflict)}
            full
          />
          {correction ? (
            <Button
              title={t('inventory.group.reconfirm')}
              variant="primary"
              icon="check"
              loading={resolving}
              onPress={() => onReconfirm(conflict)}
              full
            />
          ) : (
            <Txt variant="caption" tone="secondary">
              {t('inventory.group.reconfirmHint')}
            </Txt>
          )}
        </View>
      </View>
    </Modal>
  );
}
