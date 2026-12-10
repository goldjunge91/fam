import { Host } from '@expo/ui';
import {
  BottomSheet,
  Group,
  RNHostView,
  DatePicker as SwiftUIDatePicker,
  Host as SwiftUIHost,
} from '@expo/ui/swift-ui';
import {
  datePickerStyle,
  presentationDetents,
  presentationDragIndicator,
} from '@expo/ui/swift-ui/modifiers';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, CloseButton, Press, TextField, Txt } from '@/constants/ui';
import { toIsoDate } from '@/lib/format/format-date';
import { formatAmount, formatPackageHint } from '@/lib/format/package-size';
import { type StorageKind, storageKindForCategory } from '../domain-logik/shopping-categories';
import type { LocalShoppingItem } from '../hooks/use-shopping-list';

export type { StorageKind };

export type TransferItem = {
  shoppingItemId: string;
  productId: string | null;
  name: string;
  quantity: number;
  unit: string;
  packageSize: number | null;
  packageSizeUnit: string | null;
  locationKind: StorageKind;
  expiryDate: string | null;
};

const KIND_ICONS: Record<StorageKind, string> = {
  fridge: '🧊',
  freezer: '❄️',
  pantry: '🗄',
};

const KINDS: StorageKind[] = ['fridge', 'freezer', 'pantry'];

const styles = StyleSheet.create((theme) => ({
  sheetBackground: {
    backgroundColor: theme.background,
  },
  sheetIndicator: {
    backgroundColor: theme.border,
  },
  // flexGrow + height: 0 statt flex: 1: RNHostView meldet die Hoehe der
  // Praesentation erst asynchron. Ohne definite Parent-Hoehe faellt die
  // Basisgroesse eines flex-Kindes auf den Inhaltsumfang zurueck; die
  // ScrollView haette dann Viewport == Content und liesse sich nicht bis
  // zum Ende scrollen, der Footer wuerde am Blattrand abgeschnitten
  // (expo/expo#46928, Fix d35fe66).
  bottomSheet: {
    flexGrow: 1,
    height: 0,
    backgroundColor: theme.background,
  },
  nativeHost: {
    position: 'absolute',
  },
  root: {
    flex: 1,
  },
  transferRow: {
    paddingHorizontal: theme.space.xxl,
    paddingVertical: theme.space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
    gap: theme.space.sm,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.sm,
  },
  itemName: {
    flex: 1,
    minWidth: 0,
  },
  quantityInput: {
    minWidth: theme.space.xxl,
  },
  locationGroup: {
    gap: theme.space.sm,
  },
  kindRow: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  kindButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.xs,
    paddingVertical: theme.space.xs,
    paddingHorizontal: theme.space.xs,
    borderRadius: theme.radius.lg,
    borderWidth: theme.borderWidth.base,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expiryField: {
    flex: 1,
    minWidth: 0,
  },
  datePickerHost: {
    width: '100%',
    minHeight: 48,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.xxl,
    paddingTop: theme.space.sm,
    paddingBottom: theme.space.lg,
  },
  scroll: {
    flex: 1,
  },
  footer: {
    alignItems: 'center',
    gap: theme.space.sm,
    paddingHorizontal: theme.space.xxl,
    paddingTop: theme.space.lg,
    paddingBottom: theme.space.xxl,
  },
  confirmButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    paddingVertical: theme.space.sm,
  },
}));

function defaultKind(item: LocalShoppingItem): StorageKind {
  return storageKindForCategory(item.category);
}

function dateFromIsoDate(value: string | null): Date {
  if (!value) return new Date();

  const [year, month, day] = value.split('-').map(Number);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return new Date();
  }

  return new Date(year, month - 1, day, 12);
}

interface ExpiryDatePickerProps {
  label: string;
  value: string | null;
  onChange: (isoDate: string) => void;
}

function ExpiryDatePicker({ label, value, onChange }: ExpiryDatePickerProps) {
  const { colors: theme } = useTheme();
  const [selectedDate, setSelectedDate] = useState(() => dateFromIsoDate(value));

  useEffect(() => {
    setSelectedDate(dateFromIsoDate(value));
  }, [value]);

  return (
    <SwiftUIHost style={styles.datePickerHost} seedColor={theme.accent}>
      <SwiftUIDatePicker
        title={label}
        selection={selectedDate}
        displayedComponents={['date']}
        onDateChange={(date) => {
          setSelectedDate(date);
          onChange(toIsoDate(date));
        }}
        modifiers={[datePickerStyle('compact')]}
      />
    </SwiftUIHost>
  );
}

