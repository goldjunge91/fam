import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button, Txt } from '@/constants/ui';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { describeSyncStatus } from '@/features/settings/sync-status-text';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { useSyncStatus } from '@/hooks/use-sync-status';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getDatabase } from '@/lib/db/local-client';
import { syncRunHasErrors, triggerHouseholdSync } from '@/lib/sync/sync-runner';

const styles = StyleSheet.create((theme) => ({
  actionStack: {
    marginTop: theme.space.lg,
    gap: theme.space.sm,
  },
}));

export function SyncSettingsScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { activeHousehold } = useActiveHousehold();
  const hasDevToolsAccess = useDevToolsAccess();
  const syncStatus = useSyncStatus(getDatabase);

  const [isSyncing, setIsSyncing] = useState(false);
  const [lastErrorMsg, setLastErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (syncStatus.kind !== 'failed') {
      setLastErrorMsg(null);
      return;
    }

    getDatabase().then((db) => {
      db.getFirstAsync<{ last_error: string | null }>(
        'select last_error from outbox where last_error is not null order by id desc limit 1',
      ).then((row) => {
        if (row?.last_error) setLastErrorMsg(row.last_error);
      });
    });
  }, [syncStatus.kind]);

  async function handleManualSync() {
    if (isSyncing || !activeHousehold) return;
    setIsSyncing(true);
    trackAnalyticsEvent('sync.manual.started', { source: 'sync_settings' });

    try {
      const result = await triggerHouseholdSync([activeHousehold.id], true, queryClient);
      trackAnalyticsEvent(
        syncRunHasErrors(result) ? 'sync.manual.failed' : 'sync.manual.completed',
        { source: 'sync_settings' },
      );
      queryClient.invalidateQueries();
    } finally {
      setIsSyncing(false);
    }
  }

  const { text, tone } = describeSyncStatus(syncStatus, t);

  return (
    <Screen
      title={t('settings.sync.title')}
      back={{ label: t('settings.backToSettings'), href: '/settings' }}
      backStyle="icon">
      <ContentCard title={t('settings.sync.statusTitle')}>
        <Txt variant="body" tone="secondary">
          {t('settings.sync.backgroundHint')}
        </Txt>
        {/* Die Card-Komponente setzt den Abstand zwischen ihren Kindern. */}
        <Txt variant="body" weight="700" tone={tone}>
          {text}
        </Txt>
        {lastErrorMsg ? (
          <Txt variant="body" tone="danger">
            {t('settings.sync.errorPrefix', { error: lastErrorMsg })}
          </Txt>
        ) : null}

        <View style={styles.actionStack}>
          <Button
            title={
              syncStatus.kind === 'failed'
                ? t('settings.sync.retryButton')
                : t('settings.sync.syncNowButton')
            }
            onPress={handleManualSync}
            loading={isSyncing}
            disabled={!activeHousehold}
          />
          {hasDevToolsAccess ? (
            <Button
              title={t('settings.sync.diagnosticsButton')}
              variant="secondary"
              onPress={() => router.push('/settings/sync-debug')}
            />
          ) : null}
        </View>
      </ContentCard>
    </Screen>
  );
}
