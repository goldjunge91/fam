import { useNavigationContainerRef } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { beginBackgroundContext } from '@/lib/apple/shared-store-lifecycle';
import { startQueryEnvironmentSync } from '@/lib/data/query-client';
import { closeDatabaseForLifecycle } from '@/lib/db/local-client';
import { debugLog, debugWarn } from '@/lib/observability/debug-log';
import {
  markPerformance,
  measurePerformance,
  metricPerformance,
} from '@/lib/observability/performance';
import { navigationIntegration } from '@/lib/observability/providers/sentry';
import { resumeOffDumpOperations, suspendOffDumpOperations } from '@/lib/off-dump/off-dump';
import { registerBackgroundSync } from '@/lib/sync/remote-background-sync';
import { resumeForegroundSync, suspendForegroundSync } from '@/lib/sync/sync-runner';
import { addDiagnosticStep, reportError, trackEvent } from '@/lib/telemetry';
import { recordLifecycleEvent } from '@/lib/telemetry/lifecycle-log';
import { startSessionDiagnostics } from '@/lib/telemetry/session-diagnostics';

type LifecycleProperties = NonNullable<Parameters<typeof trackEvent>[1]>;

const LIFECYCLE_CLOSE_RETRY_DELAYS_MS = [20, 40, 80, 160] as const;

function createCloseRetryWait(
  delayMs: number,
  signal: AbortSignal | undefined,
  isSuperseded: () => boolean,
): { promise: Promise<void>; cancel: () => void } {
  if (signal?.aborted || isSuperseded()) {
    return { promise: Promise.resolve(), cancel: () => {} };
  }

  let settled = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let finish = () => {};

  const promise = new Promise<void>((resolve) => {
    finish = () => {
      if (settled) return;
      settled = true;
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      signal?.removeEventListener('abort', finish);
      resolve();
    };
    timer = setTimeout(finish, delayMs);
    signal?.addEventListener('abort', finish, { once: true });
  });

  return { promise, cancel: finish };
}

/** Kurze, nicht sensible Beschreibung fuer den Lifecycle-Log-Eintrag. */
function describeLifecycleProperties(properties: LifecycleProperties): string {
  const parts: string[] = [];
  if (typeof properties.last_operation === 'string') parts.push(`op=${properties.last_operation}`);
  if (typeof properties.last_route === 'string') parts.push(`route=${properties.last_route}`);
  if (typeof properties.duration_ms === 'number') parts.push(`${properties.duration_ms}ms`);
  if (typeof properties.seconds_since_last_event === 'number') {
    parts.push(`${properties.seconds_since_last_event}s`);
  }
  if (typeof properties.previous_app_state === 'string') {
    parts.push(`state=${properties.previous_app_state}`);
  }
  return parts.join(' ');
}

