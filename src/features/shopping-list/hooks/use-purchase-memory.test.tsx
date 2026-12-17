import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { enqueueMutationStepsInExclusiveTransaction } from '@/lib/db/outbox';
import type { SqlDatabase } from '@/lib/db/types';
import { triggerHouseholdSync } from '@/lib/sync/sync-runner';
import { addRestockItems } from '../domain-logik/add-restock-items';
import { type PurchaseMemory, readPurchaseMemory } from '../domain-logik/purchase-memory';
import { applyShoppingRunCounteraction } from '../domain-logik/shopping-run';
import { setRestockFeedback } from '../preferences/restock-feedback';
import { usePurchaseAction, usePurchaseMemory } from './use-purchase-memory';

const mockDb: SqlDatabase = {
  execAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: async () => null,
  withExclusiveTransactionAsync: jest.fn(),
};

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn(() => 'operation-id') }));
jest.mock('@/lib/db/local-client', () => ({ getDatabase: async () => mockDb }));
jest.mock('@/lib/db/outbox', () => ({ enqueueMutationStepsInExclusiveTransaction: jest.fn() }));
jest.mock('@/lib/sync/sync-runner', () => ({ triggerHouseholdSync: jest.fn() }));
jest.mock('../domain-logik/add-restock-items', () => ({ addRestockItems: jest.fn() }));
jest.mock('../domain-logik/purchase-memory', () => ({ readPurchaseMemory: jest.fn() }));
jest.mock('../domain-logik/shopping-run', () => ({ applyShoppingRunCounteraction: jest.fn() }));
jest.mock('../preferences/restock-feedback', () => ({ setRestockFeedback: jest.fn() }));

const rice = {
  key: 'text:reis',
  name: 'Reis',
  lastRunId: 'run',
  quantity: 500,
  unit: 'g',
} as const;
const memory: PurchaseMemory = {
  runs: [],
  active: [],
  today: '2026-12-17',
  ready: true,
  failed: false,
  pending: false,
  count: 1,
  needs: [
    {
      ...rice,
      kind: 'due',
      lastDay: '2026-12-10',
      intervalDays: 7,
      dueDay: '2026-12-17',
      usualQuantity: 500,
      product_id: null,
      stock: 0,
      expiryDay: null,
      wasteWarning: false,
      consumedAt: null,
    },
  ],
};
let client: QueryClient;
function wrapper({ children }: PropsWithChildren) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  jest.mocked(readPurchaseMemory).mockResolvedValue(memory);
});
afterEach(async () => {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(0);
  });
  client.clear();
  jest.useRealTimers();
});

it('liest erst nach Haushaltswahl und aktualisiert passende Bestands- und globale Produktänderungen', async () => {
  const { result, rerender, unmount } = await renderHook(
    (id: string | undefined) => usePurchaseMemory(id),
    { wrapper, initialProps: undefined },
  );
  expect(result.current.fetchStatus).toBe('idle');
  expect(readPurchaseMemory).not.toHaveBeenCalled();
  await rerender('home');
  await waitFor(() => expect(result.current.data).toEqual(memory));
  expect(readPurchaseMemory).toHaveBeenCalledWith(mockDb, 'home');
  async function change(...queryKey: string[]) {
    client.setQueryData(queryKey, []);
    await act(async () => {
      await client.invalidateQueries({ queryKey });
    });
  }
  await change('fridge_items', 'other');
  await change('recipes', 'home');
  expect(readPurchaseMemory).toHaveBeenCalledTimes(1);
  await change('transactions', 'home');
  await change('products');
  await change('gamification_household_timezone_versions');
  expect(readPurchaseMemory).toHaveBeenCalledTimes(4);
  await unmount();
  await change('shopping_list_items', 'home');
  expect(client.getQueryState(['shopping_history', 'home'])?.isInvalidated).toBe(false);
});

function useActions() {
  return usePurchaseAction('home', 'member');
}

