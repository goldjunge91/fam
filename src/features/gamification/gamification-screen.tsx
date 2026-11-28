import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { Screen } from '@/components/layout/screen';
import { space } from '@/components/theme';
import { Press, Txt } from '@/constants/ui';
import { useSession } from '@/features/auth/session-provider';
import { HubRow, HubSectionTitle } from '@/features/gamification/components/hub';
import {
  useGamificationParticipationCommands,
  useGamificationPersonalReset,
} from '@/features/gamification/hooks/use-gamification-commands';
import { useGamificationHousehold } from '@/features/gamification/hooks/use-gamification-household';
import {
  useGamificationParticipation,
  useHouseholdParticipation,
} from '@/features/gamification/hooks/use-gamification-participation';
import { useGamificationPersonal } from '@/features/gamification/hooks/use-gamification-personal';
import { GamificationHouseholdScreen } from '@/features/gamification/screens/gamification-household-screen';
import { GamificationPersonalScreen } from '@/features/gamification/screens/gamification-personal-screen';
import { GamificationSetupScreen } from '@/features/gamification/screens/gamification-setup-screen';
import { useOptionalActiveHousehold } from '@/features/household/active-household-provider';
import { useHouseholdMembers } from '@/features/household/api';
import {
  claimCompletionFeedbackByDigest,
  listCompletionFeedbackCandidates,
} from '@/lib/storage/installation-feedback-store';
import { celebrate } from './celebration';

const styles = StyleSheet.create((theme) => ({
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: 8,
    overflow: 'hidden',
    marginHorizontal: space.sm,
    marginTop: space.sm,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.sm,
  },
  segmentButtonActive: {
    backgroundColor: theme.accent,
  },
  stateNote: {
    paddingHorizontal: space.sm,
    marginTop: space.lg,
    gap: space.sm,
  },
}));

type HubTab = 'personal' | 'household';

/**
 * Ein Einstieg (Variante C): Opt-in-Setup, persoenlicher Hub und
 * Household-Hub hinter einer Segmentwahl. Jede Flaeche folgt Membership,
 * Participation, Ownership und Status (confirmed/provisional/unavailable).
 */
