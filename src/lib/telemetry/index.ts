import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import {
  isAptabaseConfigured,
  trackAptabaseError,
  trackAptabaseEvent,
} from '@/lib/analytics/aptabase';
import { bugBubbleAnalytics, bugBubbleConsole } from '@/lib/analytics/bug-bubble';
import {
  markPerformance,
  measurePerformance,
  metricPerformance,
} from '@/lib/observability/performance';
import { getPostHogClient, isPostHogConfigured } from '@/lib/observability/providers/posthog';
import {
  Sentry,
  sanitizeSentryError,
  sanitizeSentryProperties,
} from '@/lib/observability/providers/sentry';
import { debugLogEvent, debugWarn } from '../observability/debug-log';
import {
  getTelemetryChannelForEvent,
  isAnalyticsProviderEnabled,
  shouldCaptureTelemetry,
  type TelemetryChannel,
} from './policy';
import { sanitizePostHogError, sanitizePostHogProperties } from './posthog-sanitizer';
import {
  HANGING_OPERATION_THRESHOLD_MS,
  SLOW_OPERATION_THRESHOLD_MS,
  TELEMETRY_EVENTS,
  type TelemetryEventName,
  type TelemetryProperties,
  type TelemetryValue,
} from './schema';
import { recordSessionOperation } from './session-diagnostics';

let activeUserId: string | undefined;
let correlationSequence = 0;

function createCorrelationId(now = Date.now()): string {
  correlationSequence = (correlationSequence + 1) % Number.MAX_SAFE_INTEGER;
  return `${now.toString(36)}-${correlationSequence.toString(36)}`;
}

function eventOperation(name: string): string {
  const segments = name.split('.');
  return segments.length >= 3 ? segments.slice(0, -1).join('.') : name;
}

function eventOutcome(name: string): string {
  const segments = name.split('.');
  return segments.length >= 3 ? (segments.at(-1) ?? 'occurred') : 'occurred';
}

function errorDetails(error: unknown): { error_code: string; error_message: string } {
  if (error instanceof Error) {
    const code = (error as Error & { code?: unknown }).code;
    return {
      error_code: typeof code === 'string' || typeof code === 'number' ? String(code) : error.name,
      error_message: error.message,
    };
  }

  if (typeof error === 'object' && error !== null) {
    const value = error as { code?: unknown; message?: unknown };
    return {
      error_code:
        typeof value.code === 'string' || typeof value.code === 'number'
          ? String(value.code)
          : 'unknown_error',
      error_message:
        typeof value.message === 'string' ? value.message : 'Unbekannter Fehler ohne Nachricht',
    };
  }

  return { error_code: 'unknown_error', error_message: String(error) };
}

function getTelemetryTargets(channel: TelemetryChannel, shouldCapture: boolean): string[] {
  const targets: string[] = [];
  if (channel === 'errorReports') targets.push('Sentry');
  if (!shouldCapture) return targets;
  if (isAnalyticsProviderEnabled('posthog') && isPostHogConfigured()) targets.push('PostHog');
  if (isAnalyticsProviderEnabled('aptabase') && isAptabaseConfigured()) targets.push('Aptabase');
  return targets;
}

function commonProperties(
  name: TelemetryEventName,
  properties: TelemetryProperties = {},
): TelemetryProperties {
  const now = Date.now();
  const base: TelemetryProperties = {
    correlation_id: properties.correlation_id ?? createCorrelationId(now),
    operation: properties.operation ?? eventOperation(name),
    outcome: properties.outcome ?? eventOutcome(name),
    timestamp: properties.timestamp ?? now,
    platform: Platform.OS,
  };

  const appVersion = Application.nativeApplicationVersion ?? Constants.expoConfig?.version;
  const buildNumber = Application.nativeBuildVersion;

  if (appVersion) base.app_version = appVersion;
  if (buildNumber) base.build_number = buildNumber;
  if (activeUserId) base.user_id = activeUserId;

  return { ...base, ...properties };
}

function captureEvent(
  name: TelemetryEventName,
  properties: TelemetryProperties,
  channel: TelemetryChannel = 'diagnostics',
): void {
  recordSessionOperation(String(properties.operation ?? name));
  bugBubbleAnalytics(name, properties);

  const shouldCapture = shouldCaptureTelemetry(channel, name);
  debugLogEvent(`telemetry.${channel}`, {
    event: name,
    status: shouldCapture ? 'allowed' : 'blocked',
    destinations: getTelemetryTargets(channel, shouldCapture),
  });
  if (!shouldCapture) return;

  try {
    if (isAnalyticsProviderEnabled('aptabase')) trackAptabaseEvent(name, properties);
  } catch (error) {
    debugWarn(`[telemetry] Aptabase-Event "${name}" fehlgeschlagen`, error);
  }

  try {
    if (isAnalyticsProviderEnabled('posthog') && isPostHogConfigured()) {
      const postHogClient = getPostHogClient();
      if (postHogClient) {
        const postHogProperties = sanitizePostHogProperties(properties);
        postHogClient.capture(name, postHogProperties);
        debugLogEvent('posthog.capture', { event: name, properties: postHogProperties });
      }
    }
  } catch (error) {
    debugWarn(`[telemetry] PostHog-Event "${name}" fehlgeschlagen`, error);
  }
}

