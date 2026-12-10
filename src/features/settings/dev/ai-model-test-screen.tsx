import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Screen } from '@/components/layout/screen';
import { ContentCard } from '@/components/ui/content-card';
import { useDevSettingsStore } from '@/constants/dev-settings';
import { Button, SegmentedControl, TextField, Txt } from '@/constants/ui';
import { type AiModelTestResult, testAiModel } from '@/features/ai-assistant/data/assistant-api';
import {
  AI_MODEL_CATALOG,
  AI_PROVIDER_LABELS,
  AI_PROVIDERS,
  type AiProvider,
  isValidAiModelId,
} from '@/features/ai-assistant/model-catalog';
import { useActiveHousehold } from '@/features/household/active-household-provider';
import { SettingsGroup, SettingsRow } from '@/features/settings/settings-menu';
import { useDevToolsAccess } from '@/hooks/use-dev-tools-access';

const PROVIDER_OPTIONS = AI_PROVIDERS.map((provider) => ({
  value: provider,
  label: AI_PROVIDER_LABELS[provider],
}));

const styles = StyleSheet.create((theme) => ({
  content: { gap: theme.space.lg },
  modelInfo: { gap: theme.space.xs, paddingVertical: theme.space.md },
  resultText: { marginTop: theme.space.sm },
}));

