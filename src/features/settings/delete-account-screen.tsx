import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { useAnalyticsSettingsStore } from '@/constants/analytics';
import { Button, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { signOutAndClearLocalData } from '@/features/auth/sign-out';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { disablePostHogCapture } from '@/lib/observability/providers/posthog';
import { removeAccountFeedbackBucket } from '@/lib/storage/installation-feedback-store';

const styles = StyleSheet.create((theme) => ({
  deleteButtonContainer: {
    marginTop: theme.space.xxl,
  },
}));

export function DeleteAccountScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const setPostHogConsent = useAnalyticsSettingsStore((state) => state.setPostHogConsent);
  const [deleting, setDeleting] = useState(false);

  async function performDeletion() {
    setDeleting(true);
    setPostHogConsent('denied');
    disablePostHogCapture();
    try {
      const { data, error } = await getSupabase().functions.invoke('delete-account', {
        method: 'POST',
      });

      if (error) {
        const status = (error as { context?: { status?: number } }).context?.status;
        if (status === 409) {
          Alert.alert(
            t('settings.groups.data.deleteAccount.notYetPossibleTitle'),
            t('settings.groups.data.deleteAccount.notYetPossibleBody'),
          );
          return;
        }

        Alert.alert(t('settings.groups.data.deleteAccount.failedTitle'), error.message);
        return;
      }

      const response = data as {
        error?: string;
        message?: string;
        success?: boolean;
        analyticsDeletion?: string;
      } | null;
      if (response?.error) {
        if (response.error === 'analytics_delete_pending') {
          Alert.alert(
            t('settings.groups.data.deleteAccount.analyticsPendingTitle'),
            t('settings.groups.data.deleteAccount.analyticsPendingBody'),
          );
          return;
        }
        Alert.alert(
          t('settings.groups.data.deleteAccount.failedTitle'),
          response.message ?? t('settings.groups.data.deleteAccount.unknownError'),
        );
        return;
      }
      if (
        response?.success !== true ||
        (response.analyticsDeletion !== 'verified' && response.analyticsDeletion !== 'not_found')
      ) {
        Alert.alert(
          t('settings.groups.data.deleteAccount.failedTitle'),
          t('settings.groups.data.deleteAccount.unknownError'),
        );
        return;
      }

      // Grok-Review #8: die Account-Loeschung entfernt auch die
      // installationsbezogenen Feedback-Marker und -Kandidaten des Accounts.
      // Sign-out behaelt sie (Installationseigenschaft) — nur hier aufrufen.
      if (session?.user.id) {
        await removeAccountFeedbackBucket(session.user.id);
      }

      const { error: signOutError } = await signOutAndClearLocalData(queryClient);
      if (signOutError) throw signOutError;

      router.replace('/onboarding');
    } catch (err) {
      Alert.alert(t('settings.groups.data.deleteAccount.failedTitle'), (err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  function confirmDeletion() {
    Alert.alert(
      t('settings.groups.data.deleteAccount.confirmTitle'),
      t('settings.groups.data.deleteAccount.confirmBody'),
      [
        { text: t('settings.groups.data.deleteAccount.cancel'), style: 'cancel' },
        {
          text: t('settings.groups.data.deleteAccount.confirmDelete'),
          style: 'destructive',
          onPress: performDeletion,
        },
      ],
    );
  }

  return (
    <Screen
      title={t('settings.groups.data.deleteAccount.label')}
      back={{ label: t('settings.backToSettings'), href: '/settings' }}
      backStyle="icon">
      {/* Warnhinweis-Karte zu den Auswirkungen der Account-Löschung */}
      <ContentCard>
        <Txt variant="body" tone="secondary" weight="500">
          {t('settings.groups.data.deleteAccount.hint')}
        </Txt>
      </ContentCard>
      {/* Gefahren-Aktionsbutton zum Einleiten der Kontolöschung */}
      <View style={styles.deleteButtonContainer}>
        <Button
          title={t('settings.groups.data.deleteAccount.deleteButton')}
          variant="danger"
          onPress={confirmDeletion}
          loading={deleting}
        />
      </View>
    </Screen>
  );
}
