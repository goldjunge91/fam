const mockSentryInit = jest.fn();
const mockMobileReplayIntegration = jest.fn();

jest.mock('@sentry/react-native', () => ({
  __esModule: true,
  init: (...args: unknown[]) => mockSentryInit(...args),
  reactNavigationIntegration: () => ({ registerNavigationContainer: jest.fn() }),
  mobileReplayIntegration: () => mockMobileReplayIntegration(),
}));

describe('initSentry', () => {
  const originalDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  const originalDebugLogs = process.env.EXPO_PUBLIC_DEBUG_LOGS;

  afterEach(() => {
    if (originalDsn === undefined) {
      delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    } else {
      process.env.EXPO_PUBLIC_SENTRY_DSN = originalDsn;
    }
    if (originalDebugLogs === undefined) {
      delete process.env.EXPO_PUBLIC_DEBUG_LOGS;
    } else {
      process.env.EXPO_PUBLIC_DEBUG_LOGS = originalDebugLogs;
    }
    jest.resetModules();
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('bleibt ohne DSN ein No-op', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    process.env.EXPO_PUBLIC_DEBUG_LOGS = 'true';
    const consoleWarn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { initSentry } = require('@/lib/observability/providers/sentry');

    initSentry();

    expect(mockSentryInit).not.toHaveBeenCalled();
    expect(consoleWarn).toHaveBeenCalledWith(expect.stringContaining('SENTRY_DSN fehlt'));
  });

  it('initialisiert Sentry mit DSN', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://example@o1.ingest.sentry.io/1';
    const { initSentry } = require('@/lib/observability/providers/sentry');

    initSentry();

    const initOptions = mockSentryInit.mock.calls[0]?.[0];
    expect(initOptions).toEqual(
      expect.objectContaining({
        dsn: 'https://example@o1.ingest.sentry.io/1',
        integrations: [expect.any(Object)],
        sendDefaultPii: false,
        enableCaptureFailedRequests: false,
        enableNetworkBreadcrumbs: false,
        enableNetworkTracking: false,
      }),
    );
    expect(initOptions).not.toHaveProperty('replaysOnErrorSampleRate');
    expect(initOptions).not.toHaveProperty('replaysSessionSampleRate');
    expect(mockMobileReplayIntegration).not.toHaveBeenCalled();
  });

  it('verwendet bei aktiviertem Replay kleine Sample-Raten', () => {
    const { getSentryReplayOptions } = require('@/lib/observability/providers/sentry');

    expect(getSentryReplayOptions(false)).toEqual({
      replaysOnErrorSampleRate: 0.1,
      replaysSessionSampleRate: 0.01,
    });
  });

  it('stuerzt nicht ab, wenn init wirft, und wiederholt den Fehler nicht', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://example@o1.ingest.sentry.io/1';
    mockSentryInit.mockImplementation(() => {
      throw new Error('init fehlgeschlagen');
    });
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const { initSentry } = require('@/lib/observability/providers/sentry');

    expect(() => initSentry()).not.toThrow();

    // Zweiter Aufruf darf den Fehler nicht erneut werfen (configured-Flag).
    expect(() => initSentry()).not.toThrow();
    expect(mockSentryInit).toHaveBeenCalledTimes(1);

    consoleError.mockRestore();
  });
});

