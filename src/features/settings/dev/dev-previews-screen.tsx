import { Redirect, router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Button } from '@/constants/ui';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';

export function DevPreviewsScreen() {
  const { t } = useTranslation();
  const hasAccess = useDevToolsAccess();

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  return (
    <Screen
      title={t('settings.developer.previews.title')}
      subtitle={t('settings.developer.previews.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.previews.sectionTitle')}>
        <Button
          title={t('settings.developer.previews.designSystem')}
          variant="secondary"
          onPress={() => router.push('/settings/design-system')}
        />
        <Button
          title={t('settings.developer.previews.draxDemo')}
          variant="secondary"
          onPress={() => router.push('/settings/drax-demo')}
        />
        <Button
          title={t('settings.developer.previews.authPreview')}
          variant="secondary"
          onPress={() => router.push('/settings/auth-preview')}
        />
        <Button
          title={t('settings.developer.previews.receiptScanner')}
          variant="secondary"
          onPress={() => router.push('/settings/dev/dummy-receipt-screen')}
        />
        <Button
          title={t('settings.developer.previews.plusPaywall')}
          variant="secondary"
          onPress={() =>
            router.push({ pathname: '/settings/plus-and-ai', params: { tier: 'plus' } })
          }
        />
        <Button
          title={t('settings.developer.previews.aiPaywall')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/settings/plus-and-ai', params: { tier: 'ai' } })}
        />
      </ContentCard>
    </Screen>
  );
}
