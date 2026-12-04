import { useTranslation } from 'react-i18next';

import { AuthProviderIconButton } from '@/features/auth/components/auth-provider-icon-button';
import { authErrorMessage } from '@/features/auth/domain/auth-error-message';
import { signInWithApple } from '@/features/auth/oauth-provider-actions';

type AppleSignInButtonProps = {
  onError?: (errorMessage: string | null) => void;
  onAuthStart?: () => void;
  onAuthSuccess?: () => void;
};

export function AppleSignInButton({ onError, onAuthStart, onAuthSuccess }: AppleSignInButtonProps) {
  const { t } = useTranslation();

  return (
    <AuthProviderIconButton
      accessibilityLabel={t('auth.providers.appleSignIn')}
      onPress={async () => {
        onError?.(null);
        onAuthStart?.();
        const { data, error } = await signInWithApple();
        if (error) {
          onError?.(authErrorMessage(error, t));
          return;
        }
        const hasSession =
          data !== null &&
          typeof data === 'object' &&
          (('user' in data && Boolean(data.user)) || ('session' in data && Boolean(data.session)));
        if (hasSession) {
          onAuthSuccess?.();
        }
      }}
      provider="apple"
      testID="apple-sign-in-button"
    />
  );
}
