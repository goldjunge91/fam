import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { Txt } from '@/constants/ui';

export function ExecuTorchSpeechToTextScreen() {
  const { t } = useTranslation();
  return (
    <Screen
      title={t('settings.developer.execuTorch.title')}
      subtitle={t('settings.developer.execuTorch.webSubtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <ContentCard title={t('settings.developer.execuTorch.unavailable')}>
        <Txt variant="body" tone="secondary">
          {t('settings.developer.execuTorch.unavailableDescription')}
        </Txt>
      </ContentCard>
    </Screen>
  );
}
