import { Stack, usePathname } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { PlusIcon } from '@/components/icons/fam-icon';
import { space } from '@/components/theme/index';
import { useTheme } from '@/components/theme/ThemeProvider';
import { FloatingActionButton } from '@/components/ui/floating-action-button';
import { SyncStatusProvider } from '@/components/ui/sync-status-button';
import { AdBanner } from '@/features/ads';
import { useSession } from '@/features/auth/session-provider';
import { DEFAULT_FAB_POSITION, useFabPosition } from '@/features/navigation/fab-position-settings';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { NavigationDrawer } from '@/features/navigation/navigation-drawer';
import { SpeedDialMenu } from '@/features/navigation/speed-dial-menu';

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  navigator: {
    flex: 1,
  },
  adBannerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  addButtonWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-start',
    paddingHorizontal: space.xxl,
    height: 90,
    overflow: 'visible',
    zIndex: 20,
  },
  addButtonWrapLeft: {
    alignItems: 'flex-start',
  },
  addButtonWrapRight: {
    alignItems: 'flex-end',
  },
});

export default function AppShell() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { session } = useSession();
  const syncEnabled = Boolean(session?.user.id);
  const isBrochureRoute = pathname === '/brochures' || pathname.includes('/brochures/');

  return (
    <View style={styles.root}>
      <SyncStatusProvider enabled={syncEnabled}>
        <View testID="app-shell-navigator" style={styles.navigator}>
          <Stack screenOptions={{ headerShown: false }} />
        </View>
        <NavigationDrawer />
        <SpeedDialMenu />
        {!isBrochureRoute ? <GlobalAddButton /> : null}
        {!isBrochureRoute ? (
          <View
            pointerEvents="box-none"
            style={[styles.adBannerOverlay, { paddingBottom: insets.bottom + space.xxxxl }]}>
            <AdBanner placement="global_sticky" />
          </View>
        ) : null}
      </SyncStatusProvider>
    </View>
  );
}

function GlobalAddButton() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { isQuickAddOpen, toggleQuickAdd } = useNavigationChrome();
  const insets = useSafeAreaInsets();
  const { data: position = DEFAULT_FAB_POSITION } = useFabPosition();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.addButtonWrap,
        position === 'left' ? styles.addButtonWrapLeft : styles.addButtonWrapRight,
        // Bottom-Safe-Area ist ein echter Laufzeitwert (Geraet-abhaengig),
        // kann nicht als statischer Layoutwert ausgedrueckt werden.
        { paddingBottom: insets.bottom },
      ]}>
      <FloatingActionButton
        label={isQuickAddOpen ? t('navigation.actions.closeMenu') : t('navigation.actions.addNew')}
        onPress={toggleQuickAdd}>
        <PlusIcon size={space.xl} color={colors.onAccent} />
      </FloatingActionButton>
    </View>
  );
}
