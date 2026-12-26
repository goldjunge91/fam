import PostHog, { PostHogPersistedProperty, PostHogProvider } from 'posthog-react-native';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { useAnalyticsSettingsStore } from '@/constants/analytics';
import { env } from '@/lib/config/env';
import { isAnalyticsProviderEnabled } from '@/lib/telemetry/policy';
import { debugError, debugLogEvent, debugWarn } from '../debug-log';

let client: PostHog | undefined;
let attempted = false;
let initializationError: string | undefined;

export type FeatureFlagValues = Record<string, boolean | string> | undefined;

const FEATURE_FLAG_RELOAD_TIMEOUT_MS = 15_000;

const FeatureFlagContext = createContext<FeatureFlagValues>(undefined);
let posthogOfflineErrorFilterInstalled = false;

// optOut() sperrt Ereignisse, aber weder Flag-Abfragen noch bereits geplante Versandversuche.
class ConsentAwarePostHog extends PostHog {
  override async fetch(...args: Parameters<PostHog['fetch']>): ReturnType<PostHog['fetch']> {
    if (!isAnalyticsProviderEnabled('posthog')) {
      // Lokale Ablehnung. Das SDK wiederholt Netzwerkfehler automatisch.
      return { status: 403, text: async () => '', json: async () => ({}) };
    }
    return super.fetch(...args);
  }
}

function isPostHogOfflineFlushError(args: readonly unknown[]): boolean {
  const [message, error] = args;
  return (
    message === 'Error while flushing PostHog' &&
    error instanceof Error &&
    error.name === 'PostHogFetchNetworkError' &&
    error.message === 'Network error while fetching PostHog'
  );
}

function installPostHogOfflineErrorFilter(): void {
  if (!__DEV__ || posthogOfflineErrorFilterInstalled) return;

  const nativeConsole = console as typeof console & {
    _errorOriginal?: (...args: unknown[]) => void;
  };
  const writeToOriginalConsole = nativeConsole._errorOriginal;
  if (!writeToOriginalConsole) return;

  const reportConsoleError = console.error;
  console.error = (...args) => {
    if (isPostHogOfflineFlushError(args)) {
      writeToOriginalConsole(...args);
      return;
    }

    reportConsoleError(...args);
  };
  posthogOfflineErrorFilterInstalled = true;
}

function FeatureFlagProvider({
  posthog,
  children,
}: {
  posthog: PostHog | undefined;
  children: ReactNode;
}) {
  const [flags, setFlags] = useState<FeatureFlagValues>(() => posthog?.getFeatureFlags());

  useEffect(() => {
    if (!posthog) {
      setFlags(undefined);
      return;
    }

    setFlags(posthog.getFeatureFlags());
    return posthog.onFeatureFlags(setFlags);
  }, [posthog]);

  return <FeatureFlagContext.Provider value={flags}>{children}</FeatureFlagContext.Provider>;
}

export function initPostHog(): void {
  if (attempted || !isAnalyticsProviderEnabled('posthog')) return;
  attempted = true;

  const apiKey = env.posthogApiKey;
  if (!apiKey) {
    if (__DEV__) {
      debugWarn(
        '[posthog] EXPO_PUBLIC_POSTHOG_API_KEY fehlt — Feature-Flags fallen auf ihren ' +
          'Default-Wert zurueck. Siehe README "Umgebungsvariablen" fuer die Einrichtung.',
      );
    }
    return;
  }

  installPostHogOfflineErrorFilter();

  try {
    const initializedClient = new ConsentAwarePostHog(apiKey, {
      host: env.posthogHost,
      defaultOptIn: false,
      // SDK-Wiederholungen behalten die alte Nutzlast auch über einen Widerruf hinweg.
      // Nach Netzfehlern kann der nächste Versand die aktuelle Warteschlange erneut lesen.
      fetchRetryCount: 0,
      featureFlagsRequestMaxRetries: 0,
      // Erfasst App-Lifecycle (Open, Background, Install/Update) mit IP & Gerätedaten
      captureAppLifecycleEvents: true,
      enableSessionReplay: false,
      errorTracking: {
        // Sentry remains the error-tracking owner. PostHog receives only the
        // explicitly sanitized telemetry events from `src/lib/telemetry`.
        autocapture: {
          uncaughtExceptions: false,
          unhandledRejections: false,
          nativeCrashes: false,
        },
      },
    });
    client = initializedClient;
    syncPostHogCapture(true);
    // Der Client lebt für die gesamte App-Sitzung. Auf Widerruf vor dem nächsten Render reagieren.
    let enabled = true;
    useAnalyticsSettingsStore.subscribe(() => {
      const next = isAnalyticsProviderEnabled('posthog');
      if (enabled === next) return;
      enabled = next;
      syncPostHogCapture(next);
    });
    debugLogEvent('posthog.initialized', { host: env.posthogHost });
  } catch (err) {
    initializationError = err instanceof Error ? err.message : String(err);
    debugError('[posthog] Client-Konstruktion fehlgeschlagen — Tracking bleibt aus:', err);
  }
}

