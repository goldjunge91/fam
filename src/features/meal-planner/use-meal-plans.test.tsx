import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type React from 'react';

import {
  useAddEntryMutation,
  useCompleteMealPlanMutation,
  useDeleteEntryMutation,
  useEnsureMealPlanMutation,
  useMealPlan,
  useMealPlanEntries,
  useMealPlanEntriesInRange,
  useRecompleteMealPlanMutation,
  useReopenMealPlanMutation,
  useReuseLastWeekMutation,
  useUpdateEntryMutation,
} from '@/features/meal-planner/use-meal-plans';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { enqueueMutation } from '@/lib/db/outbox';

const mockDbRunAsync = jest.fn().mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
const mockDbGetFirstAsync = jest.fn().mockResolvedValue(null);
const mockDbGetAllAsync = jest.fn().mockResolvedValue([]);
const mockSetMealPlanCompletion = jest.fn();
const mockCreateMealPlanCompletionCommand: jest.Mock = jest.fn(
  (input: Record<string, unknown>) => ({
    ...input,
    operation_id:
      input.operation_id ??
      `generated-operation-${mockCreateMealPlanCompletionCommand.mock.calls.length}`,
    occurred_at:
      input.occurred_at ??
      `2026-08-24T10:00:0${mockCreateMealPlanCompletionCommand.mock.calls.length}.000Z`,
  }),
);

jest.mock('./meal-plan-command', () => ({
  createMealPlanCompletionCommand: (...args: unknown[]) =>
    mockCreateMealPlanCompletionCommand(...(args as [Record<string, unknown>])),
  setMealPlanCompletion: (...args: unknown[]) => mockSetMealPlanCompletion(...args),
}));

jest.mock('@/lib/analytics', () => ({ trackAnalyticsEvent: jest.fn() }));

jest.mock('@/lib/db/local-client', () => ({
  getDatabase: jest.fn().mockResolvedValue({
    runAsync: (...args: unknown[]) => mockDbRunAsync(...args),
    getFirstAsync: (...args: unknown[]) => mockDbGetFirstAsync(...args),
    getAllAsync: (...args: unknown[]) => mockDbGetAllAsync(...args),
  }),
}));

let mockEnqueuedMutations: Array<{
  op: string;
  payload: { operationId: string; rpc: string; args: Record<string, unknown> };
}> = [];

type MockTxn = { runAsync: (...args: unknown[]) => Promise<unknown> };

const mockEnqueueMutationsInExclusiveTransaction = jest.fn(async (_db: unknown, build: unknown) => {
  const txn: MockTxn = { runAsync: (...args: unknown[]) => mockDbRunAsync(...args) };
  const built = (await (build as (txn: MockTxn) => Promise<unknown[]>)(txn)) as Array<{
    applyLocally?: (txn: MockTxn) => Promise<void>;
  }>;
  for (const mutation of built) await mutation.applyLocally?.(txn);
  mockEnqueuedMutations.push(...(built as typeof mockEnqueuedMutations));
});

jest.mock('@/lib/db/outbox', () => ({
  enqueueMutation: jest.fn().mockResolvedValue(undefined),
  enqueueMutationsInExclusiveTransaction: (...args: [unknown, unknown]) =>
    mockEnqueueMutationsInExclusiveTransaction(...args),
}));