export function GamificationScreen() {
  const { session } = useSession();
  const accountId = session?.user.id;
  const householdContext = useOptionalActiveHousehold();
  const householdId = householdContext?.activeHousehold?.id;

  const participation = useGamificationParticipation(accountId);
  const householdParticipation = useHouseholdParticipation(accountId, householdId);

  const [setupDone, setSetupDone] = useState(false);
  const [tab, setTab] = useState<HubTab>('personal');

  // Completion Feedback nur ueber den Marker-Store (Task 16.2/18.2):
  // Kandidaten des Accounts einmalig pro Installation verbrauchen.
  useEffect(() => {
    if (!accountId) return;
    let cancelled = false;
    void (async () => {
      const candidates = await listCompletionFeedbackCandidates(accountId);
      for (const digest of candidates) {
        if (cancelled) return;
        const claimed = await claimCompletionFeedbackByDigest(digest, accountId);
        if (claimed) celebrate('✓ Verbucht · +10 XP');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId]);

  if (!accountId) {
    return (
      <Screen
        title="Fortschritt"
        back={{ label: 'Einstellungen', href: '/settings' }}
        backStyle="icon">
        <View style={styles.stateNote}>
          <Txt variant="body" tone="secondary">
            Kein aktiver Account.
          </Txt>
        </View>
      </Screen>
    );
  }

  if (participation.isError) {
    return (
      <Screen
        title="Fortschritt"
        back={{ label: 'Einstellungen', href: '/settings' }}
        backStyle="icon">
        <View style={styles.stateNote}>
          <Txt variant="body" tone="secondary">
            Der lokale Fortschritts-Speicher ist nicht lesbar. Deine Vorgänge bleiben unverändert.
          </Txt>
        </View>
      </Screen>
    );
  }

  const personalEnabled =
    participation.data?.personal.state === 'enabled' ||
    (participation.data?.personal.provisional ?? false);

  if (!personalEnabled && !setupDone) {
    return (
      <GamificationSetupScreen
        accountId={accountId}
        householdId={householdId}
        timezoneName={participation.data?.timezoneName ?? null}
        onActivated={() => setSetupDone(true)}
      />
    );
  }

  return (
    <Screen
      title="Fortschritt"
      back={{ label: 'Einstellungen', href: '/settings' }}
      backStyle="icon">
      <SegmentedTab tab={tab} onChange={setTab} householdId={householdId} />
      {tab === 'personal' ? (
        <PersonalHub
          accountId={accountId}
          provisional={participation.data?.personal.provisional ?? false}
        />
      ) : (
        <HouseholdHub
          accountId={accountId}
          householdId={householdId}
          membershipKnown={householdParticipation.data?.membershipKnown ?? false}
          enabled={householdParticipation.data?.state === 'enabled'}
          provisional={householdParticipation.data?.provisional ?? false}
        />
      )}
      <SettingsSection accountId={accountId} householdId={householdId} />
    </Screen>
  );
}

function SegmentedTab({
  tab,
  onChange,
  householdId,
}: {
  tab: HubTab;
  onChange: (next: HubTab) => void;
  householdId?: string;
}) {
  if (householdId === undefined) return null;
  return (
    <View style={styles.segmented}>
      <SegmentButton
        label="Persönlich"
        active={tab === 'personal'}
        onPress={() => onChange('personal')}
      />
      <SegmentButton
        label="Haushalt"
        active={tab === 'household'}
        onPress={() => onChange('household')}
      />
    </View>
  );
}

function SegmentButton({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      scaleTo={1}
      containerStyle={active ? styles.segmentButtonActive : undefined}
      style={styles.segmentButton}>
      <Txt variant="caption" weight="700" tone={active ? 'onAccent' : undefined}>
        {label}
      </Txt>
    </Press>
  );
}

function PersonalHub({ accountId, provisional }: { accountId: string; provisional: boolean }) {
  const personal = useGamificationPersonal(accountId);
  if (personal.isPending) return null;
  if (personal.isError || personal.data === undefined) {
    return (
      <View style={styles.stateNote}>
        <Txt variant="body" tone="secondary">
          Der lokale Fortschritts-Speicher ist nicht lesbar. Deine Vorgänge bleiben unverändert.
        </Txt>
      </View>
    );
  }
  return (
    <GamificationPersonalScreen
      accountId={accountId}
      view={personal.data}
      provisional={provisional}
    />
  );
}

function HouseholdHub({
  accountId,
  householdId,
  membershipKnown,
  enabled,
  provisional,
}: {
  accountId: string;
  householdId?: string;
  membershipKnown: boolean;
  enabled: boolean;
  provisional: boolean;
}) {
  const household = useGamificationHousehold(
    enabled ? accountId : undefined,
    enabled ? householdId : undefined,
  );
  const members = useHouseholdMembers(enabled ? (householdId ?? '') : '');
  const isAdmin =
    members.data?.some((member) => member.user_id === accountId && member.role === 'admin') ??
    false;

  if (householdId === undefined) return null;
  if (!membershipKnown || !enabled) {
    return (
      <View style={styles.stateNote}>
        <Txt variant="body" tone="secondary">
          Haushalts-Fortschritt ist ausgeblendet. Die Teilnahme lässt sich in den Einstellungen
          aktivieren.
        </Txt>
      </View>
    );
  }
  if (household.isPending) return null;
  if (household.isError || household.data === undefined) {
    return (
      <View style={styles.stateNote}>
        <Txt variant="body" tone="secondary">
          Der lokale Fortschritts-Speicher ist nicht lesbar.
        </Txt>
      </View>
    );
  }
  return (
    <GamificationHouseholdScreen
      accountId={accountId}
      householdId={householdId}
      view={household.data}
      isAdmin={isAdmin}
      provisional={provisional}
    />
  );
}

function SettingsSection({ accountId, householdId }: { accountId: string; householdId?: string }) {
  const commands = useGamificationParticipationCommands(accountId);
  const reset = useGamificationPersonalReset(accountId);

  return (
    <View style={{ marginTop: space.xl }}>
      <HubSectionTitle title="Einstellungen" />
      <HubRow
        label="Teilnahme beenden"
        right={
          <Press
            accessibilityRole="button"
            scaleTo={1}
            onPress={() => commands.mutate({ action: 'disable', target: { scope: 'personal' } })}>
            <Txt variant="caption" tone="secondary">
              Opt-out
            </Txt>
          </Press>
        }
      />
      <HubRow
        label="Fortschritt löschen (Reset)"
        last
        right={
          <Press accessibilityRole="button" scaleTo={1} onPress={() => reset.mutate()}>
            <Txt variant="caption" tone="secondary">
              Reset
            </Txt>
          </Press>
        }
      />
      {householdId !== undefined ? (
        <HubRow
          label="Haushalt-Teilnahme beenden"
          last
          right={
            <Press
              accessibilityRole="button"
              scaleTo={1}
              onPress={() =>
                commands.mutate({ action: 'disable', target: { scope: 'household', householdId } })
              }>
              <Txt variant="caption" tone="secondary">
                Opt-out
              </Txt>
            </Press>
          }
        />
      ) : null}
    </View>
  );
}
