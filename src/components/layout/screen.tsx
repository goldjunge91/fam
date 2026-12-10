import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, type StyleProp, View, type ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { AutoBackButton, BackButton, type BackTarget } from '@/components/layout/back-button';
import { ProfileButton } from '@/components/layout/profile-button';
import { CONTENT_MAX_WIDTH, space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { MenuButton } from '@/components/ui/menu-button';
import { useSyncBannerVisible } from '@/components/ui/sync-status-banner';
import { IconButton, Row, Surface } from '@/constants/ui';

export type { BackTarget } from '@/components/layout/back-button';

export const SCREEN_BOTTOM_CLEARANCE = 96;
const styles = StyleSheet.create({
  body: {
    gap: space.lg,
  },
  surface: {
    flex: 1,
  },
  chromeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    minHeight: 74,
    paddingTop: space.sm,
    paddingBottom: space.sm,
  },
  chromeSpacer: {
    flex: 1,
  },
  chromeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    flexShrink: 0,
    minWidth: 58,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: space.sm,
  },
  fill: {
    flex: 1,
  },
});

/** Kompakter, wiederverwendbarer Header für Screens ohne Hub-Chrome. */
export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <>
      <AccessibleHeading label={title} hint={subtitle} />
      {back || right ? (
        <Row
          justify={back ? 'space-between' : 'flex-end'}
          align="center"
          style={{ marginBottom: space.lg }}>
          {back ? (
            <IconButton
              icon="chevron-left"
              onPress={() => router.back()}
              size={40}
              bg={colors.backgroundElement}
              accessibilityLabel={t('common.actions.back')}
            />
          ) : null}
          {right}
        </Row>
      ) : null}
    </>
  );
}

export type ScreenProps = {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Aktion rechts in der Kopfzeile, z. B. ein Hinzufuegen-Button. */
  action?: ReactNode;

  chrome?: {
    onMenuPress: () => void;
    onAvatarPress: () => void;
    initials: string;
    avatarUrl?: string | null;
    /** Optionale Hub-Aktion links neben dem Profil, z. B. ein Kalender. */
    trailing?: ReactNode;
  };
  scroll?: boolean;
  /** Deaktiviert die horizontale Inhaltsauffuellung fuer vollbreite Inhalte. */
  padded?: boolean;
  /** Pull-to-refresh-Zustand für Screens mit einem eigenen Daten-Reload. */
  refreshing?: boolean;
  /** Wird nur ausgeführt, wenn der Nutzer den ScrollView nach unten zieht. */
  onRefresh?: () => void;
  /** Letzter Style-Override für den Inhaltsbereich. */
  contentStyle?: StyleProp<ViewStyle>;
  /** Deaktivieren, wenn ein eigener ScrollView den unteren Inhaltsabstand übernimmt. */
  applyBottomPadding?: boolean;

  back?: BackTarget;

  backStyle?: 'text' | 'icon';
};

export function Screen({
  title,
  subtitle,
  children,
  action,
  scroll = true,
  padded = true,
  refreshing,
  onRefresh,
  contentStyle,
  applyBottomPadding = true,
  back,
  backStyle = 'text',
  chrome,
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const body = (
    <View
      style={[
        styles.body,
        {
          width: '100%',
          maxWidth: CONTENT_MAX_WIDTH,
          alignSelf: 'center',
        },
        contentStyle,
      ]}>
      {children}
    </View>
  );
  // Der sichtbare Sync-Banner übernimmt die obere Safe Area selbst.
  const bannerVisible = useSyncBannerVisible();
  const edges = bannerVisible ? (['left', 'right'] as const) : (['top', 'left', 'right'] as const);
  const horizontalPadding = padded ? (chrome ? space.xl : space.lg) : 0;
  const bottomPadding = applyBottomPadding ? insets.bottom + SCREEN_BOTTOM_CLEARANCE : 0;

  return (
    <Surface tone="page" style={styles.surface}>
      <SafeAreaView
        edges={edges}
        style={{
          flex: 1,
          width: '100%',
          backgroundColor: 'transparent',
        }}>
        <View
          style={{
            width: '100%',
            maxWidth: CONTENT_MAX_WIDTH,
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
          }}>
          {chrome ? null : back ? (
            back.href ? (
              <BackButton
                label={back.label}
                href={back.href}
                variant={backStyle === 'icon' ? 'arrow' : 'text'}
              />
            ) : (
              <AutoBackButton
                label={back.label}
                variant={backStyle === 'icon' ? 'arrow' : 'text'}
              />
            )
          ) : null}

          {chrome ? (
            <View style={styles.chromeHeader}>
              {title ? <AccessibleHeading label={title} hint={subtitle} /> : null}
              <MenuButton onPress={chrome.onMenuPress} />
              <View style={styles.chromeSpacer} />
              <View style={styles.chromeActions}>
                {chrome.trailing}
                <ProfileButton
                  initials={chrome.initials}
                  avatarUrl={chrome.avatarUrl}
                  onPress={chrome.onAvatarPress}
                />
              </View>
            </View>
          ) : (
            <>
              {title ? <AccessibleHeading label={title} hint={subtitle} /> : null}
              {action ? <View style={styles.actionRow}>{action}</View> : null}
            </>
          )}
        </View>

        {scroll ? (
          <ScrollView
            style={{ flex: 1, backgroundColor: 'transparent' }}
            contentContainerStyle={{
              flexGrow: 1,
              paddingHorizontal: horizontalPadding,
              paddingBottom: bottomPadding,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            alwaysBounceVertical={Boolean(onRefresh)}
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={Boolean(refreshing)}
                  onRefresh={onRefresh}
                  tintColor={colors.accent}
                  colors={[colors.accent]}
                  progressViewOffset={insets.top + space.xs}
                />
              ) : undefined
            }>
            {body}
          </ScrollView>
        ) : (
          <View style={[styles.fill, { paddingBottom: bottomPadding }]}>
            <View
              style={[
                styles.body,
                {
                  flex: 1,
                  width: '100%',
                  maxWidth: CONTENT_MAX_WIDTH,
                  alignSelf: 'center',
                  paddingHorizontal: horizontalPadding,
                },
                contentStyle,
              ]}>
              {children}
            </View>
          </View>
        )}
      </SafeAreaView>
    </Surface>
  );
}
