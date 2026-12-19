import { useQuery } from '@tanstack/react-query';

import {
  gamificationHouseholdParticipationQueryKey,
  gamificationParticipationQueryKey,
} from '@/features/gamification/domain/query-keys';
import { getDatabase } from '@/lib/db/local-client';

/**
 * Participation-Zustaende aus dem lokalen Spiegel (Design 7 und 20).
 * `provisional` markiert den lokalen Pending-Overlay (Revision 0 oder ein
 * offener Outbox-Overlay), `unavailable` einen unlesbaren Store — beides
 * sichtbar getrennt vom bestaetigten Zustand.
 */

export type ParticipationState = 'enabled' | 'disabled';

export type GamificationParticipationView = {
  readonly personal: {
    readonly state: ParticipationState;
    readonly provisional: boolean;
  };
  readonly timezoneName: string | null;
  readonly isLoading: boolean;
  readonly isUnavailable: boolean;
};

export type HouseholdParticipationView = {
  readonly state: ParticipationState;
  readonly provisional: boolean;
  readonly membershipKnown: boolean;
  readonly timezoneName: string | null;
  readonly isLoading: boolean;
  readonly isUnavailable: boolean;
};

async function hasPendingParticipationOverlay(entityId: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `select count(*) as count from outbox
      where op = 'gamification_participation' and entity_id = ?`,
    [entityId],
  );
  return (row?.count ?? 0) > 0;
}

async function hasAnyPendingPersonalOverlay(accountId: string): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ entity_id: string }>(
    `select entity_id from outbox
      where op = 'gamification_participation'
        and entity = 'gamification_personal_participation'`,
  );
  if (row === null) return false;
  // Personal-Overlay gehoert immer dem aktiven Account (per-Account-DB).
  void accountId;
  return true;
}

export function useGamificationParticipation(accountId: string | undefined) {
  return useQuery({
    queryKey: accountId
      ? gamificationParticipationQueryKey(accountId)
      : (['gamification', 'participation', 'none'] as const),
    enabled: accountId !== undefined,
    networkMode: 'always',
    queryFn: async (): Promise<
      Omit<GamificationParticipationView, 'isLoading' | 'isUnavailable'>
    > => {
      const db = await getDatabase();
      const participation = await db.getFirstAsync<{
        id: string;
        state: string;
        participation_revision: number;
      }>(
        `select id, state, participation_revision
           from gamification_personal_participation where owner_account_id = ?`,
        [accountId as string],
      );
      const timezone = await db.getFirstAsync<{ timezone_name: string }>(
        `select timezone_name from gamification_account_timezone_versions
          where owner_account_id = ?
          order by effective_at desc, timezone_revision desc limit 1`,
        [accountId as string],
      );

      if (participation === null) {
        const pendingOverlay = await hasAnyPendingPersonalOverlay(accountId as string);
        return {
          personal: {
            state: pendingOverlay ? 'enabled' : 'disabled',
            provisional: pendingOverlay,
          },
          timezoneName: timezone?.timezone_name ?? null,
        };
      }

      // Grok-Review #7: die Outbox schluesselt Overlays ueber die
      // Participation-Zeilen-ID, nicht ueber den Account — sonst wirken
      // spaete Opt-outs nie als ausstehend.
      const provisional =
        participation.participation_revision === 0 ||
        (await hasPendingParticipationOverlay(participation.id));
      return {
        personal: {
          state: participation.state === 'enabled' ? 'enabled' : 'disabled',
          provisional,
        },
        timezoneName: timezone?.timezone_name ?? null,
      };
    },
  });
}

export function useHouseholdParticipation(
  accountId: string | undefined,
  householdId: string | undefined,
) {
  return useQuery({
    queryKey:
      accountId !== undefined && householdId !== undefined
        ? gamificationHouseholdParticipationQueryKey(accountId, householdId)
        : (['gamification', 'household-participation', 'none'] as const),
    enabled: accountId !== undefined && householdId !== undefined,
    networkMode: 'always',
    queryFn: async (): Promise<Omit<HouseholdParticipationView, 'isLoading' | 'isUnavailable'>> => {
      const db = await getDatabase();
      const membership = await db.getFirstAsync<{ id: string }>(
        `select id from households where id = ?`,
        [householdId as string],
      );
      const timezone = await db.getFirstAsync<{ timezone_name: string }>(
        `select timezone_name from gamification_household_timezone_versions
          where household_id = ?
          order by effective_at desc, timezone_revision desc limit 1`,
        [householdId as string],
      );
      const participation = await db.getFirstAsync<{
        id: string;
        state: string;
        participation_revision: number;
      }>(
        `select id, state, participation_revision
           from gamification_household_participation
          where owner_account_id = ? and household_id = ?`,
        [accountId as string, householdId as string],
      );

      const membershipKnown = membership !== null;
      if (participation === null) {
        return {
          state: 'disabled',
          provisional: false,
          membershipKnown,
          timezoneName: timezone?.timezone_name ?? null,
        };
      }
      const provisional =
        participation.participation_revision === 0 ||
        (await hasPendingParticipationOverlay(participation.id));
      return {
        state: participation.state === 'enabled' ? 'enabled' : 'disabled',
        provisional,
        membershipKnown,
        timezoneName: timezone?.timezone_name ?? null,
      };
    },
  });
}
