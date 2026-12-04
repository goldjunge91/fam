import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { space } from '@/components/theme';
import { Txt } from '@/constants/ui';
import {
  HubBar,
  HubHeader,
  HubRow,
  HubSectionTitle,
  HubStrip,
} from '@/features/gamification/components/hub';
import { getChallengeLabel, getChallengeStatePill } from '@/features/gamification/domain/labels';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';

/**
 * Household-Hub (Variante C): Wochenaggregate und Household Challenges —
 * ausschliesslich Summen, niemals Mitgliedzuordnung oder private Details.
 * Challenge-Instanzen starten automatisch und laufen ohne manuelle Aktionen.
 */
export function GamificationHouseholdScreen({
  view,
  provisional,
}: {
  view: GamificationHouseholdView;
  provisional: boolean;
}) {
  const { t } = useTranslation();
  const week = view.week;
  const total = week
    ? week.cooking + week.shopping + week.mealPlan + week.consume + week.recipes
    : 0;

  return (
    <View>
      <HubHeader
        value={
          week
            ? t('gamification.household.weekTitle', { week: week.weekStart.slice(5) })
            : t('gamification.household.weekFallback')
        }
      />
      <HubStrip
        items={[
          { n: total, c: t('gamification.strip.actions') },
          { n: week?.activeDays ?? 0, c: t('gamification.strip.daysActive') },
          {
            n: view.challenges.filter(
              (c) => c.state === 'active' || c.state === 'available' || c.state === 'completed',
            ).length,
            c: t('gamification.strip.challenges'),
          },
        ]}
      />

      <HubSectionTitle title={t('gamification.household.actionsSection')} />
      <View>
        <HubRow label={t('gamification.household.categories.cooking')} value={week?.cooking ?? 0} />
        <HubRow
          label={t('gamification.household.categories.shopping')}
          value={week?.shopping ?? 0}
        />
        <HubRow
          label={t('gamification.household.categories.mealPlan')}
          value={week?.mealPlan ?? 0}
        />
        <HubRow label={t('gamification.household.categories.consume')} value={week?.consume ?? 0} />
        <HubRow
          label={t('gamification.household.categories.recipes')}
          value={week?.recipes ?? 0}
          last
        />
      </View>

      <HubSectionTitle title={t('gamification.challenges.sectionTitle')} />
      {view.challenges.length === 0 ? (
        <Txt variant="body" tone="secondary" style={{ paddingHorizontal: space.sm }}>
          {t('gamification.challenges.emptyHousehold')}
        </Txt>
      ) : (
        view.challenges.map((challenge, index) => {
          const statePill = getChallengeStatePill(t, challenge.state);
          return (
            <View key={challenge.id}>
              <HubRow
                label={getChallengeLabel(t, challenge.definitionId)}
                value={t('gamification.challenges.ratio', {
                  progress: challenge.progress,
                  target: challenge.target,
                })}
                pill={statePill?.label}
                pillTone={statePill?.tone ?? 'off'}
                last={index === view.challenges.length - 1}
              />
              {challenge.state === 'available' ||
              challenge.state === 'active' ||
              challenge.state === 'completed' ? (
                <HubBar
                  progress={challenge.target > 0 ? challenge.progress / challenge.target : 0}
                />
              ) : null}
            </View>
          );
        })
      )}

      {provisional ? (
        <Txt
          variant="body"
          tone="secondary"
          style={{ paddingHorizontal: space.sm, marginTop: space.md }}>
          {t('gamification.household.provisionalSync')}
        </Txt>
      ) : null}
    </View>
  );
}
