import 'react-native-url-polyfill/auto';

import { useDevSettingsStore } from '@/constants/dev-settings';
import { env } from '@/lib/config/env';
import { isAiProvider, isValidAiModelId } from '../model-catalog';

const LOCAL_SUPABASE_HOSTS = new Set([
  '127.0.0.1',
  '::1',
  '[::1]',
  'host.docker.internal',
  'kong',
  'localhost',
]);

/** Returns the selected model only for an opted-in local Supabase stack. */
export function getDevAiModelSelection(): {
  provider: 'openrouter' | 'groq';
  model: string;
} | null {
  if (!__DEV__) return null;
  let isLocalSupabase = false;
  try {
    isLocalSupabase = LOCAL_SUPABASE_HOSTS.has(new URL(env.supabaseUrl).hostname.toLowerCase());
  } catch {
    return null;
  }
  if (!isLocalSupabase) return null;

  const { aiProvider, aiModel, aiModelOverrideEnabled } = useDevSettingsStore.getState();
  return aiModelOverrideEnabled && isAiProvider(aiProvider) && isValidAiModelId(aiModel)
    ? { provider: aiProvider, model: aiModel }
    : null;
}
