import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { HubScreen } from '@/components/layout/hub-screen';
import { space } from '@/components/theme';
import { MenuButton } from '@/components/ui/menu-button';
import { IconButton, Press, Txt } from '@/constants/ui';
import { HubBar } from '@/features/gamification/components/hub';
import {
  type GamificationChallengeCommandInput,
  useGamificationChallengeCommands,
} from '@/features/gamification/hooks/use-gamification-commands';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';
import type { GamificationPersonalView } from '@/features/gamification/hooks/use-gamification-personal';

type Panel = 'achievements' | 'records' | 'challenges' | 'household';

const ACHIEVEMENTS = {
  'first-outcome': { label: 'Erster Vorgang', icon: '🎉', target: 1 },
  'household-helper-10': { label: 'Haushaltshelfer', icon: '🏠', target: 10 },
  'meal-logger-7': { label: 'Meal Logger', icon: '🍽️', target: 7 },
} as const;

const CHALLENGE_LABELS: Record<string, string> = {
  'household-week-rescue': 'Vorräte rechtzeitig retten',
  'household-week-cooking': 'Gemeinsam kochen',
  'household-week-consumption': 'Vorräte verbrauchen',
  'household-week-plan': 'Wochenplan erstellen',
  'household-week-shopping': 'Einkäufe abschließen',
  'household-week-zero-waste': 'Weniger verschwenden',
};

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const PIP_KEYS = ['first', 'second', 'third'] as const;

const styles = StyleSheet.create((theme) => ({
  safeContent: {
    paddingBottom: space.xl,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingTop: space.xs,
  },
  heroFlame: {
    alignSelf: 'center',
  },
  heroNumber: {
    color: theme.accent,
    fontVariant: ['tabular-nums'],
  },
  heroCaption: {
    marginTop: 2,
  },
  week: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingTop: space.lg,
  },
  day: {
    alignItems: 'center',
    gap: space.xs,
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.backgroundSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotActive: {
    backgroundColor: theme.accent,
  },
  dotToday: {
    borderWidth: 2,
    borderColor: theme.accent,
  },
  dotCheck: {
    color: theme.onAccent,
  },
  weekLabel: {
    alignSelf: 'center',
  },
  strip: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    marginTop: space.lg,
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
  },
  stripDivider: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
  },
  section: {
    marginTop: space.xl,
    marginBottom: space.sm,
    paddingHorizontal: space.lg,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  tile: {
    width: '48%',
    minHeight: 124,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
    borderRadius: theme.radius.md,
    backgroundColor: theme.backgroundElement,
    padding: space.md,
    justifyContent: 'space-between',
  },
  tileIcon: {
    alignSelf: 'flex-start',
  },
  tileProgress: {
    marginTop: space.xs,
  },
  pips: {
    flexDirection: 'row',
    gap: space.xs,
    marginTop: space.sm,
  },
  pip: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: theme.border,
  },
  pipActive: {
    backgroundColor: theme.accent,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: space.lg,
    gap: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.border,
  },
  rowValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  rowLabel: {
    flex: 1,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowDisabled: {
    opacity: 0.45,
  },
  detailTitle: {
    paddingHorizontal: space.lg,
    marginTop: space.md,
    marginBottom: space.lg,
  },
  detailGrid: {
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  challengeRow: {
    paddingVertical: space.md,
  },
  challengeAction: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: space.md,
  },
  empty: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
}));

