import { Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Platform, ScrollView, View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { getDeviceStorage } from '@/lib/storage/local-device-storage';
import {
  getLifecycleLog,
  type LifecycleLogEvent,
  type LifecycleLogLevel,
} from '@/lib/telemetry/lifecycle-log';
import { devStyles, Zeile } from './dev-screen-shared';

const SESSION_MARKER_STORAGE_KEY = '@fam/telemetry-session.v1';

type SessionMarker = {
  sessionId?: string;
  state?: 'open' | 'closed';
  startedAt?: number;
  lastEventAt?: number;
  lastAppState?: string | null;
  lastOperation?: string;
  lastRoute?: string;
};

function readSessionMarker(): SessionMarker | null {
  try {
    const raw = getDeviceStorage().getString(SESSION_MARKER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SessionMarker) : null;
  } catch {
    return null;
  }
}

function formatZeit(at: number, locale: string): string {
  const datum = new Date(at);
  return Number.isNaN(datum.getTime()) ? '—' : datum.toLocaleString(locale);
}

const LEVEL_TONE: Record<LifecycleLogLevel, 'primary' | 'warning' | 'danger'> = {
  debug: 'primary',
  info: 'primary',
  warn: 'warning',
  error: 'danger',
};

export function DevLifecycleScreen() {
  const { t, i18n } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const { session } = useSession();
  const events = getLifecycleLog();
  const marker = readSessionMarker();
  const newestFirst = [...events].reverse();

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.lifecycle.title')}
      subtitle={t('settings.developer.lifecycle.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.lifecycle.session')}>
        <Zeile
          label={t('settings.developer.lifecycle.state')}
          wert={
            marker?.state ? t(`settings.developer.lifecycle.sessionState.${marker.state}`) : '—'
          }
        />
        <Zeile
          label={t('settings.developer.lifecycle.sessionId')}
          wert={marker?.sessionId ?? '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.started')}
          wert={marker?.startedAt ? formatZeit(marker.startedAt, i18n.language) : '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.lastEvent')}
          wert={marker?.lastEventAt ? formatZeit(marker.lastEventAt, i18n.language) : '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.lastAppState')}
          wert={marker?.lastAppState ?? '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.lastOperation')}
          wert={marker?.lastOperation ?? '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.lastRoute')}
          wert={marker?.lastRoute ?? '—'}
        />
        <Zeile
          label={t('settings.developer.lifecycle.device')}
          wert={`${Platform.OS} ${Platform.Version}`}
        />
        <Zeile label={t('settings.developer.environment.userId')} wert={session?.user.id ?? '—'} />
      </ContentCard>

      <ContentCard title={t('settings.developer.lifecycle.events', { count: newestFirst.length })}>
        {newestFirst.length === 0 ? (
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.lifecycle.noEvents')}
          </Txt>
        ) : (
          <ScrollView style={devStyles.logScroll} nestedScrollEnabled>
            {newestFirst.map((event) => (
              <LifecycleRow
                key={`${event.at}-${event.name}`}
                event={event}
                locale={i18n.language}
              />
            ))}
          </ScrollView>
        )}
      </ContentCard>
    </Screen>
  );
}

function LifecycleRow({ event, locale }: { event: LifecycleLogEvent; locale: string }) {
  return (
    <View style={devStyles.logRow}>
      <Txt variant="caption" weight="700" tone={LEVEL_TONE[event.level]}>
        {event.name}
      </Txt>
      <Txt variant="caption" tone="secondary">
        {formatZeit(event.at, locale)}
      </Txt>
      {event.detail ? (
        <Txt variant="caption" tone="secondary">
          {event.detail}
        </Txt>
      ) : null}
    </View>
  );
}
