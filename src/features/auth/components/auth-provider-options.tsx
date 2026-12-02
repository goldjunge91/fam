import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Txt } from '@/constants/ui';
import { AppleSignInButton } from '@/features/auth/components/apple-sign-in-button';
import { AuthProviderIconButton } from '@/features/auth/components/auth-provider-icon-button';
import { authErrorMessage } from '@/features/auth/domain/auth-error-message';
import { signInWithOAuthProvider } from '@/features/auth/oauth-provider-actions';

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.space.lg,
  },
  divider: {
    alignItems: 'center',
    marginVertical: theme.space.xs,
  },
  providers: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: theme.space.md,
  },
}));

interface AuthProviderOptionsProps {
  mode: 'sign_in' | 'sign_up';
  onAuthAttempt?: () => void;
  onAuthSuccess?: () => void;
}

export function AuthProviderOptions({
  mode,
  onAuthAttempt,
  onAuthSuccess,
}: AuthProviderOptionsProps) {
  const { t } = useTranslation();
  const [oauthError, setOAuthError] = useState<string | null>(null);

  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <Txt variant="body" tone="secondary">
          {t(mode === 'sign_in' ? 'auth.providers.signInDivider' : 'auth.providers.signUpDivider')}
        </Txt>
      </View>

      <View style={styles.providers}>
        <AppleSignInButton
          onAuthStart={onAuthAttempt}
          onAuthSuccess={onAuthSuccess}
          onError={(error) => setOAuthError(error)}
        />

        <AuthProviderIconButton
          accessibilityLabel={t('auth.providers.googleSignIn')}
          onPress={async () => {
            setOAuthError(null);
            onAuthAttempt?.();
            const { error } = await (onAuthSuccess
              ? signInWithOAuthProvider('google', { onSuccess: onAuthSuccess })
              : signInWithOAuthProvider('google'));
            if (error) setOAuthError(authErrorMessage(error, t));
          }}
          provider="google"
          testID="google-sign-in-button"
        />
      </View>

      {oauthError ? (
        <Txt variant="body" tone="danger">
          {oauthError}
        </Txt>
      ) : null}
    </View>
  );
}
