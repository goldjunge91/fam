/**
 * Grok-Review #7: die Pending-Erkennung fuer Participation-Overlays laeuft
 * ueber die Participation-Zeilen-ID in der Outbox. Ein spaetes Opt-out nach
 * einer bestaetigten Server-Revision muss als ausstehend (provisional)
 * erkannt werden; ein Account-ID-Lookup wuerde es verfehlen.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import {
  useGamificationParticipation,
  useHouseholdParticipation,
} from '@/features/gamification/hooks/use-gamification-participation';
import type { SqlDatabase } from '@/lib/db/types';

const ACCOUNT_ID = 'account-1';
const PARTICIPATION_ROW_ID = 'participation-row-1';

let pendingOverlayEntityId: string | null = null;
let personalParticipation: { id: string; state: string; participation_revision: number } | null = {
  id: PARTICIPATION_ROW_ID,
  state: 'enabled',
  participation_revision: 3,
};
let householdExists = false;
let householdParticipation: { id: string; state: string; participation_revision: number } | null =
  null;
let hasPendingPersonalOverlay = false;
let timezoneName: string | null = 'UTC';

const mockDbDouble = {
  getFirstAsync: (async (
    source: string,
    params?: readonly (string | number | null)[],
  ): Promise<Record<string, unknown> | null> => {
    if (source.includes('from gamification_personal_participation')) {
      return personalParticipation;
    }
    if (source.includes('from gamification_account_timezone_versions')) {
      return timezoneName === null ? null : { timezone_name: timezoneName };
    }
    if (source.includes('from households')) {
      return householdExists ? { id: 'household-1' } : null;
    }
    if (source.includes('from gamification_household_participation')) {
      return householdParticipation;
    }
    if (source.includes('from outbox')) {
      if (source.includes("entity = 'gamification_personal_participation'")) {
        return hasPendingPersonalOverlay ? { entity_id: 'outbox-row' } : null;
      }
      // Der Lookup muss mit der Participation-Zeilen-ID erfolgen (params[0]).
      return { count: params?.[0] === pendingOverlayEntityId ? 1 : 0 };
    }
    return null;
  }) as SqlDatabase['getFirstAsync'],
};

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn(async () => mockDbDouble),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('Grok-Review #7: spaetes Opt-out wird als provisional erkannt', () => {
  beforeEach(() => {
    pendingOverlayEntityId = null;
    personalParticipation = {
      id: PARTICIPATION_ROW_ID,
      state: 'enabled',
      participation_revision: 3,
    };
    householdExists = false;
    householdParticipation = null;
    hasPendingPersonalOverlay = false;
    timezoneName = 'UTC';
  });

  it('erkennt einen ausstehenden Overlay ueber die Participation-Zeilen-ID', async () => {
    pendingOverlayEntityId = PARTICIPATION_ROW_ID;

    const { result } = await renderHook(() => useGamificationParticipation(ACCOUNT_ID), {
      wrapper,
    });
    await waitFor(() => {
      expect(result.current.data?.personal.provisional).toBe(true);
    });
    expect(result.current.data?.personal.state).toBe('enabled');
  });

  it('ohne Overlay bleibt der bestaetigte Stand nicht provisional', async () => {
    const { result } = await renderHook(() => useGamificationParticipation(ACCOUNT_ID), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.data?.personal.provisional).toBe(false);
    });
  });

  it('behandelt Revision null als provisional und zeigt disabled Participation', async () => {
    personalParticipation = {
      id: PARTICIPATION_ROW_ID,
      state: 'disabled',
      participation_revision: 0,
    };
    const { result } = await renderHook(() => useGamificationParticipation(ACCOUNT_ID), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.data?.personal).toEqual({ state: 'disabled', provisional: true });
    });
  });

  it('liest einen offenen Opt-in-Overlay ohne vorhandene Teilnahme', async () => {
    personalParticipation = null;
    hasPendingPersonalOverlay = true;
    timezoneName = null;

    const { result } = await renderHook(() => useGamificationParticipation(ACCOUNT_ID), {
      wrapper,
    });
    await waitFor(() => {
      expect(result.current.data?.personal).toEqual({ state: 'enabled', provisional: true });
      expect(result.current.data?.timezoneName).toBeNull();
    });
  });

  it('unterscheidet bekannte Membership und aktive Haushaltsteilnahme', async () => {
    householdExists = true;
    householdParticipation = {
      id: 'household-participation-1',
      state: 'disabled',
      participation_revision: 2,
    };
    const { result } = await renderHook(
      () => useHouseholdParticipation(ACCOUNT_ID, 'household-1'),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current.data).toEqual({
        state: 'disabled',
        provisional: false,
        membershipKnown: true,
        timezoneName: null,
      });
    });

    householdParticipation = {
      id: 'household-participation-1',
      state: 'enabled',
      participation_revision: 3,
    };
    pendingOverlayEntityId = 'household-participation-1';
    const active = await renderHook(() => useHouseholdParticipation(ACCOUNT_ID, 'household-1'), {
      wrapper,
    });
    await waitFor(() => {
      expect(active.result.current.data).toEqual({
        state: 'enabled',
        provisional: true,
        membershipKnown: true,
        timezoneName: null,
      });
    });
  });
});
