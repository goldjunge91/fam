import { env, isFlagEnabled, MissingEnvError, requireEnv } from '@/lib/config/env';

describe('requireEnv', () => {
  it('gibt einen gesetzten Wert zurueck', () => {
    expect(requireEnv('EXPO_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321')).toBe(
      'http://127.0.0.1:54321',
    );
  });

  it('entfernt umgebende Leerzeichen', () => {
    expect(requireEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '  sb_publishable_abc  ')).toBe(
      'sb_publishable_abc',
    );
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['leerer String', ''],
    ['nur Leerzeichen', '   '],
  ])('wirft bei %s', (_beschreibung, wert) => {
    expect(() => requireEnv('EXPO_PUBLIC_SUPABASE_URL', wert)).toThrow(MissingEnvError);
  });

  it('nennt die fehlende Variable beim Namen', () => {
    expect(() => requireEnv('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', undefined)).toThrow(
      /EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
  });

  it('verweist auf supabase status und das README', () => {
    try {
      requireEnv('EXPO_PUBLIC_SUPABASE_URL', undefined);
      throw new Error('haette werfen muessen');
    } catch (error) {
      expect(error).toBeInstanceOf(MissingEnvError);
      expect((error as MissingEnvError).message).toContain('supabase status');
      expect((error as MissingEnvError).variableName).toBe('EXPO_PUBLIC_SUPABASE_URL');
    }
  });
});

describe('env.forceOnboarding', () => {
  const originalEnv = process.env.EXPO_PUBLIC_FORCE_ONBOARDING;

  afterEach(() => {
    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = originalEnv;
  });

  it('gibt true zurueck wenn EXPO_PUBLIC_FORCE_ONBOARDING auf true oder 1 gesetzt ist', () => {
    const { env } = require('@/lib/config/env');
    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = 'true';
    expect(env.forceOnboarding).toBe(true);

    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = '1';
    expect(env.forceOnboarding).toBe(true);
  });

  it('gibt false zurueck wenn EXPO_PUBLIC_FORCE_ONBOARDING nicht true oder 1 ist', () => {
    const { env } = require('@/lib/config/env');
    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = 'false';
    expect(env.forceOnboarding).toBe(false);

    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = undefined;
    expect(env.forceOnboarding).toBe(false);
  });
});

describe('isFlagEnabled', () => {
  it.each([['true'], ['1'], ['TRUE'], ['  true  ']])('erkennt %s als eingeschaltet', (wert) => {
    expect(isFlagEnabled(wert)).toBe(true);
  });

  it.each([['false'], ['0'], ['ja'], [''], [undefined], [null]])(
    'behandelt %s als ausgeschaltet',
    (wert) => {
      expect(isFlagEnabled(wert as string | undefined | null)).toBe(false);
    },
  );
});

describe('env.devTools', () => {
  const original = process.env.EXPO_PUBLIC_DEV_TOOLS;

  afterEach(() => {
    process.env.EXPO_PUBLIC_DEV_TOOLS = original;
  });

  it('ist ohne gesetzte Variable aus', () => {
    process.env.EXPO_PUBLIC_DEV_TOOLS = undefined;
    expect(env.devTools).toBe(false);
  });

  it('laesst sich unabhaengig vom Onboarding-Schalter einschalten', () => {
    process.env.EXPO_PUBLIC_DEV_TOOLS = 'true';
    process.env.EXPO_PUBLIC_FORCE_ONBOARDING = 'false';
    expect(env.devTools).toBe(true);
    expect(env.forceOnboarding).toBe(false);
  });
});

describe('env.offFactsOffline', () => {
  const original = process.env.EXPO_PUBLIC_OFF_OFFLINE;

  afterEach(() => {
    process.env.EXPO_PUBLIC_OFF_OFFLINE = original;
  });

  it('ist ohne gesetzte Variable aus', () => {
    process.env.EXPO_PUBLIC_OFF_OFFLINE = undefined;
    expect(env.offFactsOffline).toBe(false);
  });

  it('ist bei true eingeschaltet', () => {
    process.env.EXPO_PUBLIC_OFF_OFFLINE = 'true';
    expect(env.offFactsOffline).toBe(true);
  });
});

