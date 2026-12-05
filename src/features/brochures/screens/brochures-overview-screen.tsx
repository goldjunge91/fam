import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, TextInput, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { FavoriteHeartIcon, FilterIcon, SearchIcon } from '@/components/icons/fam-icon';
import { Screen } from '@/components/layout/screen';
import { borderWidth, radius, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MIN_TOUCH_SIZE, Press, SegmentedControl, Txt } from '@/constants/ui';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useProfileAvatar } from '@/features/navigation/use-profile-initials';
import { BrochureFilterSheet } from '../components/brochure-filter-sheet';
import { BrochuresLoadingSkeleton } from '../components/brochures-loading-skeleton';
import { PostalCodeEditor } from '../components/postal-code-editor';
import { useBrochureImagePrefetch } from '../hooks/use-brochure-image-prefetch';
import { useBrochurePostalCode } from '../hooks/use-brochure-postal-code';
import { useBrochureSync } from '../hooks/use-brochure-sync';
import { useBrochures } from '../hooks/use-brochures';
import { useToggleFavoriteBrochureStore } from '../hooks/use-toggle-favorite-brochure-store';
import { getBrochureMarketGroupLabel, groupBrochureStores } from '../market-groups';

const EMPTY_IMAGE_REFERENCES: [] = [];

