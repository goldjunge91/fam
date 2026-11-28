import { useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/layout/screen';
import { space } from '@/components/theme';
import { Button, Txt } from '@/constants/ui';
import {
  HubHeader,
  HubRow,
  HubSectionTitle,
  HubStrip,
  HubSwitchRow,
} from '@/features/gamification/components/hub';
import { useGamificationParticipationCommands } from '@/features/gamification/hooks/use-gamification-commands';

/**
 * Opt-in-Setup (Hub-Variante): erklaert Quellen, Eigentuemer, Sichtbarkeit,
 * Aufbewahrung, Reset, Streak, Protection und Legacy vor der Teilnahme
 * (Requirement 8.5). Die Switches fuehren Enable-Commands aus — keine
 * direkten Writes.
 */
export function GamificationSetupScreen({
  accountId,
  householdId,
  timezoneName,
  onActivated,
}: {
  accountId: string;
  householdId?: string;
  timezoneName: string | null;
  onActivated: () => void;
}) {
  const participation = useGamificationParticipationCommands(accountId);
  const [wantsPersonal, setWantsPersonal] = useState(true);
  const [wantsHousehold, setWantsHousehold] = useState(false);

  const busy = participation.isPending;

  async function activate() {
    if (wantsPersonal) {
      await participation.mutateAsync({ action: 'enable', target: { scope: 'personal' } });
    }
    if (wantsHousehold && householdId !== undefined) {
      await participation.mutateAsync({
        action: 'enable',
        target: { scope: 'household', householdId },
      });
    }
    onActivated();
  }

  return (
    <Screen
      title="Fortschritt"
      back={{ label: 'Einstellungen', href: '/settings' }}
      backStyle="icon">
      <HubHeader value="Fortschritt" sub="Freiwillig · abschaltbar · privat" />
      <HubStrip
        items={[
          { n: 6, c: 'Quellen' },
          { n: 0, c: 'Ranglisten' },
          { n: 2, c: 'Schutztage' },
          { n: '1×', c: 'Legacy' },
        ]}
      />

      <HubSectionTitle title="Regeln" />
      <View>
        <HubRow label="Zählt" value="Vorgänge, keine Nutzung" />
        <HubRow label="Haushaltswerte" value="Wochensummen" />
        <HubRow label="Mitgliedzuordnung" value="nie sichtbar" />
        <HubRow label="Gewicht, Kinder, App-Nutzung" value="nie" />
        <HubRow label="Reset" value="jederzeit" last />
      </View>

      <HubSectionTitle title="Teilnahme" />
      <View>
        <HubSwitchRow label="Persönlich" value={wantsPersonal} onValueChange={setWantsPersonal} />
        {householdId !== undefined ? (
          <HubSwitchRow
            label="Haushalt"
            value={wantsHousehold}
            onValueChange={setWantsHousehold}
            last
          />
        ) : null}
      </View>
      <Txt
        variant="caption"
        tone="secondary"
        style={{ paddingHorizontal: space.sm, marginTop: space.xs }}>
        Zeitzone {timezoneName ?? 'Gerät'} wird für deine Tage verwendet.
      </Txt>

      {participation.isError ? (
        <Txt
          variant="caption"
          tone="accent"
          style={{ paddingHorizontal: space.sm, marginTop: space.sm }}>
          {(participation.error as Error).message}
        </Txt>
      ) : null}

      <View style={{ paddingHorizontal: space.sm, marginTop: space.lg, gap: space.sm }}>
        <Button
          title="Aktivieren"
          variant="primary"
          full
          loading={busy}
          onPress={() => void activate()}
        />
        <Button title="Später" variant="secondary" full onPress={onActivated} />
      </View>
    </Screen>
  );
}