describe('env.adsEnabled', () => {
  const original = process.env.EXPO_PUBLIC_ADS_ENABLED;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_ADS_ENABLED;
    } else {
      process.env.EXPO_PUBLIC_ADS_ENABLED = original;
    }
  });

  it('bleibt ohne ausdrückliche Aktivierung ausgeschaltet', () => {
    delete process.env.EXPO_PUBLIC_ADS_ENABLED;
    expect(env.adsEnabled).toBe(false);
    process.env.EXPO_PUBLIC_ADS_ENABLED = ' ';
    expect(env.adsEnabled).toBe(false);
  });

  it('laesst sich mit false oder 0 deaktivieren', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'false';
    expect(env.adsEnabled).toBe(false);

    process.env.EXPO_PUBLIC_ADS_ENABLED = '0';
    expect(env.adsEnabled).toBe(false);
  });

  it('akzeptiert true oder 1 als aktiviert', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = 'true';
    expect(env.adsEnabled).toBe(true);

    process.env.EXPO_PUBLIC_ADS_ENABLED = '1';
    expect(env.adsEnabled).toBe(true);
  });
});

describe('env.sentryDebug', () => {
  const original = process.env.EXPO_PUBLIC_SENTRY_DEBUG;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_SENTRY_DEBUG;
    } else {
      process.env.EXPO_PUBLIC_SENTRY_DEBUG = original;
    }
  });

  it('ist ohne gesetzte Variable standardmaessig aus (false)', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DEBUG;
    expect(env.sentryDebug).toBe(false);
  });

  it('wird bei true oder 1 eingeschaltet', () => {
    process.env.EXPO_PUBLIC_SENTRY_DEBUG = 'true';
    expect(env.sentryDebug).toBe(true);

    process.env.EXPO_PUBLIC_SENTRY_DEBUG = '1';
    expect(env.sentryDebug).toBe(true);
  });
});

describe('env.posthogApiKey', () => {
  const original = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
    } else {
      process.env.EXPO_PUBLIC_POSTHOG_API_KEY = original;
    }
  });

  it('gibt undefined zurueck wenn nicht gesetzt oder leer', () => {
    delete process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
    expect(env.posthogApiKey).toBeUndefined();

    process.env.EXPO_PUBLIC_POSTHOG_API_KEY = '   ';
    expect(env.posthogApiKey).toBeUndefined();
  });

  it('gibt getrimmten Key zurueck wenn gesetzt', () => {
    process.env.EXPO_PUBLIC_POSTHOG_API_KEY = '  phc_examplekey123  ';
    expect(env.posthogApiKey).toBe('phc_examplekey123');
  });
});

describe('env.posthogHost', () => {
  const original = process.env.EXPO_PUBLIC_POSTHOG_HOST;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_POSTHOG_HOST;
    } else {
      process.env.EXPO_PUBLIC_POSTHOG_HOST = original;
    }
  });

  it('faellt ohne gesetzte Variable auf den konfigurierten EU-PostHog-Host zurueck', () => {
    delete process.env.EXPO_PUBLIC_POSTHOG_HOST;
    expect(env.posthogHost).toBe('https://eu.i.posthog.com');
  });

  it('gibt getrimmten Host zurueck wenn gesetzt', () => {
    process.env.EXPO_PUBLIC_POSTHOG_HOST = '  https://eu.i.posthog.com  ';
    expect(env.posthogHost).toBe('https://eu.i.posthog.com');
  });
});

describe('env.sentryDsn', () => {
  const original = process.env.EXPO_PUBLIC_SENTRY_DSN;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    } else {
      process.env.EXPO_PUBLIC_SENTRY_DSN = original;
    }
  });

  it('gibt undefined zurueck wenn nicht gesetzt oder leer', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    expect(env.sentryDsn).toBeUndefined();

    process.env.EXPO_PUBLIC_SENTRY_DSN = '   ';
    expect(env.sentryDsn).toBeUndefined();
  });

  it('gibt getrimmten DSN zurueck wenn gesetzt', () => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = '  https://examplePublicKey@o0.ingest.sentry.io/0  ';
    expect(env.sentryDsn).toBe('https://examplePublicKey@o0.ingest.sentry.io/0');
  });
});

describe('env.aptabaseAppKey', () => {
  const original = process.env.EXPO_PUBLIC_APTABASE_APP_KEY;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.EXPO_PUBLIC_APTABASE_APP_KEY;
    } else {
      process.env.EXPO_PUBLIC_APTABASE_APP_KEY = original;
    }
  });

  it('gibt undefined zurueck wenn nicht gesetzt oder leer', () => {
    delete process.env.EXPO_PUBLIC_APTABASE_APP_KEY;
    expect(env.aptabaseAppKey).toBeUndefined();

    process.env.EXPO_PUBLIC_APTABASE_APP_KEY = '   ';
    expect(env.aptabaseAppKey).toBeUndefined();
  });

  it('gibt getrimmten Key zurueck wenn gesetzt', () => {
    process.env.EXPO_PUBLIC_APTABASE_APP_KEY = '  A-EU-5721393654  ';
    expect(env.aptabaseAppKey).toBe('A-EU-5721393654');
  });
});