it('prüft vor Übernahme Zyklus und Bedarf, erhält die bearbeitete Menge und aktualisiert beide Ansichten', async () => {
  const { result } = await renderHook(useActions, { wrapper });
  const edited = { ...rice, quantity: 250 };
  const useFirst = { ...rice, key: 'text:milch', name: 'Milch' };
  jest.mocked(readPurchaseMemory).mockResolvedValueOnce({
    ...memory,
    needs: [...memory.needs, { ...memory.needs[0], ...useFirst, kind: 'useFirst' }],
  });
  jest.mocked(addRestockItems).mockResolvedValueOnce(['item']);
  client.setQueryData(['shopping_history', 'home'], memory);
  client.setQueryData(['shopping_list_items', 'home'], []);
  await act(async () => {
    await expect(
      result.current.mutateAsync({
        kind: 'add',
        items: [
          { ...rice, lastRunId: 'previous' },
          useFirst,
          { ...rice, key: 'text:brot' },
          edited,
        ],
      }),
    ).resolves.toBe(1);
  });
  expect(addRestockItems).toHaveBeenCalledWith(mockDb, 'home', [edited]);
  expect(client.getQueryState(['shopping_history', 'home'])?.isInvalidated).toBe(true);
  expect(client.getQueryState(['shopping_list_items', 'home'])?.isInvalidated).toBe(true);
});

it('meldet eine vollständig veraltete Auswahl ohne Schreibzugriff', async () => {
  const { result } = await renderHook(useActions, { wrapper });
  await act(async () => {
    await expect(
      result.current.mutateAsync({ kind: 'add', items: [{ ...rice, lastRunId: 'old' }] }),
    ).resolves.toBe(0);
  });
  expect(addRestockItems).not.toHaveBeenCalled();
});

it('schreibt bei Wiederholung nur die ausgewählten Listenpositionen in einer Transaktion', async () => {
  const { result } = await renderHook(useActions, { wrapper });
  const append = jest.fn().mockResolvedValue(undefined);
  jest
    .mocked(enqueueMutationStepsInExclusiveTransaction)
    .mockImplementationOnce((db, build) => build(db, append));
  const items = [
    { name: 'Reis', quantity: 2, unit: 'package', package_size: 500, package_size_unit: 'g' },
    { name: 'Milch', quantity: 1, unit: 'l' },
  ];
  await act(async () => {
    await result.current.mutateAsync({ kind: 'repeat', items });
  });
  expect(enqueueMutationStepsInExclusiveTransaction).toHaveBeenCalledTimes(1);
  expect(append).toHaveBeenCalledTimes(2);
  for (const [index, item] of items.entries()) {
    expect(append).toHaveBeenNthCalledWith(
      index + 1,
      expect.objectContaining({
        entity: 'shopping_list_items',
        op: 'insert',
        payload: expect.objectContaining({ ...item, household_id: 'home' }),
      }),
    );
  }
});

it.each(['reverse', 'restore'] as const)(
  'ordnet %s dem Einkauf und dem angemeldeten Mitglied zu',
  async (kind) => {
    const { result } = await renderHook(useActions, { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ kind, runId: 'run' });
    });
    expect(applyShoppingRunCounteraction).toHaveBeenCalledWith(
      mockDb,
      expect.objectContaining({
        action: kind,
        shoppingRunId: 'run',
        actorAccountId: 'member',
        householdId: 'home',
        operationId: 'operation-id',
      }),
    );
  },
);

it('speichert Feedback ausschließlich im aktiven Haushalt', async () => {
  const { result } = await renderHook(useActions, { wrapper });
  const input = {
    decision: 'hide',
    householdId: 'previous',
    groupKey: rice.key,
    itemName: rice.name,
  } as const;
  await act(async () => {
    await result.current.mutateAsync({ kind: 'feedback', input });
  });
  expect(setRestockFeedback).toHaveBeenCalledWith(mockDb, { ...input, householdId: 'home' });
});

it('startet den erneuten Abgleich nur für den gewählten Haushalt', async () => {
  const { result } = await renderHook(useActions, { wrapper });
  await act(async () => {
    await result.current.mutateAsync({ kind: 'retry' });
  });
  expect(triggerHouseholdSync).toHaveBeenCalledWith(['home'], true, client);
});
