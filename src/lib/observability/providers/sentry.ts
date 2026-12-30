import type { Breadcrumb, ErrorEvent, TraceContext, TransactionEvent } from '@sentry/core';
import * as Sentry from '@sentry/react-native';
import { env } from '@/lib/config/env';
import { debugError, debugWarn } from '@/lib/observability/debug-log';
import { getSafeErrorCode } from '@/lib/telemetry/posthog-sanitizer';
import type { TelemetryProperties } from '@/lib/telemetry/schema';

let configured = false;

export const SENTRY_REPLAY_DISABLE = true;

const SENTRY_REPLAY_SAMPLE_RATES = {
  replaysOnErrorSampleRate: 0.1,
  replaysSessionSampleRate: 0.01,
} as const;

type SentryNativePrivacyOptions = {
  enableCaptureFailedRequests: boolean;
  enableNetworkBreadcrumbs: boolean;
  enableNetworkTracking: boolean;
};

// Diese nativen Optionen bleiben trotz fehlender RN-Typdeklaration im Bridge-Vertrag.
const SENTRY_NATIVE_PRIVACY_OPTIONS = {
  enableCaptureFailedRequests: false,
  enableNetworkBreadcrumbs: false,
  enableNetworkTracking: false,
} satisfies SentryNativePrivacyOptions;

export function getSentryReplayOptions(disabled: boolean) {
  return disabled ? {} : SENTRY_REPLAY_SAMPLE_RATES;
}

const SENTRY_SAFE_KEYS = new Set([
  'app_version',
  'build_number',
  'correlation_id',
  'depleted',
  'duration_ms',
  'error_code',
  'error_id',
  'operation',
  'outcome',
  'platform',
  'status',
  'timestamp',
]);
const SENTRY_SAFE_VALUES: Record<string, ReadonlySet<string>> = {
  outcome: new Set(['started', 'completed', 'failed', 'warning', 'stalled']),
  status: new Set(['allowed', 'blocked']),
  error_code: new Set([
    'unknown_error',
    'sync_failed',
    'sync_pull_failed',
    'sync_run_failed',
    'sync_push_permanent',
    'network_reconnect_failed',
    'auth_client_initialize_failed',
    'auth_session_bootstrap_failed',
    'auth_session_refresh_failed',
    'auth_session_restore_failed',
    'auth_session_transition_failed',
    'react_error_boundary',
  ]),
  operation: new Set([
    'sync.pull',
    'sync.push',
    'sync.run',
    'sync.background',
    'sync.bootstrap',
    'db.open',
    'network.reconnect',
    'app.start',
    'app.event_loop',
    'app.lifecycle',
    'operation.slow',
    'operation.hanging',
  ]),
};
const SAFE_TECHNICAL_STRING = /^[a-zA-Z0-9_.:-]{1,80}$/;

type SentryPrimitive = string | number | boolean | null;

function sanitizeRecord(record: Record<string, unknown>): Record<string, SentryPrimitive> {
  return Object.fromEntries(
    Object.entries(record).flatMap(([key, value]) => {
      if (!SENTRY_SAFE_KEYS.has(key.toLowerCase())) return [];
      const normalizedKey = key.toLowerCase();
      if (
        typeof value === 'string' &&
        SENTRY_SAFE_VALUES[normalizedKey] &&
        !SENTRY_SAFE_VALUES[normalizedKey].has(value)
      ) {
        return [];
      }
      if (
        (typeof value === 'string' && SAFE_TECHNICAL_STRING.test(value)) ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        return [[key, value]];
      }
      return [];
    }),
  );
}

function sanitizeSpanData(
  record: Record<string, unknown>,
): Record<string, Exclude<SentryPrimitive, null>> {
  return Object.fromEntries(
    Object.entries(sanitizeRecord(record)).filter(([, value]) => value !== null),
  ) as Record<string, Exclude<SentryPrimitive, null>>;
}

function sanitizeStacktrace(
  stacktrace: NonNullable<NonNullable<ErrorEvent['exception']>['values']>[number]['stacktrace'],
) {
  if (!stacktrace?.frames) return stacktrace;
  return {
    ...stacktrace,
    frames: stacktrace.frames.map((frame) => ({
      filename:
        frame.filename && !/[?#]|https?:\/\//i.test(frame.filename) ? frame.filename : undefined,
      function: frame.function,
      in_app: frame.in_app,
      lineno: frame.lineno,
      colno: frame.colno,
    })),
  };
}

export function sanitizeSentryProperties(properties: TelemetryProperties): TelemetryProperties {
  return sanitizeRecord(properties) as TelemetryProperties;
}

export function sanitizeSentryError(error: unknown): Error {
  const safeError = new Error(`telemetry_error:${getSafeErrorCode(error)}`);
  safeError.name = 'TelemetryError';
  return safeError;
}

function sanitizeBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  return {
    ...breadcrumb,
    message: undefined,
    data: breadcrumb.data ? sanitizeRecord(breadcrumb.data) : undefined,
  };
}

