import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { HubScreen } from '@/components/layout/hub-screen';
import { space } from '@/components/theme';
import { MenuButton } from '@/components/ui/menu-button';
import { Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useGamificationHousehold } from '@/features/gamification/hooks/use-gamification-household';
import { useGamificationPersonal } from '@/features/gamification/hooks/use-gamification-personal';
import { GamificationProgressHub } from '@/features/gamification/screens/gamification-progress-hub';
import { useOptionalActiveHousehold } from '@/features/household/active-household-provider';
import { useHouseholdMembers } from '@/features/household/api';
import { useNavigationChrome } from '@/features/navigation/navigation-chrome-provider';
import {
  claimCompletionFeedbackByDigest,
  listCompletionFeedbackCandidates,
} from '@/lib/storage/installation-feedback-store';
import { celebrate } from './celebration';

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.lg,
  },
}));

export function GamificationScreen() {
  const { session } = useSession();
  const accountId = session?.user.id;
  const householdId = useOptionalActiveHousehold()?.activeHousehold?.id;
  const personal = useGamificationPersonal(accountId);
  const household = useGamificationHousehold(accountId, householdId);
  const householdMembers = useHouseholdMembers(householdId ?? '');
  const { openDrawer } = useNavigationChrome();

  useEffect(() => {
    if (!accountId) return;
    let cancelled = false;
    void (async () => {
      const candidates = await listCompletionFeedbackCandidates(accountId);
      let claimedAny = false;
      for (const digest of candidates) {
        if (cancelled) return;
        const claimed = await claimCompletionFeedbackByDigest(digest, accountId);
        claimedAny ||= claimed;
      }
      if (!cancelled && claimedAny) celebrate('✓ Fortschritt verbucht');
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId]);

  if (!accountId) {
    return (
      <View style={styles.root}>
        <HubScreen header={{ title: 'Fortschritt', titleVariant: 'brand' }}>
          <View style={styles.message}>
            <Txt variant="body" tone="secondary">
              Kein aktiver Account.
            </Txt>
          </View>
        </HubScreen>
      </View>
    );
  }

  if (personal.isPending || (householdId && household.isPending)) {
    return (
      <View style={styles.root}>
        <HubScreen
          header={{
            title: 'Fortschritt',
            titleVariant: 'brand',
            align: 'center',
            leading: <MenuButton onPress={openDrawer} />,
          }}>
          <View style={styles.loading}>
            <ActivityIndicator />
          </View>
        </HubScreen>
      </View>
    );
  }

  if (personal.isError || household.isError) {
    return (
      <View style={styles.root}>
        <HubScreen header={{ title: 'Fortschritt', titleVariant: 'brand' }}>
          <View style={styles.message}>
            <Txt variant="body" tone="secondary">
              Fortschritt konnte nicht geladen werden.
            </Txt>
          </View>
        </HubScreen>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GamificationProgressHub
        accountId={accountId}
        householdId={householdId}
        personal={personal.data}
        household={household.data}
        isHouseholdAdmin={
          householdMembers.data?.some(
            (member) => member.user_id === accountId && member.role === 'admin',
          ) ?? false
        }
        onOpenDrawer={openDrawer}
      />
    </View>
  );
}
