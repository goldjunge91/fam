import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { space } from '@/components/theme';
import { Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useGamificationHousehold } from '@/features/gamification/hooks/use-gamification-household';
import { useGamificationPersonal } from '@/features/gamification/hooks/use-gamification-personal';
import { GamificationProgressHub } from '@/features/gamification/screens/gamification-progress-hub';
import { useOptionalActiveHousehold } from '@/features/household/active-household-provider';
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
  const { t } = useTranslation();
  const { session } = useSession();
  const accountId = session?.user.id;
  const householdId = useOptionalActiveHousehold()?.activeHousehold?.id;
  const personal = useGamificationPersonal(accountId);
  const household = useGamificationHousehold(accountId, householdId);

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
      if (!cancelled && claimedAny) celebrate(t('gamification.feedback.recorded'));
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, t]);

  if (!accountId) {
    return (
      <View style={styles.root}>
        <HubScreen
          header={{
            title: t('gamification.title'),
            titleVariant: 'brand',
            leading: (
              <BackButton label={t('navigation.features.overview')} href="/" variant="arrow" />
            ),
          }}>
          <View style={styles.message}>
            <Txt variant="body" tone="secondary">
              {t('gamification.noAccount')}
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
            title: t('gamification.title'),
            titleVariant: 'brand',
            align: 'center',
            leading: (
              <BackButton label={t('navigation.features.overview')} href="/" variant="arrow" />
            ),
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
        <HubScreen
          header={{
            title: t('gamification.title'),
            titleVariant: 'brand',
            leading: (
              <BackButton label={t('navigation.features.overview')} href="/" variant="arrow" />
            ),
          }}>
          <View style={styles.message}>
            <Txt variant="body" tone="secondary">
              {t('gamification.loadError')}
            </Txt>
          </View>
        </HubScreen>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <GamificationProgressHub
        householdId={householdId}
        personal={personal.data}
        household={household.data}
      />
    </View>
  );
}