/** Verbindet einmalige App-Lifecycle-Dienste mit dem gemounteten Root-Layout. */
export function useAppLifecycle(): void {
  const navigationRef = useNavigationContainerRef();

  useEffect(() => {
    navigationIntegration.registerNavigationContainer(navigationRef);
  }, [navigationRef]);

  useEffect(() => startQueryEnvironmentSync(), []);

  useEffect(() => {
    let closeGeneration = 0;
    let cancelPendingRetry: (() => void) | null = null;
    let activeCloseContext: ReturnType<typeof beginBackgroundContext> = null;

    const clearPendingRetry = () => {
      const cancel = cancelPendingRetry;
      cancelPendingRetry = null;
      cancel?.();
    };

    const closeWithRetries = async (
      generation: number,
      closeContext: ReturnType<typeof beginBackgroundContext>,
    ): Promise<void> => {
      const isSuperseded = () => generation !== closeGeneration;
      let lastError: unknown;

      for (let attempt = 0; attempt <= LIFECYCLE_CLOSE_RETRY_DELAYS_MS.length; attempt += 1) {
        if (isSuperseded()) return;
        try {
          await closeDatabaseForLifecycle();
          return;
        } catch (error) {
          lastError = error;
          const retryDelayMs = LIFECYCLE_CLOSE_RETRY_DELAYS_MS[attempt];
          if (retryDelayMs === undefined || closeContext?.signal.aborted || isSuperseded()) {
            break;
          }
          const wait = createCloseRetryWait(retryDelayMs, closeContext?.signal, isSuperseded);
          cancelPendingRetry = wait.cancel;
          await wait.promise;
          if (cancelPendingRetry === wait.cancel) cancelPendingRetry = null;
        }
      }

      if (isSuperseded()) return;
      debugWarn('[AppLifecycle] Datenbank-Close fehlgeschlagen:', lastError);
      reportError(lastError, {
        operation: 'app.lifecycle.close_database',
        error_code: 'lifecycle_db_close_failed',
      });
    };

    const subscription = AppState.addEventListener('change', (state) => {
      closeGeneration += 1;
      const generation = closeGeneration;
      clearPendingRetry();
      const previousCloseContext = activeCloseContext;
      activeCloseContext = null;

      if (state === 'active') {
        previousCloseContext?.end();
        resumeOffDumpOperations();
        resumeForegroundSync();
        return;
      }

      // Reihenfolge ist absichtlich synchron: Erst dürfen keine neuen Writer
      // starten, dann werden Downloads abgebrochen, erst danach sperrt und
      // leert der Datenbank-Close die verbleibende Statement-Warteschlange.
      suspendForegroundSync();
      suspendOffDumpOperations();
      const closeContext = beginBackgroundContext('db.lifecycle.close');
      activeCloseContext = closeContext;
      previousCloseContext?.end();

      void closeWithRetries(generation, closeContext).finally(() => {
        if (activeCloseContext === closeContext) activeCloseContext = null;
        closeContext?.end();
      });
    });

    return () => {
      closeGeneration += 1;
      clearPendingRetry();
      const pendingCloseContext = activeCloseContext;
      activeCloseContext = null;
      pendingCloseContext?.end();
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    debugLog('[APPTRACE:ROOT-MOUNT]');
    markPerformance('app.root.mounted', { phase: 'react' });
    markPerformance('app.startup.ready', { phase: 'startup', first_render: true });
    measurePerformance(
      'app.startup.to-root',
      'app.runtime.initialization.start',
      'app.root.mounted',
      { phase: 'startup' },
    );
    measurePerformance('app.startup.total', 'app.start', 'app.startup.ready', {
      phase: 'startup',
      first_render: true,
    });
    metricPerformance('app.startup.completed', 1, {
      phase: 'startup',
      first_render: true,
    });
    addDiagnosticStep('app.started', { operation: 'app.start', outcome: 'started' });
    recordLifecycleEvent({ name: 'app.started', level: 'info' });
    let cancelled = false;
    let stop: (() => void) | undefined;

    void startSessionDiagnostics({
      onPreviousSessionDetected: (properties) => {
        const endedInBackground = properties.previous_app_state === 'background';
        const name = endedInBackground
          ? 'app.previous_session.ended'
          : 'app.previous_session.interrupted';
        trackEvent(name, {
          ...properties,
          outcome: endedInBackground ? 'ended_after_background' : 'interrupted',
        });
        recordLifecycleEvent({
          name,
          level: endedInBackground ? 'info' : 'warn',
          detail: [
            `classification=${endedInBackground ? 'background_termination' : 'unexpected_interruption'}`,
            describeLifecycleProperties(properties),
          ]
            .filter(Boolean)
            .join(' '),
        });
      },
      onEventLoopStalled: (properties) => {
        trackEvent('app.event_loop.stalled', properties);
        recordLifecycleEvent({
          name: 'app.event_loop.stalled',
          level: 'warn',
          detail: describeLifecycleProperties(properties),
        });
      },
      onBackgrounded: () => {
        addDiagnosticStep('app.backgrounded', {
          operation: 'app.lifecycle',
          outcome: 'backgrounded',
        });
        recordLifecycleEvent({ name: 'app.backgrounded', level: 'info' });
      },
      onForegrounded: () => {
        recordLifecycleEvent({ name: 'app.foregrounded', level: 'info' });
      },
    })
      .then((dispose) => {
        if (cancelled) dispose();
        else stop = dispose;
      })
      .catch((error) => {
        reportError(error, {
          operation: 'app.session_diagnostics',
          error_code: 'session_diagnostics_failed',
        });
      });

    return () => {
      debugLog('[APPTRACE:ROOT-UNMOUNT]');
      cancelled = true;
      stop?.();
    };
  }, []);

  useEffect(() => {
    registerBackgroundSync().catch((error) => {
      debugWarn('[BackgroundSync] Registrierung fehlgeschlagen:', error);
    });
  }, []);
}
