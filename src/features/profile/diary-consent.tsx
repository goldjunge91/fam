import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { getSupabase } from '@/lib/backend/supabase/remote-client';

const key = (userId?: string) => ['diary-consent', userId] as const;
export async function fetchDiaryConsent(userId: string) {
  const { data, error } = await getSupabase()
    .from('diary_consents')
    .select('granted,version')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error('diary_consent_unavailable');
  return data?.version === 1 && data.granted;
}
export function useDiaryConsent() {
  const { session } = useSession();
  const id = session?.user.id;
  const query = useQuery({
    queryKey: key(id),
    enabled: Boolean(id),
    queryFn: () => fetchDiaryConsent(id as string),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    retry: 1,
  });
  // Ein anderes Gerät kann zwischenzeitlich widerrufen haben.
  const confirmed = query.isFetchedAfterMount && query.fetchStatus === 'idle' && query.isSuccess;
  return {
    data: confirmed ? query.data : undefined,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function DiaryChoice() {
  const query = useDiaryConsent();
  return <DiaryDecision query={query} />;
}

function DiaryDecision({ query }: { query: ReturnType<typeof useDiaryConsent> }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id;
  const client = useQueryClient();
  const decision = useMutation({
    mutationFn: async (granted: boolean) => {
      if (!userId) throw new Error('no_session');
      const { error } = await getSupabase()
        .from('diary_consents')
        .upsert({ user_id: userId, granted, version: 1 });
      if (error) throw new Error('diary_consent_failed');
    },
    onSuccess: async (_, granted) => {
      await client.cancelQueries({ queryKey: key(userId) });
      client.setQueryData(key(userId), granted);
    },
  });
  if (query.isError)
    return <Button title={t('profile.health.retry')} onPress={() => void query.refetch()} />;
  if (query.data === undefined) return <Txt variant="body">{t('common.loading')}</Txt>;
  return (
    <ContentCard title={t('profile.health.diary')}>
      <Txt variant="body">
        {t(query.data ? 'profile.health.diaryOn' : 'profile.health.diaryText')}
      </Txt>
      {decision.isError && <Txt variant="body">{t('profile.health.error')}</Txt>}
      <Button
        loading={decision.isPending}
        disabled={decision.isPending}
        variant={query.data ? 'danger' : 'secondary'}
        title={t(query.data ? 'profile.health.withdraw' : 'profile.health.grant')}
        onPress={() => {
          if (!query.data) {
            decision.mutate(true);
            return;
          }
          Alert.alert(t('profile.health.withdraw'), t('profile.health.diaryStop'), [
            { text: t('household.children.cancel'), style: 'cancel' },
            {
              text: t('profile.health.withdraw'),
              style: 'destructive',
              onPress: () => decision.mutate(false),
            },
          ]);
        }}
      />
    </ContentCard>
  );
}
export function DiaryGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const consent = useDiaryConsent();
  if (consent.data === true && !consent.isError) return <>{children}</>;
  return (
    <Screen title={t('profile.health.diary')}>
      <DiaryDecision query={consent} />
      <Button
        title={t('profile.health.skip')}
        variant="secondary"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />
    </Screen>
  );
}
