import {
  FlashList,
  type FlashListRef,
  type ListRenderItemInfo,
  useBenchmark,
} from '@shopify/flash-list';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { HistoryIcon, SearchIcon } from '@/components/icons/fam-icon';
import { Screen } from '@/components/layout/screen';
import { space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { ContentCard } from '@/components/ui/content-card';
import { EmptyState } from '@/components/ui/empty-state';
import { Button, Divider, Txt } from '@/constants/ui';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { ProductInformation } from '@/features/inventory/components/product-information';
import { useStorageLocations } from '@/features/inventory/use-storage-locations';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useProfileAvatar } from '@/features/navigation/use-profile-initials';
import { useSyncStatus } from '@/hooks/use-sync-status';
import { subtractInventoryQuantities, sumInventoryQuantities } from '@/lib/inventory-quantity';
import { debugLog } from '@/lib/observability/debug-log';
import { EditInventoryItemSheet } from './components/edit-inventory-item-sheet';
import { InventoryHistorySheet } from './components/inventory-history-sheet';
import { InventoryIconButton } from './components/inventory-icon-button';
import { InventoryItemActionsSheet } from './components/inventory-item-actions-sheet';
import {
  formatStateSubtitle,
  InventoryItemGroupSheet,
} from './components/inventory-item-group-sheet';
import { InventoryItemRow } from './components/inventory-item-row';
import { InventorySearchInput } from './components/inventory-search-field';
import { InventorySummaryCard } from './components/inventory-summary-card';
import { InventoryTabBar } from './components/inventory-tab-bar';
import { OpenInventoryItemSheet } from './components/open-inventory-item-sheet';
import { WasteInventoryItemSheet, type WasteReason } from './components/waste-inventory-item-sheet';
import { getExpiryInfo } from './expiry';
import { groupInventoryItems, type InventoryItemGroup } from './grouped-items';
import { useInventoryConflicts } from './use-inventory-conflicts';
import { type LocalInventoryItem, useInventoryItems } from './use-inventory-items';
import {
  useConsumeInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useDiscardInventoryConflictMutation,
  useOpenInventoryItemMutation,
  useReconfirmInventoryConflictMutation,
  useRedoInventoryTransactionMutation,
  useUndoInventoryTransactionMutation,
  useUpdateFridgeItemMutation,
  useUpdateInventoryItemQuantityMutation,
  useWasteInventoryItemMutation,
} from './use-inventory-mutations';
import {
  filterTransactionsForProduct,
  type LocalInventoryTransaction,
  useInventoryTransactions,
} from './use-inventory-transactions';
import { type InventorySortMode, selectVisibleInventoryItems } from './visible-items';

const isRunningInTest = typeof process !== 'undefined' && Boolean(process.env.JEST_WORKER_ID);

const styles = StyleSheet.create((theme) => ({
  inventoryToolbar: {
    marginTop: theme.space.xxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inventoryToolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
  },
  inventorySortContainer: {
    marginTop: theme.space.xxl,
    paddingHorizontal: theme.space.xs,
  },
  inventorySortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inventorySortLabel: {
    textTransform: 'uppercase',
  },
  inventoryHeader: {
    paddingBottom: theme.space.sm,
  },
  emptyState: {
    alignItems: 'center',
    gap: theme.space.sm,
    paddingVertical: theme.space.xxl,
  },
}));

function InventoryBenchmark({
  listRef,
}: {
  listRef: React.RefObject<FlashListRef<InventoryItemGroup> | null>;
}) {
  useBenchmark(
    listRef as unknown as React.RefObject<FlashListRef<unknown>>,
    (result) => {
      if (!result.interrupted && result.formattedString) {
        debugLog('[FlashList Benchmark]', result.formattedString);
      }
    },
    { startDelayInMs: 5000, repeatCount: 1 },
  );
  return null;
}

