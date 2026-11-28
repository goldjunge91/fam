/**
 * Grok-Review #7: die Pending-Erkennung fuer Participation-Overlays laeuft
 * ueber die Participation-Zeilen-ID in der Outbox. Ein spaetes Opt-out nach
 * einer bestaetigten Server-Revision muss als ausstehend (provisional)
 * erkannt werden; ein Account-ID-Lookup wuerde es verfehlen.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { useGamificationParticipation } from '@/features/gamification/hooks/use-gamification-participation';
import type { SqlDatabase } from '@/lib/db/types';

const ACCOUNT_ID = 'account-1';
const PARTICIPATION_ROW_ID = 'participation-row-1';

let pendingOverlayEntityId: string | null = null;

const mockDbDouble = {
  getFirstAsync: (async (
    source: string,
    params?: readonly (string | number | null)[],
  ): Promise<Record<string, unknown> | null> => {
    if (source.includes('from gamification_personal_participation')) {
      return {
        id: PARTICIPATION_ROW_ID,
        state: 'enabled',
        participation_revision: 3,
      };
    }
    if (source.includes('from gamification_account_timezone_versions')) {
      return { timezone_name: 'UTC' };
    }
    if (source.includes('from outbox')) {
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
    defaultOptions: { queries: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('Grok-Review #7: spaetes Opt-out wird als provisional erkannt', () => {
  beforeEach(() => {
    pendingOverlayEntityId = null;
  });

  it('erkennt einen ausstehenden Overlay ueber die Participation-Zeilen-ID', async () => {
    pendingOverlayEntityId = PARTICIPATION_ROW_ID;

    const { result } = await renderHook(() => useGamificationParticipation(ACCOUNT_ID), {
      wrapper,
    });
    console.log('HOOK-RESULT', JSON.stringify(result.current?.data));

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
});
