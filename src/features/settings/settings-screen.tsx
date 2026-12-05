import { useQueryClient } from '@tanstack/react-query';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { HubScreen } from '@/components/layout/hub-screen';
import { radius, space, withAlpha } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { MenuButton } from '@/components/ui/menu-button';
import { Button, Card, Press, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { signOutAndClearLocalData, UnsyncedLocalWritesError } from '@/features/auth/sign-out';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import {
  DEFAULT_FAB_POSITION,
  useFabPosition,
  useSetFabPosition,
} from '@/features/navigation/fab-position-settings';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useProfileInitials } from '@/features/navigation/use-profile-initials';
import { persistSeenOnboarding } from '@/features/onboarding/onboarding-completion';
import { useProfile } from '@/features/profile/api';
import { AvatarImage } from '@/features/profile/avatar-image';
import { classifySupabaseTarget } from '@/features/settings/dev/dev-info';
import { PlusAndAiPromoCard } from '@/features/settings/plus-and-ai-promo-card';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-menu';
import { useFeatureAccess } from '@/features/settings/use-feature-access';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { env } from '@/lib/config/env';
import { debugLogEvent } from '@/lib/observability/debug-log';

const SETTINGS_GROUP_GAP = space.xxl;

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    gap: SETTINGS_GROUP_GAP,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.xxxl,
  },
  topCards: {
    gap: space.lg,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: radius.famLarge,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  profileText: {
    flex: 1,
    gap: space.xs,
  },
  groups: {
    gap: SETTINGS_GROUP_GAP,
  },
  signOut: {
    marginTop: space.sm,
  },
  version: {
    textAlign: 'center',
    opacity: 0.6,
  },
});

