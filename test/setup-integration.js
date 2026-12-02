const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

/**
 * Richtet die Integrationstests auf die Supabase-Instanz aus.
 *
 * Nutzt ausschließlich die lokale Instanz aus `supabase status`.
 */

function resolveSupabaseEnv() {
  // Root-`.env` kann ein Verzeichnis sein. Daher fragt die CLI im isolierten
  // Arbeitsordner nach der laufenden lokalen Instanz.
  try {
    const projectRoot = path.resolve(__dirname, '..');
    const cliWorkdir = path.join(projectRoot, 'build/tmp/supabase-integration-cli');
    const cliSupabaseDir = path.join(cliWorkdir, 'supabase');
    fs.mkdirSync(cliSupabaseDir, { recursive: true });
    fs.copyFileSync(
      path.join(projectRoot, 'supabase/config.toml'),
      path.join(cliSupabaseDir, 'config.toml'),
    );
    fs.cpSync(
      path.join(projectRoot, 'supabase/templates'),
      path.join(cliSupabaseDir, 'templates'),
      { recursive: true, force: true },
    );
    fs.writeFileSync(path.join(cliWorkdir, '.env'), '');

    const raw = execFileSync('supabase', ['status', '-o', 'env'], {
      cwd: cliWorkdir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const values = {};
    for (const line of raw.split('\n')) {
      const match = line.match(/^([A-Z_]+)="(.*)"$/);
      if (match) values[match[1]] = match[2];
    }
    if (!values.API_URL || !(values.PUBLISHABLE_KEY || values.ANON_KEY)) {
      throw new Error('Lokale Supabase-CLI lieferte keine API-URL oder Publishable Key.');
    }
    return {
      url: values.API_URL,
      publishableKey: values.PUBLISHABLE_KEY || values.ANON_KEY,
      serviceRoleKey: values.SECRET_KEY || values.SERVICE_ROLE_KEY || '',
    };
  } catch (error) {
    throw new Error(
      `Lokale Supabase-Instanz nicht verfügbar. Integrationstests laufen nie gegen Remote-Datenbanken. ${String(error)}`,
    );
  }
}

const config = resolveSupabaseEnv();

process.env.EXPO_PUBLIC_SUPABASE_URL = config.url;
process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = config.publishableKey;
process.env.SUPABASE_SECRET_KEY = config.serviceRoleKey;

jest.mock('@sentry/react-native', () => ({
  captureException: jest.fn(),
  captureMessage: jest.fn(),
  addBreadcrumb: jest.fn(),
  init: jest.fn(),
  wrap: (fn) => fn,
  reactNavigationIntegration: jest.fn(() => ({})),
}));

jest.mock('@lokal-dev/react-native-bugbubble', () => ({
  BugBubble: () => null,
  BugBubbleLogger: {
    logAnalytics: jest.fn(),
    logConsole: jest.fn(),
    logNetwork: jest.fn(),
    logWebSocket: jest.fn(),
  },
}));

// Die Integration-Suite ist ein reiner Node-/HTTP-Testlauf. Produktionscode
// darf Diagnostik aufrufen, aber deren Expo-/React-Native-Backends gehoeren
// nicht in diesen Prozess und wuerden ausserhalb von jest-expo ESM laden.
jest.mock('@/lib/telemetry', () => ({
  addDiagnosticStep: jest.fn(),
  measureOperation: jest.fn((_name, operation) => operation()),
  normalizeTelemetryProperties: jest.fn((properties) => properties),
  normalizeTelemetryValue: jest.fn((value) => (typeof value === 'boolean' ? Number(value) : value)),
  reportCapturedError: jest.fn(),
  reportError: jest.fn(),
  reportWarning: jest.fn(),
  setTelemetryUserId: jest.fn(),
  trackEvent: jest.fn(),
}));

jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
  getNetworkStateAsync: jest.fn(async () => ({
    isConnected: true,
    isInternetReachable: true,
  })),
}));