export function InventoryScreen() {
  const { t } = useTranslation();
  const flashListRef = useRef<FlashListRef<InventoryItemGroup>>(null);
  const { colors } = useTheme();
  const { openDrawer, openProfile } = useNavigationChrome();
  const { initials, avatarUrl } = useProfileAvatar();
  const params = useLocalSearchParams<{ filter?: string }>();
  const showExpiringOnly = params.filter === 'expiring';
  const [activeLocationId, setActiveLocationId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [sortMode, setSortMode] = useState<InventorySortMode>('expiry');
  const [actionItem, setActionItem] = useState<LocalInventoryItem | null>(null);
  const [detailGroupId, setDetailGroupId] = useState<string | null>(null);
  const [actionReturnGroupId, setActionReturnGroupId] = useState<string | null>(null);
  const [informationItem, setInformationItem] = useState<LocalInventoryItem | null>(null);
  const [editItem, setEditItem] = useState<LocalInventoryItem | null>(null);
  const pendingActionItemRef = useRef<LocalInventoryItem | null>(null);
  const pendingEditItemRef = useRef<LocalInventoryItem | null>(null);
  const [openItem, setOpenItem] = useState<LocalInventoryItem | null>(null);
  const [wasteItem, setWasteItem] = useState<LocalInventoryItem | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [productHistoryGroup, setProductHistoryGroup] = useState<InventoryItemGroup | null>(null);
  const [productHistoryReturnGroupId, setProductHistoryReturnGroupId] = useState<string | null>(
    null,
  );

  const { activeHouseholdId } = useActiveHousehold();
  const householdId = activeHouseholdId ?? undefined;

  const { data: locations = [] } = useStorageLocations(householdId);
  const { data: allItems = [], isLoading } = useInventoryItems(householdId);
  const {
    data: transactions = [],
    isLoading: transactionsLoading,
    isError: transactionsError,
    refetch: refetchTransactions,
  } = useInventoryTransactions(householdId);
  const syncStatus = useSyncStatus();
  const inventoryConflicts = useInventoryConflicts();
  const discardConflict = useDiscardInventoryConflictMutation();
  const reconfirmConflict = useReconfirmInventoryConflictMutation();
  const resolvingConflictItemId: string | null = discardConflict.isPending
    ? (discardConflict.variables?.itemId ?? null)
    : reconfirmConflict.isPending
      ? (reconfirmConflict.variables?.itemId ?? null)
      : null;
  const updateQty = useUpdateInventoryItemQuantityMutation();
  const consumeMutation = useConsumeInventoryItemMutation();
  const deleteMutation = useDeleteInventoryItemMutation();
  const updateItem = useUpdateFridgeItemMutation();
  const openMutation = useOpenInventoryItemMutation();
  const undoMutation = useUndoInventoryTransactionMutation();
  const redoMutation = useRedoInventoryTransactionMutation();
  const wasteMutation = useWasteInventoryItemMutation();

  const today = new Date();
  const allGroups = useMemo(() => groupInventoryItems(allItems, today), [allItems, today]);
  const detailGroup = useMemo(
    () => allGroups.find((group) => group.id === detailGroupId) ?? null,
    [allGroups, detailGroupId],
  );
  const expiryCounts = allGroups.reduce(
    (counts, item) => {
      const bucket = getExpiryInfo(item.expiry_date, today).bucket;
      if (bucket === 'expired' || bucket === 'critical') counts.critical += 1;
      if (bucket === 'soon') counts.soon += 1;
      return counts;
    },
    { critical: 0, soon: 0 },
  );

  const { bottom } = useSafeAreaInsets();
  // Der globale + Button liegt als Overlay in einer 88pt hohen Aktionszone auf iOS.
  // Die letzte Zeile muss vollständig darüber hinausscrollen können.
  const paddingBottom =
    Platform.OS === 'ios'
      ? Math.max(bottom, space.xxl) + space.xxxl + space.xxxxl + space.xxl - space.xs
      : Math.max(bottom, space.xxl) + space.xxxl;

  const deferredSearchQuery = useDeferredValue(searchQuery);

  // filter=expiring (#73, vom Dashboard-Widget) ueberschreibt den
  // Lagerort-Tab-Filter, statt ihn zu kombinieren — einfacher, und die
  // Tab-Auswahl bleibt fuer den naechsten Besuch ohne den Query-Param erhalten.
  const selectedLocationId =
    activeLocationId === 'all' || locations.some((location) => location.id === activeLocationId)
      ? activeLocationId
      : 'all';

  // SQL liefert bereits MHD-sortiert (default) — der Toggle sortiert nur
  // client-seitig um, keine Requery noetig fuer "Name" (#71).
  const visibleItems = useMemo(
    () =>
      selectVisibleInventoryItems(allItems, {
        locationId: selectedLocationId,
        showExpiringOnly,
        searchQuery: deferredSearchQuery,
        sortMode,
        today,
      }),
    [allItems, selectedLocationId, showExpiringOnly, deferredSearchQuery, sortMode, today],
  );
  const currentActionItem = actionItem
    ? (allItems.find((item) => item.id === actionItem.id) ?? actionItem)
    : null;
  const productHistoryTransactions = useMemo(() => {
    if (!productHistoryGroup) return [];
    return filterTransactionsForProduct(
      transactions,
      productHistoryGroup.product_id,
      new Set(productHistoryGroup.lots.map((lot) => lot.id)),
    );
  }, [productHistoryGroup, transactions]);
  const productHistoryLotLabels = useMemo(
    () =>
      new Map(
        productHistoryGroup?.lots.map((lot, index) => [
          lot.id,
          t('inventory.history.lot', { count: index + 1 }),
        ]) ?? [],
      ),
    [productHistoryGroup, t],
  );

  function updateQuantity(item: LocalInventoryItem, delta: number) {
    if (!householdId) return;
    updateQty.mutate({ id: item.id, household_id: householdId, delta });
  }

  function handleEdit(item: LocalInventoryItem) {
    if (__DEV__) {
      debugLog('[InventorySheet] inventory.screen.actions-to-edit.requested', {
        itemId: item.id,
        platform: Platform.OS,
      });
    }
    if (Platform.OS === 'ios') {
      pendingEditItemRef.current = item;
      setActionItem(null);
      return;
    }
    setActionItem(null);
    setEditItem(item);
  }

  function handleActionSheetDismissed() {
    if (__DEV__) {
      debugLog('[InventorySheet] inventory.actions-sheet.dismissed', {
        pendingEditItemId: pendingEditItemRef.current?.id ?? null,
      });
    }
    const pendingEditItem = pendingEditItemRef.current;
    if (!pendingEditItem) return;
    pendingEditItemRef.current = null;
    setEditItem(pendingEditItem);
  }

  function handleGroupSheetDismissed() {
    if (__DEV__) {
      debugLog('[InventorySheet] inventory.group-sheet.dismissed', {
        pendingActionItemId: pendingActionItemRef.current?.id ?? null,
      });
    }
    const pendingActionItem = pendingActionItemRef.current;
    if (!pendingActionItem) return;
    pendingActionItemRef.current = null;
    setActionItem(pendingActionItem);
  }

  function handleConsume(item: LocalInventoryItem) {
    if (!householdId) return;
    const returnGroupId = actionReturnGroupId;
    setActionItem(null);
    setActionReturnGroupId(null);
    consumeMutation.mutate(
      { id: item.id, household_id: householdId },
      {
        onSuccess: () => {
          if (returnGroupId) {
            const group = allGroups.find((g) => g.id === returnGroupId);
            const remainingLots = group?.lots.filter((l) => l.id !== item.id) ?? [];
            if (remainingLots.length > 0) {
              setDetailGroupId(returnGroupId);
            } else {
              setDetailGroupId(null);
            }
          }
        },
      },
    );
  }

  function handleOpen(item: LocalInventoryItem) {
    setActionItem(null);
    setOpenItem(item);
  }

  function handleWaste(item: LocalInventoryItem) {
    setActionItem(null);
    setWasteItem(item);
  }

  function closeOpenItem() {
    if (openItem) setActionItem(openItem);
    setOpenItem(null);
  }

  function closeWasteItem() {
    if (wasteItem) setActionItem(wasteItem);
    setWasteItem(null);
  }

  function closeEditItem() {
    if (editItem) setActionItem(editItem);
    setEditItem(null);
  }

  function confirmOpen(quantity: number) {
    if (!openItem) return;
    const returnGroupId = actionReturnGroupId;
    openMutation.mutate(
      { item: openItem, quantity },
      {
        onSuccess: () => {
          setOpenItem(null);
          setActionReturnGroupId(null);
          if (returnGroupId) setDetailGroupId(returnGroupId);
        },
      },
    );
  }

  function confirmWaste(reason: WasteReason) {
    if (!wasteItem) return;
    const returnGroupId = actionReturnGroupId;
    const wastedItemId = wasteItem.id;
    setWasteItem(null);
    setActionReturnGroupId(null);
    wasteMutation.mutate(
      { item: wasteItem, reason },
      {
        onSuccess: () => {
          if (returnGroupId) {
            const group = allGroups.find((g) => g.id === returnGroupId);
            const remainingLots = group?.lots.filter((l) => l.id !== wastedItemId) ?? [];
            if (remainingLots.length > 0) {
              setDetailGroupId(returnGroupId);
            } else {
              setDetailGroupId(null);
            }
          }
        },
      },
    );
  }

  function quickOpen(item: LocalInventoryItem) {
    openMutation.mutate({ item, quantity: 1 });
  }

  function quickConsume(item: LocalInventoryItem) {
    if (!householdId) return;
    consumeMutation.mutate({ id: item.id, household_id: householdId, quantity: 1 });
  }

  function undoTransaction(transaction: LocalInventoryTransaction) {
    undoMutation.mutate(
      { transaction },
      {
        onError: (error) =>
          Alert.alert(
            t('inventory.screen.undoUnavailable'),
            error instanceof Error ? error.message : t('inventory.screen.undoRetry'),
          ),
      },
    );
  }

  function redoTransaction(transaction: LocalInventoryTransaction) {
    redoMutation.mutate(
      { transaction },
      {
        onError: (error) =>
          Alert.alert(
            t('inventory.screen.redoUnavailable'),
            error instanceof Error ? error.message : t('inventory.screen.redoRetry'),
          ),
      },
    );
  }

  const handleDeletePress = useCallback(
    (item: LocalInventoryItem) => {
      if (!householdId) return;
      setActionItem(null);
      Alert.alert(
        t('inventory.screen.deleteTitle'),
        t('inventory.screen.deleteBody', { name: item.name }),
        [
          { text: t('inventory.screen.cancel'), style: 'cancel' },
          {
            text: t('inventory.screen.delete'),
            style: 'destructive',
            onPress: () => deleteMutation.mutate({ item }),
          },
        ],
      );
    },
    [deleteMutation, householdId, t],
  );

  const handleGroupRemove = useCallback(
    (group: InventoryItemGroup) => {
      if (group.lots.length === 1) {
        handleDeletePress(group.lots[0]);
        return;
      }
      setDetailGroupId(group.id);
    },
    [handleDeletePress],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<InventoryItemGroup>) => (
      <InventoryItemRow
        item={item}
        onPress={() => setDetailGroupId(item.id)}
        onLongPress={() => setInformationItem(item.lots[0])}
        onRemove={() => handleGroupRemove(item)}
      />
    ),
    [handleGroupRemove],
  );

  const keyExtractor = useCallback((item: InventoryItemGroup) => item.id, []);

  const chrome = { onMenuPress: openDrawer, onAvatarPress: openProfile, initials, avatarUrl };

  if (!householdId) {
    return (
      <Screen title={t('inventory.screen.title')} chrome={chrome}>
        {/* Leerer Zustand wenn noch kein Haushalt aktiv/ausgewählt ist */}
        <ContentCard>
          <EmptyState
            symbol="archivebox"
            title={t('inventory.screen.noHouseholdTitle')}
            hint={t('inventory.screen.noHouseholdHint')}
          />
        </ContentCard>
      </Screen>
    );
  }

  const activeLocationName =
    selectedLocationId === 'all'
      ? t('inventory.screen.title')
      : (locations.find((location) => location.id === selectedLocationId)?.name ??
        t('inventory.screen.title'));

  return (
    <Screen
      title={t('inventory.screen.title')}
      chrome={chrome}
      scroll={false}
      applyBottomPadding={false}>
      {/* Der Steuerbereich bleibt stehen, während nur die Artikel darunter scrollen. */}
      <View style={styles.inventoryHeader}>
        {/* Vorrats-Statistik: Gesamtanzahl & kritische/bald ablaufende Artikel */}
        <InventorySummaryCard
          totalCount={allGroups.length}
          criticalCount={expiryCounts.critical}
          soonCount={expiryCounts.soon}
        />

        {/* Lagerort, Suche und Verlauf folgen direkt unter den Statuskarten. */}
        <View style={styles.inventoryToolbar}>
          <InventoryTabBar
            activeTab={selectedLocationId}
            onTabChange={setActiveLocationId}
            locations={locations}
          />
          <View style={styles.inventoryToolbarActions}>
            <InventoryIconButton
              label={t('inventory.screen.search')}
              active={searchOpen}
              onPress={() => setSearchOpen((open) => !open)}>
              <SearchIcon color={searchOpen ? colors.onAccent : colors.text} />
            </InventoryIconButton>
            <InventoryIconButton
              label={t('inventory.screen.history')}
              onPress={() => setHistoryOpen(true)}>
              <HistoryIcon color={colors.text} />
            </InventoryIconButton>
          </View>
        </View>

        {searchOpen ? (
          <InventorySearchInput value={searchQuery} onChangeText={setSearchQuery} />
        ) : null}

        {/* Sortierleiste (nach Haltbarkeit / alphabetisch) */}
        {allItems.length > 0 ? (
          <View style={styles.inventorySortContainer}>
            <View style={styles.inventorySortRow}>
              <Txt variant="label" tone="secondary" weight="700" style={styles.inventorySortLabel}>
                {sortMode === 'expiry'
                  ? t('inventory.screen.sortByExpiry')
                  : t('inventory.screen.sortAlphabetically')}
              </Txt>
              <Button
                variant="link"
                size="lg"
                title={t('inventory.screen.sort')}
                accessibilityLabel={t('inventory.screen.sortAccessibility', {
                  sort:
                    sortMode === 'expiry'
                      ? t('inventory.screen.sortByExpiryAccessibility')
                      : t('inventory.screen.sortAlphabeticallyAccessibility'),
                })}
                onPress={() => setSortMode((current) => (current === 'expiry' ? 'name' : 'expiry'))}
              />
            </View>
            <Divider style={{ backgroundColor: withAlpha(colors.textSecondary, 0.35) }} />
          </View>
        ) : null}
      </View>

      {/* FlashList füllt den verbleibenden Platz; nur die Artikelzeilen scrollen. */}
      <FlashList
        ref={flashListRef}
        data={visibleItems}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom }}
        drawDistance={1000}
        maintainVisibleContentPosition={{ disabled: true }}
        ListEmptyComponent={
          /* Leerzustand bei leerem Lagerort oder erfolgloser Suche */
          isLoading ? null : visibleItems.length === 0 ? (
            <View style={styles.emptyState}>
              <Txt>
                {deferredSearchQuery.trim()
                  ? t('inventory.screen.emptySearch', { query: deferredSearchQuery.trim() })
                  : allItems.length === 0
                    ? t('inventory.screen.emptyInventory')
                    : t('inventory.screen.emptyLocation', { location: activeLocationName })}
              </Txt>
              <Txt>
                {deferredSearchQuery.trim()
                  ? t('inventory.screen.emptySearchHint')
                  : allItems.length === 0
                    ? t('inventory.screen.emptyInventoryHint')
                    : t('inventory.screen.emptyLocationHint')}
              </Txt>
            </View>
          ) : null
        }
      />

      {__DEV__ && !isRunningInTest && visibleItems.length > 0 ? (
        <InventoryBenchmark listRef={flashListRef} />
      ) : null}

      {/* MHD-Sheet für die aggregierte Artikelgruppe */}
      <InventoryItemGroupSheet
        visible={!!detailGroup}
        group={detailGroup}
        onClose={() => setDetailGroupId(null)}
        onDismissFinished={handleGroupSheetDismissed}
        quickActionLoading={
          openMutation.isPending ||
          updateQty.isPending ||
          consumeMutation.isPending ||
          deleteMutation.isPending
        }
        onQuickOpen={quickOpen}
        onQuickConsume={quickConsume}
        onHistory={() => {
          if (!detailGroup) return;
          setDetailGroupId(null);
          setProductHistoryGroup(detailGroup);
          setProductHistoryReturnGroupId(detailGroup.id);
        }}
        onSelectLot={(lot) => {
          if (!detailGroup) return;
          if (__DEV__) {
            debugLog('[InventorySheet] inventory.screen.group-to-actions.requested', {
              groupId: detailGroup.id,
              lotId: lot.id,
              platform: Platform.OS,
            });
          }
          setDetailGroupId(null);
          setActionReturnGroupId(detailGroup.id);
          if (Platform.OS === 'ios') {
            pendingActionItemRef.current = lot;
          } else {
            setActionItem(lot);
          }
        }}
        conflictsByLotId={inventoryConflicts}
        onDiscardConflict={(conflict) => discardConflict.mutate(conflict)}
        onReconfirmConflict={(conflict) => reconfirmConflict.mutate(conflict)}
        resolvingConflictItemId={resolvingConflictItemId}
      />

      {/* Aktions-Bottom-Sheet für ein konkretes MHD-Los */}
      <InventoryItemActionsSheet
        visible={!!currentActionItem}
        item={currentActionItem}
        onDismissFinished={handleActionSheetDismissed}
        onClose={() => {
          setActionItem(null);
          if (actionReturnGroupId) setDetailGroupId(actionReturnGroupId);
          setActionReturnGroupId(null);
        }}
        onQuantityChange={(value) =>
          currentActionItem &&
          updateQuantity(
            currentActionItem,
            subtractInventoryQuantities(value, currentActionItem.quantity),
          )
        }
        onEdit={() => currentActionItem && handleEdit(currentActionItem)}
        onConsume={() => currentActionItem && handleConsume(currentActionItem)}
        onOpen={() => currentActionItem && handleOpen(currentActionItem)}
        onWaste={() => currentActionItem && handleWaste(currentActionItem)}
        onExpiryChange={(expiryDate) => {
          if (!currentActionItem) return;
          updateItem.mutate({
            id: currentActionItem.id,
            household_id: currentActionItem.household_id,
            patch: {
              expiry_date: expiryDate || null,
              expiry_user_set: true,
            },
          });
        }}
      />

      {/* Detail-Modal für Produktinformationen & Nährwerte */}
      <ProductInformation
        visible={!!informationItem}
        item={informationItem}
        onClose={() => setInformationItem(null)}
      />

      <EditInventoryItemSheet
        visible={!!editItem}
        item={editItem}
        locations={locations}
        onClose={closeEditItem}
      />

      <OpenInventoryItemSheet
        visible={!!openItem}
        item={openItem}
        onClose={closeOpenItem}
        onConfirm={confirmOpen}
        loading={openMutation.isPending}
      />

      <WasteInventoryItemSheet
        visible={!!wasteItem}
        item={wasteItem}
        onClose={closeWasteItem}
        onConfirm={confirmWaste}
        loading={wasteMutation.isPending}
      />

      <InventoryHistorySheet
        visible={historyOpen}
        fullScreen
        title={t('inventory.screen.historyTitle')}
        subtitle={t('inventory.history.subtitle')}
        transactions={transactions}
        onClose={() => setHistoryOpen(false)}
        loading={transactionsLoading}
        error={transactionsError}
        offline={syncStatus.kind === 'offline'}
        onRetry={() => void refetchTransactions()}
        onUndo={undoTransaction}
        onRedo={redoTransaction}
        undoPending={undoMutation.isPending}
        redoPending={redoMutation.isPending}
      />

      <InventoryHistorySheet
        visible={!!productHistoryGroup}
        title={productHistoryGroup?.name ?? t('inventory.history.productTitle')}
        subtitle={
          productHistoryGroup
            ? t('inventory.history.productSubtitle', { count: productHistoryGroup.lots.length })
            : ''
        }
        transactions={productHistoryTransactions}
        productSummary={
          productHistoryGroup
            ? {
                sealed: sumInventoryQuantities(
                  productHistoryGroup.lots
                    .filter((lot) => !lot.opened_at)
                    .map((lot) => lot.quantity),
                ),
                opened: sumInventoryQuantities(
                  productHistoryGroup.lots
                    .filter((lot) => !!lot.opened_at)
                    .map((lot) => lot.quantity),
                ),
                unit: productHistoryGroup.unit,
                sealedSubtitle: formatStateSubtitle(
                  productHistoryGroup.lots.filter((lot) => !lot.opened_at),
                  t,
                ),
                openedSubtitle: formatStateSubtitle(
                  productHistoryGroup.lots.filter((lot) => !!lot.opened_at),
                  t,
                ),
              }
            : undefined
        }
        historyHeading={
          productHistoryGroup
            ? t('inventory.history.productHeading', { name: productHistoryGroup.name })
            : undefined
        }
        footerNote={
          productHistoryGroup && productHistoryTransactions.length === 1
            ? t('inventory.history.singleEntry')
            : undefined
        }
        lotLabels={productHistoryLotLabels}
        fullScreen
        loading={transactionsLoading}
        error={transactionsError}
        offline={syncStatus.kind === 'offline'}
        onRetry={() => void refetchTransactions()}
        undoPending={undoMutation.isPending}
        redoPending={redoMutation.isPending}
        onRedo={redoTransaction}
        onBack={() => {
          setProductHistoryGroup(null);
          if (productHistoryReturnGroupId) setDetailGroupId(productHistoryReturnGroupId);
          setProductHistoryReturnGroupId(null);
        }}
        onClose={() => {
          setProductHistoryGroup(null);
          setDetailGroupId(null);
          setProductHistoryReturnGroupId(null);
        }}
        onUndo={undoTransaction}
      />
    </Screen>
  );
}
