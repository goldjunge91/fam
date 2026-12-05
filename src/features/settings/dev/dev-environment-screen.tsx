import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { useAdsEnabled } from '@/features/ads';
import { useSession } from '@/features/auth/session-provider';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { usePremium } from '@/features/premium/premium-provider';
import {
  classifySupabaseTarget,
  formatTokenExpiry,
  maskSecret,
} from '@/features/settings/dev/dev-info';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { getAptabaseInitializationError, isAptabaseConfigured } from '@/lib/analytics/aptabase';
import { env } from '@/lib/config/env';
import {
  getPostHogInitializationError,
  isPostHogConfigured,
} from '@/lib/observability/providers/posthog';
import { Zeile } from './dev-screen-shared';

export function DevEnvironmentScreen() {
  const { t, i18n } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const { session } = useSession();
  const { activeHousehold } = useActiveHousehold();
  const { hasPlus, hasAI, isForced, isAiForced } = usePremium();
  const adsEnabled = useAdsEnabled();

  const supabaseTarget = classifySupabaseTarget(env.supabaseUrl);
  const tokenExpiry = formatTokenExpiry(session?.expires_at, Date.now(), i18n.language);
  const posthogError = getPostHogInitializationError();
  const aptabaseError = getAptabaseInitializationError();

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.environment.title')}
      subtitle={t('settings.developer.environment.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.environment.sectionTitle')}>
        <Zeile
          label={t('settings.developer.environment.supabase')}
          wert={t(`settings.developer.environment.target.${supabaseTarget.labelKey}`)}
          tone={supabaseTarget.tone}
        />
        <Zeile label={t('settings.developer.environment.url')} wert={env.supabaseUrl} />
        <Zeile
          label={t('settings.developer.environment.key')}
          wert={maskSecret(env.supabasePublishableKey)}
        />
        <Zeile
          label={t('settings.developer.environment.build')}
          wert={t(
            __DEV__
              ? 'settings.developer.environment.development'
              : 'settings.developer.environment.production',
          )}
        />
        <Zeile
          label={t('settings.developer.environment.appVersion')}
          wert={t('settings.developer.environment.versionDetails', {
            version: Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '—',
            build: Application.nativeBuildVersion ?? '—',
            platform: Platform.OS,
            platformVersion: Platform.Version ?? '—',
          })}
        />
        <Zeile
          label={t('settings.developer.environment.forceOnboarding')}
          wert={t(
            env.forceOnboarding
              ? 'settings.developer.environment.yes'
              : 'settings.developer.environment.no',
          )}
        />
        <Zeile
          label={t('settings.developer.environment.plus')}
          wert={
            hasPlus
              ? t(
                  isForced
                    ? 'settings.developer.environment.activeForced'
                    : 'settings.developer.environment.active',
                )
              : t('settings.developer.environment.inactive')
          }
          tone={isForced ? 'warning' : hasPlus ? 'accent' : undefined}
        />
        <Zeile
          label={t('settings.developer.environment.ai')}
          wert={
            hasAI
              ? t(
                  isAiForced
                    ? 'settings.developer.environment.activeForced'
                    : 'settings.developer.environment.active',
                )
              : t('settings.developer.environment.inactive')
          }
          tone={isAiForced ? 'warning' : hasAI ? 'accent' : undefined}
        />
        <Zeile
          label={t('settings.developer.environment.ads')}
          wert={t(
            adsEnabled ? 'settings.developer.flagEnabled' : 'settings.developer.flagDisabled',
          )}
          tone={adsEnabled ? undefined : 'warning'}
        />
        <Zeile
          label={t('settings.developer.environment.posthog')}
          wert={
            isPostHogConfigured()
              ? t('settings.developer.environment.configured')
              : posthogError
                ? t('settings.developer.environment.clientStartFailed')
                : t('settings.developer.environment.noApiKey')
          }
          tone={isPostHogConfigured() ? undefined : posthogError ? 'danger' : 'warning'}
        />
        <Zeile
          label={t('settings.developer.environment.aptabase')}
          wert={
            isAptabaseConfigured()
              ? t('settings.developer.environment.configured')
              : aptabaseError
                ? t('settings.developer.environment.initFailed')
                : t('settings.developer.environment.noAppKey')
          }
          tone={isAptabaseConfigured() ? undefined : aptabaseError ? 'danger' : 'warning'}
        />
      </ContentCard>

      <ContentCard title={t('settings.developer.environment.session')}>
        <Zeile label={t('settings.developer.environment.userId')} wert={session?.user.id ?? '—'} />
        <Zeile
          label={t('settings.developer.environment.email')}
          wert={session?.user.email ?? '—'}
        />
        <Zeile
          label={t('settings.developer.environment.tokenValid')}
          wert={t('settings.developer.environment.tokenExpiry', { value: tokenExpiry })}
          tone={
            session?.expires_at && session.expires_at * 1000 <= Date.now() ? 'danger' : undefined
          }
        />
        <Zeile
          label={t('settings.developer.environment.activeHousehold')}
          wert={activeHousehold?.name ?? '—'}
        />
        <Zeile
          label={t('settings.developer.environment.householdId')}
          wert={activeHousehold?.id ?? '—'}
        />
      </ContentCard>
    </Screen>
  );
}
