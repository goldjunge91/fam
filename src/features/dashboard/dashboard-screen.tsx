import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

import { PlusIcon } from '@/components/icons/fam-icon';
import { Screen } from '@/components/layout/screen';
import { space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { HeaderIconButton } from '@/components/ui/header-icon-button';
import { Button, Txt } from '@/constants/ui';
import { CardGallerySheet } from '@/features/dashboard/components/card-gallery-sheet';
import { CardList } from '@/features/dashboard/components/card-list';
import { DashboardCardsProvider } from '@/features/dashboard/use-card-sizes';
import { useDashboardEditMode } from '@/features/dashboard/use-dashboard-edit-mode';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { useExpiryNotifications } from '@/features/inventory/use-expiry-notifications';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useProfileAvatar } from '@/features/navigation/use-profile-initials';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { syncRunHasErrors, triggerHouseholdSync } from '@/lib/sync/sync-runner';

const styles = StyleSheet.create({
  editTrailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  editBody: {
    flex: 1,
    paddingTop: space.sm,
  },
  dateLabel: {
    paddingHorizontal: space.lg,
    paddingBottom: space.sm,
  },
  fullWidth: {
    paddingHorizontal: 0,
  },
  scroll: {
    flex: 1,
    overflow: 'hidden',
  },
  scrollContent: {
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
  },
});

export function DashboardScreen() {
  const { i18n, t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const { openDrawer, openProfile } = useNavigationChrome();
  const { initials, avatarUrl } = useProfileAvatar();

  const { isEditing, isGalleryOpen, enterEditMode, exitEditMode, openGallery, closeGallery } =
    useDashboardEditMode();

  const heute = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const { activeHouseholdId } = useActiveHousehold();
  const householdId = activeHouseholdId ?? undefined;

  // Hintergrund-Benachrichtigungen fuer ablaufende Artikel aktivieren/synchronisieren
  useExpiryNotifications(householdId);

  async function handleRefresh() {
    if (!householdId) return;
    setRefreshing(true);
    trackAnalyticsEvent('sync.manual.started', { source: 'dashboard_pull_to_refresh' });
    try {
      const result = await triggerHouseholdSync([householdId], false, queryClient);
      trackAnalyticsEvent(
        syncRunHasErrors(result) ? 'sync.manual.failed' : 'sync.manual.completed',
        { source: 'dashboard_pull_to_refresh' },
      );
    } finally {
      setRefreshing(false);
    }
  }

  const bottomPadding = insets.bottom + space.xxl + space.xxxl;

  const editChromeTrailing = isEditing ? (
    <View style={styles.editTrailing}>
      <HeaderIconButton label={t('dashboard.customizeCards')} onPress={openGallery}>
        <PlusIcon color={colors.accent} />
      </HeaderIconButton>
      <Button
        title={t('common.done')}
        onPress={exitEditMode}
        accessibilityLabel={t('dashboard.exitEditMode')}
        variant="accent"
        accentKey="pantry"
        size="sm"
        flat
      />
    </View>
  ) : null;

  const cardList = (
    <CardList
      isEditing={isEditing}
      onEnterEditMode={enterEditMode}
      onOpenGallery={openGallery}
      onDragStateChange={setIsDragging}
    />
  );

  return (
    <DashboardCardsProvider>
      <Screen
        title={t('dashboard.title')}
        subtitle={heute}
        scroll={false}
        contentStyle={isEditing ? undefined : styles.fullWidth}
        applyBottomPadding={false}
        chrome={{
          onMenuPress: openDrawer,
          onAvatarPress: openProfile,
          initials,
          avatarUrl,
          trailing: editChromeTrailing,
        }}>
        {isEditing ? (
          <View style={styles.editBody}>
            <Txt variant="label" tone="secondary" style={styles.dateLabel}>
              {heute}
            </Txt>
            {cardList}
          </View>
        ) : (
          <ScrollView
            testID="dashboard-scroll-view"
            style={styles.scroll}
            scrollEnabled={!isDragging}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                testID="dashboard-refresh-control"
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor={colors.accent}
              />
            }>
            <Txt variant="label" tone="secondary" style={styles.dateLabel}>
              {heute}
            </Txt>
            {cardList}
          </ScrollView>
        )}

        {/* Galerie-Bottom-Sheet zum Hinzufügen/Entfernen von Dashboard-Karten */}
        <CardGallerySheet visible={isGalleryOpen} onClose={closeGallery} />
      </Screen>
    </DashboardCardsProvider>
  );
}
