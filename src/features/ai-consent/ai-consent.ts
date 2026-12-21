import { Alert } from 'react-native';
import { i18n } from '@/i18n';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { queryClient } from '@/lib/data/query-client';

const CONSENT_VERSION = 1;

export const consentKey = (userId: string) => ['ai-consent', userId, CONSENT_VERSION] as const;

async function accountClient(userId: string) {
  const client = getSupabase();
  const { data, error } = await client.auth.getSession();
  if (error || !userId || data.session?.user.id !== userId) throw new Error('account_changed');
  return client;
}

export async function readAiConsent(userId: string) {
  const client = await accountClient(userId);
  const { data, error } = await client
    .from('ai_consents')
    .select('consent_version, revoked_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.consent_version === CONSENT_VERSION && data.revoked_at === null;
}

export async function writeAiConsent(userId: string, granted: boolean) {
  const client = await accountClient(userId);
  const { error } = await client.rpc('set_ai_consent', {
    p_version: CONSENT_VERSION,
    p_granted: granted,
  });
  if (error) throw error;
  const queryKey = consentKey(userId);
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, granted);
}

function askForConsent() {
  return new Promise<boolean>((resolve) => {
    Alert.alert(
      i18n.t('settings.groups.data.privacy.sections.aiProcessing.title'),
      i18n.t('settings.groups.data.privacy.sections.aiProcessing.body'),
      [
        {
          text: i18n.t('settings.groups.data.privacy.aiConsent.cancel'),
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: i18n.t('settings.groups.data.privacy.aiConsent.allow'),
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

async function confirmConsent(userId: string) {
  try {
    if (await readAiConsent(userId)) return true;
    if (!(await askForConsent())) return false;
    await writeAiConsent(userId, true);
    return true;
  } catch {
    Alert.alert(i18n.t('settings.groups.data.privacy.aiConsent.error'));
    return false;
  }
}

// Parallel actions share the same decision only while the prompt is active.
const pending = new Map<string, Promise<boolean>>();
export function ensureAiConsent(userId: string) {
  const existing = pending.get(userId);
  if (existing) return existing;
  const decision = confirmConsent(userId).finally(() => pending.delete(userId));
  pending.set(userId, decision);
  return decision;
}
