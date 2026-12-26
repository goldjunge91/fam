import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';

// Nur öffentliche App-Werte an den lokalen Entwicklungsclient geben.
const prod = parse(readFileSync('.env.prod'));
if (
  !prod.EXPO_PUBLIC_SUPABASE_KEY?.startsWith('sb_publishable_') ||
  prod.EXPO_PUBLIC_SUPABASE_URL !== 'https://ivvebtqasotqpikuydov.supabase.co'
)
  throw new Error('Unbekanntes Testziel');
const env = { ...process.env };
for (const name of Object.keys(env)) if (name.startsWith('EXPO_PUBLIC_')) delete env[name];
Object.assign(env, {
  EXPO_PUBLIC_SUPABASE_URL: prod.EXPO_PUBLIC_SUPABASE_URL,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: prod.EXPO_PUBLIC_SUPABASE_KEY,
  EXPO_PUBLIC_REVENUECAT_IOS_API_KEY: prod.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
  EXPO_PUBLIC_FORCE_ONBOARDING: '0',
  EXPO_PUBLIC_USE_RN_FETCH: prod.EXPO_PUBLIC_USE_RN_FETCH,
  EXPO_NO_DOTENV: '1',
  EXPO_NO_TELEMETRY: '1',
  EXPO_OFFLINE: '1',
  EXPO_NO_METRO_LAZY: '1',
  CI: '1',
  FAM_HARNESS_UI: '0',
  WITH_ROZENITE: '0',
});
const metro = spawn(
  process.execPath,
  ['node_modules/expo/bin/cli', 'start', '--dev-client', '--localhost', '--port', '8188'],
  { env, stdio: 'inherit' },
);
metro.on('exit', (code) => process.exit(code ?? 1));
