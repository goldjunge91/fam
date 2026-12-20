import { useEffect, useRef } from 'react';

import { useSession } from '@/features/auth/session-provider';
import { useGamificationParticipationCommands } from '@/features/gamification/hooks/use-gamification-commands';
import {
  useGamificationParticipation,
  useHouseholdParticipation,
} from '@/features/gamification/hooks/use-gamification-participation';
import { useOptionalActiveHousehold } from '@/features/household/active-household-provider';
import { useHouseholdMembers } from '@/features/household/api';

/** Enrolls each account and current household once after local account bootstrap. */
export function GamificationParticipationBootstrap() {
  const accountId = useSession().session?.user.id;
  const householdId = useOptionalActiveHousehold()?.activeHousehold?.id;
  const personal = useGamificationParticipation(accountId);
  const household = useHouseholdParticipation(accountId, householdId);
  const members = useHouseholdMembers(householdId ?? '', household.data?.timezoneName === null);
  const commands = useGamificationParticipationCommands(accountId);
  const enrolled = useRef(new Set<string>());
  const previousAccountId = useRef(accountId);

  useEffect(() => {
    if (previousAccountId.current === accountId) return;
    enrolled.current.clear();
    previousAccountId.current = accountId;
  }, [accountId]);

  useEffect(() => {
    if (!accountId || !personal.data || personal.isError) return;

    const personalKey = `personal:${accountId}`;
    if (
      personal.data.personal.state !== 'enabled' &&
      !personal.data.personal.provisional &&
      !enrolled.current.has(personalKey)
    ) {
      enrolled.current.add(personalKey);
      commands.mutate(
        { action: 'enable', target: { scope: 'personal' } },
        { onError: () => enrolled.current.delete(personalKey) },
      );
    }

    if (
      householdId &&
      household.data?.membershipKnown &&
      household.data.state !== 'enabled' &&
      !household.data.provisional
    ) {
      const isAdmin = members.data?.some(
        (member) => member.user_id === accountId && member.role === 'admin',
      );
      const initializeTimezone = household.data.timezoneName === null;
      if (initializeTimezone && !isAdmin) return;

      const householdKey = `household:${accountId}:${householdId}`;
      if (!enrolled.current.has(householdKey)) {
        enrolled.current.add(householdKey);
        commands.mutate(
          {
            action: 'enable',
            target: { scope: 'household', householdId, initializeTimezone },
          },
          { onError: () => enrolled.current.delete(householdKey) },
        );
      }
    }
  }, [
    accountId,
    commands,
    household.data,
    householdId,
    members.data,
    personal.data,
    personal.isError,
  ]);

  return null;
}
