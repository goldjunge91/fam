import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { AccessibleHeading } from '@/components/ui/accessible-heading';
import { ContentCard } from '@/components/ui/content-card';
import { useSnackbar } from '@/components/ui/snackbar';
import { Button, Card as FoundationCard, Txt } from '@/constants/ui';
import { getLogicalDateForTimestamp } from '@/features/calorie-tracking/domain/day-boundary';
import { CorrelationMenuItem } from '@/features/glp1/components/correlation-menu-item';
import { Glp1LogHistory } from '@/features/glp1/components/glp1-log-history';
import { formatDaysSince } from '@/features/glp1/domain/format-days-since';
import { type Glp1HistoryItem, sortGlp1History } from '@/features/glp1/domain/log-history';
import { isInjectionSite, toMedicationUnit } from '@/features/glp1/domain/medication-options';
import { InjectionForm, type InjectionFormValue } from '@/features/glp1/forms/injection-form';
import { SymptomForm, type SymptomFormValue } from '@/features/glp1/forms/symptom-form';
import {
  type MedicationLogRow,
  type SymptomLogRow,
  useAddMedicationLogMutation,
  useAddSymptomLogMutation,
  useDeleteMedicationLogMutation,
  useDeleteSymptomLogMutation,
  useMedicationLogs,
  useRecentMedicationLogs,
  useRecentSymptomLogs,
  useRestoreMedicationLogMutation,
  useRestoreSymptomLogMutation,
  useSymptomLogs,
  useUpdateMedicationLogMutation,
  useUpdateSymptomLogMutation,
} from '@/features/glp1/hooks/glp1-api';

type Glp1CardProps = {
  userId: string | undefined;
  childProfileId?: string | null;
  logicalDate?: string;
  dayStartTime?: string;
};

type ActiveForm =
  | { kind: 'injection'; log?: MedicationLogRow }
  | { kind: 'symptom'; log?: SymptomLogRow };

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
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: theme.space.lg,
    gap: theme.space.sm,
  },
  summaryColumn: {
    flex: 1,
  },
  summaryValue: {
    marginTop: theme.space.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.space.sm,
  },
  action: {
    flex: 1,
  },
}));

function injectionFormValue(log: MedicationLogRow): InjectionFormValue {
  return {
    medicationName: log.medication_name,
    dose: log.dose ?? 0.5,
    unit: toMedicationUnit(log.unit),
    injectionSite: isInjectionSite(log.injection_site) ? log.injection_site : null,
    administeredAt: log.administered_at,
    notes: log.notes,
  };
}

function newInjectionFormValue(log: MedicationLogRow): InjectionFormValue {
  return {
    ...injectionFormValue(log),
    administeredAt: new Date().toISOString(),
    notes: null,
  };
}

function symptomFormValue(log: SymptomLogRow): SymptomFormValue {
  return {
    appetiteLevel: log.appetite_level ?? 2,
    satietyLevel: log.satiety_level ?? 4,
    nauseaLevel: log.nausea_level ?? 0,
    sideEffects: log.side_effects,
    loggedAt: log.logged_at,
    notes: log.notes,
  };
}

