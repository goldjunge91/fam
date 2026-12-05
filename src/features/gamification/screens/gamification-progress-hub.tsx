import type { TFunction } from 'i18next';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { BackButton } from '@/components/layout/back-button';
import { HubScreen } from '@/components/layout/hub-screen';
import { space } from '@/components/theme';
import { IconButton, Press, Txt } from '@/constants/ui';
import { HubBar } from '@/features/gamification/components/hub';
import { getAchievementMeta, getChallengeLabel } from '@/features/gamification/domain/labels';
import type { GamificationHouseholdView } from '@/features/gamification/hooks/use-gamification-household';
import type { GamificationPersonalView } from '@/features/gamification/hooks/use-gamification-personal';

type Panel = 'achievements' | 'records' | 'challenges' | 'household';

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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  challengeRow: {
    paddingVertical: space.md,
  },
  empty: {
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
}));

export function GamificationProgressHub({
  householdId,
  personal,
  household,
}: {
  householdId?: string;
  personal: GamificationPersonalView | undefined;
  household: GamificationHouseholdView | undefined;
}) {
  const { t } = useTranslation();
  const [panel, setPanel] = useState<Panel | null>(null);
  const currentStreak = personal?.currentStreak ?? 0;
  const bestStreak = personal?.bestStreak ?? 0;
  const xp = personal?.xp ?? 0;
  const achievementCount = personal?.achievements.length ?? 0;
  const activeChallenges =
    household?.challenges.filter((item) => item.state === 'active' || item.state === 'available')
      .length ?? 0;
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
        title: panelTitle(t, panel),
        leading: (
          <IconButton
            icon="arrow-left"
            onPress={() => setPanel(null)}
            accessibilityLabel={t('gamification.backToHub')}
            size={44}
            iconSize={20}
          />
        ),
        align: 'start' as const,
      }
    : {
        title: t('gamification.title'),
        titleVariant: 'brand' as const,
        leading: <BackButton label={t('navigation.features.overview')} href="/" variant="arrow" />,
        align: 'center' as const,
      };

  return (
    <HubScreen header={header} showProfile={panel === null}>
      <ScrollView contentContainerStyle={styles.safeContent}>
        {panel === null ? (
          <>
            <View style={styles.hero}>
              <Txt
                variant="glyphLarge"
                style={styles.heroFlame}
                accessibilityLabel={t('gamification.streak.iconLabel')}>
                🔥
              </Txt>
              <View>
                <Txt variant="display" weight="800" style={styles.heroNumber}>
                  {currentStreak}
                </Txt>
                <Txt variant="body" tone="secondary" style={styles.heroCaption}>
                  {t('gamification.streak.daysInARow', { count: currentStreak })}
                </Txt>
              </View>
            </View>
            <WeekDots todayIndex={todayIndex} streak={currentStreak} />
            <View style={styles.strip}>
              <StripCell value={xp} label={t('gamification.strip.xp')} />
              <StripCell value={bestStreak} label={t('gamification.strip.bestStreak')} />
              <StripCell
                value={t('gamification.achievements.progress', {
                  current: unlocked,
                  target: achievementCount,
                })}
                label={t('gamification.strip.levels')}
                last
              />
            </View>

            <View style={styles.section}>
              <Txt variant="body" weight="700">
                {t('gamification.achievements.nextLevel')}
              </Txt>
            </View>
            <Press
              accessibilityRole="button"
              accessibilityLabel={t('gamification.achievements.openAccessibility')}
              onPress={() => setPanel('achievements')}
              style={styles.tiles}>
              {(personal?.achievements ?? [])
                .filter((item) => item.state !== 'unlocked')
                .slice(0, 2)
                .map((item) => (
                  <AchievementTile key={item.definitionId} achievement={item} />
                ))}
              {personal?.achievements.every((item) => item.state === 'unlocked') ? (
                <Txt variant="body" tone="secondary" style={styles.empty}>
                  {t('gamification.achievements.allReached')}
                </Txt>
              ) : null}
            </Press>

            <MenuRow
              label={t('gamification.menu.achievements')}
              value={t('gamification.achievements.progress', {
                current: unlocked,
                target: achievementCount,
              })}
              onPress={() => setPanel('achievements')}
            />
            <MenuRow
              label={t('gamification.menu.records')}
              value={t('gamification.streak.daysCount', { count: bestStreak })}
              onPress={() => setPanel('records')}
            />
            <MenuRow
              label={t('gamification.menu.challenges')}
              value={t('gamification.menu.activeChallenges', {
                active: activeChallenges,
                total: activeChallenges,
              })}
              largeValue
              onPress={() => setPanel('challenges')}
            />
            <MenuRow
              label={t('gamification.menu.household')}
              value={t('gamification.menu.actionsCount', { count: totalHouseholdActions })}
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
          />
        )}
      </ScrollView>
    </HubScreen>
  );
}

