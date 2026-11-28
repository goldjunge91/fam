import { View } from 'react-native';

import { space } from '@/components/theme';
import { Press, Txt } from '@/constants/ui';
import {
  HubBar,
  HubHeader,
  HubRow,
  HubSectionTitle,
  HubStrip,
} from '@/features/gamification/components/hub';
import { useGamificationChallengeCommands } from '@/features/gamification/hooks/use-gamification-commands';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';

const CHALLENGE_STATE_PILLS: Record<string, { label: string; tone: 'ok' | 'warn' | 'off' }> = {
  completed: { label: 'geschafft', tone: 'ok' },
  cancelled: { label: 'eingefroren', tone: 'off' },
  expired: { label: 'eingefroren', tone: 'off' },
};

/**
 * Household-Hub (Variante C): Wochenaggregate und Household Challenges —
 * ausschliesslich Summen, niemals Mitgliedzuordnung oder private Details.
 * Admin-Aktionen (activate/cancel) nur fuer Admins sichtbar.
 */
export function GamificationHouseholdScreen({
  accountId,
  householdId,
  view,
  isAdmin,
  provisional,
}: {
  accountId: string;
  householdId: string;
  view: GamificationHouseholdView;
  isAdmin: boolean;
  provisional: boolean;
}) {
  const challenges = useGamificationChallengeCommands(accountId);
  const week = view.week;
  const total = week
    ? week.cooking + week.shopping + week.mealPlan + week.consume + week.recipes
    : 0;

  return (
    <View>
      <HubHeader
        value={week ? `Woche ${week.weekStart.slice(5)}` : 'Woche'}
        sub="Haushalt · ohne Personenzuordnung"
      />
      <HubStrip
        items={[
          { n: total, c: 'Vorgänge' },
          { n: week?.activeDays ?? 0, c: 'Tage aktiv' },
          {
            n: view.challenges.filter((c) => c.state === 'active' || c.state === 'completed')
              .length,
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
        <Txt variant="caption" tone="secondary" style={{ paddingHorizontal: space.sm }}>
          Keine aktiven Haushalts-Challenges.
        </Txt>
      ) : (
        view.challenges.map((challenge, index) => {
          const frozen = CHALLENGE_STATE_PILLS[challenge.state];
          return (
            <View key={challenge.id}>
              <HubRow
                label={challenge.definitionId}
                value={
                  challenge.state === 'available'
                    ? undefined
                    : `${challenge.progress} / ${challenge.target}`
                }
                pill={frozen?.label}
                pillTone={frozen?.tone ?? 'off'}
                last={index === view.challenges.length - 1}
              />
              {challenge.state === 'active' || challenge.state === 'completed' ? (
                <HubBar
                  progress={challenge.target > 0 ? challenge.progress / challenge.target : 0}
                />
              ) : null}
              {isAdmin && challenge.state === 'available' ? (
                <Press
                  accessibilityRole="button"
                  scaleTo={1}
                  onPress={() =>
                    challenges.mutate({
                      kind: 'household_challenge.activate',
                      instanceId: challenge.id,
                      householdId,
                    })
                  }>
                  <Txt
                    variant="caption"
                    tone="accent"
                    weight="700"
                    style={{ paddingHorizontal: space.sm, paddingVertical: space.xs }}>
                    Aktivieren
                  </Txt>
                </Press>
              ) : null}
              {isAdmin && (challenge.state === 'active' || challenge.state === 'completed') ? (
                <Press
                  accessibilityRole="button"
                  scaleTo={1}
                  onPress={() =>
                    challenges.mutate({
                      kind: 'household_challenge.cancel',
                      instanceId: challenge.id,
                      householdId,
                    })
                  }>
                  <Txt
                    variant="caption"
                    tone="secondary"
                    style={{ paddingHorizontal: space.sm, paddingVertical: space.xs }}>
                    Beenden
                  </Txt>
                </Press>
              ) : null}
            </View>
          );
        })
      )}

      <Txt
        variant="caption"
        tone="secondary"
        style={{ paddingHorizontal: space.sm, marginTop: space.md }}>
        Wochensummen ohne Namen. Wer was beigetragen hat, bleibt privat.
        {provisional ? ' Synchronisation läuft — Werte sind provisorisch.' : ''}
      </Txt>
    </View>
  );
}