export function setTelemetryUserId(userId: string | null | undefined): void {
  activeUserId = userId ?? undefined;
}

export function normalizeTelemetryValue(value: string | number | boolean): TelemetryValue {
  return typeof value === 'boolean' ? Number(value) : value;
}

export function normalizeTelemetryProperties(
  properties: Record<string, string | number | boolean>,
): TelemetryProperties {
  return Object.fromEntries(
    Object.entries(properties).map(([key, value]) => [key, normalizeTelemetryValue(value)]),
  );
}

export function trackEvent(
  name: TelemetryEventName,
  properties: TelemetryProperties = {},
  channel?: TelemetryChannel,
): void {
  captureEvent(
    name,
    commonProperties(name, properties),
    channel ?? getTelemetryChannelForEvent(name),
  );
}

function sendError(error: unknown, context: TelemetryProperties, captureInSentry: boolean): void {
  const details = errorDetails(error);
  const errorId = context.error_id ?? createCorrelationId();
  const properties = commonProperties(TELEMETRY_EVENTS.errorOccurred, {
    ...details,
    ...context,
    error_id: errorId,
    correlation_id: context.correlation_id ?? errorId,
    outcome: 'failed',
  });

  if (captureInSentry) {
    try {
      Sentry.captureException(sanitizeSentryError(error), {
        tags: {
          telemetry_event: TELEMETRY_EVENTS.errorOccurred,
          correlation_id: properties.correlation_id,
          error_code: properties.error_code,
          operation: properties.operation,
        },
        extra: sanitizeSentryProperties(properties),
      });
    } catch (reportingError) {
      debugWarn('[telemetry] Sentry-Fehlerbericht fehlgeschlagen', reportingError);
    }
  }

  try {
    if (isAnalyticsProviderEnabled('posthog') && shouldCaptureTelemetry('errorReports')) {
      const postHogClient = isPostHogConfigured() ? getPostHogClient() : undefined;
      if (postHogClient) {
        const postHogProperties = sanitizePostHogProperties(properties);
        postHogClient.captureException(sanitizePostHogError(error), postHogProperties);
        debugLogEvent('posthog.capture-exception', {
          event: TELEMETRY_EVENTS.errorOccurred,
          properties: postHogProperties,
        });
      }
    }
  } catch (reportingError) {
    debugWarn('[telemetry] PostHog-Fehlerbericht fehlgeschlagen', reportingError);
  }

  try {
    if (isAnalyticsProviderEnabled('aptabase') && shouldCaptureTelemetry('errorReports')) {
      trackAptabaseError(error);
    }
  } catch (reportingError) {
    debugWarn('[telemetry] Aptabase-Fehlerbericht fehlgeschlagen', reportingError);
  }

  captureEvent(TELEMETRY_EVENTS.errorOccurred, properties, 'errorReports');
}

export function reportError(error: unknown, context: TelemetryProperties = {}): void {
  sendError(error, context, true);
}

/** Spiegelt einen bereits von Sentry erfassten Fehler nur noch an PostHog und Aptabase. */
export function reportCapturedError(error: unknown, context: TelemetryProperties = {}): void {
  sendError(error, context, false);
}

export function reportWarning(message: string, context: TelemetryProperties = {}): void {
  const properties = commonProperties(TELEMETRY_EVENTS.warningOccurred, {
    ...context,
    error_message: message,
    outcome: 'warning',
  });

  try {
    Sentry.captureMessage('telemetry_warning', {
      level: 'warning',
      tags: {
        telemetry_event: TELEMETRY_EVENTS.warningOccurred,
        correlation_id: properties.correlation_id,
        operation: properties.operation,
      },
      extra: sanitizeSentryProperties(properties),
    });
  } catch (reportingError) {
    debugWarn('[telemetry] Sentry-Warnung fehlgeschlagen', reportingError);
  }

  captureEvent(TELEMETRY_EVENTS.warningOccurred, properties, 'errorReports');
}

