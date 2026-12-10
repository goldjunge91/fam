import { useTranslation } from 'react-i18next';
import { Switch, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ModuleLockedOverlay } from '@/components/module-locked-overlay';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { getSettingsModules } from '@/constants/feature-registry';
import { Button, Press, Txt } from '@/constants/ui';
import { useFeatureAccess } from '@/features/settings/use-feature-access';
import { useOnboarding } from '../onboarding-store';

interface ModuleSelectorFormProps {
  onNext: () => void;
  onSkip: () => void;
}

const SETTINGS_MODULES = getSettingsModules();

const styles = StyleSheet.create((theme) => ({
  root: {
    gap: theme.space.lg,
  },
  list: {
    gap: theme.space.sm,
    marginTop: theme.space.xs,
  },
  moduleRow: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.space.lg,
    padding: theme.space.lg,
    overflow: 'hidden',
  },
  moduleCopy: {
    flex: 1,
    minWidth: 0,
    paddingRight: theme.space.sm,
  },
  moduleDescription: {
    marginTop: theme.space.xs,
  },
  lockedContent: {
    opacity: 0.3,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.space.sm,
    marginTop: theme.space.lg,
  },
  flex: {
    flex: 1,
  },
}));

export function ModuleSelectorForm({ onNext, onSkip }: ModuleSelectorFormProps) {
  const { t } = useTranslation();
  const { state, updateModulesData } = useOnboarding();
  const { isModuleLocked } = useFeatureAccess();

  const toggle = (key: keyof typeof state.modules) => {
    updateModulesData({ [key]: !state.modules[key] });
  };

  return (
    <View style={styles.root}>
      <AccessibleHeading label={t('onboarding.modules.heading')} />
      <Txt variant="body" tone="secondary">
        {t('onboarding.modules.description')}
      </Txt>

      <View style={styles.list}>
        {SETTINGS_MODULES.map((row) => {
          // Gesperrt = das Modul wird gerade schrittweise ausgerollt und ist
          // fuer diesen Nutzer noch nicht freigeschaltet (#183) — Karte
          // bleibt sichtbar, Switch wird per grauer Ueberlagerung unbedienbar.
          const locked = isModuleLocked(row.featureFlag);

          return (
            <Press
              key={row.key}
              onPress={() => !locked && toggle(row.key)}
              disabled={locked}
              accessibilityRole="button"
              accessibilityLabel={t(row.title)}
              accessibilityState={{ disabled: locked, selected: state.modules[row.key] }}
              haptic="selection"
              selected={state.modules[row.key]}
              style={styles.moduleRow}>
              <View style={[styles.moduleCopy, locked && styles.lockedContent]}>
                <Txt variant="body" weight="700">
                  {row.icon} {t(row.title)}
                </Txt>
                <Txt variant="label" tone="secondary" style={styles.moduleDescription}>
                  {t(row.desc)}
                </Txt>
              </View>
              <View style={locked ? styles.lockedContent : undefined}>
                <Switch
                  value={state.modules[row.key]}
                  onValueChange={() => toggle(row.key)}
                  disabled={locked}
                />
              </View>
              {locked && <ModuleLockedOverlay />}
            </Press>
          );
        })}
      </View>

      <View style={styles.buttonRow}>
        <View style={styles.flex}>
          <Button title={t('onboarding.modules.next')} onPress={onNext} />
        </View>
        <View style={styles.flex}>
          <Button title={t('onboarding.modules.skip')} variant="secondary" onPress={onSkip} />
        </View>
      </View>
    </View>
  );
}
