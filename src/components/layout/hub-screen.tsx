import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';

import { PageHeader } from '@/components/layout/page-header';
import { ProfileButton } from '@/components/layout/profile-button';
import { CONTENT_MAX_WIDTH } from '@/components/theme/index';
import { SyncStatusButton } from '@/components/ui/sync-status-button';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import { useProfileAvatar } from '@/features/navigation/use-profile-initials';

type HubScreenProps = {
  header: React.ComponentProps<typeof PageHeader>;
  children: ReactNode;
  showProfile?: boolean;
};

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  safeArea: {
    flex: 1,
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    alignSelf: 'center',
  },
  content: {
    flex: 1,
  },
}));

export function HubScreen({ header, children, showProfile = true }: HubScreenProps) {
  const { openProfile } = useNavigationChrome();
  const { initials, avatarUrl } = useProfileAvatar();

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
        <PageHeader
          {...header}
          trailing={
            <>
              {header.trailing}
              {showProfile ? <SyncStatusButton /> : null}
              {showProfile ? (
                <ProfileButton initials={initials} avatarUrl={avatarUrl} onPress={openProfile} />
              ) : null}
            </>
          }
        />
        <View testID="hub-screen-content" style={styles.content}>
          {children}
        </View>
      </SafeAreaView>
    </View>
  );
}