export function addDiagnosticStep(
  name: TelemetryEventName,
  context: TelemetryProperties = {},
): void {
  const properties = commonProperties(name, context);

  try {
    Sentry.addBreadcrumb({
      category: 'diagnostic',
      message: name,
      level: 'info',
      data: sanitizeSentryProperties(properties),
    });
  } catch (reportingError) {
    debugWarn('[telemetry] Sentry-Breadcrumb fehlgeschlagen', reportingError);
  }

  try {
    if (isAnalyticsProviderEnabled('posthog') && shouldCaptureTelemetry('diagnostics')) {
      const postHogClient = isPostHogConfigured() ? getPostHogClient() : undefined;
      if (postHogClient) {
        const postHogProperties = sanitizePostHogProperties(properties);
        postHogClient.addExceptionStep(name, postHogProperties);
        debugLogEvent('posthog.add-exception-step', {
          step: name,
          properties: postHogProperties,
        });
      }
    }
  } catch (reportingError) {
    debugWarn('[telemetry] PostHog-Diagnoseschritt fehlgeschlagen', reportingError);
  }

  captureEvent(name, properties, 'diagnostics');
}

function reportOperationDuration(
  operation: string,
  durationMs: number,
  context: TelemetryProperties,
  alreadyReported: { hanging: boolean; slow: boolean },
): void {
  const properties = { ...context, operation, duration_ms: durationMs };
  if (durationMs >= HANGING_OPERATION_THRESHOLD_MS && !alreadyReported.hanging) {
    trackEvent(TELEMETRY_EVENTS.operationHanging, properties);
    bugBubbleConsole('error', `[hanging] ${operation}`, `${durationMs}ms`);
  }
  if (durationMs >= SLOW_OPERATION_THRESHOLD_MS && !alreadyReported.slow) {
    trackEvent(TELEMETRY_EVENTS.operationSlow, properties);
    bugBubbleConsole('warn', `[slow] ${operation}`, `${durationMs}ms`);
  }
}

export async function measureOperation<T>(
  name: string,
  operation: () => Promise<T> | T,
  context: TelemetryProperties = {},
): Promise<T> {
  const startedAt = Date.now();
  const performanceStartMark = `${name}.start`;
  const performanceEndMark = `${name}.end`;
  markPerformance(performanceStartMark, { operation: name });
  const correlationId = context.correlation_id ?? createCorrelationId(startedAt);
  const shared = { ...context, correlation_id: correlationId, operation: name };
  let completed = false;
  const durationReported = { hanging: false, slow: false };
  const slowTimer = setTimeout(() => {
    if (!completed) {
      durationReported.slow = true;
      trackEvent(TELEMETRY_EVENTS.operationSlow, {
        ...shared,
        duration_ms: SLOW_OPERATION_THRESHOLD_MS,
      });
      bugBubbleConsole(
        'warn',
        `[slow, still running] ${name}`,
        `>=${SLOW_OPERATION_THRESHOLD_MS}ms`,
      );
    }
  }, SLOW_OPERATION_THRESHOLD_MS);
  const hangingTimer = setTimeout(() => {
    if (!completed) {
      durationReported.hanging = true;
      trackEvent(TELEMETRY_EVENTS.operationHanging, {
        ...shared,
        duration_ms: HANGING_OPERATION_THRESHOLD_MS,
      });
      bugBubbleConsole(
        'error',
        `[hanging, still running] ${name}`,
        `>=${HANGING_OPERATION_THRESHOLD_MS}ms`,
      );
    }
  }, HANGING_OPERATION_THRESHOLD_MS);

  trackEvent(`${name}.started`, { ...shared, outcome: 'started' });
  try {
    const result = await operation();
    const durationMs = Date.now() - startedAt;
    markPerformance(performanceEndMark, { operation: name, outcome: 'completed' });
    measurePerformance(name, performanceStartMark, performanceEndMark, {
      operation: name,
      outcome: 'completed',
    });
    metricPerformance(`${name}.duration-ms`, durationMs, {
      operation: name,
      outcome: 'completed',
    });
    trackEvent(`${name}.completed`, {
      ...shared,
      outcome: 'completed',
      duration_ms: durationMs,
    });
    reportOperationDuration(name, durationMs, shared, durationReported);
    return result;
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    const details = errorDetails(error);
    markPerformance(performanceEndMark, { operation: name, outcome: 'failed' });
    measurePerformance(name, performanceStartMark, performanceEndMark, {
      operation: name,
      outcome: 'failed',
    });
    metricPerformance(`${name}.duration-ms`, durationMs, {
      operation: name,
      outcome: 'failed',
    });
    trackEvent(`${name}.failed`, {
      ...shared,
      ...details,
      outcome: 'failed',
      duration_ms: durationMs,
    });
    reportError(error, { ...shared, ...details, duration_ms: durationMs });
    reportOperationDuration(name, durationMs, shared, durationReported);
    throw error;
  } finally {
    completed = true;
    clearTimeout(slowTimer);
    clearTimeout(hangingTimer);
  }
}

export type { TelemetryEventName, TelemetryProperties, TelemetryValue } from './schema';
