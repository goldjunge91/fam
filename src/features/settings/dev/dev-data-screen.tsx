import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { describeDatabaseOwnership } from '@/features/settings/dev/dev-info';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { deleteLocalDatabase, getDatabase, runWithCurrentDatabase } from '@/lib/db/local-client';
import type { SerializedSqlDatabase } from '@/lib/db/serialize';
import {
  checkOffDumpIntegrity,
  forceRefreshOffDump,
  getOffDumpStatus,
  type OffDumpStatus,
  reinstallOffDumpBaseline,
} from '@/lib/off-dump/off-dump';
import { MAX_ATTEMPTS } from '@/lib/sync/backoff';
import {
  type DbSnapshot,
  devStyles,
  formatBytes,
  formatZeitpunkt,
  Zeile,
} from './dev-screen-shared';

export function DevDataScreen() {
  const { t, i18n } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const { session } = useSession();
  const queryClient = useQueryClient();
  const [snapshot, setSnapshot] = useState<DbSnapshot | null>(null);
  const [offDump, setOffDump] = useState<OffDumpStatus | null>(null);
  const [dbError, setDbError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const ladeSnapshot = useCallback(async () => {
    try {
      const db = await getDatabase();
      setOffDump(await getOffDumpStatus(db));

      const zahl = async (sql: string, params: readonly (string | number)[] = []) =>
        (await db.getFirstAsync<{ c: number }>(sql, params))?.c ?? 0;

      const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
      const owner = await db.getFirstAsync<{ value: string }>(
        'select value from app_meta where key = ?',
        ['user_id'],
      );

      setSnapshot({
        userVersion: version?.user_version ?? 0,
        storedUserId: owner?.value ?? null,
        pending: await zahl('select count(*) as c from outbox where attempts < ?', [MAX_ATTEMPTS]),
        failed: await zahl('select count(*) as c from outbox where attempts >= ?', [MAX_ATTEMPTS]),
        fridgeItems: await zahl('select count(*) as c from fridge_items'),
        shoppingItems: await zahl('select count(*) as c from shopping_list_items'),
        storageLocations: await zahl('select count(*) as c from storage_locations'),
      });
      setDbError(null);
    } catch (error) {
      setDbError(error instanceof Error ? error.message : String(error));
    }
  }, []);

  useEffect(() => {
    void ladeSnapshot();
  }, [ladeSnapshot]);

  const ownership = describeDatabaseOwnership(
    snapshot?.storedUserId ?? null,
    session?.user.id ?? null,
  );

  async function mitBusy(name: string, action: () => Promise<void>) {
    if (busy) return;
    setBusy(name);
    try {
      await action();
    } catch (error) {
      Alert.alert(
        t('settings.developer.data.failed'),
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setBusy(null);
    }
  }

  async function runOffDumpAction<T>(
    action: (db: SerializedSqlDatabase) => Promise<T>,
  ): Promise<T> {
    let result: T;
    try {
      result = await runWithCurrentDatabase(action);
    } catch (error) {
      try {
        setOffDump(await runWithCurrentDatabase(getOffDumpStatus));
      } catch {
        // Preserve the operation error; status cannot be refreshed without a usable connection.
      }
      throw error;
    }

    setOffDump(await runWithCurrentDatabase(getOffDumpStatus));
    return result;
  }

  function handleWipe() {
    Alert.alert(
      t('settings.developer.data.deleteDatabaseTitle'),
      t('settings.developer.data.deleteDatabaseMessage'),
      [
        { text: t('common.actions.cancel'), style: 'cancel' },
        {
          text: t('common.actions.delete'),
          style: 'destructive',
          onPress: () =>
            void mitBusy('wipe', async () => {
              await deleteLocalDatabase();
              await queryClient.resetQueries();
              await ladeSnapshot();
            }),
        },
      ],
    );
  }

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.data.title')}
      subtitle={t('settings.developer.data.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.data.localDatabase')}>
        {dbError ? (
          <Txt variant="caption" tone="danger">
            {t('settings.developer.data.unreadable', { error: dbError })}
          </Txt>
        ) : (
          <>
            <Zeile
              label={t('settings.developer.data.belongsToUser')}
              wert={t(`settings.developer.data.ownership.${ownership.state}`, {
                user: ownership.userFragment,
              })}
              tone={ownership.tone}
            />
            <Zeile
              label={t('settings.developer.data.schemaVersion')}
              wert={String(snapshot?.userVersion ?? '—')}
            />
            <Zeile
              label={t('settings.developer.data.outboxLabel')}
              wert={t('settings.developer.data.outboxCounts', {
                pending: snapshot?.pending ?? 0,
                failed: snapshot?.failed ?? 0,
              })}
              tone={snapshot && snapshot.failed > 0 ? 'danger' : undefined}
            />
            <Zeile
              label={t('settings.developer.data.rows')}
              wert={t('settings.developer.data.rowCounts', {
                inventory: snapshot?.fridgeItems ?? 0,
                shopping: snapshot?.shoppingItems ?? 0,
                locations: snapshot?.storageLocations ?? 0,
              })}
            />
          </>
        )}

        <View style={devStyles.actionStack}>
          <Button
            title={t('settings.developer.data.reload')}
            variant="secondary"
            onPress={ladeSnapshot}
          />
          <Button
            title={t('settings.developer.data.openSyncDiagnostics')}
            variant="secondary"
            onPress={() => router.push('/settings/sync-debug')}
          />
          <Button
            title={t('settings.developer.data.deleteDatabase')}
            variant="danger"
            onPress={handleWipe}
            loading={busy === 'wipe'}
          />
        </View>
      </ContentCard>

      <ContentCard title={t('settings.developer.data.offDump')}>
        <Zeile
          label={t('settings.developer.data.downloaded')}
          wert={
            offDump?.fileExists
              ? t('settings.developer.data.downloadedSize', {
                  size: formatBytes(offDump.fileSizeBytes),
                })
              : t('settings.developer.environment.no')
          }
          tone={offDump?.fileExists ? undefined : 'warning'}
        />
        <Zeile
          label={t('settings.developer.data.schemaVersion')}
          wert={String(offDump?.schemaVersion ?? '—')}
        />
        <Zeile
          label={t('settings.developer.data.dataVersion')}
          wert={formatZeitpunkt(offDump?.dataVersion ?? null, i18n.language)}
        />
        <Zeile
          label={t('settings.developer.data.attached')}
          wert={t(
            offDump?.attached
              ? 'settings.developer.environment.yes'
              : 'settings.developer.environment.no',
          )}
          tone={offDump?.attached ? undefined : 'warning'}
        />
        <Zeile
          label={t('settings.developer.data.lastCheck')}
          wert={formatZeitpunkt(offDump?.lastCheckAt ?? null, i18n.language)}
        />
        <Zeile
          label={t('settings.developer.data.lastUpdate')}
          wert={formatZeitpunkt(offDump?.lastSuccessfulUpdateAt ?? null, i18n.language)}
        />
        <Zeile
          label={t('settings.developer.data.lastError')}
          wert={offDump?.lastError ?? '—'}
          tone={offDump?.lastError ? 'danger' : undefined}
        />

        <View style={devStyles.actionStack}>
          <Button
            title={t('settings.developer.data.refreshNow')}
            variant="secondary"
            onPress={() =>
              void mitBusy('off-dump-update', async () => {
                await runOffDumpAction(forceRefreshOffDump);
              })
            }
            loading={busy === 'off-dump-update'}
          />
          <Button
            title={t('settings.developer.data.reinstallBaseline')}
            variant="secondary"
            onPress={() =>
              Alert.alert(
                t('settings.developer.data.reinstallTitle'),
                t('settings.developer.data.reinstallMessage'),
                [
                  { text: t('common.actions.cancel'), style: 'cancel' },
                  {
                    text: t('settings.developer.data.reinstall'),
                    onPress: () =>
                      void mitBusy('off-dump-baseline', async () => {
                        await runOffDumpAction(reinstallOffDumpBaseline);
                      }),
                  },
                ],
              )
            }
            loading={busy === 'off-dump-baseline'}
          />
          <Button
            title={t('settings.developer.data.checkIntegrity')}
            variant="secondary"
            onPress={() =>
              void mitBusy('off-dump-integrity', async () => {
                const ok = await runOffDumpAction(checkOffDumpIntegrity);
                Alert.alert(
                  t('settings.developer.data.integrityCheck'),
                  ok
                    ? t('settings.developer.data.integrityValid')
                    : t('settings.developer.data.integrityInvalid'),
                );
              })
            }
            loading={busy === 'off-dump-integrity'}
          />
        </View>
      </ContentCard>
    </Screen>
  );
}
