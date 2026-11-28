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
import type { GamificationPersonalView } from '@/features/gamification/hooks/use-gamification-personal';

const ACHIEVEMENT_LABELS: Record<string, string> = {
  'first-outcome': 'Erster Vorgang',
  'household-helper-10': 'Haushaltshelfer',
  'meal-logger-7': 'Meal Logger',
};

const CHALLENGE_STATE_PILLS: Record<string, { label: string; tone: 'ok' | 'warn' | 'off' }> = {
  completed: { label: 'geschafft', tone: 'ok' },
  left: { label: 'eingefroren', tone: 'off' },
  expired: { label: 'eingefroren', tone: 'off' },
};

/**
 * Persoenlicher Hub (Variante C): XP-Kopf, KPI-Strip, Achievements und
 * Private Challenges mit ihren erlaubten eigenen Instance-Aktionen
 * (start/leave/reset). Provisional wird sichtbar markiert.
 */
export function GamificationPersonalScreen({
  accountId,
  view,
  provisional,
}: {
  accountId: string;
  view: GamificationPersonalView;
  provisional: boolean;
}) {
  const challenges = useGamificationChallengeCommands(accountId);

  return (
    <View>
      <HubHeader
        value={`${view.xp} XP`}
        sub={`Streak ${view.currentStreak} 🔥 · Best ${view.bestStreak} · ${view.protectionAvailable} Schutztage frei`}
      />
      <HubStrip
        items={[
          { n: view.xp, c: 'XP' },
          { n: view.currentStreak, c: 'Streak' },
          { n: view.bestStreak, c: 'Best' },
          { n: view.protectionAvailable, c: 'Schutz' },
        ]}
      />

      <HubSectionTitle title="Achievements" />
      <View>
        {view.achievements.map((achievement, index) => (
          <View key={achievement.definitionId}>
            {achievement.state === 'unlocked' ? (
              <HubRow
                label={ACHIEVEMENT_LABELS[achievement.definitionId] ?? achievement.definitionId}
                pill="frei"
                pillTone="ok"
                last={index === view.achievements.length - 1}
              />
            ) : (
              <>
                <HubRow
                  label={ACHIEVEMENT_LABELS[achievement.definitionId] ?? achievement.definitionId}
                  value={`${achievement.current} / ${achievement.threshold}`}
                  pill={achievement.current === 0 ? 'gesperrt' : undefined}
                  pillTone="off"
                />
                <HubBar
                  progress={
                    achievement.threshold > 0 ? achievement.current / achievement.threshold : 0
                  }
                />
              </>
            )}
          </View>
        ))}
      </View>

      <HubSectionTitle title="Challenges" />
      {view.privateChallenges.length === 0 ? (
        <Txt variant="caption" tone="secondary" style={{ paddingHorizontal: space.sm }}>
          Noch keine privaten Challenges.
        </Txt>
      ) : (
        view.privateChallenges.map((challenge, index) => {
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
                last={index === view.privateChallenges.length - 1}
              />
              {challenge.state === 'active' || challenge.state === 'completed' ? (
                <HubBar
                  progress={challenge.target > 0 ? challenge.progress / challenge.target : 0}
                />
              ) : null}
              {challenge.state === 'available' ? (
                <Press
                  accessibilityRole="button"
                  scaleTo={1}
                  onPress={() =>
                    challenges.mutate({ kind: 'private_challenge.start', instanceId: challenge.id })
                  }>
                  <Txt
                    variant="caption"
                    tone="accent"
                    weight="700"
                    style={{ paddingHorizontal: space.sm, paddingVertical: space.xs }}>
                    Starten
                  </Txt>
                </Press>
              ) : null}
            </View>
          );
        })
      )}

      {provisional ? (
        <View style={{ paddingHorizontal: space.sm, marginTop: space.md }}>
          <Txt variant="caption" tone="secondary">
            Synchronisation läuft — Werte sind provisorisch.
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