// ---------------------------------------------------------------------------
// Einzel-Zeile im Transfer-Sheet
// ---------------------------------------------------------------------------

interface TransferRowProps {
  item: LocalShoppingItem;
  transfer: TransferItem;
  onUpdateKind: (kind: StorageKind) => void;
  onUpdateExpiry: (isoDate: string) => void;
  onUpdateQuantity: (quantity: number) => void;
}

function TransferRow({
  item,
  transfer,
  onUpdateKind,
  onUpdateExpiry,
  onUpdateQuantity,
}: TransferRowProps) {
  const { t } = useTranslation();
  const packageHint = formatPackageHint(item.package_size, item.package_size_unit);
  const [isEditingQty, setIsEditingQty] = useState(false);
  const [qtyDraft, setQtyDraft] = useState(String(transfer.quantity));

  function startEditingQty() {
    setQtyDraft(String(transfer.quantity));
    setIsEditingQty(true);
  }

  function commitQtyDraft() {
    setIsEditingQty(false);
    // deutsches Komma zulassen, sonst bleibt "1,5" als NaN haengen
    const parsed = Number.parseFloat(qtyDraft.replace(',', '.'));
    if (Number.isFinite(parsed) && parsed > 0) onUpdateQuantity(parsed);
  }

  return (
    <View style={styles.transferRow}>
      {/* Artikel-Header */}
      <View style={styles.itemHeader}>
        <Txt variant="subheading" weight="700" numberOfLines={2} style={styles.itemName}>
          {item.name}
        </Txt>

        {/* Menge — grüner Pill-Badge, per Antippen als Zahl editierbar
            (Feedback: "im Laden nur 5 statt 6 Brötchen bekommen") */}
        {isEditingQty ? (
          <TextField
            value={qtyDraft}
            onChangeText={setQtyDraft}
            onBlur={commitQtyDraft}
            autoFocus
            selectTextOnFocus
            keyboardType="decimal-pad"
            returnKeyType="done"
            onSubmitEditing={commitQtyDraft}
            accessibilityLabel={t('shoppingList.completeRun.quantityAccessibility', {
              item: item.name,
            })}
            success
            trailing={
              <Txt variant="body" tone="onAccent" weight="600">
                {item.unit}
              </Txt>
            }
            style={styles.quantityInput}
          />
        ) : (
          <Press
            onPress={startEditingQty}
            success
            accessibilityRole="button"
            accessibilityLabel={t('shoppingList.completeRun.quantityEditAccessibility', {
              item: item.name,
              amount: formatAmount(transfer.quantity, item.unit),
            })}
            style={styles.quantityInput}>
            <Txt variant="body" tone="onAccent" weight="600">
              {formatAmount(transfer.quantity, item.unit)}
            </Txt>
          </Press>
        )}
      </View>
      {packageHint ? (
        <Txt variant="body" tone="secondary">
          {packageHint}
        </Txt>
      ) : null}

      {/* Location-Picker + MHD */}
      <View style={styles.locationGroup}>
        <View style={styles.kindRow}>
          {KINDS.map((kind) => {
            const label = t(`shoppingList.completeRun.storageKind.${kind}`);
            const isActive = transfer.locationKind === kind;
            return (
              <Press
                key={kind}
                onPress={() => onUpdateKind(kind)}
                selected={isActive}
                containerStyle={{ flex: 1 }}
                accessibilityRole="radio"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={label}
                style={styles.kindButton}>
                <Txt variant="caption">{KIND_ICONS[kind]}</Txt>
                <Txt variant="caption" tone="primary">
                  {label}
                </Txt>
              </Press>
            );
          })}
        </View>

        {/* MHD */}
        <View style={styles.expiryRow}>
          <View style={styles.expiryField}>
            <ExpiryDatePicker
              label={t('shoppingList.completeRun.expiryLabel')}
              value={transfer.expiryDate}
              onChange={onUpdateExpiry}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Sheet
// ---------------------------------------------------------------------------

interface Props {
  isOpen: boolean;
  checkedItems: LocalShoppingItem[];
  onConfirm: (transfers: TransferItem[]) => void;
  onClose: () => void;
}

export function CompleteRunSheet({ isOpen, checkedItems, onConfirm, onClose }: Props) {
  const { t } = useTranslation();
  const { colors: theme } = useTheme();

  const [transfers, setTransfers] = useState<Map<string, TransferItem>>(new Map());

  // Sync transfers wenn checkedItems sich ändern
  useEffect(() => {
    const map = new Map<string, TransferItem>();
    for (const item of checkedItems) {
      map.set(item.id, {
        shoppingItemId: item.id,
        productId: item.product_id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        packageSize: item.package_size,
        packageSizeUnit: item.package_size_unit,
        locationKind: defaultKind(item),
        expiryDate: null,
      });
    }
    setTransfers(map);
  }, [checkedItems]);

  function updateKind(itemId: string, kind: StorageKind) {
    setTransfers((prev) => {
      const next = new Map(prev);
      const entry = next.get(itemId);
      if (entry) next.set(itemId, { ...entry, locationKind: kind });
      return next;
    });
  }

  function setExpiryDate(itemId: string, isoDate: string | null) {
    setTransfers((prev) => {
      const next = new Map(prev);
      const entry = next.get(itemId);
      if (entry) next.set(itemId, { ...entry, expiryDate: isoDate });
      return next;
    });
  }

  /** Korrektur, wenn im Laden mehr/weniger mitgenommen wurde als geplant. */
  function updateQuantity(itemId: string, quantity: number) {
    setTransfers((prev) => {
      const next = new Map(prev);
      const entry = next.get(itemId);
      if (entry) next.set(itemId, { ...entry, quantity });
      return next;
    });
  }

  function handleConfirm() {
    onConfirm(Array.from(transfers.values()));
  }

  const count = checkedItems.length;

  return (
    <Host
      testID="complete-run-host"
      style={styles.nativeHost}
      seedColor={theme.accent}
      pointerEvents={isOpen ? 'auto' : 'none'}>
      <BottomSheet
        isPresented={isOpen}
        onIsPresentedChange={(presented) => {
          if (!presented && isOpen) onClose();
        }}>
        <Group
          modifiers={[
            presentationDetents([{ fraction: 0.6 }, { fraction: 0.9 }]),
            presentationDragIndicator('visible'),
          ]}>
          <RNHostView>
            <View style={styles.bottomSheet}>
              <View style={styles.root}>
                {/* Header */}
                <View style={styles.sheetHeader}>
                  <View>
                    <AccessibleHeading label={t('shoppingList.completeRun.title')} />
                    <Txt variant="body" tone="secondary">
                      {t('shoppingList.completeRun.subtitle', { count })}
                    </Txt>
                  </View>
                  <CloseButton onPress={onClose} accessibilityLabel={t('shoppingList.close')} />
                </View>

                {/* Artikel-Liste */}
                <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
                  {checkedItems.map((item) => {
                    const transfer = transfers.get(item.id);
                    if (!transfer) return null;
                    return (
                      <TransferRow
                        key={item.id}
                        item={item}
                        transfer={transfer}
                        onUpdateKind={(kind) => updateKind(item.id, kind)}
                        onUpdateExpiry={(isoDate) => setExpiryDate(item.id, isoDate)}
                        onUpdateQuantity={(quantity) => updateQuantity(item.id, quantity)}
                      />
                    );
                  })}
                </ScrollView>

                {/* Confirm-Button — volle Breite, grün, wie im Screenshot */}
                <View style={styles.footer}>
                  <Button
                    title={t('shoppingList.completeRun.confirm', { count })}
                    onPress={handleConfirm}
                    disabled={count === 0}
                    accessibilityLabel={t('shoppingList.completeRun.confirmAccessibility', {
                      count,
                    })}
                    variant="accent"
                    accentKey="fiber"
                    size="sm"
                    haptic="success"
                    full
                    style={styles.confirmButton}
                  />

                  <Press onPress={onClose} accessibilityRole="button" style={styles.cancelButton}>
                    <Txt variant="body" tone="secondary">
                      {t('shoppingList.completeRun.cancel')}
                    </Txt>
                  </Press>
                </View>
              </View>
            </View>
          </RNHostView>
        </Group>
      </BottomSheet>
    </Host>
  );
}
