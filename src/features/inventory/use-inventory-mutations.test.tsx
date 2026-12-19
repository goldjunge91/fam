import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as Crypto from 'expo-crypto';
import type React from 'react';

import type { EnqueueMutationInput } from '@/lib/db/outbox';
import * as Outbox from '@/lib/db/outbox';
import { applyLocalMirrorWrite } from '@/lib/sync/mirror-write';

import type { LocalInventoryItem } from './use-inventory-items';
import {
  useAddFridgeItemMutation,
  useConsumeInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useMoveInventoryItemMutation,
  useOpenInventoryItemMutation,
  useRedoInventoryTransactionMutation,
  useUndoInventoryTransactionMutation,
  useUpdateFridgeItemMutation,
  useUpdateInventoryItemQuantityMutation,
  useWasteInventoryItemMutation,
} from './use-inventory-mutations';
import type { LocalInventoryTransaction } from './use-inventory-transactions';

const mockGetFirstAsync = jest.fn();
const mockGetAllAsync = jest.fn();

jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'actor-1' } } }),
}));

jest.mock('@/lib/analytics', () => ({ trackAnalyticsEvent: jest.fn() }));

jest.mock('expo-crypto', () => ({ randomUUID: jest.fn() }));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn().mockResolvedValue({
    getFirstAsync: (...args: unknown[]) => mockGetFirstAsync(...args),
    getAllAsync: (...args: unknown[]) => mockGetAllAsync(...args),
  }),
}));

jest.mock('@/lib/db/outbox', () => ({
  enqueueMutation: jest.fn(),
  enqueueMutations: jest.fn(),
  enqueueMutationsInExclusiveTransaction: jest.fn(),
}));

jest.mock('@/lib/sync/mirror-write', () => ({
  applyLocalMirrorWrite: jest.fn().mockResolvedValue(undefined),
}));

const ITEM: LocalInventoryItem = {
  id: 'item-1',
  household_id: 'hh-1',
  location_id: 'loc-1',
  product_id: 'product-1',
  name: 'Senf',
  quantity: 3,
  unit: 'piece',
  package_size: null,
  package_size_unit: null,
  expiry_date: '2026-12-31',
  opened_at: null,
  vacuum_sealed: false,
  expiry_user_set: false,
  added_by: 'actor-1',
  created_at: '2026-09-04T08:00:00.000Z',
  location_kind: 'fridge',
  location_name: 'Kühlschrank',
};

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
            mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
          },
        })
      }>
      {children}
    </QueryClientProvider>
  );
}

function lastMutations(): EnqueueMutationInput[] {
  return jest.mocked(Outbox.enqueueMutations).mock.calls.at(-1)?.[1] as EnqueueMutationInput[];
}

function transactionPayloads(): Record<string, unknown>[] {
  return lastMutations()
    .filter((mutation) => mutation.entity === 'transactions')
    .map((mutation) => mutation.payload);
}