describe('Sentry data filters', () => {
  it('entfernt freie Werte aus Fehlern, Breadcrumbs und Transaktionen', () => {
    const {
      beforeSendSentryEvent,
      beforeSendSentryTransaction,
      sanitizeSentryError,
      sanitizeSentryProperties,
    } = require('@/lib/observability/providers/sentry');

    const event = beforeSendSentryEvent({
      message: 'Erdnussallergie Gewicht 84',
      user: { email: 'person@example.com' },
      request: { url: 'https://example.test/private' },
      contexts: { app: { private_note: 'Erdnussallergie' } },
      extra: { operation: 'Allergie', note: 'Gewicht 84' },
      breadcrumbs: [
        { category: 'diagnostic', message: 'Erdnussallergie', data: { note: 'Gewicht 84' } },
      ],
      logentry: { message: 'Erdnussallergie Gewicht 84' },
      exception: {
        values: [
          {
            type: 'Error',
            value: 'Erdnussallergie Gewicht 84',
            stacktrace: {
              frames: [
                {
                  filename: 'https://example.test/a?weight=84',
                  vars: { note: 'Gewicht 84' },
                  function: 'sync.pull',
                },
              ],
            },
          },
        ],
      },
    });
    const transaction = beforeSendSentryTransaction({
      type: 'transaction',
      transaction: 'Erdnussallergie Gewicht 84',
      contexts: {
        trace: {
          trace_id: '0123456789abcdef0123456789abcdef',
          span_id: '0123456789abcdef',
          parent_span_id: 'fedcba9876543210',
          op: 'navigation.route',
          data: { private_note: 'Erdnussallergie' },
        },
        device: { model: 'private-device' },
      },
      spans: [
        {
          description: 'https://example.test/private?weight=84',
          data: { note: 'Gewicht 84' },
          tags: { note: 'Erdnussallergie' },
        },
      ],
    });

    expect(sanitizeSentryError(new Error('Erdnussallergie Gewicht 84')).message).toBe(
      'telemetry_error:unknown_error',
    );
    expect(sanitizeSentryProperties({ operation: 'Allergie', note: 'Gewicht 84' })).toEqual({});
    expect(event.message).toBe('telemetry_event');
    expect(event).not.toHaveProperty('user');
    expect(event).not.toHaveProperty('request');
    expect(event).not.toHaveProperty('contexts');
    expect(event).not.toHaveProperty('logentry');
    expect(event.extra).toEqual({});
    expect(event.breadcrumbs?.[0]).toEqual({ category: 'diagnostic', data: {} });
    expect(event.exception?.values?.[0].value).toBe('telemetry_error:unknown_error');
    expect(event.exception?.values?.[0].stacktrace?.frames?.[0]).toEqual({ function: 'sync.pull' });
    expect(transaction.transaction).toBe('transaction');
    expect(transaction.contexts).toEqual({
      trace: {
        trace_id: '0123456789abcdef0123456789abcdef',
        span_id: '0123456789abcdef',
        parent_span_id: 'fedcba9876543210',
      },
    });
    expect(transaction.spans?.[0]).toMatchObject({
      description: 'span',
      data: {},
      tags: undefined,
    });
  });

  it('sendet mit echtem Core-Transport nur den bereinigten Envelope lokal', async () => {
    const { beforeSendSentryEvent } = require('@/lib/observability/providers/sentry');
    const { createEventEnvelope, createTransport, dsnFromString, serializeEnvelope } =
      jest.requireActual<typeof import('@sentry/core')>('@sentry/core');
    const rawEvent = {
      event_id: '0123456789abcdef0123456789abcdef',
      message: 'Erdnussallergie Gewicht 84',
      extra: { operation: 'Allergie' },
    };
    const unfiltered = serializeEnvelope(
      createEventEnvelope(rawEvent, dsnFromString('https://public@example.ingest.sentry.io/1')),
    );
    expect(unfiltered).toContain('Erdnussallergie');

    const filteredEvent = beforeSendSentryEvent(rawEvent);
    const filtered = serializeEnvelope(
      createEventEnvelope(
        filteredEvent,
        dsnFromString('https://public@example.ingest.sentry.io/1'),
      ),
    );
    expect(filtered).not.toContain('Erdnussallergie');

    const sent: string[] = [];
    const transport = createTransport(
      { bufferSize: 1, recordDroppedEvent: jest.fn() },
      async ({ body }) => {
        sent.push(Buffer.from(body).toString('utf8'));
        return { statusCode: 200 };
      },
    );
    await transport.send(
      createEventEnvelope(
        filteredEvent,
        dsnFromString('https://public@example.ingest.sentry.io/1'),
      ),
    );
    await transport.flush(1000);
    expect(sent).toHaveLength(1);
    expect(sent[0]).not.toContain('Erdnussallergie');
  });

  it('entfernt unvollständige Trace-ID-Paare, bewahrt aber vollständige IDs', () => {
    const { beforeSendSentryTransaction } = require('@/lib/observability/providers/sentry');
    const complete = beforeSendSentryTransaction({
      type: 'transaction',
      contexts: {
        trace: {
          trace_id: '0123456789abcdef0123456789abcdef',
          span_id: '0123456789abcdef',
        },
      },
    });
    const incomplete = beforeSendSentryTransaction({
      type: 'transaction',
      contexts: { trace: { trace_id: '0123456789abcdef0123456789abcdef' } },
    });

    expect(complete.contexts).toEqual({
      trace: {
        trace_id: '0123456789abcdef0123456789abcdef',
        span_id: '0123456789abcdef',
      },
    });
    expect(incomplete.contexts).toBeUndefined();
  });
});
