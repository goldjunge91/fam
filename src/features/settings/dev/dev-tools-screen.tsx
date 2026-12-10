import { Redirect, router } from 'expo-router';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { useTranslation } from 'react-i18next';
import { Alert, Linking, Platform } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { type SpeechTestProvider, useDevSettingsStore } from '@/constants/dev-settings';
import { SegmentedControl } from '@/constants/ui';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-menu';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';
import { debugLogEvent } from '@/lib/observability/debug-log';
import { LanguageOverrideControl } from './language-override-control';

const SPEECH_PROVIDER_OPTIONS = [{ value: 'native' }, { value: 'whisper' }] as const;

const DEV_CATEGORIES = [
  {
    icon: '🔎',
    labelKey: 'settings.developer.menu.ocr',
    hintKey: 'settings.developer.menu.ocrHint',
    route: '/settings/dev-ocr-inspector',
  },
  {
    icon: '🧭',
    labelKey: 'settings.developer.menu.environment',
    hintKey: 'settings.developer.menu.environmentHint',
    route: '/settings/dev-environment',
  },
  {
    icon: '⚙️',
    labelKey: 'settings.developer.menu.overrides',
    hintKey: 'settings.developer.menu.overridesHint',
    route: '/settings/dev-overrides',
  },
  {
    icon: '🤖',
    labelKey: 'settings.developer.menu.aiModels',
    hintKey: 'settings.developer.menu.aiModelsHint',
    route: '/settings/dev-ai-models',
  },
  {
    icon: '💾',
    labelKey: 'settings.developer.menu.data',
    hintKey: 'settings.developer.menu.dataHint',
    route: '/settings/dev-data',
  },
  {
    icon: '🫀',
    labelKey: 'settings.developer.menu.lifecycle',
    hintKey: 'settings.developer.menu.lifecycleHint',
    route: '/settings/dev-lifecycle',
  },
  {
    icon: '📡',
    labelKey: 'settings.developer.menu.telemetry',
    hintKey: 'settings.developer.menu.telemetryHint',
    route: '/settings/dev-telemetry',
  },
  {
    icon: '🧪',
    labelKey: 'settings.developer.menu.previews',
    hintKey: 'settings.developer.menu.previewsHint',
    route: '/settings/dev-previews',
  },
] as const;

export function DevToolsScreen() {
  const { t } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const speechTestProvider = useDevSettingsStore((state) => state.speechTestProvider);
  const setSpeechTestProvider = useDevSettingsStore((state) => state.setSpeechTestProvider);
  const receiptOcrTestEnabled = useDevSettingsStore((state) => state.receiptOcrTestEnabled);
  const receiptOcrProvider = useDevSettingsStore((state) => state.receiptOcrProvider);
  const setReceiptOcrProvider = useDevSettingsStore((state) => state.setReceiptOcrProvider);
  const setReceiptOcrTestEnabled = useDevSettingsStore((state) => state.setReceiptOcrTestEnabled);

  if (!hasAccess) {
    return <Redirect href="/settings" />;
  }

  async function requestMicrophonePermission() {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync();
      debugLogEvent('shopping-list.voice-permission.dev-menu-result', {
        granted: permission.granted,
        status: permission.status,
        canAskAgain: permission.canAskAgain,
      });

      if (permission.granted) {
        Alert.alert(
          t('settings.developer.micGrantedTitle'),
          t('settings.developer.micGrantedMessage'),
        );
        return;
      }

      if (permission.canAskAgain) {
        Alert.alert(
          t('settings.developer.micDeniedTitle'),
          t('settings.developer.micAskAgainMessage'),
        );
        return;
      }

      Alert.alert(
        t('settings.developer.micDeniedTitle'),
        t('settings.developer.micSettingsMessage'),
        [
          { text: t('common.actions.cancel'), style: 'cancel' },
          {
            text: t('settings.developer.openSettings'),
            onPress: () => void Linking.openSettings(),
          },
        ],
      );
    } catch (error) {
      debugLogEvent('shopping-list.voice-permission.dev-menu-failed', {
        hasError: Boolean(error),
      });
      Alert.alert(
        t('settings.developer.micUnavailableTitle'),
        t('settings.developer.micUnavailableMessage'),
      );
    }
  }

  return (
    <Screen
      title={t('settings.developer.title')}
      subtitle={t('settings.developer.chooseArea')}
      back={{ label: t('settings.title'), href: '/settings' }}
      backStyle="icon">
      <SettingsGroup title={t('common.appLanguage')}>
        <LanguageOverrideControl />
      </SettingsGroup>
      <SettingsGroup title={t('settings.developer.nativePermissions')}>
        <SettingsRow
          icon="🎙️"
          label={t('settings.developer.microphonePermission')}
          hint={t('settings.developer.microphonePermissionHint')}
          onPress={() => void requestMicrophonePermission()}
          last
        />
      </SettingsGroup>
      <SettingsGroup title={t('settings.groups.speechToText.title')}>
        <SegmentedControl
          label={t('settings.developer.speechProvider')}
          options={SPEECH_PROVIDER_OPTIONS.map((option) => ({
            ...option,
            label: t(
              option.value === 'native'
                ? 'settings.developer.appleSpeech'
                : 'settings.developer.whisper',
            ),
          }))}
          selected={speechTestProvider}
          onSelect={(provider) => setSpeechTestProvider(provider as SpeechTestProvider)}
          appearance="surface"
          size="compact"
        />
        <SettingsRow
          icon={speechTestProvider === 'native' ? '🗣️' : '⚡'}
          label={t(
            speechTestProvider === 'native'
              ? 'settings.developer.testAppleSpeech'
              : 'settings.developer.testWhisper',
          )}
          hint={
            speechTestProvider === 'native'
              ? t('settings.developer.appleSpeechHint')
              : t('settings.developer.whisperHint')
          }
          onPress={() =>
            router.push(
              speechTestProvider === 'native'
                ? '/settings/dev-speech-recognition-example'
                : '/settings/dev-executorch-speech-to-text',
            )
          }
          last
        />
      </SettingsGroup>
      {Platform.OS === 'ios' ? (
        <SettingsGroup title={t('settings.developer.receiptOcr')}>
          <SegmentedControl
            label={t('settings.developer.receiptOcrProvider')}
            options={[
              { value: 'google-mlkit', label: 'ML Kit' },
              { value: 'apple-vision', label: 'Apple Vision' },
            ]}
            selected={receiptOcrProvider}
            onSelect={setReceiptOcrProvider}
            appearance="surface"
            size="compact"
          />
          <SegmentedControl
            label={t('settings.developer.receiptOcrProviderSelection')}
            options={[
              { value: 'disabled', label: 'Aus' },
              { value: 'enabled', label: 'An' },
            ]}
            selected={receiptOcrTestEnabled ? 'enabled' : 'disabled'}
            onSelect={(value) => setReceiptOcrTestEnabled(value === 'enabled')}
            appearance="surface"
            size="compact"
          />
        </SettingsGroup>
      ) : null}
      <SettingsGroup>
        {DEV_CATEGORIES.map((category, index) => (
          <SettingsRow
            key={category.route}
            icon={category.icon}
            label={t(category.labelKey)}
            hint={t(category.hintKey)}
            onPress={() => router.push(category.route)}
            last={index === DEV_CATEGORIES.length - 1}
          />
        ))}
      </SettingsGroup>
    </Screen>
  );
}
