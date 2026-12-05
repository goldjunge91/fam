import { useQueryClient } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { getAnalyticsSettings, useAnalyticsSettingsStore } from '@/constants/analytics';
import { Button, Txt } from '@/constants/ui';
import { initMobileAds, useAdsEnabled, useAdsOverrideStore } from '@/features/ads';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { devResetHouseholdPremium } from '@/features/premium/dev-reset-premium';
import {
  useForceAiOverrideStore,
  useForcePremiumOverrideStore,
} from '@/features/premium/force-premium-override';
import { usePremium } from '@/features/premium/premium-provider';
import { type AnalyticsToggle, analyticsToggles } from '@/features/settings/dev/analytics-controls';
import { FeatureFlagControls } from '@/features/settings/dev/feature-flag-controls';
import { LanguageOverrideControl } from '@/features/settings/dev/language-override-control';
import { TrackingMethodControls } from '@/features/settings/dev/tracking-method-controls';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { disposeAptabase, initAptabase } from '@/lib/analytics/aptabase';
import { env } from '@/lib/config/env';
import {
  getPostHogClient,
  initPostHog,
  useFeatureFlag,
} from '@/lib/observability/providers/posthog';
import { devStyles, Zeile } from './dev-screen-shared';

const ANALYTICS_LABEL_KEYS = {
  enabled: 'settings.developer.overrides.analytics.global',
  'providers.aptabase': 'settings.developer.overrides.analytics.aptabase',
  'providers.posthog': 'settings.developer.overrides.analytics.posthog',
  'channels.productEvents': 'settings.developer.overrides.analytics.productEvents',
  'channels.errorReports': 'settings.developer.overrides.analytics.errorReports',
  'channels.diagnostics': 'settings.developer.overrides.analytics.diagnostics',
  'features.onboarding': 'settings.developer.overrides.analytics.onboarding',
  'features.household': 'settings.developer.overrides.analytics.household',
  'features.inventory': 'settings.developer.overrides.analytics.inventory',
  'features.shoppingList': 'settings.developer.overrides.analytics.shoppingList',
  'features.recipes': 'settings.developer.overrides.analytics.recipes',
  'features.mealPlanner': 'settings.developer.overrides.analytics.mealPlanner',
  'features.productSearch': 'settings.developer.overrides.analytics.productSearch',
  'features.premium': 'settings.developer.overrides.analytics.premium',
  'features.sync': 'settings.developer.overrides.analytics.sync',
} as const;