export function Glp1Card({
  userId,
  childProfileId,
  logicalDate,
  dayStartTime = '00:00',
}: Glp1CardProps) {
  const { t } = useTranslation();
  const selectedLogicalDate = logicalDate ?? getLogicalDateForTimestamp(new Date(), dayStartTime);
  const [activeForm, setActiveForm] = useState<ActiveForm | null>(null);
  const { showUndoSnackbar } = useSnackbar();
  const { data: injectionLogs } = useMedicationLogs(
    userId,
    childProfileId,
    logicalDate,
    dayStartTime,
  );
  const { data: recentInjectionLogs } = useRecentMedicationLogs(userId, childProfileId);
  const { data: symptomLogs } = useSymptomLogs(userId, childProfileId, logicalDate, dayStartTime);
  const { data: recentSymptomLogs } = useRecentSymptomLogs(userId, childProfileId);
  const addInjectionMutation = useAddMedicationLogMutation();
  const addSymptomMutation = useAddSymptomLogMutation();
  const updateInjectionMutation = useUpdateMedicationLogMutation();
  const updateSymptomMutation = useUpdateSymptomLogMutation();
  const deleteInjectionMutation = useDeleteMedicationLogMutation();
  const deleteSymptomMutation = useDeleteSymptomLogMutation();
  const restoreInjectionMutation = useRestoreMedicationLogMutation();
  const restoreSymptomMutation = useRestoreSymptomLogMutation();
  const latestInjection =
    recentInjectionLogs && recentInjectionLogs.length > 0 ? recentInjectionLogs[0] : null;
  const latestSymptom =
    recentSymptomLogs && recentSymptomLogs.length > 0 ? recentSymptomLogs[0] : null;

  const history: Glp1HistoryItem<MedicationLogRow, SymptomLogRow>[] = sortGlp1History<
    MedicationLogRow,
    SymptomLogRow
  >([
    ...(injectionLogs ?? []).map((log) => ({
      kind: 'injection' as const,
      timestamp: log.administered_at,
      log,
    })),
    ...(symptomLogs ?? []).map((log) => ({
      kind: 'symptom' as const,
      timestamp: log.logged_at,
      log,
    })),
  ]);

  const recentSites = (recentInjectionLogs ?? [])
    .map((log) => log.injection_site)
    .filter(isInjectionSite)
    .filter((site, index, sites) => sites.indexOf(site) === index)
    .slice(0, 3);

  function saveInjection(value: InjectionFormValue) {
    if (!userId || activeForm?.kind !== 'injection') return;
    const input = { userId, childProfileId, ...value };
    const options = { onSuccess: () => setActiveForm(null) };
    if (activeForm.log) {
      updateInjectionMutation.mutate({ id: activeForm.log.id, ...input }, options);
    } else {
      addInjectionMutation.mutate(input, options);
    }
  }

  function saveSymptoms(value: SymptomFormValue) {
    if (!userId || activeForm?.kind !== 'symptom') return;
    const input = { userId, childProfileId, ...value };
    const options = { onSuccess: () => setActiveForm(null) };
    if (activeForm.log) {
      updateSymptomMutation.mutate({ id: activeForm.log.id, ...input }, options);
    } else {
      addSymptomMutation.mutate(input, options);
    }
  }

  function deleteInjection(log: MedicationLogRow) {
    if (!userId) return;
    const scope = { id: log.id, userId, childProfileId };
    deleteInjectionMutation.mutate(scope, {
      onSuccess: () => {
        showUndoSnackbar({
          message: t('glp1.card.deleteInjection'),
          onUndo: () => restoreInjectionMutation.mutate(scope),
        });
      },
    });
  }

  function deleteSymptom(log: SymptomLogRow) {
    if (!userId) return;
    const scope = { id: log.id, userId, childProfileId };
    deleteSymptomMutation.mutate(scope, {
      onSuccess: () => {
        showUndoSnackbar({
          message: t('glp1.card.deleteSymptoms'),
          onUndo: () => restoreSymptomMutation.mutate(scope),
        });
      },
    });
  }

  return (
    <ContentCard style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerTitle}>
          <AccessibleHeading label={t('glp1.card.title')} />
        </View>
        <Txt variant="caption" tone="secondary">
          {t('glp1.card.private')}
        </Txt>
      </View>

      <FoundationCard padded={false} style={styles.summary}>
        <View style={styles.summaryColumn}>
          <Txt variant="caption" tone="secondary">
            {t('glp1.card.lastInjection')}
          </Txt>
          {latestInjection ? (
            <View style={styles.summaryValue}>
              <Txt variant="body" weight="700">
                {latestInjection.medication_name} ({latestInjection.dose} {latestInjection.unit})
              </Txt>
              <Txt variant="caption" tone="secondary">
                {formatDaysSince(latestInjection.administered_at, t)}
              </Txt>
            </View>
          ) : (
            <Txt variant="body" tone="secondary" style={styles.summaryValue}>
              {t('glp1.card.noInjection')}
            </Txt>
          )}
        </View>

        <View style={styles.summaryColumn}>
          <Txt variant="caption" tone="secondary">
            {t('glp1.card.lastSatiety')}
          </Txt>
          {latestSymptom ? (
            <View style={styles.summaryValue}>
              <Txt variant="body" weight="700">
                {t('glp1.card.appetite', {
                  value: latestSymptom.appetite_level,
                  satiety: latestSymptom.satiety_level,
                })}
              </Txt>
              {(latestSymptom.nausea_level ?? 0) > 0 || latestSymptom.side_effects.length > 0 ? (
                <Txt variant="caption" tone="warning">
                  {latestSymptom.side_effects.length > 0
                    ? latestSymptom.side_effects.join(' · ')
                    : t('glp1.card.nausea', { value: latestSymptom.nausea_level })}
                </Txt>
              ) : (
                <Txt variant="caption" tone="success">
                  {t('glp1.card.noSideEffects')}
                </Txt>
              )}
            </View>
          ) : (
            <Txt variant="body" tone="secondary" style={styles.summaryValue}>
              {t('glp1.card.noSymptomLog')}
            </Txt>
          )}
        </View>
      </FoundationCard>

      <CorrelationMenuItem
        logicalDate={selectedLogicalDate}
        dayStartTime={dayStartTime}
        childProfileId={childProfileId}
      />

      <View style={styles.actions}>
        <Button
          title={t(
            activeForm?.kind === 'injection' ? 'glp1.card.cancel' : 'glp1.card.addInjection',
          )}
          variant="secondary"
          haptic="light"
          accessibilityLabel={
            activeForm?.kind === 'injection'
              ? t('glp1.card.cancelInjection')
              : t('glp1.card.addInjectionAccessibility')
          }
          onPress={() =>
            setActiveForm((current) =>
              current?.kind === 'injection' ? null : { kind: 'injection' },
            )
          }
          style={styles.action}
        />
        <Button
          title={t(activeForm?.kind === 'symptom' ? 'glp1.card.cancel' : 'glp1.card.addSymptoms')}
          variant="secondary"
          haptic="light"
          accessibilityLabel={
            activeForm?.kind === 'symptom'
              ? t('glp1.card.cancelSymptoms')
              : t('glp1.card.addSymptomsAccessibility')
          }
          onPress={() =>
            setActiveForm((current) => (current?.kind === 'symptom' ? null : { kind: 'symptom' }))
          }
          style={styles.action}
        />
      </View>

      {activeForm?.kind === 'injection' ? (
        <InjectionForm
          key={`medication-${activeForm.log?.id ?? 'new'}`}
          isPending={
            activeForm.log ? updateInjectionMutation.isPending : addInjectionMutation.isPending
          }
          initialValue={
            activeForm.log
              ? injectionFormValue(activeForm.log)
              : latestInjection
                ? newInjectionFormValue(latestInjection)
                : undefined
          }
          recentSites={recentSites}
          mode={activeForm.log ? 'edit' : 'create'}
          onSubmit={saveInjection}
        />
      ) : null}
      {activeForm?.kind === 'symptom' ? (
        <SymptomForm
          key={`symptom-${activeForm.log?.id ?? 'new'}`}
          isPending={
            activeForm.log ? updateSymptomMutation.isPending : addSymptomMutation.isPending
          }
          initialValue={activeForm.log ? symptomFormValue(activeForm.log) : undefined}
          mode={activeForm.log ? 'edit' : 'create'}
          onSubmit={saveSymptoms}
        />
      ) : null}

      <Glp1LogHistory
        items={history}
        onEditMedication={(log) => setActiveForm({ kind: 'injection', log })}
        onDeleteMedication={deleteInjection}
        onEditSymptom={(log) => setActiveForm({ kind: 'symptom', log })}
        onDeleteSymptom={deleteSymptom}
      />
    </ContentCard>
  );
}
