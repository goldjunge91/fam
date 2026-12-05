import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Screen } from '@/components/layout/screen';
import { Button, Card, Txt } from '@/constants/ui';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';

const AUTH_ROUTES = [
  {
    title: 'settings.developer.authPreview.signIn',
    description: 'settings.developer.authPreview.signInDescription',
    route: '/sign-in',
  },
  {
    title: 'settings.developer.authPreview.signUp',
    description: 'settings.developer.authPreview.signUpDescription',
    route: '/sign-up',
  },
  {
    title: 'settings.developer.authPreview.forgotPassword',
    description: 'settings.developer.authPreview.forgotPasswordDescription',
    route: '/forgot-password',
  },
  {
    title: 'settings.developer.authPreview.resetPassword',
    description: 'settings.developer.authPreview.resetPasswordDescription',
    route: '/reset-password',
  },
] as const;

const styles = StyleSheet.create((theme) => ({
  intro: {
    gap: theme.space.sm,
  },
  actions: {
    gap: theme.space.sm,
  },
}));

/** Developer entry point for exercising the real authentication routes. */
export function AuthPreviewScreen() {
  const hasAccess = useDevToolsAccess();
  const { t } = useTranslation();

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.authPreview.title')}
      subtitle={t('settings.developer.authPreview.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}>
      <Card>
        <View style={styles.intro}>
          <Txt variant="body" weight="700">
            {t('settings.developer.authPreview.heading')}
          </Txt>
          <Txt variant="body" tone="secondary">
            {t('settings.developer.authPreview.description')}
          </Txt>
        </View>
      </Card>

      <View style={styles.actions}>
        {AUTH_ROUTES.map((item) => (
          <Button
            key={item.route}
            title={t(item.title)}
            variant="secondary"
            onPress={() => router.push(item.route)}
            accessibilityLabel={`${t(item.title)}: ${t(item.description)}`}
          />
        ))}
      </View>
    </Screen>
  );
}