function makeInventoryTransaction(
  overrides: Partial<LocalInventoryTransaction> = {},
): LocalInventoryTransaction {
  return {
    id: 'transaction-1',
    household_id: 'hh-1',
    fridge_item_id: 'item-1',
    product_id: 'product-1',
    actor: 'actor-1',
    type: 'out',
    quantity: 1_000,
    location_id: 'loc-1',
    reason: null,
    previous_expiry_date: null,
    notes: null,
    undone: false,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('inventory mutation hooks', () => {
  beforeAll(() => {
    notifyManager.setScheduler((notify) => notify());
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetFirstAsync.mockReset();
    mockGetAllAsync.mockReset().mockResolvedValue([]);
    jest.mocked(Outbox.enqueueMutation).mockResolvedValue(undefined);
    jest.mocked(Outbox.enqueueMutations).mockResolvedValue(undefined);
    jest
      .mocked(Outbox.enqueueMutationsInExclusiveTransaction)
      .mockImplementation(async (db, build) => {
        const inputs = await build(db);
        if (inputs.length > 0) await Outbox.enqueueMutations(db, inputs);
      });
    // mockReset statt clearAllMocks fuer randomUUID: raeumt auch eine noch
    // offene mockReturnValueOnce-Warteschlange ab, sonst leaken nicht
    // verbrauchte Werte eines vorzeitig abgebrochenen Tests (z.B. eines
    // bewusst rot stehen gelassenen Tests, fam-lfa.2) in den naechsten Test.
    jest.mocked(Crypto.randomUUID).mockReset().mockReturnValue('generated-id');
  });

  afterAll(() => {
    notifyManager.setScheduler((notify) => setTimeout(notify, 0));
  });

  it('protokolliert einen neuen Zugang mit dem angemeldeten Actor', async () => {
    const { result } = await renderHook(() => useAddFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        location_id: 'loc-1',
        product_id: 'product-1',
        name: 'Senf',
        quantity: 2,
        unit: 'piece',
        package_size: null,
        package_size_unit: null,
        expiry_date: null,
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(2);
    expect(lastMutations()[0].payload).toEqual(
      expect.objectContaining({
        opened_at: null,
        vacuum_sealed: false,
        expiry_user_set: false,
      }),
    );
    expect(transactionPayloads()).toEqual([
      expect.objectContaining({
        actor: 'actor-1',
        type: 'in',
        quantity: 2000,
        household_id: 'hh-1',
      }),
    ]);
  });

  it('protokolliert einen Verbrauch mit der tatsächlich geänderten Menge', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3000,
      name: 'Senf',
      product_id: 'product-1',
      location_id: 'loc-1',
      expiry_date: '2026-12-31',
    });
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', delta: -1 });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    // Payload traegt seit fam-lem.27.11 Integer-Tausendstel (contract.md
    // Abschnitt 3), keine Dezimal-Rueckkonvertierung mehr.
    expect(lastMutations()).toEqual([
      expect.objectContaining({
        entity: 'fridge_items',
        op: 'adjust_quantity',
        payload: expect.objectContaining({ delta: -1_000, item_id: 'item-1' }),
      }),
    ]);
  });

  it('schreibt den fachlichen Consume-Reason und beide IDs vor dem lokalen Commit', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3_000,
      product_id: 'product-1',
      location_id: 'loc-1',
      deleted_at: null,
    });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('consume-operation-1')
      .mockReturnValueOnce('consume-source-1')
      .mockReturnValueOnce('consume-transaction-1');
    const { result } = await renderHook(() => useConsumeInventoryItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1' });
    });

    expect(lastMutations()).toEqual([
      expect.objectContaining({
        entity: 'fridge_items',
        op: 'adjust_quantity',
        payload: expect.objectContaining({
          operation_id: 'consume-operation-1',
          consume_operation_id: 'consume-source-1',
          consume_action: 'consume',
          reason: 'consume',
          delta: -3_000,
          expiry_date: null,
        }),
      }),
    ]);
    await lastMutations()[0].applyLocally?.({} as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      expect.anything(),
      'transactions',
      'insert',
      expect.objectContaining({
        operation_id: 'consume-operation-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'consume',
        reason: 'consume',
        type: 'out',
        quantity: 3_000,
        consume_expiry_date: null,
      }),
      expect.any(Number),
    );
    expect(result.current.data?.sourceEvidence).toEqual(
      expect.objectContaining({
        sourceType: 'inventory_consumed',
        sourceCompletionId: 'consume-source-1',
        sourceAction: 'complete',
      }),
    );
  });

  it('emittiert das lokale MHD im Consume-Payload und qualifiziert rescued', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-11-27T00:00:00.000Z'));
    try {
      mockGetFirstAsync.mockResolvedValue({
        quantity: 1_000,
        product_id: 'product-1',
        location_id: 'loc-1',
        deleted_at: null,
        expiry_date: '2026-11-30',
      });
      jest
        .mocked(Crypto.randomUUID)
        .mockReturnValueOnce('consume-operation-rescue')
        .mockReturnValueOnce('consume-source-rescue')
        .mockReturnValueOnce('consume-transaction-rescue');
      const { result } = await renderHook(() => useConsumeInventoryItemMutation(), { wrapper });

      await act(async () => {
        await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1' });
      });

      expect(result.current.data?.sourceEvidence).toEqual(
        expect.objectContaining({
          sourceType: 'inventory_consumed',
          payload: { expiry_date: '2026-11-30' },
          occurredAt: '2026-11-27T00:00:00.000Z',
          rescued: true,
        }),
      );
      expect(lastMutations()[0]?.payload).toEqual(
        expect.objectContaining({ expiry_date: '2026-11-30' }),
      );
      await lastMutations()[0]?.applyLocally?.({} as never);
      expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
        expect.anything(),
        'transactions',
        'insert',
        expect.objectContaining({ consume_expiry_date: '2026-11-30' }),
        expect.any(Number),
      );
    } finally {
      jest.useRealTimers();
    }
  });

  it('erzeugt bei fehlendem lokalem Bestand weder Outbox noch Evidence', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 0,
      product_id: 'product-1',
      location_id: 'loc-1',
      deleted_at: null,
    });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('failed-operation-1')
      .mockReturnValueOnce('failed-consume-1');
    const { result } = await renderHook(() => useConsumeInventoryItemMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', quantity: 1 }),
      ).rejects.toThrow('Der Bestand ist lokal nicht vorhanden oder leer.');
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
  });

  it('aktiviert keine Evidence, wenn der lokale Commit selbst fehlschlägt', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3_000,
      product_id: 'product-1',
      location_id: 'loc-1',
      deleted_at: null,
    });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('commit-failed-operation-1')
      .mockReturnValueOnce('commit-failed-consume-1')
      .mockReturnValueOnce('commit-failed-transaction-1');
    jest
      .mocked(Outbox.enqueueMutationsInExclusiveTransaction)
      .mockRejectedValueOnce(new Error('local commit failed'));
    const { result } = await renderHook(() => useConsumeInventoryItemMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', quantity: 1 }),
      ).rejects.toThrow('local commit failed');
    });

    expect(result.current.data).toBeUndefined();
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('schreibt Delete getrennt vom Consume-Pfad als nicht qualifizierende Ledgerzeile', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3_000,
      product_id: 'product-1',
      location_id: 'loc-1',
      deleted_at: null,
    });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('delete-operation-1')
      .mockReturnValueOnce('delete-transaction-1');
    const { result } = await renderHook(() => useDeleteInventoryItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ item: ITEM });
    });

    expect(lastMutations()).toEqual([
      expect.objectContaining({
        entity: 'fridge_items',
        op: 'delete_quantity',
        payload: expect.objectContaining({ operation_id: 'delete-operation-1' }),
      }),
    ]);
    await lastMutations()[0].applyLocally?.({} as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      expect.anything(),
      'transactions',
      'insert',
      expect.objectContaining({ reason: 'delete', consume_operation_id: null }),
      expect.any(Number),
    );
  });
  it('bucht beim Verbrauch bis auf null nur die effektive Menge und löscht lokal', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3000,
      name: 'Senf',
      product_id: 'product-1',
      location_id: 'loc-1',
      expiry_date: '2026-12-31',
    });
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', delta: -10 });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toEqual([
      expect.objectContaining({
        entity: 'fridge_items',
        op: 'adjust_quantity',
        payload: expect.objectContaining({ delta: -3_000, item_id: 'item-1' }),
      }),
    ]);
  });

  it('blockt Undo für Gegenbuchungen und bereits rückgängig gemachte Buchungen', async () => {
    for (const [transaction, message] of [
      [makeInventoryTransaction({ reversal_of: 'source-1' }), 'Gegenbuchung kann nicht'],
      [makeInventoryTransaction({ undone: true }), 'bereits rückgängig gemacht'],
    ] as const) {
      const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

      await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(message);
    }

    expect(mockGetFirstAsync).not.toHaveBeenCalled();
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('verweigert Consume-Undo ohne lokale Bestands-ID', async () => {
    const transaction = makeInventoryTransaction({
      fridge_item_id: null,
      consume_action: 'consume',
      reason: 'consume',
    });
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(
      'Die Consume-Provenienz ist unvollständig.',
    );
    expect(mockGetFirstAsync).not.toHaveBeenCalled();
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('stellt eine vollständig verbrauchte, gelöschte Mengenbuchung wieder her', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({ ...ITEM, quantity: 0, deleted_at: 1 })
      .mockResolvedValueOnce(null);
    const transaction = makeInventoryTransaction({
      operation_id: 'quantity-operation-1',
      operation_legs: 1,
      quantity: 3_000,
    });
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await result.current.mutateAsync({ transaction });

    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'reverse_quantity',
      payload: {
        item_id: 'item-1',
        reversal_of: 'transaction-1',
      },
    });
    await lastMutations()[0].applyLocally?.({} as never);
    expect(applyLocalMirrorWrite).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      'fridge_items',
      'update',
      { id: 'item-1', quantity: 3_000 },
      expect.any(Number),
    );
    expect(applyLocalMirrorWrite).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      'fridge_items',
      'restore',
      { id: 'item-1' },
      expect.any(Number),
    );
  });

  it.each([
    {
      label: 'gelöschte Bestände mit einer Zugangs-Buchung',
      item: { ...ITEM, quantity: 1, deleted_at: 1 },
      transaction: makeInventoryTransaction({ type: 'in', operation_legs: 1 }),
      message: 'zwischenzeitlich verändert',
    },
    {
      label: 'gelöschte Bestände ohne Operations-ID',
      item: { ...ITEM, quantity: 0, deleted_at: 1 },
      transaction: makeInventoryTransaction({ quantity: 1_000 }),
      message: 'zwischenzeitlich verändert',
    },
    {
      label: 'Gegenbuchungen mit negativer Zielmenge',
      item: { ...ITEM, quantity: 0, deleted_at: null },
      transaction: makeInventoryTransaction({ type: 'in', operation_legs: 1 }),
      message: 'negative Bestandsmenge',
    },
  ])('verweigert Mengen-Undo bei $label', async ({ item, transaction, message }) => {
    mockGetFirstAsync.mockResolvedValueOnce(item).mockResolvedValueOnce(null);
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(message);
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('behandelt eine Mengenbuchung mit operation_id beim Undo nicht als Move', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({ ...ITEM, quantity: 3, deleted_at: null })
      .mockResolvedValueOnce(null);
    const transaction: LocalInventoryTransaction = {
      id: 'quantity-transaction-1',
      operation_id: 'quantity-operation-1',
      operation_legs: 1,
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'out',
      quantity: 1,
      location_id: 'loc-1',
      reason: null,
      previous_expiry_date: null,
      notes: null,
      undone: false,
      created_at: new Date().toISOString(),
    };
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ transaction });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'reverse_quantity',
      payload: {
        item_id: 'item-1',
        household_id: 'hh-1',
        reversal_of: 'quantity-transaction-1',
      },
    });
  });

  it('verdrahtet Consume-Undo mit neuer Operation ID und derselben Consume-Quelle', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({
        id: 'consume-transaction-1',
        operation_id: 'consume-operation-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'consume',
        household_id: 'hh-1',
        fridge_item_id: 'item-1',
        product_id: 'product-1',
        quantity: 3_000,
        location_id: 'loc-1',
        reason: 'consume',
        created_at: '2026-09-04T10:00:00.000Z',
        sync_sequence: 10,
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...ITEM, quantity: 0, deleted_at: 1 })
      .mockResolvedValueOnce(null);
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('undo-operation-1')
      .mockReturnValueOnce('undo-transaction-1');
    const transaction: LocalInventoryTransaction = {
      id: 'consume-transaction-1',
      operation_id: 'consume-operation-1',
      consume_operation_id: 'consume-source-1',
      consume_action: 'consume',
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'out',
      quantity: 3,
      location_id: 'loc-1',
      reason: 'consume',
      previous_expiry_date: null,
      notes: null,
      undone: false,
      created_at: new Date().toISOString(),
    };
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ transaction });
    });

    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'reverse_quantity',
      payload: {
        operation_id: 'undo-operation-1',
        reversal_transaction_id: 'undo-transaction-1',
        reversal_of: 'consume-transaction-1',
        consume_operation_id: 'consume-source-1',
      },
    });
    await lastMutations()[0].applyLocally?.({} as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      expect.anything(),
      'transactions',
      'insert',
      expect.objectContaining({ quantity: 3_000, consume_action: 'undo' }),
      expect.any(Number),
    );
  });

  it('verweigert Consume-Undo nach einer späteren Löschung trotz gelöschtem Artikel', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({
        id: 'consume-transaction-1',
        operation_id: 'consume-operation-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'consume',
        household_id: 'hh-1',
        fridge_item_id: 'item-1',
        product_id: 'product-1',
        quantity: 2_000,
        location_id: 'loc-1',
        reason: 'consume',
        created_at: '2026-09-04T10:00:00.000Z',
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...ITEM, quantity: 3_000, deleted_at: 1 })
      .mockResolvedValueOnce({ id: 'delete-transaction-1' });
    const transaction: LocalInventoryTransaction = {
      id: 'consume-transaction-1',
      operation_id: 'consume-operation-1',
      consume_operation_id: 'consume-source-1',
      consume_action: 'consume',
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'out',
      quantity: 2,
      location_id: 'loc-1',
      reason: 'consume',
      previous_expiry_date: null,
      notes: null,
      undone: false,
      created_at: '2026-09-04T10:00:00.000Z',
    };
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(
        'nach einer zwischenzeitlichen Bestandsänderung nicht sicher',
      );
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it.each([
    { label: 'Löschung', id: 'delete-transaction-1', type: 'out', reason: 'delete' },
    { label: 'Wegwerfen', id: 'waste-transaction-1', type: 'waste', reason: 'expired' },
  ])(
    'verweigert Consume-Undo nach späterer $label-Buchung mit älterem Ereigniszeitpunkt',
    async ({ id, type, reason }) => {
      mockGetFirstAsync
        .mockResolvedValueOnce({
          id: 'consume-transaction-1',
          operation_id: 'consume-operation-1',
          consume_operation_id: 'consume-source-1',
          consume_action: 'consume',
          household_id: 'hh-1',
          fridge_item_id: 'item-1',
          product_id: 'product-1',
          quantity: 3_000,
          location_id: 'loc-1',
          reason: 'consume',
          created_at: '2026-09-04T10:00:00.000Z',
          sync_sequence: 10,
        })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ ...ITEM, quantity: 0, deleted_at: 1 })
        .mockResolvedValueOnce({
          id,
          type,
          reason,
          created_at: '2026-09-04T09:00:00.000Z',
          sync_sequence: 11,
        });
      const transaction: LocalInventoryTransaction = {
        id: 'consume-transaction-1',
        operation_id: 'consume-operation-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'consume',
        household_id: 'hh-1',
        fridge_item_id: 'item-1',
        product_id: 'product-1',
        actor: 'actor-1',
        type: 'out',
        quantity: 3,
        location_id: 'loc-1',
        reason: 'consume',
        previous_expiry_date: null,
        notes: null,
        undone: false,
        created_at: '2026-09-04T10:00:00.000Z',
      };
      const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

      await act(async () => {
        await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(
          'nach einer zwischenzeitlichen Bestandsänderung nicht sicher',
        );
      });

      const orderingQuery = mockGetFirstAsync.mock.calls.at(-1);
      expect(String(orderingQuery?.[0])).toMatch(/sync_sequence\s+is\s+null/);
      expect(String(orderingQuery?.[0])).toMatch(/sync_sequence\s*>\s*\?/);
      expect(String(orderingQuery?.[0])).not.toMatch(/created_at\s*>=/);
      expect(orderingQuery?.[1]).toEqual(['hh-1', 'item-1', 'consume-transaction-1', 10]);
      expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
    },
  );

  it('verweigert gelöschtes Consume-Undo ohne maßgebliche Quellsequenz', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({
        id: 'consume-transaction-1',
        operation_id: 'consume-operation-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'consume',
        household_id: 'hh-1',
        fridge_item_id: 'item-1',
        product_id: 'product-1',
        quantity: 3_000,
        location_id: 'loc-1',
        reason: 'consume',
        created_at: '2026-09-04T10:00:00.000Z',
        sync_sequence: null,
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...ITEM, quantity: 0, deleted_at: 1 });
    const transaction: LocalInventoryTransaction = {
      id: 'consume-transaction-1',
      operation_id: 'consume-operation-1',
      consume_operation_id: 'consume-source-1',
      consume_action: 'consume',
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'out',
      quantity: 3,
      location_id: 'loc-1',
      reason: 'consume',
      previous_expiry_date: null,
      notes: null,
      undone: false,
      created_at: '2026-09-04T10:00:00.000Z',
    };
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(
        'nach einer zwischenzeitlichen Bestandsänderung nicht sicher',
      );
    });

    expect(mockGetFirstAsync).toHaveBeenCalledTimes(3);
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('verweigert Consume-Redo mit einer falsch großen Undo-Menge', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({
        id: 'consume-transaction-1',
        quantity: 3_000,
        product_id: 'product-1',
        location_id: 'loc-1',
        fridge_item_id: 'item-1',
      })
      .mockResolvedValueOnce({
        id: 'undo-transaction-1',
        reversal_of: 'consume-transaction-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'undo',
        type: 'in',
        quantity: 2_000,
      });
    const transaction: LocalInventoryTransaction = {
      id: 'undo-transaction-1',
      operation_id: 'undo-operation-1',
      consume_operation_id: 'consume-source-1',
      consume_action: 'undo',
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'in',
      quantity: 2,
      location_id: 'loc-1',
      reason: null,
      previous_expiry_date: null,
      reversal_of: 'consume-transaction-1',
      notes: '[Undone] Gegenbuchung',
      undone: false,
      created_at: new Date().toISOString(),
    };
    const { result } = await renderHook(() => useRedoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(
        'bestätigte Consume-Undo',
      );
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('verdrahtet Consume-Redo mit exakter Menge und derselben Consume-Quelle', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({
        id: 'consume-transaction-1',
        quantity: 3_000,
        product_id: 'product-1',
        location_id: 'loc-1',
        fridge_item_id: 'item-1',
        created_at: '2026-11-27T00:00:00.000Z',
        consume_expiry_date: '2026-11-30',
      })
      .mockResolvedValueOnce({
        id: 'undo-transaction-1',
        reversal_of: 'consume-transaction-1',
        consume_operation_id: 'consume-source-1',
        consume_action: 'undo',
        type: 'in',
        quantity: 3_000,
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...ITEM, quantity: 5_000, deleted_at: null });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('redo-operation-1')
      .mockReturnValueOnce('redo-transaction-1');
    const transaction: LocalInventoryTransaction = {
      id: 'undo-transaction-1',
      operation_id: 'undo-operation-1',
      consume_operation_id: 'consume-source-1',
      consume_action: 'undo',
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'in',
      quantity: 3_000,
      location_id: 'loc-1',
      reason: null,
      previous_expiry_date: '2026-09-04',
      reversal_of: 'consume-transaction-1',
      notes: '[Undone] Gegenbuchung',
      undone: false,
      created_at: new Date().toISOString(),
    };
    const { result } = await renderHook(() => useRedoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ transaction });
    });

    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'restore_quantity',
      payload: {
        operation_id: 'redo-operation-1',
        transaction_id: 'redo-transaction-1',
        reversal_of: 'undo-transaction-1',
        consume_operation_id: 'consume-source-1',
      },
    });
    expect(result.current.data?.sourceEvidence).toEqual(
      expect.objectContaining({
        sourceCompletionId: 'consume-source-1',
        sourceAction: 'restore',
        occurredAt: '2026-11-27T00:00:00.000Z',
        payload: { expiry_date: '2026-11-30' },
        rescued: true,
      }),
    );
  });
  it('protokolliert eine Bestandserhöhung als Bestandsmutation', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3_000,
      name: 'Senf',
      product_id: 'product-1',
      location_id: 'loc-1',
      expiry_date: '2026-12-31',
    });
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', delta: 1 });
    });

    expect(lastMutations()).toEqual([
      expect.objectContaining({
        entity: 'fridge_items',
        op: 'adjust_quantity',
        payload: expect.objectContaining({ delta: 1_000, item_id: 'item-1' }),
      }),
    ]);
  });

  it('weist eine nicht endliche Bestandsänderung vor dem Datenbankzugriff zurück', async () => {
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          id: 'item-1',
          household_id: 'hh-1',
          delta: Number.POSITIVE_INFINITY,
        }),
      ).rejects.toThrow('Mengenänderungen benötigen eine endliche Zahl.');
    });
    expect(mockGetFirstAsync).not.toHaveBeenCalled();
  });

  it('erzeugt keine Mengenbuchung, wenn der Artikel lokal nicht mehr vorhanden ist', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', delta: -1 });
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('macht einen Move über seine beiden Ledger-Legs rückgängig', async () => {
    const transaction: LocalInventoryTransaction = {
      id: 'move-in-source',
      operation_id: 'move-operation-1',
      operation_legs: 2,
      household_id: 'hh-1',
      fridge_item_id: 'item-1',
      product_id: 'product-1',
      actor: 'actor-1',
      type: 'in',
      quantity: 3_000,
      location_id: 'loc-2',
      reason: null,
      previous_expiry_date: null,
      notes: null,
      undone: false,
      created_at: new Date().toISOString(),
    };
    mockGetAllAsync.mockResolvedValue([
      {
        id: 'move-out',
        type: 'out',
        quantity: 3_000,
        location_id: 'loc-1',
        fridge_item_id: 'item-1',
        reversal_of: null,
      },
      {
        id: 'move-in',
        type: 'in',
        quantity: 3_000,
        location_id: 'loc-2',
        fridge_item_id: 'item-1',
        reversal_of: null,
      },
    ]);
    mockGetFirstAsync.mockResolvedValueOnce(null).mockResolvedValueOnce({
      id: 'item-1',
      household_id: 'hh-1',
      location_id: 'loc-2',
      quantity: 3_000,
      deleted_at: null,
      product_id: 'product-1',
    });
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ transaction });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'move',
      payload: {
        item_id: 'item-1',
        expected_location_id: 'loc-2',
        new_location_id: 'loc-1',
        reversal_of: 'move-operation-1',
      },
    });
  });

  const moveOut = {
    id: 'move-out',
    type: 'out',
    quantity: 3_000,
    location_id: 'loc-1',
    fridge_item_id: 'item-1',
    reversal_of: null,
  };
  const moveIn = { ...moveOut, id: 'move-in', type: 'in', location_id: 'loc-2' };

  it.each([
    {
      label: 'unvollständigen Ledger-Legs',
      legs: [],
      reads: [],
      message: 'Move-Provenienz ist unvollständig',
    },
    {
      label: 'Ledger-Legs für verschiedene Bestände',
      legs: [moveOut, { ...moveIn, fridge_item_id: 'item-2' }],
      reads: [],
      message: 'gehören nicht zum selben Bestand',
    },
    {
      label: 'bereits rückgängig gemachte Moves',
      legs: [moveOut, moveIn],
      reads: [{ id: 'reversal-1' }],
      message: 'bereits rückgängig gemacht',
    },
    {
      label: 'nicht mehr vorhandene Bestände',
      legs: [moveOut, moveIn],
      reads: [null, null],
      message: 'zwischenzeitlich verändert',
    },
    {
      label: 'gelöschte Bestände',
      legs: [moveOut, moveIn],
      reads: [null, { ...ITEM, quantity: 3_000, deleted_at: 1 }],
      message: 'zwischenzeitlich verändert',
    },
    {
      label: 'Bestände mit geändertem Lagerort',
      legs: [moveOut, moveIn],
      reads: [null, { ...ITEM, quantity: 3_000, location_id: 'loc-3', deleted_at: null }],
      message: 'zwischenzeitlich verändert',
    },
    {
      label: 'Bestände mit geänderter Menge',
      legs: [moveOut, moveIn],
      reads: [null, { ...ITEM, quantity: 4_000, location_id: 'loc-2', deleted_at: null }],
      message: 'zwischenzeitlich verändert',
    },
  ])('verweigert Move-Undo bei $label', async ({ legs, reads, message }) => {
    mockGetAllAsync.mockResolvedValueOnce(legs);
    for (const read of reads) mockGetFirstAsync.mockResolvedValueOnce(read);
    const transaction = makeInventoryTransaction({
      id: 'move-in-source',
      operation_id: 'move-operation-1',
      operation_legs: 2,
      type: 'in',
      quantity: 3_000,
      location_id: 'loc-2',
    });
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(message);
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('erkennt eine ältere Mengenbuchung anhand ihrer einzelnen Buchungszeile', async () => {
    mockGetFirstAsync
      .mockResolvedValueOnce({ legs: 1 })
      .mockResolvedValueOnce({ ...ITEM, quantity: 3_000, deleted_at: null })
      .mockResolvedValueOnce(null);
    const transaction = makeInventoryTransaction({ operation_id: 'legacy-operation-1' });
    const { result } = await renderHook(() => useUndoInventoryTransactionMutation(), { wrapper });

    await result.current.mutateAsync({ transaction });

    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'reverse_quantity',
    });
  });

  it.each([
    {
      label: 'keinen Consume-Undo',
      transaction: makeInventoryTransaction({ consume_action: 'consume' }),
      message: 'Nur ein Consume-Undo',
    },
    {
      label: 'booleanes Reversal',
      transaction: makeInventoryTransaction({ consume_action: 'undo', has_reversal: true }),
      message: 'bereits erneut ausgeführt',
    },
    {
      label: 'numerisches Reversal',
      transaction: makeInventoryTransaction({ consume_action: 'undo', has_reversal: 1 }),
      message: 'bereits erneut ausgeführt',
    },
  ])('verweigert Consume-Redo bei $label', async ({ transaction, message }) => {
    const { result } = await renderHook(() => useRedoInventoryTransactionMutation(), { wrapper });

    await expect(result.current.mutateAsync({ transaction })).rejects.toThrow(message);
    expect(mockGetFirstAsync).not.toHaveBeenCalled();
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('erzeugt bei einer No-op-Mengenänderung keine Ledger-Buchung', async () => {
    mockGetFirstAsync.mockResolvedValue({
      quantity: 3,
      name: 'Senf',
      product_id: 'product-1',
      location_id: 'loc-1',
      expiry_date: '2026-12-31',
    });
    const { result } = await renderHook(() => useUpdateInventoryItemQuantityMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({ id: 'item-1', household_id: 'hh-1', delta: 0 });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('sendet bei einer reinen Metadatenänderung weder Menge noch unveränderte Felder', async () => {
    mockGetFirstAsync.mockResolvedValue({
      ...ITEM,
      vacuum_sealed: 0,
      expiry_user_set: 0,
    });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { name: 'Dijon-Senf' },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'update',
      payload: { id: 'item-1', household_id: 'hh-1', name: 'Dijon-Senf' },
    });
    expect(lastMutations()[0]?.payload).not.toHaveProperty('quantity');
    expect(lastMutations()[0]?.payload).not.toHaveProperty('unit');
    expect(lastMutations()[0]?.payload).not.toHaveProperty('expiry_date');
  });

  it('überschreibt bei reiner Namensänderung keinen zwischenzeitlichen Verbrauch (fam-87p)', async () => {
    // Lokaler Spiegel hat den Verbrauch bereits übernommen (5 -> 4), der
    // Dialog wurde aber bei 5 geöffnet und schickt keine quantityCorrection.
    mockGetFirstAsync.mockResolvedValue({ ...ITEM, quantity: 4 });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { name: 'Dijon-Senf' },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({ entity: 'fridge_items', op: 'update' });
    expect(lastMutations()[0]?.payload).not.toHaveProperty('quantity');
  });

  it('bewahrt bei einem expliziten Namenspatch fremde Metadaten und den aktuellen Bestand', async () => {
    mockGetFirstAsync.mockResolvedValue({
      ...ITEM,
      quantity: 2,
      expiry_date: '2027-02-01',
      location_id: 'loc-remote',
      unit: 'g',
      vacuum_sealed: 1,
    });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { name: 'Dijon-Senf' },
      });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]?.payload).toEqual({
      id: ITEM.id,
      household_id: ITEM.household_id,
      name: 'Dijon-Senf',
    });
  });

  it('weist eine negative manuelle Zielmenge vor dem Lesen zurück', async () => {
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          id: ITEM.id,
          household_id: ITEM.household_id,
          patch: {},
          quantityCorrection: { expectedQuantity: 3, newQuantity: -1 },
        }),
      ).rejects.toThrow('Bestandsmengen müssen endlich und nicht negativ sein.');
    });
    expect(mockGetFirstAsync).not.toHaveBeenCalled();
  });

  it('weist einen manuellen Metadatenpatch für einen fehlenden Artikel zurück', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          id: ITEM.id,
          household_id: ITEM.household_id,
          patch: { name: 'Senf' },
        }),
      ).rejects.toThrow('Der Bestand ist lokal nicht vorhanden.');
    });
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('überspringt eine manuelle Korrektur, wenn Ziel- und Erwartungsmenge gleich sind', async () => {
    mockGetFirstAsync.mockResolvedValue({ ...ITEM, quantity: 3_000 });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: {},
        quantityCorrection: { expectedQuantity: 3, newQuantity: 3 },
      });
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('überträgt bewusstes Löschen als null im expliziten Metadatenpatch', async () => {
    mockGetFirstAsync.mockResolvedValue(ITEM);
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { expiry_date: null, expiry_user_set: true },
      });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]?.payload).toEqual({
      id: ITEM.id,
      household_id: ITEM.household_id,
      expiry_date: null,
      expiry_user_set: true,
    });
  });

  it('bucht Mengen- und Lagerortkorrektur atomar als eine Outbox-Gruppe', async () => {
    mockGetFirstAsync.mockResolvedValue({ quantity: 3000, location_id: 'loc-1' });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { location_id: 'loc-2' },
        quantityCorrection: { expectedQuantity: 3, newQuantity: 4 },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(2);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'correct_quantity',
      payload: { expected_quantity: 3000, new_quantity: 4000 },
    });
    expect(lastMutations()[1]).toMatchObject({
      entity: 'fridge_items',
      op: 'move',
      payload: { expected_quantity: 4000 },
    });
  });

  it('führt eine Lagerortänderung auch aus der manuellen Bearbeitung als gruppierten Move aus', async () => {
    mockGetFirstAsync.mockResolvedValue({ quantity: 3000, location_id: 'loc-1' });
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('operation-id')
      .mockReturnValueOnce('out-id')
      .mockReturnValueOnce('in-id');
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { location_id: 'loc-2' },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      entityId: 'item-1',
      op: 'move',
      payload: {
        operation_id: 'operation-id',
        expected_location_id: 'loc-1',
        new_location_id: 'loc-2',
        expected_quantity: 3000,
        out_transaction_id: 'out-id',
        in_transaction_id: 'in-id',
      },
    });
  });

  it('soft-deletet eine manuelle Korrektur auf null und bucht die effektive out-Menge', async () => {
    mockGetFirstAsync.mockResolvedValue({ quantity: 3000, location_id: 'loc-1' });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: {},
        quantityCorrection: { expectedQuantity: 3, newQuantity: 0 },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'correct_quantity',
      payload: {
        item_id: 'item-1',
        household_id: 'hh-1',
        expected_quantity: 3000,
        new_quantity: 0,
      },
    });
  });

  it('bucht bei Entnahme auf null trotz Lagerortänderung nur am bisherigen Lagerort', async () => {
    mockGetFirstAsync.mockResolvedValue({ quantity: 3000, location_id: 'loc-1' });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { location_id: 'loc-2' },
        quantityCorrection: { expectedQuantity: 3, newQuantity: 0 },
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      op: 'correct_quantity',
      payload: { expected_quantity: 3000, new_quantity: 0 },
    });
  });

  it('bucht beim Öffnen keine Ledgerzeile, bei Wegwerfen und Verschieben weiterhin mit Actor', async () => {
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('open-item-id')
      .mockReturnValueOnce('open-transaction-id')
      .mockReturnValueOnce('waste-id')
      .mockReturnValueOnce('operation-id')
      .mockReturnValueOnce('out-id')
      .mockReturnValueOnce('in-id');

    mockGetFirstAsync.mockResolvedValueOnce({ ...ITEM, quantity: 1000 });
    const openHook = await renderHook(() => useOpenInventoryItemMutation(), { wrapper });
    await act(async () => {
      await openHook.result.current.mutateAsync({ item: { ...ITEM, quantity: 1 }, quantity: 1 });
    });
    expect(transactionPayloads()).toEqual([]);

    const wasteHook = await renderHook(() => useWasteInventoryItemMutation(), { wrapper });
    await act(async () => {
      await wasteHook.result.current.mutateAsync({ item: ITEM, reason: 'expired' });
    });
    expect(transactionPayloads()).toEqual([
      expect.objectContaining({ actor: 'actor-1', type: 'waste', reason: 'expired' }),
    ]);

    const moveHook = await renderHook(() => useMoveInventoryItemMutation(), { wrapper });
    await act(async () => {
      await moveHook.result.current.mutateAsync({ item: ITEM, locationId: 'loc-2' });
    });
    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      entityId: 'item-1',
      op: 'move',
      payload: {
        operation_id: 'operation-id',
        item_id: 'item-1',
        household_id: 'hh-1',
        expected_location_id: 'loc-1',
        new_location_id: 'loc-2',
        expected_quantity: 3000,
        out_transaction_id: 'out-id',
        in_transaction_id: 'in-id',
      },
    });
  });

  it('weist das Öffnen eines lokal fehlenden Loses zurück', async () => {
    mockGetFirstAsync.mockResolvedValue(null);
    const { result } = await renderHook(() => useOpenInventoryItemMutation(), { wrapper });

    await act(async () => {
      await expect(result.current.mutateAsync({ item: ITEM, quantity: 1 })).rejects.toThrow(
        'Der Bestand ist lokal nicht vorhanden.',
      );
    });
    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('überspringt einen Move, wenn der Artikel bereits am Zielort liegt', async () => {
    const { result } = await renderHook(() => useMoveInventoryItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ item: ITEM, locationId: ITEM.location_id });
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('bucht einen Split als eine atomare Server-Operation mit Compare-and-set gegen die frische Menge (fam-n46.1)', async () => {
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('opened-item-id')
      .mockReturnValueOnce('open-transaction-id');
    const item = {
      ...ITEM,
      quantity: 3000,
      vacuum_sealed: true,
      expiry_user_set: true,
    };
    // Der frisch gelesene lokale Stand entscheidet über die Planung, nicht
    // der (potenziell veraltete) UI-Snapshot im mutateAsync-Argument.
    mockGetFirstAsync.mockResolvedValueOnce(item);
    const { result } = await renderHook(() => useOpenInventoryItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({ item, quantity: 1 });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      entityId: 'item-1',
      op: 'split_open',
      payload: {
        transaction_id: 'open-transaction-id',
        source_item_id: 'item-1',
        opened_item_id: 'opened-item-id',
        household_id: 'hh-1',
        expected_source_quantity: 3000,
        open_quantity: 1000,
      },
    });
  });

  it('behandelt manuelles Wieder-Versiegeln ohne künstliche Mengenbuchung', async () => {
    mockGetFirstAsync.mockResolvedValue({
      ...ITEM,
      opened_at: '2026-09-04T09:00:00.000Z',
      vacuum_sealed: 0,
      expiry_user_set: 0,
    });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { opened_at: null, expiry_user_set: true },
      });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]).toMatchObject({
      entity: 'fridge_items',
      entityId: 'item-1',
      op: 'update',
      payload: {
        opened_at: null,
        expiry_user_set: true,
      },
    });
    expect(transactionPayloads()).toEqual([]);
  });

  it('konvertiert dezimale package_size beim Update in Integer-Tausendstel', async () => {
    mockGetFirstAsync.mockResolvedValue({
      ...ITEM,
      package_size: null,
      package_size_unit: null,
    });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { package_size: 0.5, package_size_unit: 'l' },
      });
    });

    expect(lastMutations()).toHaveLength(1);
    expect(lastMutations()[0]?.payload).toMatchObject({
      id: ITEM.id,
      household_id: ITEM.household_id,
      package_size: 500,
      package_size_unit: 'l',
    });
  });

  it('erzeugt keinen Metadatenpatch, wenn dezimale package_size dem DB-Wert entspricht', async () => {
    mockGetFirstAsync.mockResolvedValue({
      ...ITEM,
      package_size: 500,
      package_size_unit: 'l',
    });
    const { result } = await renderHook(() => useUpdateFridgeItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: ITEM.id,
        household_id: ITEM.household_id,
        patch: { package_size: 0.5, package_size_unit: 'l' },
      });
    });

    expect(Outbox.enqueueMutations).not.toHaveBeenCalled();
  });

  it('konvertiert package_size auf dem aufgeteilten Los beim Split in Integer-Tausendstel', async () => {
    jest
      .mocked(Crypto.randomUUID)
      .mockReturnValueOnce('opened-item-id')
      .mockReturnValueOnce('open-transaction-id');
    const dbRow = {
      ...ITEM,
      quantity: 3000,
      package_size: 500,
      package_size_unit: 'l',
      vacuum_sealed: 1,
      expiry_user_set: 1,
    };
    mockGetFirstAsync.mockResolvedValueOnce(dbRow);
    const { result } = await renderHook(() => useOpenInventoryItemMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        item: { ...ITEM, quantity: 3, package_size: 0.5 },
        quantity: 1,
      });
    });

    expect(lastMutations()).toHaveLength(1);
    const splitMutation = lastMutations()[0];
    await splitMutation.applyLocally?.({} as never);
    expect(applyLocalMirrorWrite).toHaveBeenCalledWith(
      expect.anything(),
      'fridge_items',
      'insert',
      expect.objectContaining({
        id: 'opened-item-id',
        package_size: 500,
        package_size_unit: 'l',
      }),
      expect.any(Number),
    );
  });
});