describe('remaining environment settings', () => {
  const adMobKeys = [
    'EXPO_PUBLIC_ADMOB_BANNER_ID_IOS',
    'EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID_IOS',
    'EXPO_PUBLIC_ADMOB_BANNER_ID_ANDROID',
    'EXPO_PUBLIC_ADMOB_INTERSTITIAL_ID_ANDROID',
  ] as const;
  const keys = [
    'EXPO_PUBLIC_SUPABASE_URL',
    'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
    'EXPO_PUBLIC_DEBUG_LOGS',
    'EXPO_PUBLIC_FORCE_PREMIUM',
    'EXPO_PUBLIC_REVENUECAT_IOS_API_KEY',
    'EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY',
    'EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY',
    ...adMobKeys,
    'EXPO_PUBLIC_ADS_ENABLED',
  ] as const;
  const originalValues = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  afterEach(() => {
    for (const key of keys) {
      const value = originalValues[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });

  it('reads and validates Supabase values through the public getters', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = ' https://example.supabase.co ';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = ' sb_publishable_test ';

    expect(env.supabaseUrl).toBe('https://example.supabase.co');
    expect(env.supabasePublishableKey).toBe('sb_publishable_test');

    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    expect(() => env.supabaseUrl).toThrow(MissingEnvError);
  });

  it('reads the debug and premium flags independently', () => {
    process.env.EXPO_PUBLIC_DEBUG_LOGS = '1';
    process.env.EXPO_PUBLIC_FORCE_PREMIUM = 'true';
    expect(env.debugLogsEnabled).toBe(true);
    expect(env.forcePremium).toBe(true);

    process.env.EXPO_PUBLIC_DEBUG_LOGS = 'false';
    process.env.EXPO_PUBLIC_FORCE_PREMIUM = '0';
    expect(env.debugLogsEnabled).toBe(false);
    expect(env.forcePremium).toBe(false);
  });

  it('trims RevenueCat keys and omits blank values', () => {
    process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY = ' ios_key ';
    process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY = ' android_key ';
    process.env.EXPO_PUBLIC_REVENUECAT_TEST_STORE_API_KEY = '  ';

    expect(env.revenueCatApiKeyIos).toBe('ios_key');
    expect(env.revenueCatApiKeyAndroid).toBe('android_key');
    expect(env.revenueCatTestStoreApiKey).toBeUndefined();
  });

  it('uses default AdMob IDs unless a platform value is configured', () => {
    for (const key of adMobKeys) delete process.env[key];
    expect(env.adMobBannerIdIos).toMatch(/^ca-app-pub-/);
    expect(env.adMobInterstitialIdIos).toMatch(/^ca-app-pub-/);
    expect(env.adMobBannerIdAndroid).toMatch(/^ca-app-pub-/);
    expect(env.adMobInterstitialIdAndroid).toMatch(/^ca-app-pub-/);

    process.env.EXPO_PUBLIC_ADMOB_BANNER_ID_IOS = ' custom-ios-banner ';
    expect(env.adMobBannerIdIos).toBe('custom-ios-banner');
  });

  it('keeps ads disabled when the explicit setting is blank', () => {
    process.env.EXPO_PUBLIC_ADS_ENABLED = '';
    expect(env.adsEnabled).toBe(false);
  });

  it('disables forcePremium, forceOnboarding and offFactsOffline when __DEV__ is false', () => {
    const devGlobal = globalThis as unknown as { __DEV__: boolean };
    const previousDev = devGlobal.__DEV__;
    devGlobal.__DEV__ = false;
    try {
      process.env.EXPO_PUBLIC_FORCE_PREMIUM = 'true';
      process.env.EXPO_PUBLIC_FORCE_ONBOARDING = 'true';
      process.env.EXPO_PUBLIC_OFF_OFFLINE = 'true';

      expect(env.forceOnboarding).toBe(false);
      expect(env.forcePremium).toBe(false);
      expect(env.offFactsOffline).toBe(false);
    } finally {
      devGlobal.__DEV__ = previousDev;
    }
  });
});
