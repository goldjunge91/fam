import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Screen } from '@/components/layout/screen';
import { font } from '@/components/theme';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { Button, Card, TextField, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import {
  useAddWeightEntryMutation,
  useWeightHistory,
  type WeightEntryRow,
} from '@/features/calorie-tracking/api';
import { getLogicalDateForTimestamp } from '@/features/calorie-tracking/domain/day-boundary';
import { useProfile } from '@/features/profile/api';

const CHART_ENTRY_LIMIT = 14;

const styles = StyleSheet.create((theme) => ({
  content: {
    gap: theme.space.lg,
  },
  summary: {
    gap: theme.space.xs,
  },
  summaryValue: {
    marginTop: theme.space.xs,
  },
  form: {
    gap: theme.space.sm,
  },
  formActions: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  formAction: {
    flex: 1,
  },
  chartCard: {
    gap: theme.space.md,
  },
  chartHeader: {
    gap: theme.space.xs,
  },
  chartArea: {
    flexGrow: 1,
    alignItems: 'flex-end',
    minHeight: 154,
    gap: theme.space.xs,
  },
  chartColumn: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.space.xs,
  },
  chartBar: {
    width: '58%',
    minHeight: 4,
    borderRadius: theme.radius.xs,
    backgroundColor: theme.accent,
  },
  chartScale: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.border,
    paddingTop: theme.space.xs,
  },
  history: {
    gap: theme.space.sm,
  },
  historyHeader: {
    gap: theme.space.xs,
  },
  historyRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: theme.space.md,
    rowGap: theme.space.xs,
    paddingVertical: theme.space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.border,
  },
  stackedHistoryRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  historyCopy: {
    flexShrink: 1,
    gap: theme.space.xs,
  },
  empty: {
    paddingVertical: theme.space.lg,
  },
}));

function parseLogicalDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function formatLogicalDate(isoDate: string, locale: string): string {
  return parseLogicalDate(isoDate).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatWeight(value: number, locale: string): string {
  return `${value.toLocaleString(locale, { maximumFractionDigits: 2 })} kg`;
}

function formatTime(value: string | null, locale: string, fallback: string): string {
  return value
    ? new Date(value).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
    : fallback;
}

function Chart({ entries }: { entries: WeightEntryRow[] }) {
  const { t, i18n } = useTranslation();
  const chartEntries = [...entries].slice(0, CHART_ENTRY_LIMIT).reverse();

  if (chartEntries.length === 0) {
    return (
      <Card style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <AccessibleHeading label={t('calorieTracking.weight.trend')} />
          <Txt variant="caption" tone="secondary">
            {t('calorieTracking.weight.noMeasurements')}
          </Txt>
        </View>
      </Card>
    );
  }

  const values = chartEntries.map((entry) => entry.weight_kg);
  const minWeight = Math.min(...values);
  const maxWeight = Math.max(...values);
  const range = Math.max(maxWeight - minWeight, 1);

  return (
    <Card style={styles.chartCard}>
      <View style={styles.chartHeader}>
        <AccessibleHeading label={t('calorieTracking.weight.trend')} />
        <Txt variant="caption" tone="secondary">
          {t('calorieTracking.weight.lastMeasurements', { count: chartEntries.length })}
        </Txt>
      </View>
      <ScrollView horizontal testID="weight-chart" contentContainerStyle={styles.chartArea}>
        {chartEntries.map((entry) => {
          const height = 18 + ((entry.weight_kg - minWeight) / range) * 112;
          return (
            <View key={entry.id} style={styles.chartColumn}>
              <View style={[styles.chartBar, { height }]} />
              <Txt variant="caption" tone="secondary">
                {entry.measured_on.slice(8, 10)}.
              </Txt>
            </View>
          );
        })}
      </ScrollView>
      <View style={styles.chartScale}>
        <Txt variant="caption" tone="secondary">
          {formatWeight(minWeight, i18n.language)}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {formatWeight(maxWeight, i18n.language)}
        </Txt>
      </View>
    </Card>
  );
}

function WeightEntryForm({
  userId,
  logicalDate,
  dayStartTime,
  onCancel,
}: {
  userId: string;
  logicalDate: string;
  dayStartTime: string;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [weightInput, setWeightInput] = useState('');
  const [error, setError] = useState<string | undefined>();
  const mutation = useAddWeightEntryMutation();

  async function save() {
    const weightKg = Number(weightInput.trim().replace(',', '.'));
    if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg >= 700) {
      setError(t('calorieTracking.weight.invalid'));
      return;
    }

    setError(undefined);
    try {
      await mutation.mutateAsync({
        userId,
        weightKg,
        measuredOn: logicalDate,
        dayStartTime,
      });
      onCancel();
    } catch {
      setError(t('calorieTracking.weight.saveError'));
    }
  }

  return (
    <Card style={styles.form}>
      <TextField
        label={t('calorieTracking.weight.weightLabel')}
        value={weightInput}
        onChangeText={(value) => {
          setWeightInput(value);
          setError(undefined);
        }}
        placeholder={t('calorieTracking.weight.weightPlaceholder')}
        inputMode="decimal"
        keyboardType="decimal-pad"
        size="large"
        error={error}
      />
      <View style={styles.formActions}>
        <Button
          title={t('calorieTracking.weight.cancel')}
          variant="secondary"
          onPress={onCancel}
          style={styles.formAction}
        />
        <Button
          title={t('calorieTracking.weight.save')}
          onPress={() => void save()}
          loading={mutation.isPending}
          disabled={!weightInput.trim()}
          style={styles.formAction}
        />
      </View>
    </Card>
  );
}

export function WeightTrackingScreen() {
  const { t, i18n } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const { session } = useSession();
  const userId = session?.user.id;
  const { data: profile } = useProfile(userId);
  const { data: entries = [], isLoading } = useWeightHistory(userId);
  const [formVisible, setFormVisible] = useState(false);
  const dayStartTime = profile?.tracking_day_start_time ?? '00:00';
  const todayLogicalDate = getLogicalDateForTimestamp(new Date(), dayStartTime);
  const latestEntry = entries[0];

  return (
    <Screen
      title={t('calorieTracking.weight.title')}
      back={{ label: t('calorieTracking.weight.back'), href: '/diary' }}
      backStyle="icon"
      action={
        <Button
          title={t('calorieTracking.weight.newEntry')}
          icon="plus"
          size="sm"
          onPress={() => setFormVisible((visible) => !visible)}
        />
      }>
      <View style={styles.content}>
        <Card style={styles.summary}>
          <Txt variant="caption" tone="secondary">
            {t('calorieTracking.weight.lastMeasurement')}
          </Txt>
          <Txt variant="heading" style={styles.summaryValue}>
            {latestEntry
              ? formatWeight(latestEntry.weight_kg, i18n.language)
              : t('calorieTracking.weight.noEntry')}
          </Txt>
          <Txt variant="caption" tone="secondary">
            {latestEntry
              ? formatLogicalDate(latestEntry.measured_on, i18n.language)
              : t('calorieTracking.weight.firstMeasurement')}
          </Txt>
        </Card>

        {formVisible && userId ? (
          <WeightEntryForm
            userId={userId}
            logicalDate={todayLogicalDate}
            dayStartTime={dayStartTime}
            onCancel={() => setFormVisible(false)}
          />
        ) : null}

        {isLoading ? (
          <Txt variant="caption" tone="secondary">
            {t('calorieTracking.weight.loading')}
          </Txt>
        ) : (
          <Chart entries={entries} />
        )}

        <Card style={styles.history}>
          <View style={styles.historyHeader}>
            <AccessibleHeading label={t('calorieTracking.weight.history')} />
            <Txt variant="caption" tone="secondary">
              {t('calorieTracking.weight.private')}
            </Txt>
          </View>
          {entries.length === 0 ? (
            <Txt variant="caption" tone="secondary" style={styles.empty}>
              {t('calorieTracking.weight.noMeasurements')}
            </Txt>
          ) : (
            entries.map((entry) => (
              <View
                key={entry.id}
                testID={`weight-history-${entry.id}`}
                style={[
                  styles.historyRow,
                  fontScale >= font.reflowAtScale && styles.stackedHistoryRow,
                ]}>
                <View style={styles.historyCopy}>
                  <Txt variant="body" weight="700">
                    {formatLogicalDate(entry.measured_on, i18n.language)}
                  </Txt>
                  <Txt variant="caption" tone="secondary">
                    {formatTime(
                      entry.measured_at,
                      i18n.language,
                      t('calorieTracking.weight.noEntry'),
                    )}
                  </Txt>
                </View>
                <Txt variant="body" weight="700">
                  {formatWeight(entry.weight_kg, i18n.language)}
                </Txt>
              </View>
            ))
          )}
        </Card>
      </View>
    </Screen>
  );
}