describe('use-meal-plans mutations', () => {
  let queryClient: QueryClient;

  function wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mockEnqueuedMutations = [];
    mockDbRunAsync.mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
    mockDbGetFirstAsync.mockResolvedValue(null);
    mockDbGetAllAsync.mockResolvedValue([]);
    mockSetMealPlanCompletion.mockReset();
    onlineManager.setOnline(true);
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
        mutations: { retry: false, gcTime: Number.POSITIVE_INFINITY },
      },
    });
  });

  afterEach(async () => {
    onlineManager.setOnline(true);
    await act(async () => {
      queryClient.clear();
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
  });

  it('lädt einen Wochenplan und liest Einträge mit strukturierten Freitextzutaten', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce({
      id: 'plan-1',
      household_id: 'hh-1',
      name: 'Woche 35',
      week_start_date: '2026-08-24',
    });
    const planHook = await renderHook(() => useMealPlan('hh-1', '2026-08-24'), { wrapper });

    await waitFor(() => expect(planHook.result.current.data?.id).toBe('plan-1'));
    await planHook.unmount();

    const storedEntry = {
      id: 'entry-1',
      meal_plan_id: 'plan-1',
      household_id: 'hh-1',
      recipe_id: null,
      custom_title: 'Gemüsepfanne',
      custom_ingredients: '[{"name":"Paprika","quantity":2,"unit":"piece"}]',
      entry_date: '2026-08-25',
      meal_slot: 'dinner' as const,
      servings_mode: 'portions' as const,
      portions: 2,
      people_count: null,
      recipe_title: 'Gemüsepfanne',
      recipe_cover_image_path: null,
    };
    mockDbGetAllAsync.mockResolvedValueOnce([storedEntry]);
    const entriesHook = await renderHook(() => useMealPlanEntries('plan-1'), { wrapper });

    await waitFor(() => expect(entriesHook.result.current.data).toHaveLength(1));
    expect(entriesHook.result.current.data?.[0]?.custom_ingredients).toEqual([
      { name: 'Paprika', quantity: 2, unit: 'piece' },
    ]);
    await entriesHook.unmount();
  });

  it('liest Einträge im gewählten Datumsbereich', async () => {
    mockDbGetAllAsync.mockResolvedValueOnce([
      {
        id: 'entry-2',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: 'recipe-1',
        custom_title: null,
        custom_ingredients: null,
        entry_date: '2026-08-26',
        meal_slot: 'lunch',
        servings_mode: 'people',
        portions: 1,
        people_count: 3,
        recipe_title: 'Linsensuppe',
        recipe_cover_image_path: null,
      },
    ]);
    const rangeHook = await renderHook(
      () => useMealPlanEntriesInRange('hh-1', '2026-08-24', '2026-08-30'),
      { wrapper },
    );

    await waitFor(() => expect(rangeHook.result.current.data).toHaveLength(1));
    expect(rangeHook.result.current.data?.[0]).toEqual(
      expect.objectContaining({ recipe_title: 'Linsensuppe', custom_ingredients: [] }),
    );

    await rangeHook.unmount();
  });

  it('liefert null, wenn für eine Kalenderwoche kein Plan gespeichert ist', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce(null);
    const { result, unmount } = await renderHook(() => useMealPlan('hh-1', '2026-08-24'), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
    await unmount();
  });

  it('stellt sicher, dass ein MealPlan existiert', async () => {
    const { result } = await renderHook(() => useEnsureMealPlanMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        week_start_date: '2026-08-24',
        created_by: 'user-1',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plans',
        op: 'insert',
        payload: expect.objectContaining({
          household_id: 'hh-1',
          week_start_date: '2026-08-24',
        }),
      }),
    );
  });

  it('sendet die explizite Complete-Aktion mit stabiler Operation ID', async () => {
    const { result } = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
        operation_id: 'operation-1',
        occurred_at: '2026-08-24T10:00:00.000Z',
      });
    });

    expect(mockEnqueuedMutations).toHaveLength(1);
    const [mutation] = mockEnqueuedMutations;
    expect(mutation.op).toBe('gamification_command');
    expect(mutation.payload.rpc).toBe('set_meal_plan_completion');
    expect(mutation.payload.operationId).toBe('operation-1');
    expect(mutation.payload.args).toEqual(
      expect.objectContaining({
        p_operation_id: 'operation-1',
        p_household_id: 'hh-1',
        p_meal_plan_id: 'plan-1',
        p_action: 'complete',
        p_occurred_at: '2026-08-24T10:00:00.000Z',
      }),
    );
    expect(mockDbRunAsync).toHaveBeenCalledWith(
      expect.stringContaining('completion_state = ?'),
      expect.arrayContaining(['completed', 'plan-1']),
    );
  });

  it('hält den automatisch erzeugten Completion-Befehl bei einem Retry stabil', async () => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
        mutations: { retry: 1, gcTime: Number.POSITIVE_INFINITY },
      },
    });
    // Ein Retry desselben Mutationsaufrufs verwendet denselben Command-Cache —
    // die Operation ID bleibt ueber die Versuche hinweg stabil (Design 4.1).
    mockEnqueueMutationsInExclusiveTransaction.mockRejectedValueOnce(
      new Error('temporary network failure'),
    );
    const { result } = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
      });
    });

    expect(mockEnqueueMutationsInExclusiveTransaction).toHaveBeenCalledTimes(2);
    expect(mockCreateMealPlanCompletionCommand).toHaveBeenCalledTimes(1);
    expect(mockEnqueuedMutations[0]?.payload.operationId).toBeDefined();
  });

  it('teilt parallelen Complete-Aufrufen zweier Geräte denselben serverseitigen Abschluss', async () => {
    // Der Server vergibt genau eine Completion ID je Plan und Woche (Design 14,
    // belegt durch die pgTAP-Command-Tests). Der Client sendet je Geraet genau
    // eine Operation; beide erhalten dieselbe Server-Antwort.
    const deviceA = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });
    const deviceB = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () =>
      Promise.all([
        deviceA.result.current.mutateAsync({
          household_id: 'hh-1',
          meal_plan_id: 'plan-1',
          week_start_date: '2026-08-24',
          operation_id: 'operation-device-a',
          occurred_at: '2026-08-24T10:00:00.000Z',
        }),
        deviceB.result.current.mutateAsync({
          household_id: 'hh-1',
          meal_plan_id: 'plan-1',
          week_start_date: '2026-08-24',
          operation_id: 'operation-device-b',
          occurred_at: '2026-08-24T10:00:01.000Z',
        }),
      ]),
    );

    expect(mockEnqueuedMutations).toHaveLength(2);
    expect(mockEnqueuedMutations.map((mutation) => mutation.payload.operationId)).toEqual([
      'operation-device-a',
      'operation-device-b',
    ]);
    expect(mockEnqueuedMutations.map((mutation) => mutation.payload.args.p_action)).toEqual([
      'complete',
      'complete',
    ]);
    await deviceA.unmount();
    await deviceB.unmount();
  });

  it('vergibt fuer zwei getrennte Zustandsbefehle neue Operation IDs', async () => {
    // Jeder Zustandsbefehl erhaelt eine neue operation_id (Design 4.1) — nur
    // ein Retry innerhalb desselben Mutationsaufrufs verwendet dieselbe.
    const { result } = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
      });
    });
    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
      });
    });

    expect(mockEnqueuedMutations).toHaveLength(2);
    const [first, second] = mockEnqueuedMutations;
    expect(first.payload.operationId).toBeDefined();
    expect(second.payload.operationId).not.toBe(first.payload.operationId);
  });

  it('führt Reopen und Re-complete mit derselben Plan-Referenz aus', async () => {
    const reopen = await renderHook(() => useReopenMealPlanMutation(), { wrapper });
    await act(async () => {
      await reopen.result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
        operation_id: 'operation-reopen',
        occurred_at: '2026-08-24T11:00:00.000Z',
      });
    });
    await reopen.unmount();

    const recomplete = await renderHook(() => useRecompleteMealPlanMutation(), { wrapper });
    await act(async () => {
      await recomplete.result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
        operation_id: 'operation-recomplete',
        occurred_at: '2026-08-24T12:00:00.000Z',
      });
    });

    expect(mockEnqueuedMutations.map((mutation) => mutation.payload.args.p_action)).toEqual([
      'reopen',
      'recomplete',
    ]);
    expect(mockEnqueuedMutations.map((mutation) => mutation.payload.args.p_meal_plan_id)).toEqual([
      'plan-1',
      'plan-1',
    ]);
    const lastLocalWrite = mockDbRunAsync.mock.calls.at(-1);
    expect(lastLocalWrite?.[0]).toContain('completion_state = ?');
    expect(lastLocalWrite?.[1]).toEqual(expect.arrayContaining(['completed', 'plan-1']));
    await recomplete.unmount();
  });

  it('ordnet Entry-Save-Telemetrie nicht als Meal-Plan-Abschluss ein', async () => {
    const { result } = await renderHook(() => useAddEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        meal_plan_id: 'plan-entry-save',
        household_id: 'hh-1',
        recipe_id: 'recipe-1',
        entry_date: '2026-08-24',
        meal_slot: 'dinner',
        servings_mode: 'portions',
        portions: 2,
        people_count: null,
        created_by: 'user-1',
      });
    });

    expect(trackAnalyticsEvent).toHaveBeenCalledWith('meal_plan_entry.create.completed', {
      meal_slot: 'dinner',
    });
    expect(mockSetMealPlanCompletion).not.toHaveBeenCalled();
  });

  it('verweigert Entry-Saves ohne Reopen bei abgeschlossenem Plan', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce({ completion_state: 'completed' });
    const { result } = await renderHook(() => useAddEntryMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          meal_plan_id: 'plan-completed',
          household_id: 'hh-1',
          recipe_id: 'recipe-1',
          entry_date: '2026-08-24',
          meal_slot: 'dinner',
          servings_mode: 'portions',
          portions: 2,
          people_count: null,
          created_by: 'user-1',
        }),
      ).rejects.toThrow('Abgeschlossener Meal Plan muss zuerst geoeffnet werden');
    });

    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('verweigert Entry-Edits und Loeschen ohne Reopen', async () => {
    mockDbGetFirstAsync.mockResolvedValue({ completion_state: 'completed' });
    const update = await renderHook(() => useUpdateEntryMutation(), { wrapper });
    const remove = await renderHook(() => useDeleteEntryMutation(), { wrapper });

    await act(async () => {
      await expect(
        update.result.current.mutateAsync({
          id: 'entry-completed',
          meal_plan_id: 'plan-completed',
          household_id: 'hh-1',
          servings_mode: 'portions',
          portions: 2,
          people_count: null,
        }),
      ).rejects.toThrow('Abgeschlossener Meal Plan muss zuerst geoeffnet werden');
      await expect(
        remove.result.current.mutateAsync({
          id: 'entry-completed',
          meal_plan_id: 'plan-completed',
          household_id: 'hh-1',
        }),
      ).rejects.toThrow('Abgeschlossener Meal Plan muss zuerst geoeffnet werden');
    });

    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('verwendet einen vorhandenen Wochenplan ohne einen weiteren Eintrag anzulegen', async () => {
    const existing = {
      id: 'existing-plan',
      household_id: 'hh-1',
      name: 'Woche 35',
      week_start_date: '2026-08-24',
    };
    mockDbGetFirstAsync.mockResolvedValueOnce(existing);
    const { result } = await renderHook(() => useEnsureMealPlanMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          household_id: 'hh-1',
          week_start_date: '2026-08-24',
          created_by: 'user-1',
        }),
      ).resolves.toEqual(existing);
    });

    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('fügt einen Eintrag zum Essensplan hinzu', async () => {
    const { result } = await renderHook(() => useAddEntryMutation(), {
      wrapper,
    });

    await act(async () => {
      await result.current.mutateAsync({
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: 'rec-1',
        entry_date: '2026-08-24',
        meal_slot: 'lunch',
        servings_mode: 'portions',
        portions: 3,
        people_count: null,
        created_by: 'user-1',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'insert',
        payload: expect.objectContaining({
          recipe_id: 'rec-1',
          portions: 3,
        }),
      }),
    );
  });

  it('weist eine ungültige Portionsmenge zurück, bevor sie in die Outbox gelangt', async () => {
    const { result } = await renderHook(() => useAddEntryMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          meal_plan_id: 'plan-1',
          household_id: 'hh-1',
          recipe_id: 'recipe-1',
          entry_date: '2026-08-24',
          meal_slot: 'dinner',
          servings_mode: 'portions',
          portions: 0,
          people_count: null,
          created_by: 'user-1',
        }),
      ).rejects.toThrow('Portionen müssen positiv sein.');
    });

    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('fügt ein Freitextgericht mit Zutaten lokal und in der Outbox hinzu', async () => {
    const { result } = await renderHook(() => useAddEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        recipe_id: null,
        custom_title: 'Gemüsepfanne',
        custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'piece' }],
        entry_date: '2026-08-24',
        meal_slot: 'lunch',
        servings_mode: 'portions',
        portions: 2,
        people_count: null,
        created_by: 'user-1',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'insert',
        payload: expect.objectContaining({
          recipe_id: null,
          custom_title: 'Gemüsepfanne',
          custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'piece' }],
        }),
      }),
    );
  });

  it('aktualisiert Name und Zutaten eines Freitextgerichts gemeinsam', async () => {
    const { result } = await renderHook(() => useUpdateEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'entry-1',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        custom_title: 'Paprika-Reis',
        custom_ingredients: [{ name: 'Paprika', quantity: 1, unit: 'piece' }],
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'update',
        payload: expect.objectContaining({
          id: 'entry-1',
          custom_title: 'Paprika-Reis',
          custom_ingredients: [{ name: 'Paprika', quantity: 1, unit: 'piece' }],
        }),
      }),
    );
  });

  it('aktualisiert Portionsdaten für ein Rezept und löscht einen Eintrag', async () => {
    const updateHook = await renderHook(() => useUpdateEntryMutation(), { wrapper });
    await act(async () => {
      await updateHook.result.current.mutateAsync({
        id: 'entry-2',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        servings_mode: 'people',
        portions: 4,
        people_count: 4,
      });
    });

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'update',
        payload: expect.objectContaining({ id: 'entry-2', servings_mode: 'people', portions: 4 }),
      }),
    );

    const deleteHook = await renderHook(() => useDeleteEntryMutation(), { wrapper });
    await act(async () => {
      await deleteHook.result.current.mutateAsync({
        id: 'entry-2',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
      });
    });

    expect(enqueueMutation).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'delete',
        payload: expect.objectContaining({ id: 'entry-2', deleted_at: expect.any(String) }),
      }),
    );
  });

  it('aktualisiert Portionen zusammen mit Name und Zutaten eines Freitextgerichts', async () => {
    const { result } = await renderHook(() => useUpdateEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'entry-custom',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        custom_title: 'Ofengemüse',
        custom_ingredients: [{ name: 'Möhre', quantity: 2, unit: 'piece' }],
        portions: 3,
        people_count: 3,
      });
    });

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'update',
        payload: expect.objectContaining({
          id: 'entry-custom',
          custom_title: 'Ofengemüse',
          servings_mode: 'portions',
          portions: 3,
          people_count: 3,
        }),
      }),
    );
  });

  it('übernimmt Freitextname und Zutaten beim Kopieren der Vorwoche', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce({ id: 'last-plan' });
    mockDbGetAllAsync.mockResolvedValueOnce([
      {
        recipe_id: null,
        custom_title: 'Gemüsepfanne',
        custom_ingredients: '[{"name":"Paprika","quantity":2,"unit":"piece"}]',
        entry_date: '2026-08-27',
        meal_slot: 'dinner',
        servings_mode: 'portions',
        portions: 2,
        people_count: null,
      },
    ]);
    const { result } = await renderHook(() => useReuseLastWeekMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        week_start_date: '2026-08-31',
        target_meal_plan_id: 'plan-current',
        created_by: 'user-1',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockSetMealPlanCompletion).not.toHaveBeenCalled();
    expect(trackAnalyticsEvent).toHaveBeenCalledWith('meal_plan.reuse.completed', {
      copied_count: 1,
    });
    expect(trackAnalyticsEvent).not.toHaveBeenCalledWith(
      'meal_plan_entry.create.completed',
      expect.anything(),
    );

    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'insert',
        payload: expect.objectContaining({
          meal_plan_id: 'plan-current',
          recipe_id: null,
          custom_title: 'Gemüsepfanne',
          custom_ingredients: [{ name: 'Paprika', quantity: 2, unit: 'piece' }],
          entry_date: '2026-09-03',
        }),
      }),
    );
  });

  it('meldet null kopierte Einträge, wenn es keine Vorwoche gibt', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce(null);
    const { result } = await renderHook(() => useReuseLastWeekMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          household_id: 'hh-1',
          week_start_date: '2026-08-31',
          target_meal_plan_id: 'plan-current',
          created_by: 'user-1',
        }),
      ).resolves.toEqual({ copied: 0 });
    });

    expect(mockDbGetAllAsync).not.toHaveBeenCalled();
    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('meldet null kopierte Einträge bei einer leeren Vorwoche', async () => {
    mockDbGetFirstAsync.mockResolvedValueOnce({ id: 'last-plan' });
    mockDbGetAllAsync.mockResolvedValueOnce([]);
    const { result } = await renderHook(() => useReuseLastWeekMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          household_id: 'hh-1',
          week_start_date: '2026-08-31',
          target_meal_plan_id: 'plan-current',
          created_by: 'user-1',
        }),
      ).resolves.toEqual({ copied: 0 });
    });

    expect(enqueueMutation).not.toHaveBeenCalled();
  });

  it('reiht einen neuen Essensplan-Eintrag auch offline in die Outbox ein', async () => {
    onlineManager.setOnline(false);
    const { result } = await renderHook(() => useAddEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        meal_plan_id: 'plan-offline',
        household_id: 'hh-1',
        recipe_id: 'rec-1',
        entry_date: '2026-08-24',
        meal_slot: 'dinner',
        servings_mode: 'portions',
        portions: 2,
        people_count: null,
        created_by: 'user-1',
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(enqueueMutation).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        entity: 'meal_plan_entries',
        op: 'insert',
      }),
    );
  });

  it('löst bei einem Abschluss keine Telemetrie aus (kein Re-count)', async () => {
    const { result } = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        household_id: 'hh-1',
        meal_plan_id: 'plan-1',
        week_start_date: '2026-08-24',
        operation_id: 'operation-1',
        occurred_at: '2026-08-24T10:00:00.000Z',
      });
    });

    expect(trackAnalyticsEvent).not.toHaveBeenCalled();
  });

  it('bricht den Abschluss bei einem lokalen Schreibfehler komplett ab', async () => {
    // Vorlaeufiger Completion-Stand und Source Command haengen an derselben
    // atomaren Transaktion: ein lokaler Fehler verwirft beides (Design 14).
    mockDbRunAsync.mockRejectedValueOnce(new Error('local mirror write failed'));
    const { result } = await renderHook(() => useCompleteMealPlanMutation(), { wrapper });

    await act(async () => {
      await expect(
        result.current.mutateAsync({
          household_id: 'hh-1',
          meal_plan_id: 'plan-1',
          week_start_date: '2026-08-24',
          operation_id: 'operation-1',
          occurred_at: '2026-08-24T10:00:00.000Z',
        }),
      ).rejects.toThrow('local mirror write failed');
    });

    expect(mockSetMealPlanCompletion).not.toHaveBeenCalled();
    expect(mockEnqueuedMutations).toHaveLength(0);
  });

  it('ordnet Entry-Update-Telemetrie nicht als Meal-Plan-Abschluss ein', async () => {
    const { result } = await renderHook(() => useUpdateEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'entry-1',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
        servings_mode: 'portions',
        portions: 2,
        people_count: null,
      });
    });

    expect(trackAnalyticsEvent).toHaveBeenCalledWith('meal_plan_entry.update.completed');
    expect(mockSetMealPlanCompletion).not.toHaveBeenCalled();
  });

  it('ordnet Entry-Delete-Telemetrie nicht als Meal-Plan-Abschluss ein', async () => {
    const { result } = await renderHook(() => useDeleteEntryMutation(), { wrapper });

    await act(async () => {
      await result.current.mutateAsync({
        id: 'entry-1',
        meal_plan_id: 'plan-1',
        household_id: 'hh-1',
      });
    });

    expect(trackAnalyticsEvent).toHaveBeenCalledWith('meal_plan_entry.delete.completed');
    expect(mockSetMealPlanCompletion).not.toHaveBeenCalled();
  });
});