/** Ob `initPostHog()` erfolgreich einen API-Key konfiguriert hat. */
export function isPostHogConfigured(): boolean {
  return client !== undefined;
}

/** Liefert den letzten Konstruktorfehler fuer die Diagnose im Dev-Bereich. */
export function getPostHogInitializationError(): string | undefined {
  return initializationError;
}

export function getPostHogClient(): PostHog | undefined {
  return isAnalyticsProviderEnabled('posthog') ? client : undefined;
}

export function getPostHogDistinctId(): string | undefined {
  return getPostHogClient()?.getDistinctId();
}

export async function reloadPostHogFeatureFlags(): Promise<FeatureFlagValues> {
  if (!isAnalyticsProviderEnabled('posthog')) {
    throw new Error('PostHog ist in den Analytics-Einstellungen deaktiviert.');
  }

  const activeClient = getPostHogClient();
  if (!activeClient) {
    throw new Error('PostHog ist nicht konfiguriert. API-Key fehlt im Build.');
  }

  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const flags = await Promise.race([
      activeClient.reloadFeatureFlagsAsync(),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
          reject(new Error('PostHog-Flag-Abruf hat nach 15 Sekunden nicht geantwortet.'));
        }, FEATURE_FLAG_RELOAD_TIMEOUT_MS);
      }),
    ]);

    if (flags === undefined) {
      throw new Error(
        'PostHog hat keine Flags geliefert. Pruefe Project API Key, Host und Netzwerk.',
      );
    }
    return flags;
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

function syncPostHogCapture(enabled: boolean): void {
  const activeClient = client;
  if (!activeClient) return;

  try {
    const operation = enabled ? activeClient.optIn() : activeClient.optOut();
    void Promise.resolve(operation).catch((error: unknown) => {
      debugWarn('[posthog] Einwilligungsstatus konnte nicht synchronisiert werden:', error);
    });
    if (!enabled) {
      // reset() behält die Versandwarteschlange des SDK.
      activeClient.setPersistedProperty(PostHogPersistedProperty.Queue, null);
      activeClient.reset();
    }
  } catch (error) {
    debugWarn('[posthog] Einwilligungsstatus konnte nicht synchronisiert werden:', error);
  }
}

export function disablePostHogCapture(): void {
  syncPostHogCapture(false);
}

export function PostHogAppProvider({ children }: { children: ReactNode }): ReactNode {
  const posthogEnabled = useAnalyticsSettingsStore(
    (state) =>
      state.posthogConsent === 'granted' &&
      state.overrides.enabled !== false &&
      state.overrides.providers?.posthog !== false,
  );
  const [providerClient, setProviderClient] = useState<PostHog | undefined>(() => client);

  useEffect(() => {
    if (posthogEnabled) initPostHog();
    setProviderClient(posthogEnabled ? getPostHogClient() : undefined);
  }, [posthogEnabled]);

  const activeClient = posthogEnabled && isPostHogConfigured() ? providerClient : undefined;
  if (!activeClient) {
    return <FeatureFlagProvider posthog={undefined}>{children}</FeatureFlagProvider>;
  }
  return (
    <PostHogProvider
      client={activeClient}
      autocapture={{ captureTouches: false, captureScreens: false }}>
      <FeatureFlagProvider posthog={activeClient}>{children}</FeatureFlagProvider>
    </PostHogProvider>
  );
}

export type FeatureFlagKey =
  | 'test-feature'
  | 'shopping-category-feedback-alpha'
  | 'shopping-stt'
  | 'workout-log'
  | 'low-carb-tracking'
  | 'module-recipes'
  | 'module-meal-planner'
  | 'module-calories'
  | 'tracking-method-fasting'
  | 'tracking-method-keto'
  | 'tracking-method-cgm'
  | 'tracking-method-volumetrics'
  | 'bug-bubble'
  | 'bugbubble'
  | 'dev-tools';

export function useFeatureFlagState(key: FeatureFlagKey | undefined): boolean | undefined {
  const flags = useContext(FeatureFlagContext);
  const value = key === undefined ? undefined : flags?.[key];
  return typeof value === 'boolean' ? value : undefined;
}

export function useFeatureFlag(key: FeatureFlagKey | undefined, defaultValue: boolean): boolean {
  return useFeatureFlagState(key) ?? defaultValue;
}

/**
 * Fragt alle aktiven Feature-Flags als Key-Value-Map ab.
 * Liest den vom SDK aktualisierten internen Flag-Store.
 */
export function useFeatureFlags() {
  return useContext(FeatureFlagContext);
}

export { PostHog };
