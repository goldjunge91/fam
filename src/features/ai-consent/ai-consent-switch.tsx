import { useMutation, useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Switch, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { getLegalUrls, openExternalUrl } from '@/lib/config/legal-urls';
import { consentKey, readAiConsent, writeAiConsent } from './ai-consent';

const styles = StyleSheet.create((theme) => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.space.sm },
  title: { flex: 1 },
  content: { gap: theme.space.sm },
}));

export function AiConsentSwitch({ onboarding = false }: { onboarding?: boolean }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const userId = session?.user.id ?? '';
  const isFocused = useIsFocused();
  const consent = useQuery({
    queryKey: consentKey(userId),
    queryFn: () => readAiConsent(userId),
    enabled: !!userId && isFocused,
    networkMode: 'always',
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    // Ein zweites Gerät kann die Freigabe ändern, während die Ansicht offen bleibt.
    refetchInterval: ({ state }) => (state.status === 'error' ? false : 5_000),
  });
  const update = useMutation({
    mutationFn: (allowed: boolean) => writeAiConsent(userId, allowed),
    networkMode: 'always',
    retry: false,
  });
  const title = t('settings.groups.data.privacy.sections.aiProcessing.title');
  const summary = t('settings.groups.data.privacy.sections.aiProcessing.summary');
  const busy = consent.isPending || update.isPending;
  const disabled = !userId || busy || consent.isError;
  const checked = consent.isSuccess && consent.data;
  return (
    <View style={styles.content}>
      <View style={styles.row}>
        <Txt
          variant="body"
          weight="700"
          tone="primary"
          style={styles.title}
          accessibilityRole="header"
          accessibilityLabel={title}>
          🤖 {title}
        </Txt>
        <Switch
          accessibilityLabel={title}
          accessibilityHint={summary}
          value={checked}
          disabled={disabled}
          accessibilityState={{ disabled, busy, checked }}
          onValueChange={(value) => {
            if (!disabled) update.mutate(value);
          }}
        />
      </View>
      <Txt variant={onboarding ? 'label' : 'body'} tone="secondary">
        {summary}
      </Txt>
      {(consent.isError || update.isError) && (
        <Txt variant="label" tone="danger" accessibilityRole="alert">
          {t('settings.groups.data.privacy.aiConsent.error')}
        </Txt>
      )}
      {consent.isError && (
        <Button
          size="sm"
          variant="secondary"
          title={t('settings.groups.data.privacy.aiConsent.retry')}
          onPress={() => void consent.refetch()}
        />
      )}
      <Button
        size="sm"
        variant="link"
        icon="external-link"
        title={t('settings.groups.data.privacy.sections.aiProcessing.privacyLink')}
        onPress={() =>
          void openExternalUrl(`${getLegalUrls().privacyUrl}#ki`, t('common.errors.linkOpenFailed'))
        }
      />
    </View>
  );
}
