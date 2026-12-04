import type { TFunction } from 'i18next';

import type { HubPillTone } from '@/features/gamification/components/hub';
import type { HouseholdChallengeView } from '@/features/gamification/hooks/use-gamification-household';

export type AchievementMeta = {
  readonly label: string;
  readonly icon: string;
  readonly target: number;
};

/** Liefert den lokalisierten Anzeigenamen für eine Household-Challenge-Definition. */
export function getChallengeLabel(t: TFunction, definitionId: string): string {
  switch (definitionId) {
    case 'household-week-rescue':
      return t('gamification.challenges.items.householdWeekRescue');
    case 'household-week-cooking':
      return t('gamification.challenges.items.householdWeekCooking');
    case 'household-week-consumption':
      return t('gamification.challenges.items.householdWeekConsumption');
    case 'household-week-plan':
      return t('gamification.challenges.items.householdWeekPlan');
    case 'household-week-shopping':
      return t('gamification.challenges.items.householdWeekShopping');
    case 'household-week-zero-waste':
      return t('gamification.challenges.items.householdWeekZeroWaste');
    case 'household-starter-first-shopping':
      return t('gamification.challenges.items.householdStarterFirstShopping');
    case 'household-starter-first-plan':
      return t('gamification.challenges.items.householdStarterFirstPlan');
    case 'household-starter-first-ten-outcomes':
      return t('gamification.challenges.items.householdStarterFirstTenOutcomes');
    default:
      return definitionId;
  }
}

/** Liefert Status-Badge und Ton für abgeschlossene oder eingefrorene Challenges. */
export function getChallengeStatePill(
  t: TFunction,
  state: HouseholdChallengeView['state'],
): { readonly label: string; readonly tone: HubPillTone } | undefined {
  switch (state) {
    case 'completed':
      return { label: t('gamification.challenges.states.completed'), tone: 'ok' };
    case 'cancelled':
    case 'expired':
      return { label: t('gamification.challenges.states.frozen'), tone: 'off' };
    default:
      return undefined;
  }
}

/** Liefert lokalisierte Metadaten für bekannte Achievement-Definitionen. */
export function getAchievementMeta(
  t: TFunction,
  definitionId: string,
): AchievementMeta | undefined {
  switch (definitionId) {
    case 'first-outcome':
      return {
        label: t('gamification.achievements.items.firstOutcome'),
        icon: '🎉',
        target: 1,
      };
    case 'household-helper-10':
      return {
        label: t('gamification.achievements.items.householdHelper10'),
        icon: '🏠',
        target: 10,
      };
    case 'meal-logger-7':
      return {
        label: t('gamification.achievements.items.mealLogger7'),
        icon: '🍽️',
        target: 7,
      };
    default:
      return undefined;
  }
}