function WeekDots({ todayIndex, streak }: { todayIndex: number; streak: number }) {
  const { t } = useTranslation();
  const weekdays = [
    { key: 'mon', label: t('gamification.weekdays.mon') },
    { key: 'tue', label: t('gamification.weekdays.tue') },
    { key: 'wed', label: t('gamification.weekdays.wed') },
    { key: 'thu', label: t('gamification.weekdays.thu') },
    { key: 'fri', label: t('gamification.weekdays.fri') },
    { key: 'sat', label: t('gamification.weekdays.sat') },
    { key: 'sun', label: t('gamification.weekdays.sun') },
  ] as const;

  return (
    <View style={styles.week}>
      {weekdays.map(({ key, label }, index) => {
        const distance = (todayIndex - index + 7) % 7;
        const active = streak > 0 && distance < Math.min(streak, 7);
        return (
          <View key={key} style={styles.day}>
            <View
              style={[
                styles.dot,
                active && styles.dotActive,
                index === todayIndex && styles.dotToday,
              ]}>
              {active ? (
                <Txt variant="body" style={styles.dotCheck}>
                  ✓
                </Txt>
              ) : null}
            </View>
            <Txt variant="body" tone="secondary" style={styles.weekLabel}>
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
      <Txt variant="body" tone="secondary">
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
  const { t } = useTranslation();
  const meta = getAchievementMeta(t, achievement.definitionId);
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
        <Txt variant="body" weight="700" numberOfLines={1}>
          {meta?.label ?? achievement.definitionId}
        </Txt>
        <Txt variant="body" tone="secondary">
          {current >= target
            ? t('gamification.achievements.completed')
            : t('gamification.achievements.progress', { current, target })}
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
  largeValue = false,
}: {
  label: string;
  value: string;
  onPress: () => void;
  last?: boolean;
  disabled?: boolean;
  largeValue?: boolean;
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
        <Txt variant="body" tone="secondary" weight={largeValue ? '700' : undefined}>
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
}: {
  panel: Panel;
  personal: GamificationPersonalView | undefined;
  household: GamificationHouseholdView | undefined;
  householdId?: string;
}) {
  const { t } = useTranslation();

  if (panel === 'achievements') {
    const unlockedCount =
      personal?.achievements.filter((item) => item.state === 'unlocked').length ?? 0;
    const totalCount = personal?.achievements.length ?? 0;

    return (
      <>
        <DetailHeading
          value={t('gamification.achievements.progress', {
            current: unlockedCount,
            target: totalCount,
          })}
          sub={t('gamification.achievements.unlockedSub')}
        />
        <SectionTitle title={t('gamification.achievements.toUnlock')} />
        <View style={styles.detailGrid}>
          {(personal?.achievements ?? []).map((achievement) => (
            <AchievementTile key={achievement.definitionId} achievement={achievement} />
          ))}
        </View>
      </>
    );
  }

  if (panel === 'records') {
    const bestStreak = personal?.bestStreak ?? 0;
    const xp = personal?.xp ?? 0;

    return (
      <>
        <DetailHeading
          value={t('gamification.streak.daysCount', { count: bestStreak })}
          sub={t('gamification.streak.longestStreakSub')}
        />
        <SectionTitle title={t('gamification.records.title')} />
        <ValueRow
          label={t('gamification.records.longestStreak')}
          value={t('gamification.streak.daysCount', { count: bestStreak })}
        />
        <ValueRow
          label={t('gamification.records.totalXp')}
          value={t('gamification.records.xpValue', { count: xp })}
          last
        />
      </>
    );
  }

  if (!householdId) {
    return (
      <Txt variant="body" tone="secondary" style={styles.empty}>
        {t('gamification.household.notConnected')}
      </Txt>
    );
  }

  const week = household?.week;
  const challenges = household?.challenges ?? [];
  const total = week
    ? week.cooking + week.shopping + week.mealPlan + week.consume + week.recipes
    : 0;
  const activeChallengeCount = challenges.filter(
    (item) => item.state === 'active' || item.state === 'available',
  ).length;

  return (
    <>
      <DetailHeading
        value={
          panel === 'household'
            ? week
              ? t('gamification.household.weekTitle', { week: week.weekStart.slice(5) })
              : t('gamification.household.weekEmpty')
            : t('gamification.challenges.activeHeading', { count: activeChallengeCount })
        }
      />
      {panel === 'household' ? (
        <>
          <View style={styles.strip}>
            <StripCell value={total} label={t('gamification.strip.actions')} />
            <StripCell value={week?.activeDays ?? 0} label={t('gamification.strip.daysActive')} />
            <StripCell value={challenges.length} label={t('gamification.strip.challenges')} last />
          </View>
          <SectionTitle title={t('gamification.household.actionsSection')} />
          <ValueRow
            label={t('gamification.household.categories.cooking')}
            value={`${week?.cooking ?? 0}`}
          />
          <ValueRow
            label={t('gamification.household.categories.shopping')}
            value={`${week?.shopping ?? 0}`}
          />
          <ValueRow
            label={t('gamification.household.categories.mealPlan')}
            value={`${week?.mealPlan ?? 0}`}
          />
          <ValueRow
            label={t('gamification.household.categories.consume')}
            value={`${week?.consume ?? 0}`}
          />
          <ValueRow
            label={t('gamification.household.categories.recipes')}
            value={`${week?.recipes ?? 0}`}
            last
          />
        </>
      ) : null}
      <SectionTitle title={t('gamification.challenges.sectionTitle')} />
      {challenges.length === 0 ? (
        <Txt variant="body" tone="secondary" style={styles.empty}>
          {t('gamification.challenges.empty')}
        </Txt>
      ) : (
        challenges.map((challenge) => {
          const active =
            challenge.state === 'active' ||
            challenge.state === 'available' ||
            challenge.state === 'completed';
          const label = getChallengeLabel(t, challenge.definitionId);
          return (
            <View key={challenge.id} style={[styles.row, styles.challengeRow]}>
              <View style={styles.rowLabel}>
                <Txt variant="body">{label}</Txt>
                <Txt variant="body" tone="secondary">
                  {active
                    ? t('gamification.challenges.progressOf', {
                        progress: challenge.progress,
                        target: challenge.target,
                      })
                    : t('gamification.challenges.goal', { target: challenge.target })}
                </Txt>
                {active ? (
                  <HubBar
                    progress={challenge.target > 0 ? challenge.progress / challenge.target : 0}
                  />
                ) : null}
              </View>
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
        <Txt variant="body" tone="secondary">
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}

function SectionTitle({ title }: { title: string }) {
  return (
    <View style={styles.section}>
      <Txt variant="body" weight="700">
        {title}
      </Txt>
    </View>
  );
}

function panelTitle(t: TFunction, panel: Panel) {
  switch (panel) {
    case 'achievements':
      return t('gamification.panels.achievements');
    case 'records':
      return t('gamification.panels.records');
    case 'challenges':
      return t('gamification.panels.challenges');
    case 'household':
      return t('gamification.panels.household');
  }
}
