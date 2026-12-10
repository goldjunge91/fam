import type { TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { ContentCard } from '@/components/ui/content-card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Press, Txt } from '@/constants/ui';
import {
  FASTING_PROTOCOL_DURATIONS,
  type FastingProtocol,
  useActiveFastingSession,
  useEndFastMutation,
  useStartFastMutation,
} from '@/features/calorie-tracking/fasting-api';

const PROTOCOLS: {
  key: Exclude<FastingProtocol, 'custom' | '5:2'>;
  label: string;
  descKey: 'sixteenEight' | 'eighteenSix' | 'twentyFour' | 'omad';
}[] = [
  { key: '16:8', label: '16:8', descKey: 'sixteenEight' },
  { key: '18:6', label: '18:6', descKey: 'eighteenSix' },
  { key: '20:4', label: '20:4', descKey: 'twentyFour' },
  { key: 'omad', label: 'OMAD', descKey: 'omad' },
];

function getProtocolDescription(
  t: TFunction,
  protocol: (typeof PROTOCOLS)[number]['descKey'],
): string {
  switch (protocol) {
    case 'sixteenEight':
      return t('calorieTracking.fasting.sixteenEight');
    case 'eighteenSix':
      return t('calorieTracking.fasting.eighteenSix');
    case 'twentyFour':
      return t('calorieTracking.fasting.twentyFour');
    case 'omad':
      return t('calorieTracking.fasting.omad');
  }
}

const styles = StyleSheet.create((theme) => ({
  card: {
    padding: theme.space.xxl,
    gap: theme.space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.space.sm,
  },
  stack: {
    gap: theme.space.lg,
  },
  protocolRow: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  protocolButton: {
    flex: 1,
    paddingVertical: theme.space.sm,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.borderWidth.base,
  },
  protocolButtonSelected: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  protocolButtonIdle: {
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
  },
  protocolDescription: {
    padding: theme.space.lg,
    borderRadius: theme.radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: theme.borderWidth.base,
  },
  startButton: {
    paddingVertical: theme.space.lg,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
  },
  statusBox: {
    padding: theme.space.lg,
    borderRadius: theme.radius.sm,
    gap: theme.space.sm,
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: theme.borderWidth.base,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  elapsedRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.space.sm,
  },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: theme.space.xs,
  },
  endButton: {
    paddingVertical: theme.space.lg,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.backgroundElement,
    borderColor: theme.border,
    borderWidth: theme.borderWidth.base,
  },
}));

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

type FastingCardProps = {
  userId: string | undefined;
  childProfileId?: string | null;
};

