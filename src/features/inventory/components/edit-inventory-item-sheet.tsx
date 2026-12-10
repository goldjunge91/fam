import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Modal, Platform, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

import { DateWheelField } from '@/components/forms/date-wheel-field';
import { WheelPickerField } from '@/components/forms/wheel-picker-field';
import { radius, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { Button, IconButton, Press, TextField, Txt } from '@/constants/ui';
import type { StorageLocation } from '@/features/inventory/use-storage-locations';
import { useSheetShadowStyle } from '@/hooks/use-sheet-shadow-style';
import { formatAmount } from '@/lib/format/package-size';
import { debugLog } from '@/lib/observability/debug-log';
import { getUnitOptions } from '@/lib/units';
import type { LocalInventoryItem } from '../use-inventory-items';
import { useUpdateFridgeItemMutation } from '../use-inventory-mutations';

type EditInventoryItemSheetProps = {
  visible: boolean;
  item: LocalInventoryItem | null;
  locations: StorageLocation[];
  onClose: () => void;
};

const styles = StyleSheet.create((theme) => ({
  modalRoot: {
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: theme.scrim,
  },
  sheet: {
    maxHeight: '91%',
    paddingTop: theme.space.md,
    borderTopLeftRadius: theme.radius.famLarge,
    borderTopRightRadius: theme.radius.famLarge,
    backgroundColor: theme.backgroundElement,
  },
  handle: {
    width: 42,
    height: 4,
    alignSelf: 'center',
    borderRadius: radius.s,
    backgroundColor: theme.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: theme.space.lg,
    paddingTop: theme.space.xs,
    paddingBottom: theme.space.sm,
  },
  closeButton: {
    borderRadius: theme.radius.lg,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    gap: theme.space.md,
    paddingHorizontal: theme.space.lg,
    paddingBottom: theme.space.md,
  },
  productCard: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.lg,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundSoft,
  },
  productCopy: {
    flex: 1,
    gap: theme.space.xs,
  },
  productQuantity: {
    alignItems: 'flex-end',
    gap: theme.space.xs,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: theme.space.sm,
  },
  controlColumn: {
    flex: 1,
    gap: theme.space.xs,
  },
  detailsToggle: {
    minWidth: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  detailsToggleLabel: {
    flexShrink: 1,
  },
  details: {
    gap: theme.space.lg,
  },
  openedDetails: {
    gap: theme.space.xs,
  },
}));

export function EditInventoryItemSheet({
  visible,
  item,
  locations,
  onClose,
}: EditInventoryItemSheetProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const sheetStyle = useSheetShadowStyle();
  const updateItem = useUpdateFridgeItemMutation();
  const topInset = insets.top > 0 ? insets.top : space.xl;
  const maxSheetHeight = Dimensions.get('window').height - topInset - space.sm;
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('piece');
  const [locationId, setLocationId] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const [vacuumSealed, setVacuumSealed] = useState(false);
  const [expiryUserSet, setExpiryUserSet] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  // Feste Momentaufnahme vom Öffnen der Sheet. save() vergleicht dagegen statt
  // gegen das live aktualisierte `item`-Prop: sonst würde eine fremde
  // Änderung an einem vom Nutzer nicht bearbeiteten Feld (z. B. Realtime
  // während die Sheet offen bleibt) fälschlich als eigene Bearbeitung erkannt
  // und beim Speichern zurückgesetzt.
  const [baseline, setBaseline] = useState({
    name: '',
    quantity: 1,
    unit: 'piece',
    locationId: '',
    expiryDate: '',
    openedAt: null as string | null,
    vacuumSealed: false,
    expiryUserSet: false,
  });
  // Merkt sich, für welches Item der Entwurf zuletzt initialisiert wurde.
  const initializedItemId = useRef<string | null>(null);
  const itemId = item?.id ?? null;
  const hasItem = Boolean(item);

  useEffect(() => {
    if (!__DEV__ || !visible) return;
    debugLog('[InventorySheet] inventory.edit-sheet.open', {
      sheetId: 'inventory.edit-sheet',
      itemId,
      hasItem,
    });
  }, [hasItem, itemId, visible]);

  useEffect(() => {
    if (!visible || !item) {
      initializedItemId.current = null;
      return;
    }
    if (initializedItemId.current === item.id) return;
    initializedItemId.current = item.id;
    const nextBaseline = {
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      locationId: item.location_id ?? '',
      expiryDate: item.expiry_date ?? '',
      openedAt: item.opened_at ?? null,
      vacuumSealed: item.vacuum_sealed ?? false,
      expiryUserSet: item.expiry_user_set ?? false,
    };
    setBaseline(nextBaseline);
    setName(nextBaseline.name);
    setQuantity(nextBaseline.quantity);
    setUnit(nextBaseline.unit);
    setLocationId(nextBaseline.locationId);
    setExpiryDate(nextBaseline.expiryDate);
    setOpenedAt(nextBaseline.openedAt);
    setVacuumSealed(nextBaseline.vacuumSealed);
    setExpiryUserSet(nextBaseline.expiryUserSet);
    setDetailsOpen(false);
    setNameError(null);
  }, [item, visible]);

  if (!item) return null;
  const currentItem = item;

  const locationOptions = [
    { value: '', label: t('inventory.add.noLocation') },
    ...locations.map((location) => ({
      value: location.id,
      label: location.name,
    })),
  ];
  const locationName =
    locations.find((location) => location.id === locationId)?.name ?? t('inventory.add.noLocation');

  async function save() {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(t('inventory.edit.nameRequired'));
      return;
    }

    setNameError(null);
    const nextLocationId = locationId || null;
    const nextExpiryDate = expiryDate || null;
    const baselineLocationId = baseline.locationId || null;
    const baselineExpiryDate = baseline.expiryDate || null;
    await updateItem.mutateAsync({
      id: currentItem.id,
      household_id: currentItem.household_id,
      patch: {
        ...(trimmedName !== baseline.name ? { name: trimmedName } : {}),
        ...(unit !== baseline.unit ? { unit } : {}),
        ...(nextLocationId !== baselineLocationId ? { location_id: nextLocationId } : {}),
        ...(nextExpiryDate !== baselineExpiryDate ? { expiry_date: nextExpiryDate } : {}),
        ...(openedAt !== baseline.openedAt ? { opened_at: openedAt } : {}),
        ...(vacuumSealed !== baseline.vacuumSealed ? { vacuum_sealed: vacuumSealed } : {}),
        ...(expiryUserSet !== baseline.expiryUserSet ? { expiry_user_set: expiryUserSet } : {}),
      },
      // Menge nur als bewusste Korrektur übergeben, wenn der Stepper wirklich
      // bewegt wurde — sonst würde ein zwischenzeitlicher Verbrauch beim
      // Speichern eines reinen Namens-/MHD-Edits überschrieben.
      ...(quantity !== baseline.quantity
        ? {
            quantityCorrection: {
              expectedQuantity: baseline.quantity,
              newQuantity: quantity,
            },
          }
        : {}),
    });
    onClose();
  }

  function handleExpiryDateChange(value: string) {
    setExpiryDate(value);
    setExpiryUserSet(true);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'overFullScreen' : undefined}
      onRequestClose={onClose}>
      <View style={[StyleSheet.absoluteFill, styles.modalRoot]}>
        <Press
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('inventory.edit.close')}
        />

        <View
          testID="edit-inventory-item-sheet"
          style={[
            styles.sheet,
            sheetStyle,
            {
              width: '100%',
              height: maxSheetHeight,
              maxHeight: maxSheetHeight,
            },
          ]}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <AccessibleHeading label={t('inventory.edit.title')} />
            <IconButton
              icon="x"
              onPress={onClose}
              accessibilityLabel={t('inventory.edit.closeButton')}
              bg={colors.danger}
              color={colors.onDanger}
              size={40}
              iconSize={22}
              style={styles.closeButton}
            />
          </View>

          <KeyboardAwareScrollView
            style={styles.content}
            contentContainerStyle={styles.contentContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bottomOffset={24}>
            <TextField
              label={t('inventory.edit.name')}
              value={name}
              onChangeText={setName}
              error={nameError ?? undefined}
              placeholder={t('inventory.edit.namePlaceholder')}
            />

            <View style={styles.productCard}>
              <View style={styles.productCopy}>
                <Txt variant="body" weight="700">
                  {name.trim() || currentItem.name}
                </Txt>
                <Txt variant="body" tone="secondary">
                  {locationName}
                </Txt>
              </View>
              <View style={styles.productQuantity}>
                <Txt variant="body" weight="700">
                  {formatAmount(quantity, unit, t, i18n.language)}
                </Txt>
                <Txt variant="body" tone="secondary">
                  {t('inventory.edit.currentQuantity')}
                </Txt>
              </View>
            </View>

            <View style={styles.controlsRow}>
              <View style={styles.controlColumn}>
                <Txt variant="body" tone="secondary">
                  {t('inventory.edit.quantity')}
                </Txt>
                <QuantityStepper
                  value={quantity}
                  onChange={setQuantity}
                  label={t('inventory.edit.quantity')}
                  size="large"
                />
              </View>

              <View style={styles.controlColumn}>
                <WheelPickerField
                  label={t('inventory.edit.location')}
                  value={locationId}
                  options={locationOptions}
                  onChange={setLocationId}
                />
              </View>
            </View>

            <Press
              onPress={() => setDetailsOpen((current) => !current)}
              haptic="none"
              accessibilityRole="button"
              accessibilityLabel={
                detailsOpen
                  ? t('inventory.add.moreDetailsClose')
                  : t('inventory.add.moreDetailsOpen')
              }
              accessibilityState={{ expanded: detailsOpen }}
              style={styles.detailsToggle}>
              <Txt tone="secondary">{detailsOpen ? '⌄' : '›'}</Txt>
              <Txt variant="body" tone="primary" style={styles.detailsToggleLabel}>
                {t('inventory.add.moreDetails')}
              </Txt>
            </Press>

            {detailsOpen ? (
              <View style={styles.details}>
                <WheelPickerField
                  label={t('inventory.edit.unit')}
                  value={unit}
                  options={getUnitOptions(t)}
                  onChange={setUnit}
                />
                <DateWheelField
                  label={t('inventory.edit.expiry')}
                  value={expiryDate}
                  onChange={handleExpiryDateChange}
                />
                {openedAt ? (
                  <View style={styles.openedDetails}>
                    <Txt variant="caption" tone="secondary">
                      {t('inventory.edit.openedSince', {
                        date: new Date(openedAt).toLocaleDateString(i18n.language),
                      })}
                    </Txt>
                    <Button
                      variant="secondary"
                      title={t('inventory.edit.reseal')}
                      onPress={() => {
                        setOpenedAt(null);
                        setVacuumSealed(false);
                        setExpiryUserSet(true);
                      }}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}

            <Button
              title={t('inventory.edit.save')}
              size="lg"
              onPress={save}
              loading={updateItem.isPending}
              disabled={!name.trim()}
            />
          </KeyboardAwareScrollView>
        </View>
      </View>
    </Modal>
  );
}