export function SettingsScreen() {
  const { t } = useTranslation();
  const { session } = useSession();
  const { colors } = useTheme();
  const { openDrawer } = useNavigationChrome();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);

  const { data: profile } = useProfile(session?.user.id);
  const initials = useProfileInitials();
  const { activeHousehold } = useActiveHousehold();
  const { isFeatureEnabled } = useFeatureAccess();

  const { data: fabPosition = DEFAULT_FAB_POSITION } = useFabPosition();
  const setFabPosition = useSetFabPosition();

  async function handleSignOut() {
    if (signingOut) return;
    debugLogEvent('auth.sign-out.button-clicked');
    setSigningOut(true);

    const { error } = await signOutAndClearLocalData(queryClient, {
      protectUnsyncedWrites: true,
    });

    setSigningOut(false);

    if (error) {
      const message =
        error instanceof UnsyncedLocalWritesError
          ? [
              error.pendingCount > 0
                ? t('settings.sync.status.offlinePending', { count: error.pendingCount })
                : null,
              error.failedCount > 0
                ? t('settings.sync.status.failed', { count: error.failedCount })
                : null,
            ]
              .filter((text): text is string => text !== null)
              .join('\n')
          : error.message;
      Alert.alert(t('settings.signOutFailedTitle'), message);
    } else {
      // Bekannte Nutzer starten nach dem Logout direkt im Auth-Screen,
      // statt beim naechsten Kaltstart erneut das Welcome-Onboarding zu sehen.
      await persistSeenOnboarding();
      router.replace('/sign-in');
    }
  }

  const hasHousehold = Boolean(activeHousehold);
  const displayName = profile?.display_name || t('settings.noName');
  const avatarUrl = profile?.avatar_url;

  const hasDevToolsAccess = useDevToolsAccess();

  // Entwicklungsziel direkt in der Übersicht anzeigen.
  const supabaseTarget = hasDevToolsAccess
    ? classifySupabaseTarget(env.supabaseUrl)
    : { labelKey: 'local' as const, tone: 'accent' as const };
  const supabaseTargetLabel = hasDevToolsAccess
    ? t(`settings.developer.environment.target.${supabaseTarget.labelKey}`)
    : '';

  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '1.0.0';
  const buildNumber = Application.nativeBuildVersion;
  const versionLabel = buildNumber ? `fam v${version} (${buildNumber})` : `fam v${version}`;

  return (
    <HubScreen
      header={{
        title: t('settings.title'),
        align: 'center',
        leading: <MenuButton onPress={openDrawer} />,
      }}>
      <ScrollView
        testID="settings-scroll-view"
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        {/* Schnellzugriff-Header (Eigenes Profil & Premium-Aktionskarte) */}
        <View style={styles.topCards}>
          <Press
            onPress={() => router.push('/profile/edit')}
            accessibilityRole="button"
            haptic="none"
            scaleTo={0.99}>
            <Card
              testID="settings-profile-card-row"
              padded={false}
              style={[
                styles.profileRow,
                {
                  backgroundColor: withAlpha(colors.backgroundElement, 0.72),
                  borderColor: colors.border,
                },
              ]}>
              <View style={[styles.profileAvatar, { backgroundColor: colors.accent }]}>
                {avatarUrl ? (
                  <AvatarImage
                    reference={avatarUrl}
                    accessibilityLabel={t('settings.profileImageAccessibility')}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                  />
                ) : (
                  <Txt variant="body" tone="onAccent" weight="700">
                    {initials}
                  </Txt>
                )}
              </View>
              <View style={styles.profileText}>
                <Txt variant="body" weight="700" numberOfLines={1}>
                  {displayName}
                </Txt>
                <Txt variant="body" tone="secondary" numberOfLines={1}>
                  {session?.user.email ?? '—'}
                </Txt>
              </View>
              <Txt variant="title" tone="secondary">
                ›
              </Txt>
            </Card>
          </Press>

          <PlusAndAiPromoCard />
        </View>

        {/* Einstellungs-Menügruppen */}
        <View style={styles.groups}>
          {/* Tracking & Ernährung (Ziele, Methoden) */}
          {isFeatureEnabled('calories') ? (
            <SettingsGroup title={t('settings.groups.tracking.title')}>
              <SettingsRow
                icon="🎯"
                label={t('settings.groups.tracking.myTracking.label')}
                hint={t('settings.groups.tracking.myTracking.hint')}
                onPress={() => router.push('/profile/tracking')}
                last
              />
            </SettingsGroup>
          ) : null}

          {/* Haushalt (Mitglieder, Lagerorte, Einkaufsliste) */}
          <SettingsGroup title={t('settings.groups.household.title')}>
            <SettingsRow
              icon="🏠"
              label={t('settings.groups.household.members.label')}
              value={activeHousehold?.name ?? t('settings.groups.household.members.noHousehold')}
              hint={
                hasHousehold ? undefined : t('settings.groups.household.members.switchOrJoinHint')
              }
              onPress={() => router.push('/household/members')}
            />
            <SettingsRow
              icon="📦"
              label={t('settings.groups.household.storageLocations.label')}
              hint={t('settings.groups.household.storageLocations.hint')}
              onPress={hasHousehold ? () => router.push('/household/storage-locations') : undefined}
              disabled={!hasHousehold}
            />
            <SettingsRow
              icon="🏬"
              label={t('settings.groups.household.shoppingList.label')}
              hint={t('settings.groups.household.shoppingList.hint')}
              onPress={hasHousehold ? () => router.push('/household/stores') : undefined}
              disabled={!hasHousehold}
            />
            <SettingsRow
              icon="🧾"
              label={t('settings.groups.household.receiptHistory.label')}
              hint={t('settings.groups.household.receiptHistory.hint')}
              onPress={hasHousehold ? () => router.push('/household/receipt-history') : undefined}
              disabled={!hasHousehold}
            />
            <SettingsRow
              icon="🔎"
              label={t('settings.groups.household.productSearch.label')}
              hint={t('settings.groups.household.productSearch.hint')}
              onPress={hasHousehold ? () => router.push('/settings/product-search') : undefined}
              disabled={!hasHousehold}
              last
            />
          </SettingsGroup>

          <SettingsGroup title={t('settings.appGroup')}>
            <SettingsRow
              icon="🔐"
              label={t('settings.groups.app.permissions.label')}
              onPress={() => router.push('/settings/permissions')}
            />
            <SettingsRow
              icon="🔔"
              label={t('settings.groups.app.notifications.label')}
              onPress={() => router.push('/settings/notifications')}
            />
            <SettingsRow
              icon="🧩"
              label={t('settings.groups.app.modules.label')}
              hint={t('settings.groups.app.modules.hint')}
              onPress={() => router.push('/settings/modules')}
            />
            <SettingsRow
              icon="🏆"
              label={t('settings.groups.app.gamification.label')}
              hint={t('settings.groups.app.gamification.hint')}
              onPress={() => router.push('/gamification')}
            />
            <SettingsRow
              icon="➕"
              label={t('settings.groups.app.fabPosition.label')}
              value={
                fabPosition === 'left'
                  ? t('settings.groups.app.fabPosition.left')
                  : t('settings.groups.app.fabPosition.right')
              }
              hint={t('settings.groups.app.fabPosition.hint')}
              onPress={() => setFabPosition(fabPosition === 'left' ? 'right' : 'left')}
            />
            <SettingsRow
              icon="🗣️"
              label={t('settings.groups.speechToText.title')}
              hint={t('settings.groups.speechToText.hint')}
              onPress={() => router.push('/settings/speech-to-text')}
            />
            <SettingsRow
              icon="💬"
              label={t('settings.groups.app.feedback.label')}
              onPress={() => router.push('/settings/feedback')}
              last
            />
          </SettingsGroup>

          {/* Datenverwaltung & Datenschutz (Export, DSGVO, Löschen) */}
          <SettingsGroup title={t('settings.groups.data.title')}>
            <SettingsRow
              icon="📦"
              label={t('settings.groups.data.export.label')}
              onPress={() => router.push('/settings/export')}
            />
            <SettingsRow
              icon="🔒"
              label={t('settings.groups.data.privacy.label')}
              onPress={() => router.push('/settings/privacy')}
            />
            <SettingsRow
              icon="🗑️"
              label={t('settings.groups.data.deleteAccount.label')}
              onPress={() => router.push('/settings/delete-account')}
              last
            />
          </SettingsGroup>

          {hasDevToolsAccess ? (
            <SettingsGroup title={t('settings.developer.title')}>
              <SettingsRow
                icon="🛠"
                label={t('settings.developer.tools')}
                hint={t('settings.developer.toolsHint')}
                value={supabaseTargetLabel}
                onPress={() => router.push('/settings/dev')}
                last
              />
            </SettingsGroup>
          ) : null}
        </View>

        {/* Abmelden-Aktion */}
        <View style={styles.signOut}>
          <Button
            title={t('settings.signOut')}
            testID="settings-sign-out"
            variant="danger"
            onPress={handleSignOut}
            loading={signingOut}
          />
        </View>

        {/* App-Versionsangabe & Build-Nummer */}
        <Txt variant="body" center style={styles.version}>
          {versionLabel}
        </Txt>
      </ScrollView>
    </HubScreen>
  );
}