export function FastingCard({ userId, childProfileId }: FastingCardProps) {
  const { i18n, t } = useTranslation();
  const [selectedProtocol, setSelectedProtocol] =
    useState<Exclude<FastingProtocol, 'custom' | '5:2'>>('16:8');
  const [now, setNow] = useState(() => Date.now());

  const { data: activeSession } = useActiveFastingSession(userId, childProfileId);
  const startFastMutation = useStartFastMutation();
  const endFastMutation = useEndFastMutation();

  // Tick every 30 seconds while fast is active
  useEffect(() => {
    if (!activeSession) return;
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [activeSession]);

  function handleStartFast() {
    if (!userId) return;
    const duration = FASTING_PROTOCOL_DURATIONS[selectedProtocol];
    startFastMutation.mutate({
      userId,
      childProfileId,
      protocol: selectedProtocol,
      targetDurationMinutes: duration,
      startedAt: new Date().toISOString(),
    });
  }

  function handleEndFast() {
    if (!userId || !activeSession) return;
    endFastMutation.mutate({
      sessionId: activeSession.id,
      userId,
      childProfileId,
      endedAt: new Date().toISOString(),
    });
  }

  // Active Fast Calculations
  const startedTime = activeSession ? new Date(activeSession.started_at).getTime() : 0;
  const elapsedMinutes = activeSession ? Math.max(0, Math.floor((now - startedTime) / 60000)) : 0;
  const targetMinutes = activeSession?.target_duration_minutes || 960;
  const progressRatio = targetMinutes > 0 ? Math.min(1, elapsedMinutes / targetMinutes) : 0;
  const remainingMinutes = Math.max(0, targetMinutes - elapsedMinutes);
  const isTargetReached = elapsedMinutes >= targetMinutes;

  return (
    <ContentCard style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <AccessibleHeading label={t('calorieTracking.fasting.title')} />
          {activeSession ? <Txt variant="body">{activeSession.protocol}</Txt> : null}
        </View>
        <Txt variant="caption" tone="secondary">
          {t('calorieTracking.fasting.private')}
        </Txt>
      </View>

      {!activeSession ? (
        // Inaktiver Zustand: Protokollauswahl
        <View style={styles.stack}>
          <Txt variant="caption" tone="secondary">
            {t('calorieTracking.fasting.chooseProtocol')}
          </Txt>

          {/* Protokoll-Chips */}
          <View style={styles.protocolRow}>
            {PROTOCOLS.map((p) => {
              const isSelected = selectedProtocol === p.key;
              return (
                <Press
                  key={p.key}
                  onPress={() => setSelectedProtocol(p.key)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected }}
                  containerStyle={{ flex: 1 }}
                  style={[
                    styles.protocolButton,
                    isSelected ? styles.protocolButtonSelected : styles.protocolButtonIdle,
                  ]}>
                  <Txt variant="label" weight="700" tone={isSelected ? 'onAccent' : 'primary'}>
                    {p.label}
                  </Txt>
                </Press>
              );
            })}
          </View>

          <View style={styles.protocolDescription}>
            <Txt variant="body">
              {getProtocolDescription(
                t,
                PROTOCOLS.find((p) => p.key === selectedProtocol)?.descKey ?? 'sixteenEight',
              )}
            </Txt>
          </View>

          <Press
            onPress={handleStartFast}
            disabled={startFastMutation.isPending}
            style={styles.startButton}>
            <Txt variant="label" tone="onAccent" weight="700">
              {startFastMutation.isPending
                ? t('calorieTracking.fasting.starting')
                : t('calorieTracking.fasting.start')}
            </Txt>
          </Press>
        </View>
      ) : (
        // Aktiver Zustand: Laufender Timer
        <View style={styles.stack}>
          {/* Status-Übersicht */}
          <View style={styles.statusBox}>
            <View style={styles.statusHeader}>
              <Txt variant="caption" tone="secondary">
                {t('calorieTracking.fasting.since', {
                  time: new Date(activeSession.started_at).toLocaleTimeString(i18n.language, {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                })}
              </Txt>
              <Txt variant="label" weight="700" tone={isTargetReached ? 'success' : 'primary'}>
                {isTargetReached
                  ? t('calorieTracking.fasting.reached')
                  : t('calorieTracking.fasting.phase')}
              </Txt>
            </View>

            <View style={styles.elapsedRow}>
              <Txt variant="display">{formatDuration(elapsedMinutes)}</Txt>
              <Txt variant="body" tone="secondary">
                {t('calorieTracking.fasting.target', { duration: formatDuration(targetMinutes) })}
              </Txt>
            </View>

            <ProgressBar value={progressRatio} />

            <View style={styles.progressMetaRow}>
              <Txt variant="caption" tone="secondary">
                {isTargetReached
                  ? t('calorieTracking.fasting.overTarget', {
                      duration: formatDuration(elapsedMinutes - targetMinutes),
                    })
                  : t('calorieTracking.fasting.untilWindow', {
                      duration: formatDuration(remainingMinutes),
                    })}
              </Txt>
              <Txt variant="caption" tone="secondary">
                {Math.round(progressRatio * 100)}%
              </Txt>
            </View>
          </View>

          <Press
            onPress={handleEndFast}
            disabled={endFastMutation.isPending}
            style={styles.endButton}>
            <Txt variant="label" tone="danger" weight="700">
              {endFastMutation.isPending
                ? t('calorieTracking.fasting.ending')
                : t('calorieTracking.fasting.end')}
            </Txt>
          </Press>
        </View>
      )}
    </ContentCard>
  );
}
