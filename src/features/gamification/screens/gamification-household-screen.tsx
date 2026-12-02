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
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';

const CHALLENGE_STATE_PILLS: Record<string, { label: string; tone: 'ok' | 'warn' | 'off' }> = {
  completed: { label: 'geschafft', tone: 'ok' },
  cancelled: { label: 'eingefroren', tone: 'off' },
  expired: { label: 'eingefroren', tone: 'off' },
};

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
  const week = view.week;
  const total = week
    ? week.cooking + week.shopping + week.mealPlan + week.consume + week.recipes
    : 0;

  return (
    <View>
      <HubHeader value={week ? `Woche ${week.weekStart.slice(5)}` : 'Woche'} />
      <HubStrip
        items={[
          { n: total, c: 'Vorgänge' },
          { n: week?.activeDays ?? 0, c: 'Tage aktiv' },
          {
            n: view.challenges.filter(
              (c) => c.state === 'active' || c.state === 'available' || c.state === 'completed',
            ).length,
            c: 'Challenges',
          },
        ]}
      />

      <HubSectionTitle title="Vorgänge" />
      <View>
        <HubRow label="Kochen" value={week?.cooking ?? 0} />
        <HubRow label="Einkaufen" value={week?.shopping ?? 0} />
        <HubRow label="Wochenplan" value={week?.mealPlan ?? 0} />
        <HubRow label="Verbrauch" value={week?.consume ?? 0} />
        <HubRow label="Rezepte" value={week?.recipes ?? 0} last />
      </View>

      <HubSectionTitle title="Challenges" />
      {view.challenges.length === 0 ? (
        <Txt variant="body" tone="secondary" style={{ paddingHorizontal: space.sm }}>
          Keine aktiven Haushalts-Challenges.
        </Txt>
      ) : (
        view.challenges.map((challenge, index) => {
          const frozen = CHALLENGE_STATE_PILLS[challenge.state];
          return (
            <View key={challenge.id}>
              <HubRow
                label={challenge.definitionId}
                value={`${challenge.progress} / ${challenge.target}`}
                pill={frozen?.label}
                pillTone={frozen?.tone ?? 'off'}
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
          Synchronisation läuft. Werte sind provisorisch.
        </Txt>
      ) : null}
    </View>
  );
}