export function GamificationProgressHub({
  accountId,
  householdId,
  personal,
  household,
  isHouseholdAdmin,
  onOpenDrawer,
}: {
  accountId: string;
  householdId?: string;
  personal: GamificationPersonalView | undefined;
  household: GamificationHouseholdView | undefined;
  isHouseholdAdmin: boolean;
  onOpenDrawer: () => void;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const challengeCommands = useGamificationChallengeCommands(accountId);
  const activeChallenges =
    household?.challenges.filter((item) => item.state === 'active').length ?? 0;
  const totalHouseholdActions = household?.week
    ? household.week.cooking +
      household.week.shopping +
      household.week.mealPlan +
      household.week.consume +
      household.week.recipes
    : 0;
  const unlocked = personal?.achievements.filter((item) => item.state === 'unlocked').length ?? 0;
  const todayIndex = (new Date().getDay() + 6) % 7;

  const header = panel
    ? {
        title: panelTitle(panel),
        leading: (
          <IconButton
            icon="arrow-left"
            onPress={() => setPanel(null)}
            accessibilityLabel="Zurück zu Fortschritt"
            size={44}
            iconSize={20}
          />
        ),
        align: 'start' as const,
      }
    : {
        title: 'Fortschritt',
        titleVariant: 'brand' as const,
        leading: <MenuButton onPress={onOpenDrawer} />,
        align: 'center' as const,
      };

  return (
    <HubScreen header={header} showProfile={panel === null}>
      <ScrollView contentContainerStyle={styles.safeContent}>
        {panel === null ? (
          <>
            <View style={styles.hero}>
              <Txt variant="glyphLarge" style={styles.heroFlame} accessibilityLabel="Streak">
                🔥
              </Txt>
              <View>
                <Txt variant="display" weight="800" style={styles.heroNumber}>
                  {personal?.currentStreak ?? 0}
                </Txt>
                <Txt variant="label" tone="secondary" style={styles.heroCaption}>
                  Tage in Folge
                </Txt>
              </View>
            </View>
            <WeekDots todayIndex={todayIndex} streak={personal?.currentStreak ?? 0} />
            <View style={styles.strip}>
              <StripCell value={personal?.xp ?? 0} label="XP" />
              <StripCell value={personal?.bestStreak ?? 0} label="Beste Streak" />
              <StripCell
                value={`${unlocked} / ${personal?.achievements.length ?? 0}`}
                label="Stufen"
                last
              />
            </View>

            <View style={styles.section}>
              <Txt variant="label" weight="700">
                Nächste Stufe
              </Txt>
            </View>
            <Press
              accessibilityRole="button"
              accessibilityLabel="Achievements öffnen"
              onPress={() => setPanel('achievements')}
              style={styles.tiles}>
              {(personal?.achievements ?? [])
                .filter((item) => item.state !== 'unlocked')
                .slice(0, 2)
                .map((item) => (
                  <AchievementTile key={item.definitionId} achievement={item} />
                ))}
              {personal?.achievements.every((item) => item.state === 'unlocked') ? (
                <Txt variant="caption" tone="secondary" style={styles.empty}>
                  Alle Stufen erreicht.
                </Txt>
              ) : null}
            </Press>

            <MenuRow
              label="Achievements"
              value={`${unlocked} / ${personal?.achievements.length ?? 0}`}
              onPress={() => setPanel('achievements')}
            />
            <MenuRow
              label="Rekorde"
              value={`${personal?.bestStreak ?? 0} Tage`}
              onPress={() => setPanel('records')}
            />
            <MenuRow
              label="Challenges"
              value={`${activeChallenges} aktiv`}
              onPress={() => setPanel('challenges')}
            />
            <MenuRow
              label="Haushalt"
              value={`${totalHouseholdActions} Vorgänge`}
              onPress={() => setPanel('household')}
              last
              disabled={householdId === undefined}
            />
          </>
        ) : (
          <DetailPanel
            panel={panel}
            personal={personal}
            household={household}
            householdId={householdId}
            isHouseholdAdmin={isHouseholdAdmin}
            onChallengeAction={(input) => challengeCommands.mutate(input)}
          />
        )}
      </ScrollView>
    </HubScreen>
  );
}

function WeekDots({ todayIndex, streak }: { todayIndex: number; streak: number }) {
  return (
    <View style={styles.week}>
      {WEEKDAYS.map((label, index) => {
        const distance = (todayIndex - index + 7) % 7;
        const active = streak > 0 && distance < Math.min(streak, 7);
        return (
          <View key={label} style={styles.day}>
            <View
              style={[
                styles.dot,
                active && styles.dotActive,
                index === todayIndex && styles.dotToday,
              ]}>
              {active ? (
                <Txt variant="caption" style={styles.dotCheck}>
                  ✓
                </Txt>
              ) : null}
            </View>
            <Txt variant="caption" tone="secondary" style={styles.weekLabel}>
              {label}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

function StripCell({
  value,
  label,
  last = false,
}: {
  value: string | number;
  label: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.stripCell, !last && styles.stripDivider]}>
      <Txt variant="title" weight="700" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
      <Txt variant="caption" tone="secondary">
        {label}
      </Txt>
    </View>
  );
}

function AchievementTile({
  achievement,
}: {
  achievement: GamificationPersonalView['achievements'][number];
}) {
  const meta = ACHIEVEMENTS[achievement.definitionId as keyof typeof ACHIEVEMENTS];
  const target = achievement.threshold || meta?.target || 1;
  const current = Math.min(achievement.current, target);
  const progress = target > 0 ? current / target : 0;
  const pips = Math.max(1, Math.min(3, Math.ceil(target / 10)));

  return (
    <View style={styles.tile}>
      <Txt variant="glyphLarge" style={styles.tileIcon}>
        {meta?.icon ?? '🏅'}
      </Txt>
      <View>
        <Txt variant="label" weight="700" numberOfLines={1}>
          {meta?.label ?? achievement.definitionId}
        </Txt>
        <Txt variant="caption" tone="secondary">
          {current >= target ? 'komplett' : `${current} / ${target}`}
        </Txt>
        <View style={styles.tileProgress}>
          <HubBar progress={progress} />
        </View>
      </View>
      <View style={styles.pips}>
        {PIP_KEYS.slice(0, pips).map((key, index) => (
          <View
            key={key}
            style={[styles.pip, index === 0 && current >= target && styles.pipActive]}
          />
        ))}
      </View>
    </View>
  );
}

function MenuRow({
  label,
  value,
  onPress,
  last = false,
  disabled = false,
}: {
  label: string;
  value: string;
  onPress: () => void;
  last?: boolean;
  disabled?: boolean;
}) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={[styles.row, last && styles.rowLast, disabled && styles.rowDisabled]}>
      <Txt variant="body" style={styles.rowLabel}>
        {label}
      </Txt>
      <View style={styles.rowValue}>
        <Txt variant="caption" tone="secondary">
          {value}
        </Txt>
        <Txt variant="body" tone="secondary">
          ›
        </Txt>
      </View>
    </Press>
  );
}

function DetailPanel({
  panel,
  personal,
  household,
  householdId,
  isHouseholdAdmin,
  onChallengeAction,
}: {
  panel: Panel;
  personal: GamificationPersonalView | undefined;
  household: GamificationHouseholdView | undefined;
  householdId?: string;
  isHouseholdAdmin: boolean;
  onChallengeAction: (input: GamificationChallengeCommandInput) => void;
}) {
  if (panel === 'achievements') {
    return (
      <>
        <DetailHeading
          value={`${personal?.achievements.filter((item) => item.state === 'unlocked').length ?? 0} / ${personal?.achievements.length ?? 0}`}
          sub="Stufen frei"
        />
        <SectionTitle title="Zu erreichen" />
        <View style={styles.detailGrid}>
          {(personal?.achievements ?? []).map((achievement) => (
            <AchievementTile key={achievement.definitionId} achievement={achievement} />
          ))}
        </View>
      </>
    );
  }

  if (panel === 'records') {
    return (
      <>
        <DetailHeading value={`${personal?.bestStreak ?? 0} Tage`} sub="deine längste Streak" />
        <SectionTitle title="Rekorde" />
        <ValueRow label="Längste Streak" value={`${personal?.bestStreak ?? 0} Tage`} />
        <ValueRow label="XP insgesamt" value={`${personal?.xp ?? 0} XP`} last />
      </>
    );
  }

  if (!householdId) {
    return (
      <Txt variant="body" tone="secondary" style={styles.empty}>
        Noch kein Haushalt verbunden.
      </Txt>
    );
  }

  const week = household?.week;
  const challenges = household?.challenges ?? [];
  const total = week
    ? week.cooking + week.shopping + week.mealPlan + week.consume + week.recipes
    : 0;

  return (
    <>
      <DetailHeading
        value={
          panel === 'household'
            ? `Woche ${week?.weekStart.slice(5) ?? '–'}`
            : `${challenges.filter((item) => item.state === 'active').length} aktiv`
        }
      />
      {panel === 'household' ? (
        <>
          <View style={styles.strip}>
            <StripCell value={total} label="Vorgänge" />
            <StripCell value={week?.activeDays ?? 0} label="Tage aktiv" />
            <StripCell value={challenges.length} label="Challenges" last />
          </View>
          <SectionTitle title="Vorgänge" />
          <ValueRow label="Kochen" value={`${week?.cooking ?? 0}`} />
          <ValueRow label="Einkaufen" value={`${week?.shopping ?? 0}`} />
          <ValueRow label="Wochenplan" value={`${week?.mealPlan ?? 0}`} />
          <ValueRow label="Verbrauch" value={`${week?.consume ?? 0}`} />
          <ValueRow label="Rezepte" value={`${week?.recipes ?? 0}`} last />
        </>
      ) : null}
      <SectionTitle title="Challenges" />
      {challenges.length === 0 ? (
        <Txt variant="caption" tone="secondary" style={styles.empty}>
          Keine aktiven Challenges.
        </Txt>
      ) : (
        challenges.map((challenge) => {
          const active = challenge.state === 'active' || challenge.state === 'completed';
          const label = CHALLENGE_LABELS[challenge.definitionId] ?? challenge.definitionId;
          return (
            <View key={challenge.id} style={[styles.row, styles.challengeRow]}>
              <View style={styles.rowLabel}>
                <Txt variant="body">{label}</Txt>
                <Txt variant="caption" tone="secondary">
                  {active
                    ? `${challenge.progress} von ${challenge.target}`
                    : `Ziel: ${challenge.target}`}
                </Txt>
                {active ? (
                  <HubBar
                    progress={challenge.target > 0 ? challenge.progress / challenge.target : 0}
                  />
                ) : null}
              </View>
              {isHouseholdAdmin ? (
                <Press
                  accessibilityRole="button"
                  onPress={() =>
                    onChallengeAction(
                      active
                        ? {
                            kind: 'household_challenge.cancel',
                            instanceId: challenge.id,
                            householdId,
                          }
                        : {
                            kind: 'household_challenge.activate',
                            instanceId: challenge.id,
                            householdId,
                          },
                    )
                  }
                  style={styles.challengeAction}>
                  <Txt variant="caption" tone="accent" weight="700">
                    {active ? 'Beenden' : 'Aktivieren'}
                  </Txt>
                </Press>
              ) : null}
            </View>
          );
        })
      )}
    </>
  );
}

function ValueRow({
  label,
  value,
  last = false,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, last && styles.rowLast]}>
      <Txt variant="body" style={styles.rowLabel}>
        {label}
      </Txt>
      <Txt variant="body" tone="secondary">
        {value}
      </Txt>
    </View>
  );
}

function DetailHeading({ value, sub }: { value: string; sub?: string }) {
  return (
    <View style={styles.detailTitle}>
      <Txt variant="display" weight="800">
        {value}
      </Txt>
      {sub ? (
        <Txt variant="label" tone="secondary">
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.section}>
      <Txt variant="label" weight="700">
        {title}
      </Txt>
    </View>
  );
}

function panelTitle(panel: Panel) {
  switch (panel) {
    case 'achievements':
      return 'Achievements';
    case 'records':
      return 'Rekorde';
    case 'challenges':
      return 'Challenges';
    case 'household':
      return 'Haushalt';
  }
}
