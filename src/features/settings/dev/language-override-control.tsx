import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { SegmentedControl } from '@/constants/ui';
import { type AppLanguage, getLanguageOverride, setLanguageOverride } from '@/i18n';

type LanguageSelection = AppLanguage | 'device';

export function LanguageOverrideControl() {
  const { t } = useTranslation();
  const [selection, setSelection] = useState<LanguageSelection>(
    () => getLanguageOverride() ?? 'device',
  );
  const languageOptions = [
    { value: 'device' as const, label: t('common.deviceLanguage') },
    { value: 'de' as const, label: t('common.german') },
    { value: 'en' as const, label: t('common.english') },
  ];

  function handleSelect(nextSelection: LanguageSelection) {
    setSelection(nextSelection);
    void setLanguageOverride(nextSelection === 'device' ? null : nextSelection);
  }

  return (
    <SegmentedControl
      label={t('common.appLanguage')}
      options={languageOptions}
      selected={selection}
      onSelect={handleSelect}
      appearance="surface"
      size="compact"
    />
  );
}