export function AiModelTestScreen() {
  const { t } = useTranslation();
  const hasAccess = useDevToolsAccess();
  const { activeHouseholdId } = useActiveHousehold();
  const provider = useDevSettingsStore((state) => state.aiProvider);
  const model = useDevSettingsStore((state) => state.aiModel);
  const setProvider = useDevSettingsStore((state) => state.setAiProvider);
  const setModel = useDevSettingsStore((state) => state.setAiModel);
  const overrideEnabled = useDevSettingsStore((state) => state.aiModelOverrideEnabled);
  const setOverrideEnabled = useDevSettingsStore((state) => state.setAiModelOverrideEnabled);
  const [prompt, setPrompt] = useState(() => t('settings.developer.aiModelTest.defaultPrompt'));
  const [modelIdDraft, setModelIdDraft] = useState(model);
  const [isTesting, setIsTesting] = useState(false);
  const [result, setResult] = useState<AiModelTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setModelIdDraft(model), [model]);

  if (!hasAccess) return <Redirect href="/settings" />;

  const options = AI_MODEL_CATALOG[provider];
  const selectedModel = options.find((option) => option.id === model) ?? {
    id: model,
    label: model,
    descriptionKey: 'manualModelId',
    supportsImages: null,
  };
  const providerLabel = AI_PROVIDER_LABELS[provider];
  const modelIdIsValid = isValidAiModelId(modelIdDraft.trim());

  async function runModelTest() {
    if (!activeHouseholdId) {
      setError(t('settings.developer.aiModelTest.activeHouseholdRequired'));
      setResult(null);
      return;
    }
    if (!prompt.trim()) {
      setError(t('settings.developer.aiModelTest.promptRequired'));
      setResult(null);
      return;
    }
    setIsTesting(true);
    setError(null);
    setResult(null);
    try {
      const nextResult = await testAiModel({
        householdId: activeHouseholdId,
        provider,
        model,
        prompt: prompt.trim(),
      });
      setResult(nextResult);
    } catch (testError: unknown) {
      setError(
        testError instanceof Error
          ? testError.message
          : t('settings.developer.aiModelTest.testFailed'),
      );
    } finally {
      setIsTesting(false);
    }
  }

  return (
    <Screen
      title={t('settings.developer.aiModelTest.title')}
      subtitle={t('settings.developer.aiModelTest.subtitle')}
      back={{ label: t('settings.developer.title'), href: '/settings/dev' }}
      backStyle="icon">
      <View style={styles.content}>
        <ContentCard title={t('settings.developer.aiModelTest.providerSection')}>
          <SegmentedControl
            label={t('settings.developer.aiModelTest.provider')}
            options={PROVIDER_OPTIONS}
            selected={provider}
            onSelect={(nextProvider) => {
              setProvider(nextProvider as AiProvider);
              setResult(null);
              setError(null);
            }}
            appearance="surface"
            size="compact"
          />
          <SegmentedControl
            label={t('settings.developer.aiModelTest.sendSelectionLabel')}
            options={[
              { value: 'disabled', label: t('settings.developer.aiModelTest.off') },
              { value: 'enabled', label: t('settings.developer.aiModelTest.on') },
            ]}
            selected={overrideEnabled ? 'enabled' : 'disabled'}
            onSelect={(value) => setOverrideEnabled(value === 'enabled')}
            appearance="surface"
            size="compact"
          />
          <View style={styles.modelInfo}>
            <Txt variant="caption" tone="secondary">
              {t('settings.developer.aiModelTest.overrideDescription')}
            </Txt>
          </View>
        </ContentCard>

        <SettingsGroup
          title={t('settings.developer.aiModelTest.modelsTitle', { provider: providerLabel })}>
          {options.map((option, index) => (
            <SettingsRow
              key={option.id}
              label={option.label}
              value={option.id === model ? t('settings.developer.aiModelTest.selected') : undefined}
              hint={`${option.id} · ${t(`settings.developer.aiModelTest.models.${option.descriptionKey}`)}`}
              onPress={() => {
                setModel(option.id);
                setModelIdDraft(option.id);
                setResult(null);
                setError(null);
              }}
              last={index === options.length - 1}
            />
          ))}
        </SettingsGroup>

        <ContentCard title={t('settings.developer.aiModelTest.modelId')}>
          <View style={styles.modelInfo}>
            <Txt variant="caption" tone="secondary">
              {t('settings.developer.aiModelTest.modelIdDescription', { provider: providerLabel })}
            </Txt>
          </View>
          <TextField
            label={t('settings.developer.aiModelTest.modelIdLabel', { provider: providerLabel })}
            value={modelIdDraft}
            onChangeText={setModelIdDraft}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={t('settings.developer.aiModelTest.modelIdPlaceholder')}
            maxLength={160}
          />
          <Button
            title={t('settings.developer.aiModelTest.applyModelId')}
            onPress={() => {
              setModel(modelIdDraft.trim());
              setResult(null);
              setError(null);
            }}
            disabled={!modelIdIsValid || modelIdDraft.trim() === model}
            full
          />
        </ContentCard>

        {selectedModel ? (
          <ContentCard title={t('settings.developer.aiModelTest.testPromptTitle')}>
            <View style={styles.modelInfo}>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.aiModelTest.testSafety')}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {t('settings.developer.aiModelTest.multimodalFallback')}
              </Txt>
              {selectedModel.supportsImages === false ? (
                <Txt variant="caption" tone="secondary">
                  {t('settings.developer.aiModelTest.textOnlyModel')}
                </Txt>
              ) : null}
            </View>
            <TextField
              label={t('settings.developer.aiModelTest.prompt')}
              value={prompt}
              onChangeText={setPrompt}
              multiline
              maxLength={2_000}
              numberOfLines={4}
              textAlignVertical="top"
            />
            <Button
              title={
                isTesting
                  ? t('settings.developer.aiModelTest.testing')
                  : t('settings.developer.aiModelTest.testModel', { model: selectedModel.label })
              }
              onPress={() => void runModelTest()}
              disabled={isTesting || prompt.trim().length === 0 || modelIdDraft.trim() !== model}
              loading={isTesting}
              full
            />
          </ContentCard>
        ) : null}

        {error ? (
          <ContentCard title={t('settings.developer.aiModelTest.testFailed')}>
            <Txt variant="body" tone="danger">
              {error}
            </Txt>
          </ContentCard>
        ) : null}

        {result ? (
          <ContentCard title={`${AI_PROVIDER_LABELS[result.provider]} · ${result.model}`}>
            <Txt variant="caption" tone="secondary">
              {t('settings.developer.aiModelTest.resultMetrics', {
                duration: result.durationMs,
                usage:
                  result.usage?.total_tokens === undefined
                    ? ''
                    : ` · ${t('settings.developer.aiModelTest.tokenCount', { count: result.usage.total_tokens })}`,
              })}
            </Txt>
            <Txt variant="body" style={styles.resultText}>
              {result.text}
            </Txt>
          </ContentCard>
        ) : null}
      </View>
    </Screen>
  );
}
