import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';

import { ContentCard } from '@/components/ui/content-card';
import { useDevSettingsStore } from '@/constants/dev-settings';
import { getFeature, getSettingsModules } from '@/constants/feature-registry';
import { Button, Txt } from '@/constants/ui';
import { useFeatureAccess } from '@/features/settings/use-feature-access';
import { useFeatureFlags } from '@/lib/observability/providers/posthog';

const SETTINGS_MODULES = getSettingsModules();
const SHOPPING_STT_FEATURE = getFeature('shoppingStt');

/** Lokale Entwickler-Overrides für Remote-Feature-Flags und Top-Level-Module. */
export function FeatureFlagControls() {
  const { t } = useTranslation();
  const describeFlag = (value: boolean | string | undefined): string => {
    if (value === true) return t('settings.developer.flagEnabled');
    if (value === false) return t('settings.developer.flagDisabled');
    if (value === undefined) return t('settings.developer.flagNotLoaded');
    return t('settings.developer.flagVariant', { value });
  };
  const flags = useFeatureFlags();
  const { getFeatureFlagState } = useFeatureAccess();
  const overrides = useDevSettingsStore((state) => state.moduleFeatureFlagOverrides);
  const setOverride = useDevSettingsStore((state) => state.setModuleFeatureFlagOverride);
  const resetOverrides = useDevSettingsStore((state) => state.resetModuleFeatureFlagOverrides);
  const featureOverrides = useDevSettingsStore((state) => state.featureFlagOverrides);
  const setFeatureOverride = useDevSettingsStore((state) => state.setFeatureFlagOverride);
  const resetFeatureOverrides = useDevSettingsStore((state) => state.resetFeatureFlagOverrides);

  const shoppingSttFlag = SHOPPING_STT_FEATURE?.featureFlag;
  const shoppingSttOverride = shoppingSttFlag ? featureOverrides[shoppingSttFlag] : undefined;
  const shoppingSttEnabled =
    shoppingSttOverride ??
    (shoppingSttFlag ? getFeatureFlagState(shoppingSttFlag) === true : false);

  return (
    <ContentCard title={t('settings.developer.featureFlags.title')}>
      <Txt variant="caption" tone="secondary">
        {t('settings.developer.featureFlags.description')}
      </Txt>
      {SETTINGS_MODULES.map((row) => {
        const override = overrides[row.key];
        const enabled =
          override ?? (row.featureFlag ? getFeatureFlagState(row.featureFlag) === true : true);
        const label = row.key === 'calories' ? 'Kalorien Tracking' : t(row.title);

        return (
          <Fragment key={row.key}>
            {row.featureFlag ? (
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.remoteFlag', {
                  flag: row.featureFlag,
                  state: describeFlag(flags?.[row.featureFlag]),
                })}
              </Txt>
            ) : null}
            <Button
              title={`${label}: ${enabled ? 'AN' : 'AUS'}`}
              variant={enabled ? 'primary' : 'secondary'}
              accessibilityLabel={`${label} ${enabled ? 'ausschalten' : 'einschalten'}`}
              onPress={() => setOverride(row.key, !enabled)}
            />
          </Fragment>
        );
      })}
      {shoppingSttFlag ? (
        <Fragment>
          <Txt variant="caption" tone="secondary">
            {t('settings.developer.remoteFlag', {
              flag: shoppingSttFlag,
              state: describeFlag(flags?.[shoppingSttFlag]),
            })}
          </Txt>
          <Button
            title={t('settings.developer.featureFlags.toggleTitle', {
              label: t('settings.groups.speechToText.title'),
              state: t(
                shoppingSttEnabled ? 'settings.developer.flagOn' : 'settings.developer.flagOff',
              ),
            })}
            variant={shoppingSttEnabled ? 'primary' : 'secondary'}
            accessibilityLabel={t('settings.developer.featureFlags.toggleAccessibility', {
              label: t('settings.groups.speechToText.title'),
              action: t(
                shoppingSttEnabled ? 'settings.developer.turnOff' : 'settings.developer.turnOn',
              ),
            })}
            onPress={() => setFeatureOverride(shoppingSttFlag, !shoppingSttEnabled)}
          />
        </Fragment>
      ) : null}
      {Object.keys(overrides).length > 0 || Object.keys(featureOverrides).length > 0 ? (
        <Button
          title={t('settings.developer.featureFlags.reset')}
          variant="secondary"
          onPress={() => {
            resetOverrides();
            resetFeatureOverrides();
          }}
        />
      ) : null}
    </ContentCard>
  );
}