function sanitizeSentryEvent<T extends ErrorEvent | TransactionEvent>(event: T): T {
  const sanitized = { ...event };
  delete sanitized.user;
  delete sanitized.request;
  delete sanitized.contexts;
  delete sanitized.logentry;
  if (sanitized.type !== 'transaction') delete sanitized.transaction;
  sanitized.message = sanitized.message ? 'telemetry_event' : undefined;
  sanitized.extra = sanitized.extra ? sanitizeRecord(sanitized.extra) : undefined;
  sanitized.tags = sanitized.tags ? sanitizeRecord(sanitized.tags) : undefined;
  sanitized.breadcrumbs = sanitized.breadcrumbs?.map(sanitizeBreadcrumb);
  if (sanitized.exception?.values) {
    sanitized.exception = {
      ...sanitized.exception,
      values: sanitized.exception.values.map((value) => ({
        type: value.type,
        value: 'telemetry_error:unknown_error',
        stacktrace: sanitizeStacktrace(value.stacktrace),
      })),
    };
  }
  return sanitized as T;
}

function sanitizeTraceContext(event: TransactionEvent): TransactionEvent['contexts'] {
  const trace = event.contexts?.trace;
  if (!trace || typeof trace !== 'object') return undefined;

  if (
    typeof trace.trace_id !== 'string' ||
    !/^[0-9a-f]{32}$/i.test(trace.trace_id) ||
    typeof trace.span_id !== 'string' ||
    !/^[0-9a-f]{16}$/i.test(trace.span_id)
  ) {
    return undefined;
  }

  const sanitizedTrace: TraceContext = {
    trace_id: trace.trace_id,
    span_id: trace.span_id,
  };
  if (typeof trace.parent_span_id === 'string' && /^[0-9a-f]{16}$/i.test(trace.parent_span_id)) {
    sanitizedTrace.parent_span_id = trace.parent_span_id;
  }

  return { trace: sanitizedTrace };
}

export function beforeSendSentryEvent(event: ErrorEvent): ErrorEvent {
  return sanitizeSentryEvent(event);
}

export function beforeSendSentryTransaction(event: TransactionEvent): TransactionEvent {
  const traceContext = sanitizeTraceContext(event);
  const sanitized = sanitizeSentryEvent(event);
  if (traceContext) sanitized.contexts = traceContext;
  sanitized.transaction = sanitized.transaction ? 'transaction' : undefined;
  sanitized.spans = sanitized.spans?.map((span) => ({
    ...span,
    tags: undefined,
    description: span.description ? 'span' : undefined,
    ...(span.data ? { data: sanitizeSpanData(span.data) } : {}),
  }));
  return sanitized as TransactionEvent;
}

export const navigationIntegration = Sentry.reactNavigationIntegration();

export function initSentry(): void {
  if (configured) return;
  configured = true;

  const dsn = env.sentryDsn;
  if (!dsn) {
    if (__DEV__) {
      debugWarn(
        '[sentry] EXPO_PUBLIC_SENTRY_DSN fehlt — Fehler-Tracking ist deaktiviert. ' +
          'Siehe README "Umgebungsvariablen" fuer die Einrichtung.',
      );
    }
    return;
  }

  try {
    Sentry.init({
      dsn,
      // Debug-Logging nur bei expliziter Aktivierung.
      debug: env.sentryDebug,
      // Im Free-Tier begrenztes Tracing: 20% außerhalb von Dev-Builds.
      tracesSampleRate: __DEV__ ? 0 : 0.2,
      enableAutoSessionTracking: true,
      // Logs und Profiling nur für aktivierte Entwicklerdiagnose.
      enableLogs: env.devTools,
      // Profiling erfasst jeden bereits gesampelten Trace.
      profilesSampleRate: env.devTools ? 1.0 : 0,
      // Verhindert SDK-seitige PII- und IP-Anreicherung. Der Netzwerktransport sieht die Quell-IP.
      sendDefaultPii: false,
      ...SENTRY_NATIVE_PRIVACY_OPTIONS,
      beforeSend: beforeSendSentryEvent,
      beforeSendTransaction: beforeSendSentryTransaction,
      beforeBreadcrumb: sanitizeBreadcrumb,
      ...getSentryReplayOptions(SENTRY_REPLAY_DISABLE),
      integrations: [navigationIntegration],
    });
  } catch (err) {
    // Initialisierungsfehler dürfen den App-Start nicht abbrechen.
    debugError('[sentry] Init fehlgeschlagen — Fehler-Tracking bleibt aus:', err);
  }
}

export { Sentry };
