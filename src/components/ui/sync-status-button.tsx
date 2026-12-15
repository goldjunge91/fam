import { Feather } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTheme } from '@/components/theme/ThemeProvider';
import { MIN_TOUCH_SIZE, Press } from '@/constants/ui';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { outboxCountsQueryKey, useSyncStatus } from '@/hooks/use-sync-status';
import type { SqlDatabase } from '@/lib/db/types';
import { triggerHouseholdSync } from '@/lib/sync/sync-runner';
import type { SyncStatusView } from '@/lib/sync/sync-status';

type SyncControl = {
  status: SyncStatusView;
  retrying: boolean;
  retry?: () => void;
};

const SyncContext = createContext<SyncControl | null>(null);

export function SyncStatusProvider({
  getDb,
  enabled = true,
  children,
}: {
  getDb?: () => Promise<SqlDatabase>;
  enabled?: boolean;
  children: ReactNode;
}) {
  const status = useSyncStatus(getDb, enabled);
  const { activeHouseholdId } = useActiveHousehold();
  const client = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: (id: string) => triggerHouseholdSync([id], true, client),
    retry: false,
    networkMode: 'always',
    onSettled: () => client.invalidateQueries({ queryKey: outboxCountsQueryKey }),
  });

  const retry = activeHouseholdId && !isPending ? () => mutate(activeHouseholdId) : undefined;

  return (
    <SyncContext.Provider value={{ status, retrying: enabled && isPending, retry }}>
      {children}
    </SyncContext.Provider>
  );
}

export function SyncStatusButton() {
  const sync = useContext(SyncContext);
  const { colors } = useTheme();
  const { t } = useTranslation();
  if (!sync) return null;
  const { status, retrying, retry } = sync;

  if (retrying) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('common.sync.retrying')}
        style={styles.target}>
        <ActivityIndicator size="small" color={colors.warningText} />
      </View>
    );
  }
  if (status.kind === 'hidden') return null;
  if (status.kind === 'offline') {
    const label = status.pendingCount
      ? t('common.sync.offlinePending', { count: status.pendingCount })
      : t('common.sync.offline');
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.target}>
        <Feather name="cloud-off" size={25} color={colors.warningText} />
      </View>
    );
  }

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={t('common.sync.failed', { count: status.failedCount })}
      disabled={!retry}
      onPress={retry}
      style={styles.target}>
      <Feather name="cloud" size={26} color={colors.warningText} />
      <View style={styles.dot} />
    </Press>
  );
}

const styles = StyleSheet.create((theme) => ({
  target: {
    width: MIN_TOUCH_SIZE,
    height: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: 4,
    right: 3,
    width: 13,
    height: 13,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.warningText,
    borderWidth: 2,
    borderColor: theme.background,
  },
}));
