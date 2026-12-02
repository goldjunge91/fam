import { useDevSettingsStore } from '@/constants/dev-settings';
import { isAiProvider, isValidAiModelId } from '../model-catalog';

/**
 * Dev-Override fuer den AI-Gateway-Request. Der Override verlaesst das Geraet
 * nur, wenn die Modellauswahl im Dev-Menue explizit aktiv ist. Sonst sendet
 * der Client kein provider/model und die Gateway nutzt ihr
 * Server-Standardmodell aus den Supabase-Secrets (AI_GATEWAY_MODEL).
 * Release-Builds senden nie einen Override.
 */
export function getDevAiModelSelection(): {
  provider: 'openrouter' | 'groq';
  model: string;
} | null {
  if (!__DEV__) return null;
  const { aiModelOverrideEnabled, aiProvider, aiModel } = useDevSettingsStore.getState();
  if (!aiModelOverrideEnabled) return null;
  return isAiProvider(aiProvider) && isValidAiModelId(aiModel)
    ? { provider: aiProvider, model: aiModel }
    : null;
}