export default function BrochuresOverviewScreen() {
  const router = useRouter();
  const { i18n, t } = useTranslation();
  const { colors } = useTheme();
  // Prospekte ist ein Drawer-Top-Level-Screen: der Header braucht einen Menü-Button
  // zurück ins Nav-Menü statt eines Zurück-Pfeils zur vorherigen Route.
  const { openDrawer, openProfile } = useNavigationChrome();
  const { initials, avatarUrl } = useProfileAvatar();
  const chrome = { onMenuPress: openDrawer, onAvatarPress: openProfile, initials, avatarUrl };
  const [selectedStoreIds, setSelectedStoreIds] = useState<Set<string> | null>(null);
  const [filterDraftStoreIds, setFilterDraftStoreIds] = useState<Set<string>>(new Set());
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [isEditingPostalCode, setIsEditingPostalCode] = useState(false);
  const location = useBrochurePostalCode();
  const postalCode = location.status === 'ready' ? location.postalCode : null;
  const { isSyncing, hasSynced, isScanPending, hasScanError } = useBrochureSync(postalCode);
  const { data, isLoading } = useBrochures();
  const toggleFavorite = useToggleFavoriteBrochureStore();
  const imageReferences =
    data?.cacheZip === postalCode ? data.imageReferences : EMPTY_IMAGE_REFERENCES;
  useBrochureImagePrefetch(imageReferences, data?.cacheZip === postalCode ? postalCode : null);

  const lastPostalCode = useRef(postalCode);
  useEffect(() => {
    if (lastPostalCode.current === postalCode) return;
    lastPostalCode.current = postalCode;
    setSelectedStoreIds(null);
    setFilterDraftStoreIds(new Set());
    setIsFilterSheetVisible(false);
    setSearchQuery('');
    setShowFavoritesOnly(false);
  }, [postalCode]);

  const postalCodeSettings = isEditingPostalCode ? (
    <View style={styles.postalCodeEditRow}>
      <PostalCodeEditor
        onCancel={() => setIsEditingPostalCode(false)}
        onSubmit={async (code) => {
          await location.setManualPostalCode(code);
          setIsEditingPostalCode(false);
        }}
      />
    </View>
  ) : postalCode ? (
    <View style={styles.postalCodeRow}>
      <Txt variant="body" tone="primary" weight="500">
        {t('brochures.overview.postalCode', { value: postalCode })}
      </Txt>
      <Press
        accessibilityRole="button"
        style={styles.postalCodeAction}
        onPress={() => setIsEditingPostalCode(true)}>
        <Txt variant="body" tone="primary" weight="500">
          {t('brochures.overview.changePostalCode')}
        </Txt>
      </Press>
      {location.isManual ? (
        <Press
          accessibilityRole="button"
          style={styles.postalCodeAction}
          onPress={location.useDeviceLocation}>
          <Txt variant="body" tone="secondary" style={{ textDecorationLine: 'underline' }}>
            {t('brochures.overview.useLocation')}
          </Txt>
        </Press>
      ) : null}
    </View>
  ) : (
    <Press
      accessibilityRole="button"
      style={styles.postalCodeAction}
      onPress={() => setIsEditingPostalCode(true)}>
      <Txt variant="body" tone="secondary" style={{ textDecorationLine: 'underline' }}>
        {t('brochures.overview.enterPostalCode')}
      </Txt>
    </Press>
  );

  if (location.status === 'locating') {
    return (
      <Screen title={t('brochures.overview.title')} chrome={chrome}>
        <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Txt variant="body" tone="secondary">
            {t('brochures.overview.locating')}
          </Txt>
          {postalCodeSettings}
        </View>
      </Screen>
    );
  }
  if (location.status !== 'ready') {
    const denied = location.status === 'denied';
    // Solange iOS/Android noch einen erneuten System-Dialog erlauben (canAskAgain),
    // reicht ein erneuter Request statt eines Umwegs über die Einstellungen.
    const permanentlyDenied = denied && !location.canAskAgain;
    return (
      <Screen title={t('brochures.overview.title')} chrome={chrome}>
        <View style={[styles.locationState, { backgroundColor: colors.background }]}>
          <Txt variant="heading" style={styles.locationTitle}>
            {t('brochures.overview.locationRequired')}
          </Txt>
          <Txt variant="body" tone="secondary" style={styles.locationCopy}>
            {t(
              permanentlyDenied
                ? 'brochures.overview.locationPermanentlyDenied'
                : denied
                  ? 'brochures.overview.locationDenied'
                  : 'brochures.overview.locationUnavailable',
            )}
          </Txt>
          {isEditingPostalCode ? (
            postalCodeSettings
          ) : (
            <>
              <Press
                accessibilityRole="button"
                style={[styles.locationButton, { backgroundColor: colors.accent }]}
                onPress={() => {
                  if (permanentlyDenied) void Linking.openSettings();
                  else location.retry();
                }}>
                <Txt variant="body" tone="onAccent" weight="700">
                  {t(
                    permanentlyDenied
                      ? 'brochures.overview.openSettings'
                      : 'brochures.overview.retry',
                  )}
                </Txt>
              </Press>
              {postalCodeSettings}
            </>
          )}
        </View>
      </Screen>
    );
  }
  const hasCurrentBrochures = data?.cacheZip === postalCode && data.brochures.length > 0;
  if (isLoading || isSyncing || !hasSynced || (isScanPending && !hasCurrentBrochures)) {
    return (
      <Screen
        title={t('brochures.overview.title')}
        chrome={chrome}
        scroll={false}
        applyBottomPadding={false}>
        <BrochuresLoadingSkeleton
          postalCode={location.postalCode}
          isScanPending={isScanPending}
          postalCodeControl={postalCodeSettings}
        />
      </Screen>
    );
  }
  if (hasScanError && !hasCurrentBrochures) {
    return (
      <Screen title={t('brochures.overview.title')} chrome={chrome}>
        <View style={[styles.locationState, { backgroundColor: colors.background }]}>
          <Txt variant="heading" style={styles.locationTitle}>
            {t('brochures.overview.loadErrorTitle')}
          </Txt>
          <Txt variant="body" tone="secondary" style={styles.locationCopy}>
            {t('brochures.overview.loadError', { postalCode })}
          </Txt>
          {postalCodeSettings}
        </View>
      </Screen>
    );
  }
  if (data?.cacheZip !== postalCode) {
    return (
      <Screen title={t('brochures.overview.title')} chrome={chrome}>
        <View style={[styles.locationState, { backgroundColor: colors.background }]}>
          <Txt variant="heading" style={styles.locationTitle}>
            {t('brochures.overview.emptyCatalogTitle')}
          </Txt>
          <Txt variant="body" tone="secondary" style={styles.locationCopy}>
            {t('brochures.overview.emptyCatalog', { postalCode })}
          </Txt>
          {postalCodeSettings}
        </View>
      </Screen>
    );
  }
  const { brochures, favorites, stores } = data || { brochures: [], favorites: [], stores: [] };
  const availableStoreIds = new Set(brochures.map((brochure) => brochure.storeId));
  const availableStores = stores
    .filter((store) => availableStoreIds.has(store.id))
    .sort((left, right) => left.name.localeCompare(right.name, i18n.language));
  const allAvailableStoreIds = new Set(availableStores.map((store) => store.id));
  const marketGroups = groupBrochureStores(availableStores);
  const storeById = new Map(availableStores.map((store) => [store.id, store]));
  const brochureCounts = new Map<string, number>();
  for (const brochure of brochures) {
    brochureCounts.set(brochure.storeId, (brochureCounts.get(brochure.storeId) ?? 0) + 1);
  }
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase(i18n.language);
  const countResults = (storeIds: ReadonlySet<string>) =>
    brochures.reduce((count, brochure) => {
      const store = storeById.get(brochure.storeId);
      if (!store || !storeIds.has(store.id) || (showFavoritesOnly && !store.isFavorite))
        return count;

      const matchesQuery =
        normalizedQuery.length === 0 ||
        store.name.toLocaleLowerCase(i18n.language).includes(normalizedQuery) ||
        brochure.title.toLocaleLowerCase(i18n.language).includes(normalizedQuery);
      return matchesQuery ? count + 1 : count;
    }, 0);
  const visibleStoreIds = selectedStoreIds ?? allAvailableStoreIds;
  const visibleMarketGroups = marketGroups
    .map((group) => ({
      ...group,
      stores: group.stores.flatMap((store) => {
        if (!visibleStoreIds.has(store.id) || (showFavoritesOnly && !store.isFavorite)) return [];

        const storeMatchesQuery = store.name
          .toLocaleLowerCase(i18n.language)
          .includes(normalizedQuery);
        const visibleBrochures = brochures.filter(
          (brochure) =>
            brochure.storeId === store.id &&
            (normalizedQuery.length === 0 ||
              storeMatchesQuery ||
              brochure.title.toLocaleLowerCase(i18n.language).includes(normalizedQuery)),
        );
        return visibleBrochures.length > 0 ? [{ store, brochures: visibleBrochures }] : [];
      }),
    }))
    .filter((group) => group.stores.length > 0);
  const visibleBrochureCount = visibleMarketGroups.reduce(
    (count, group) =>
      count + group.stores.reduce((total, market) => total + market.brochures.length, 0),
    0,
  );
  const draftResultCount = countResults(filterDraftStoreIds);

  return (
    <Screen
      title={t('brochures.overview.title')}
      chrome={chrome}
      scroll={false}
      applyBottomPadding={false}>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}>
        {postalCodeSettings}
        <View
          style={[
            styles.searchField,
            { backgroundColor: colors.backgroundElement, borderColor: colors.border },
          ]}>
          <SearchIcon size={space.lg} color={colors.textSecondary} />
          <TextInput
            accessibilityLabel={t('brochures.overview.searchAccessibility')}
            placeholder={t('brochures.overview.searchPlaceholder')}
            placeholderTextColor={colors.textSecondary}
            selectionColor={colors.accent}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.text }]}
            returnKeyType="search"
          />
        </View>

        <View style={styles.controlsRow}>
          <View style={styles.scopeControl}>
            <SegmentedControl
              label={t('brochures.overview.view')}
              selectionRole="tab"
              appearance="surface"
              size="compact"
              options={[
                { value: 'all', label: t('brochures.overview.allMarkets') },
                { value: 'favorites', label: t('brochures.overview.favorites') },
              ]}
              selected={showFavoritesOnly ? 'favorites' : 'all'}
              onSelect={(scope) => {
                if (scope === 'all') {
                  setShowFavoritesOnly(false);
                  setSelectedStoreIds(null);
                  return;
                }
                setShowFavoritesOnly(true);
              }}
            />
          </View>
          <Press
            accessibilityRole="button"
            accessibilityLabel={
              selectedStoreIds === null
                ? t('brochures.overview.filterOpen')
                : t('brochures.overview.filterOpenSelected', { count: selectedStoreIds.size })
            }
            onPress={() => {
              setFilterDraftStoreIds(new Set(selectedStoreIds ?? allAvailableStoreIds));
              setIsFilterSheetVisible(true);
            }}
            style={[styles.filterButton, { borderColor: colors.border }]}>
            <FilterIcon size={space.lg} color={colors.text} />
            <Txt variant="body" weight="500">
              {t('brochures.overview.filter')}
            </Txt>
            {selectedStoreIds !== null ? (
              <Txt variant="caption" tone="secondary">
                {selectedStoreIds.size}
              </Txt>
            ) : null}
          </Press>
        </View>

        <View style={styles.sectionHeading}>
          <Txt variant="body" weight="600">
            {t('brochures.overview.current')}
          </Txt>
          <Txt variant="caption" tone="secondary">
            {visibleBrochureCount}
          </Txt>
        </View>

        {visibleMarketGroups.map((group) => (
          <View key={group.id} style={styles.groupSection}>
            <Txt variant="subheading" style={styles.groupTitle}>
              {getBrochureMarketGroupLabel(t, group.id)}
            </Txt>
            {group.stores.map(({ store, brochures: storeBrochures }) => (
              <View key={store.id} style={styles.marketSection}>
                <View style={styles.marketHeaderRow}>
                  <Press
                    accessibilityRole="button"
                    accessibilityLabel={store.name}
                    accessibilityState={{
                      selected: visibleStoreIds.size === 1 && visibleStoreIds.has(store.id),
                    }}
                    onPress={() => {
                      setShowFavoritesOnly(false);
                      setSelectedStoreIds(new Set([store.id]));
                    }}
                    containerStyle={styles.marketHeadingContainer}
                    style={styles.marketHeading}>
                    <Txt variant="body" weight="600" style={styles.marketName} numberOfLines={1}>
                      {store.name}
                    </Txt>
                    <Txt variant="caption" tone="secondary">
                      {t('brochures.overview.brochuresCount', { count: storeBrochures.length })}
                    </Txt>
                  </Press>
                  <Press
                    accessibilityRole="button"
                    accessibilityLabel={t(
                      store.isFavorite
                        ? 'brochures.overview.removeFavorite'
                        : 'brochures.overview.addFavorite',
                      { name: store.name },
                    )}
                    accessibilityState={{ selected: Boolean(store.isFavorite) }}
                    disabled={toggleFavorite.isPending}
                    haptic="selection"
                    onPress={() => {
                      void toggleFavorite.mutateAsync(store.id).catch(() => undefined);
                    }}
                    style={styles.favoriteButton}>
                    <FavoriteHeartIcon
                      size={space.lg}
                      color={store.isFavorite ? colors.accent : colors.textSecondary}
                      filled={Boolean(store.isFavorite)}
                    />
                  </Press>
                </View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.brochureRow}>
                  {storeBrochures.map((brochure) => (
                    <Press
                      key={brochure.id}
                      style={[
                        styles.brochureCard,
                        { backgroundColor: colors.backgroundElement, borderColor: colors.border },
                      ]}
                      onPress={() => router.push(`/brochures/${brochure.id}`)}>
                      <Image
                        source={brochure.coverImage}
                        style={[styles.brochureCover, { backgroundColor: colors.backgroundSoft }]}
                        contentFit="cover"
                      />
                      <View style={styles.brochureInfo}>
                        <Txt
                          variant="body"
                          weight="600"
                          style={styles.brochureTitle}
                          numberOfLines={2}>
                          {brochure.title}
                        </Txt>
                        <Txt variant="caption" tone="secondary" style={styles.brochureDate}>
                          {t('brochures.overview.until', {
                            date: new Date(brochure.validUntil).toLocaleDateString(i18n.language),
                          })}
                        </Txt>
                      </View>
                    </Press>
                  ))}
                </ScrollView>
              </View>
            ))}
          </View>
        ))}
        {visibleBrochureCount === 0 ? (
          <Txt variant="body" tone="secondary" style={styles.emptyText}>
            {normalizedQuery.length > 0
              ? t('brochures.overview.noMatches')
              : showFavoritesOnly
                ? favorites.length === 0
                  ? t('brochures.overview.noFavoriteStores')
                  : t('brochures.overview.noFavoriteBrochures')
                : t('brochures.overview.noBrochures')}
          </Txt>
        ) : null}
      </ScrollView>
      <BrochureFilterSheet
        visible={isFilterSheetVisible}
        groups={marketGroups}
        selectedStoreIds={filterDraftStoreIds}
        brochureCounts={brochureCounts}
        resultCount={draftResultCount}
        onClose={() => setIsFilterSheetVisible(false)}
        onReset={() => setFilterDraftStoreIds(new Set(allAvailableStoreIds))}
        onToggleGroup={(storeIds) => {
          const allSelected = storeIds.every((storeId) => filterDraftStoreIds.has(storeId));
          setFilterDraftStoreIds((current) => {
            const next = new Set(current);
            storeIds.forEach((storeId) => {
              if (allSelected) next.delete(storeId);
              else next.add(storeId);
            });
            return next;
          });
        }}
        onToggleStore={(storeId) => {
          setFilterDraftStoreIds((current) => {
            const next = new Set(current);
            if (next.has(storeId)) next.delete(storeId);
            else next.add(storeId);
            return next;
          });
        }}
        onApply={() => {
          setSelectedStoreIds(
            filterDraftStoreIds.size === allAvailableStoreIds.size
              ? null
              : new Set(filterDraftStoreIds),
          );
          setIsFilterSheetVisible(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: space.lg,
    paddingBottom: space.xxxl,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  locationState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: space.xxl,
    gap: space.md,
  },
  locationTitle: {
    marginBottom: 0,
  },
  locationCopy: {
    maxWidth: 360,
    textAlign: 'center',
  },
  locationButton: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: space.xl,
  },
  postalCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginBottom: space.lg,
  },
  postalCodeAction: {
    minHeight: MIN_TOUCH_SIZE,
    justifyContent: 'center',
  },
  postalCodeEditRow: {
    marginBottom: space.lg,
  },
  searchField: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    marginBottom: space.sm,
  },
  searchInput: {
    flex: 1,
    height: MIN_TOUCH_SIZE,
    paddingVertical: 0,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    marginBottom: space.lg,
  },
  scopeControl: { flex: 1, minWidth: 0 },
  filterButton: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.md,
  },
  groupSection: {
    marginBottom: space.lg,
  },
  groupTitle: {
    marginBottom: space.sm,
  },
  marketSection: {
    marginBottom: space.md,
  },
  marketHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  marketHeadingContainer: {
    flex: 1,
    minWidth: 0,
  },
  marketHeading: {
    minHeight: MIN_TOUCH_SIZE,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  favoriteButton: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marketName: {
    flex: 1,
  },
  brochureRow: {
    gap: space.md,
    paddingBottom: space.md,
  },
  brochureCard: {
    width: 148,
    borderWidth: borderWidth.base,
    borderRadius: radius.sm,
    marginBottom: space.lg,
    overflow: 'hidden',
  },
  brochureCover: {
    width: '100%',
    aspectRatio: 3 / 4,
  },
  brochureInfo: {
    padding: space.md,
  },
  brochureTitle: {
    marginBottom: space.xs,
  },
  brochureDate: {},
  emptyText: {
    paddingVertical: space.xl,
  },
});
