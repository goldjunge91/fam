import { Observe } from 'expo-observe';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button } from '@/constants/ui';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { getAptabaseInitializationError, isAptabaseConfigured } from '@/lib/analytics/aptabase';
import { trackAnalyticsEvent } from '@/lib/analytics/events';
import { env } from '@/lib/config/env';
import {
  getPostHogClient,
  getPostHogInitializationError,
  isPostHogConfigured,
  reloadPostHogFeatureFlags,
  useFeatureFlags,
} from '@/lib/observability/providers/posthog';
import { sendTestNotification } from '@/lib/platform/notifications';
import { reportError } from '@/lib/telemetry';
import { devStyles, Zeile } from './dev-screen-shared';

type PosthogCheck =
  | { state: 'clientError'; error: string }
  | { state: 'notConfigured' }
  | { state: 'reachable'; flagCount: number }
  | { state: 'unreachable'; error: string };

export function DevTelemetryScreen() {
  const { t } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const posthogFlags = useFeatureFlags();
  const posthogConfigured = isPostHogConfigured();
  const posthogInitializationError = getPostHogInitializationError();
  const [busy, setBusy] = useState<string | null>(null);
  const [posthogCheck, setPosthogCheck] = useState<PosthogCheck>();
  const posthogCheckLabel = !posthogCheck
    ? t('settings.developer.telemetry.notChecked')
    : posthogCheck.state === 'clientError'
      ? t('settings.developer.telemetry.clientCouldNotStart', { error: posthogCheck.error })
      : posthogCheck.state === 'notConfigured'
        ? t('settings.developer.telemetry.notActive')
        : posthogCheck.state === 'reachable'
          ? t('settings.developer.telemetry.reachable', { count: posthogCheck.flagCount })
          : t('settings.developer.telemetry.connectionFailed', { error: posthogCheck.error });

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

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.menu.telemetry')}
      subtitle={t('settings.developer.menu.telemetryHint')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.telemetry.testSignals')}>
        <Zeile
          label={t('settings.developer.telemetry.posthogConnection')}
          wert={posthogCheckLabel}
          tone={
            posthogCheck?.state === 'reachable'
              ? 'accent'
              : posthogCheck?.state === 'clientError' || posthogCheck?.state === 'unreachable'
                ? 'danger'
                : posthogCheck
                  ? 'warning'
                  : undefined
          }
        />
        <Zeile
          label={t('settings.developer.telemetry.loadedFlags')}
          wert={
            posthogFlags
              ? String(Object.keys(posthogFlags).length)
              : t('settings.developer.telemetry.noFlags')
          }
        />
        <View style={devStyles.actionStack}>
          <Button
            title={t('settings.developer.telemetry.sendSentryTestError')}
            variant="secondary"
            onPress={() => {
              reportError(new Error('First error'), {
                operation: 'dev_tools.error_test',
                error_code: 'dev_tools_test_error',
              });
              Alert.alert(
                t('settings.developer.telemetry.telemetryTitle'),
                t('settings.developer.telemetry.sentryTestSent'),
              );
            }}
          />
          <Button
            title={t('settings.developer.telemetry.sendTestNotification')}
            variant="secondary"
            onPress={() =>
              void mitBusy('notify', async () => {
                const result = await sendTestNotification();
                Alert.alert(
                  result.success
                    ? t('settings.developer.syncDebug.success')
                    : t('settings.developer.syncDebug.notice'),
                  result.message,
                );
              })
            }
            loading={busy === 'notify'}
          />
          <Button
            title={t('settings.developer.telemetry.sendObserveTestEvent')}
            variant="secondary"
            onPress={() => {
              Observe.logEvent('dev_tools.test_event', {
                attributes: { source: 'dev-tools-screen', platform: Platform.OS },
              });
              Alert.alert(
                t('settings.developer.telemetry.observeTitle'),
                t('settings.developer.telemetry.observeTestSent'),
              );
            }}
          />
          <Button
            title={t('settings.developer.telemetry.checkPosthogConnection')}
            variant="secondary"
            onPress={() =>
              void mitBusy('posthog-reload', async () => {
                if (!posthogConfigured) {
                  const check: PosthogCheck = posthogInitializationError
                    ? { state: 'clientError', error: posthogInitializationError }
                    : { state: 'notConfigured' };
                  setPosthogCheck(check);
                  Alert.alert(
                    t(
                      posthogInitializationError
                        ? 'settings.developer.telemetry.clientErrorTitle'
                        : 'settings.developer.telemetry.notActiveTitle',
                    ),
                    posthogInitializationError
                      ? t('settings.developer.telemetry.clientCouldNotStart', {
                          error: posthogInitializationError,
                        })
                      : t('settings.developer.telemetry.apiKeyMissingHelp'),
                  );
                  return;
                }

                try {
                  const flags = await reloadPostHogFeatureFlags();
                  const client = getPostHogClient();
                  const flagCount = Object.keys(flags ?? {}).length;
                  const distinctId =
                    client?.getDistinctId() ?? t('settings.developer.telemetry.unknownUser');
                  setPosthogCheck({ state: 'reachable', flagCount });
                  Alert.alert(
                    t('settings.developer.telemetry.posthogWorks'),
                    t('settings.developer.telemetry.posthogDetails', {
                      host: env.posthogHost,
                      user: distinctId,
                      feature: String(
                        flags?.['test-feature'] ??
                          t('settings.developer.telemetry.featureNotCreated'),
                      ),
                      count: flagCount,
                    }),
                  );
                } catch (error) {
                  const detail = error instanceof Error ? error.message : String(error);
                  setPosthogCheck({ state: 'unreachable', error: detail });
                  Alert.alert(
                    t('settings.developer.telemetry.unreachableTitle'),
                    t('settings.developer.telemetry.connectionFailedHelp', {
                      error: detail,
                      host: env.posthogHost,
                    }),
                  );
                }
              })
            }
            loading={busy === 'posthog-reload'}
          />
          <Button
            title={t('settings.developer.telemetry.sendTelemetryTestEvent')}
            variant="secondary"
            onPress={() => {
              if (!isAptabaseConfigured() && !isPostHogConfigured()) {
                const initializationError = getAptabaseInitializationError();
                Alert.alert(
                  t('settings.developer.telemetry.analyticsNotActiveTitle'),
                  initializationError
                    ? `${t('settings.developer.environment.initFailed')}: ${initializationError}`
                    : t('settings.developer.telemetry.analyticsKeysMissing'),
                );
                return;
              }
              trackAnalyticsEvent('dev_tools.telemetry_test.completed', {
                platform: Platform.OS,
                source: 'dev-tools-screen',
                timestamp: Date.now(),
              });
              Alert.alert(
                t('settings.developer.telemetry.telemetryTitle'),
                t('settings.developer.telemetry.telemetryTestSent'),
              );
            }}
          />
        </View>
      </ContentCard>
    </Screen>
  );
}