export function DevOverridesScreen() {
  const { t } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const { activeHousehold } = useActiveHousehold();
  const { refresh: refreshPremium } = usePremium();
  const forcePremiumOverride = useForcePremiumOverrideStore((state) => state.override);
  const setForcePremiumOverride = useForcePremiumOverrideStore((state) => state.setOverride);
  const premiumOverrideEnabled = forcePremiumOverride ?? env.forcePremium;
  const forceAiOverride = useForceAiOverrideStore((state) => state.override);
  const setForceAiOverride = useForceAiOverrideStore((state) => state.setOverride);
  const aiOverrideEnabled = forceAiOverride ?? false;
  const adsEnabled = useAdsEnabled();
  const adsOverride = useAdsOverrideStore((state) => state.override);
  const setAdsOverride = useAdsOverrideStore((state) => state.setOverride);
  const testFeatureFlag = useFeatureFlag('test-feature', false);
  const analyticsOverrides = useAnalyticsSettingsStore((state) => state.overrides);
  const setAnalyticsOverride = useAnalyticsSettingsStore((state) => state.setOverride);
  const resetAnalyticsOverrides = useAnalyticsSettingsStore((state) => state.resetOverrides);
  const analyticsSettings = getAnalyticsSettings();
  const [busy, setBusy] = useState<string | null>(null);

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

  async function handleResetPremium() {
    if (!activeHousehold?.id) {
      Alert.alert(
        t('settings.developer.overrides.noHouseholdTitle'),
        t('settings.developer.overrides.noHouseholdMessage'),
      );
      return;
    }
    await mitBusy('reset-premium', async () => {
      await devResetHouseholdPremium({
        householdId: activeHousehold.id,
        userId: session?.user?.id,
        queryClient,
      });
      await refreshPremium();
      Alert.alert(
        t('settings.developer.overrides.success'),
        t('settings.developer.overrides.resetDone'),
      );
    });
  }

  function refreshAnalyticsProviders() {
    const settings = getAnalyticsSettings();
    if (settings.enabled && settings.providers.posthog) {
      initPostHog();
      void getPostHogClient()?.optIn();
    } else {
      void getPostHogClient()?.optOut();
    }

    if (settings.enabled && settings.providers.aptabase) initAptabase();
    else disposeAptabase();
  }

  function toggleAnalyticsSetting(toggle: AnalyticsToggle) {
    setAnalyticsOverride(toggle.path, !toggle.getValue(analyticsSettings));
    refreshAnalyticsProviders();
  }

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.overrides.title')}
      subtitle={t('settings.developer.overrides.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('common.appLanguage')}>
        <Txt variant="caption" tone="secondary">
          {t('settings.developer.overrides.languageDescription')}
        </Txt>
        <LanguageOverrideControl />
      </ContentCard>

      <ContentCard title={t('settings.developer.overrides.premiumAndAds')}>
        <Button
          title={t('settings.developer.overrides.resetHousehold')}
          variant="secondary"
          loading={busy === 'reset-premium'}
          accessibilityLabel={t('settings.developer.overrides.resetHouseholdAccessibility')}
          onPress={handleResetPremium}
        />
        <View style={devStyles.devRow}>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.overrides.forcePlusDescription')}
          </Txt>
        </View>
        <Button
          title={t('settings.developer.overrides.toggleTitle', {
            label: t('settings.developer.overrides.plus'),
            state: t(
              premiumOverrideEnabled ? 'settings.developer.flagOn' : 'settings.developer.flagOff',
            ),
          })}
          variant={premiumOverrideEnabled ? 'primary' : 'secondary'}
          accessibilityLabel={t(
            premiumOverrideEnabled
              ? 'settings.developer.overrides.disablePlus'
              : 'settings.developer.overrides.enablePlus',
          )}
          onPress={() => setForcePremiumOverride(!premiumOverrideEnabled)}
        />
        {forcePremiumOverride !== null ? (
          <Button
            title={t('settings.developer.overrides.resetWithBuildValue', {
              label: t('settings.developer.overrides.plus'),
              state: t(
                env.forcePremium
                  ? 'settings.developer.flagEnabled'
                  : 'settings.developer.flagDisabled',
              ),
            })}
            variant="secondary"
            onPress={() => setForcePremiumOverride(null)}
          />
        ) : null}
        <View style={devStyles.devRow}>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.overrides.forceAiDescription')}
          </Txt>
        </View>
        <Button
          title={t('settings.developer.overrides.toggleTitle', {
            label: t('settings.developer.environment.ai'),
            state: t(
              aiOverrideEnabled ? 'settings.developer.flagOn' : 'settings.developer.flagOff',
            ),
          })}
          variant={aiOverrideEnabled ? 'primary' : 'secondary'}
          accessibilityLabel={t(
            aiOverrideEnabled
              ? 'settings.developer.overrides.disableAi'
              : 'settings.developer.overrides.enableAi',
          )}
          onPress={() => setForceAiOverride(!aiOverrideEnabled)}
        />
        {forceAiOverride !== null ? (
          <Button
            title={t('settings.developer.overrides.resetAi')}
            variant="secondary"
            onPress={() => setForceAiOverride(null)}
          />
        ) : null}
        <View style={devStyles.devRow}>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.overrides.toggleAdsDescription')}
          </Txt>
        </View>
        <Button
          title={t('settings.developer.overrides.toggleTitle', {
            label: t('settings.developer.environment.ads'),
            state: t(adsEnabled ? 'settings.developer.flagOn' : 'settings.developer.flagOff'),
          })}
          variant={adsEnabled ? 'primary' : 'secondary'}
          accessibilityLabel={t(
            adsEnabled
              ? 'settings.developer.overrides.disableAds'
              : 'settings.developer.overrides.enableAds',
          )}
          onPress={() => {
            const nextEnabled = !adsEnabled;
            setAdsOverride(nextEnabled);
            if (nextEnabled) void initMobileAds();
          }}
        />
        {adsOverride !== null ? (
          <Button
            title={t('settings.developer.overrides.resetWithBuildValue', {
              label: t('settings.developer.environment.ads'),
              state: t(
                env.adsEnabled
                  ? 'settings.developer.flagEnabled'
                  : 'settings.developer.flagDisabled',
              ),
            })}
            variant="secondary"
            onPress={() => setAdsOverride(null)}
          />
        ) : null}
      </ContentCard>

      <ContentCard title={t('settings.developer.overrides.featureStatus')}>
        <Zeile
          label={t('settings.developer.overrides.testFeature')}
          wert={t(
            testFeatureFlag ? 'settings.developer.flagEnabled' : 'settings.developer.flagDisabled',
          )}
          tone={testFeatureFlag ? undefined : 'warning'}
        />
      </ContentCard>

      <FeatureFlagControls />

      <ContentCard title={t('settings.developer.overrides.analytics.title')}>
        <Zeile
          label={t('settings.developer.overrides.analytics.defaults')}
          wert={t('settings.developer.overrides.analytics.allOn')}
          tone="accent"
        />
        <Txt variant="caption" tone="secondary">
          {t('settings.developer.overrides.analytics.description')}
        </Txt>
        {analyticsToggles.map((toggle) => {
          const enabled = toggle.getValue(analyticsSettings);
          return (
            <Button
              key={toggle.path}
              title={t('settings.developer.overrides.toggleTitle', {
                label: t(ANALYTICS_LABEL_KEYS[toggle.path]),
                state: t(enabled ? 'settings.developer.flagOn' : 'settings.developer.flagOff'),
              })}
              variant={enabled ? 'primary' : 'secondary'}
              accessibilityLabel={t('settings.developer.overrides.toggleAccessibility', {
                label: t(ANALYTICS_LABEL_KEYS[toggle.path]),
                action: t(enabled ? 'settings.developer.turnOff' : 'settings.developer.turnOn'),
              })}
              onPress={() => toggleAnalyticsSetting(toggle)}
            />
          );
        })}
        {Object.keys(analyticsOverrides).length > 0 ? (
          <Button
            title={t('settings.developer.overrides.analytics.reset')}
            variant="secondary"
            onPress={() => {
              resetAnalyticsOverrides();
              refreshAnalyticsProviders();
            }}
          />
        ) : null}
      </ContentCard>

      <TrackingMethodControls />
    </Screen>
  );
}
