import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import {
  getLogicalDateForTimestamp,
  getTimeRangeForLogicalDate,
} from '@/features/calorie-tracking/domain/day-boundary';
import type { GoalType } from '@/features/calorie-tracking/tdee';
import { invalidateCorrelationSeries } from '@/features/glp1/hooks/invalidate-correlation';
import { getSupabase, type TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';
import type { Database } from '@/lib/database.types';
import { getDatabase } from '@/lib/db/local-client';
import { enqueueMutationsInExclusiveTransaction } from '@/lib/db/outbox';
import { gamificationCommandMutation } from '@/lib/sync/gamification-outbox';
import {
  type CreatePrivateMealLogCommandInput,
  createPrivateMealLogCommand as createPrivateMealLogDomainCommand,
  type MealLogCommandAction,
  type MealLogEntryInput,
  type MealLogMealType,
  type PrivateMealLogCommand,
} from './domain/meal-log';

export type FoodEntryRow = Database['public']['Tables']['food_entries']['Row'];

/**
 * Temporary source model until the generated database types include the new table.
 * The table itself remains declared in `supabase/schemas/09_tracking.sql`.
 */
export type PrivateMealLogRow = {
  id: string;
  owner_account_id: string;
  state: 'active' | 'deleted';
  occurred_at: string;
  domain_day: string;
  timezone_revision: number;
  position_count: number;
  active_position_count: number;
  last_operation_id: string | null;
  evidence_id: string | null;
  source_revision: number;
  sync_revision: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
};

type FoodEntryInsert = Database['public']['Tables']['food_entries']['Insert'] & {
  meal_log_id?: string | null;
};

type PrivateMealLogQueryBuilder = {
  select(columns: '*'): PrivateMealLogQueryBuilder;
  eq(column: 'owner_account_id', value: string): PrivateMealLogQueryBuilder;
  order(
    column: 'domain_day',
    options: { ascending: boolean },
  ): PromiseLike<{ data: PrivateMealLogRow[] | null; error: { message: string } | null }>;
};

type PrivateMealLogClient = {
  from(table: 'private_meal_logs'): PrivateMealLogQueryBuilder;
};

export type UserGoalRow = Database['public']['Tables']['user_goals']['Row'];
export type WeightEntryRow = Database['public']['Tables']['weight_entries']['Row'];

export type MealType = MealLogMealType;
export type { CreatePrivateMealLogCommandInput, MealLogEntryInput, PrivateMealLogCommand };
export { createPrivateMealLogDomainCommand as createPrivateMealLogCommand };

// --------------------------------------------------------------------- Ziele

export function currentGoalQueryKey(userId: string | undefined, childProfileId?: string | null) {
  return ['calorie-tracking', 'goal', 'current', userId, childProfileId ?? null] as const;
}

export function useCurrentGoal(userId: string | undefined, childProfileId?: string | null) {
  return useQuery({
    queryKey: currentGoalQueryKey(userId, childProfileId),
    queryFn: async () => {
      let query = getSupabase()
        .from('user_goals')
        .select('*')
        .eq('user_id', userId as string)
        .is('deleted_at', null);
      query = childProfileId
        ? query.eq('child_profile_id', childProfileId)
        : query.is('child_profile_id', null);

      const { data, error } = await query
        .order('valid_from', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!userId,
  });
}

export function useSetGoalMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      userId: string;
      goalType: GoalType;
      rateKgPerWeek: number | null;
      dailyKcal: number;
      proteinG: number;
      carbsG: number;
      fatG: number;
      netCarbsG?: number | null;
      targetWeightKg?: number | null;
      childProfileId?: string | null;
    }) => {
      const { data, error } = await getSupabase()
        .from('user_goals')
        .insert({
          user_id: input.userId,
          goal_type: input.goalType,
          rate_kg_per_week: input.rateKgPerWeek,
          daily_kcal: input.dailyKcal,
          protein_g: input.proteinG,
          carbs_g: input.carbsG,
          fat_g: input.fatG,
          net_carbs_g: input.netCarbsG ?? null,
          target_weight_kg: input.targetWeightKg ?? null,
          child_profile_id: input.childProfileId ?? null,
        })
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: currentGoalQueryKey(variables.userId, variables.childProfileId),
      });
    },
  });
}

// ------------------------------------------------------------------- Gewicht

export function latestWeightEntryQueryKey(userId: string | undefined) {
  return ['calorie-tracking', 'weight', 'latest', userId] as const;
}

function weightEntriesScopeQueryKey(userId: string | undefined, childProfileId?: string | null) {
  return ['calorie-tracking', 'weight', userId, childProfileId ?? null] as const;
}

export function weightEntriesQueryKey(
  userId: string | undefined,
  childProfileId: string | null | undefined,
  logicalDate: string,
  dayStartTime: string,
) {
  return [
    ...weightEntriesScopeQueryKey(userId, childProfileId),
    'logical-day',
    logicalDate,
    dayStartTime,
  ] as const;
}

type LogicalDayWeightQueryInput = {
  userId: string;
  childProfileId?: string | null;
  logicalDate: string;
  dayStartTime: string;
};

export async function fetchWeightEntriesForLogicalDay({
  userId,
  childProfileId,
  logicalDate,
  dayStartTime,
}: LogicalDayWeightQueryInput): Promise<WeightEntryRow[]> {
  const { start, nextStart } = getTimeRangeForLogicalDate(logicalDate, dayStartTime);
  let query = getSupabase()
    .from('weight_entries')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null);

  query = childProfileId
    ? query.eq('child_profile_id', childProfileId)
    : query.is('child_profile_id', null);

  const timestampRange = `and(measured_at.gte.${start.toISOString()},measured_at.lt.${nextStart.toISOString()})`;
  const legacyFallback = `and(measured_at.is.null,measured_on.eq.${logicalDate})`;
  const { data, error } = await query
    .or(`${timestampRange},${legacyFallback}`)
    .order('measured_at', { ascending: true, nullsFirst: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useWeightEntries(
  userId: string | undefined,
  childProfileId: string | null | undefined,
  logicalDate: string,
  dayStartTime: string,
) {
  return useQuery({
    queryKey: weightEntriesQueryKey(userId, childProfileId, logicalDate, dayStartTime),
    queryFn: () =>
      fetchWeightEntriesForLogicalDay({
        userId: userId as string,
        childProfileId,
        logicalDate,
        dayStartTime,
      }),
    enabled: !!userId && !!logicalDate,
  });
}

const WEIGHT_HISTORY_LIMIT = 90;

export function weightHistoryQueryKey(userId: string | undefined, childProfileId?: string | null) {
  return [...weightEntriesScopeQueryKey(userId, childProfileId), 'history'] as const;
}

type WeightHistoryQueryInput = {
  userId: string;
  childProfileId?: string | null;
};

export async function fetchWeightHistory({
  userId,
  childProfileId,
}: WeightHistoryQueryInput): Promise<WeightEntryRow[]> {
  let query = getSupabase()
    .from('weight_entries')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null);

  query = childProfileId
    ? query.eq('child_profile_id', childProfileId)
    : query.is('child_profile_id', null);

  const { data, error } = await query
    .limit(WEIGHT_HISTORY_LIMIT)
    .order('measured_on', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useWeightHistory(userId: string | undefined, childProfileId?: string | null) {
  return useQuery({
    queryKey: weightHistoryQueryKey(userId, childProfileId),
    queryFn: () => fetchWeightHistory({ userId: userId as string, childProfileId }),
    enabled: !!userId,
  });
}

export function useLatestWeightEntry(userId: string | undefined) {
  return useQuery({
    queryKey: latestWeightEntryQueryKey(userId),
    queryFn: async () => {
      const { data, error } = await getSupabase()
        .from('weight_entries')
        .select('*')
        .eq('user_id', userId as string)
        .is('deleted_at', null)
        .is('child_profile_id', null)
        .order('measured_on', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data;
    },
    enabled: !!userId,
  });
}

export function useAddWeightEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWeightEntry,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: latestWeightEntryQueryKey(variables.userId) });
      queryClient.invalidateQueries({
        queryKey: weightEntriesScopeQueryKey(variables.userId, variables.childProfileId),
      });
      invalidateCorrelationSeries(queryClient, variables.userId, variables.childProfileId);
    },
  });
}

const createWeightEntryInputSchema = z.object({
  userId: z.string().min(1),
  childProfileId: z.string().min(1).nullish(),
  weightKg: z.number().positive().lt(700),
  measuredAt: z.iso.datetime({ offset: true }).optional(),
  measuredOn: z.iso.date().optional(),
  dayStartTime: z
    .string()
    .regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
});

export type CreateWeightEntryInput = z.input<typeof createWeightEntryInputSchema>;

export async function createWeightEntry(input: CreateWeightEntryInput): Promise<WeightEntryRow> {
  const validated = createWeightEntryInputSchema.parse(input);
  const measuredAt = validated.measuredAt ?? new Date().toISOString();
  const measuredOn =
    validated.measuredOn ??
    getLogicalDateForTimestamp(new Date(measuredAt), validated.dayStartTime ?? '00:00');
  const { data, error } = await getSupabase()
    .from('weight_entries')
    .insert({
      user_id: validated.userId,
      child_profile_id: validated.childProfileId ?? null,
      weight_kg: validated.weightKg,
      measured_at: measuredAt,
      measured_on: measuredOn,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ------------------------------------------------------------- Tagebuch

export function foodEntriesQueryKey(
  userId: string | undefined,
  isoDate: string,
  childProfileId?: string | null,
) {
  return ['calorie-tracking', 'food-entries', userId, isoDate, childProfileId ?? null] as const;
}

export function useFoodEntries(
  userId: string | undefined,
  isoDate: string,
  childProfileId?: string | null,
) {
  return useQuery({
    queryKey: foodEntriesQueryKey(userId, isoDate, childProfileId),
    queryFn: async () => {
      let query = getSupabase()
        .from('food_entries')
        .select('*')
        .eq('user_id', userId as string)
        .eq('logged_on', isoDate)
        .is('deleted_at', null);
      query = childProfileId
        ? query.eq('child_profile_id', childProfileId)
        : query.is('child_profile_id', null);

      const { data, error } = await query.order('created_at', { ascending: true });

      if (error) throw new Error(error.message);
      return data;
    },
    // isoDate kommt bei manchen Aufrufern aus Router-Params und kann fehlen
    // (#food-entries-query) — ohne die Absicherung schickt PostgREST den
    // JS-Wert `undefined` als woertliche Zeichenkette an Postgres.
    enabled: !!userId && !!isoDate,
  });
}

function foodEntriesRangeScopeQueryKey(userId: string | undefined, childProfileId?: string | null) {
  return ['calorie-tracking', 'food-entries-range', userId, childProfileId ?? null] as const;
}

export function foodEntriesRangeQueryKey(
  userId: string | undefined,
  fromDate: string,
  toDate: string,
  childProfileId?: string | null,
) {
  return [...foodEntriesRangeScopeQueryKey(userId, childProfileId), fromDate, toDate] as const;
}

type FoodEntriesDateRangeInput = {
  userId: string;
  fromDate: string;
  toDate: string;
  childProfileId?: string | null;
};

export async function fetchFoodEntriesForDateRange({
  userId,
  fromDate,
  toDate,
  childProfileId,
}: FoodEntriesDateRangeInput): Promise<FoodEntryRow[]> {
  let query = getSupabase()
    .from('food_entries')
    .select('*')
    .eq('user_id', userId)
    .gte('logged_on', fromDate)
    .lte('logged_on', toDate)
    .is('deleted_at', null);

  query = childProfileId
    ? query.eq('child_profile_id', childProfileId)
    : query.is('child_profile_id', null);

  const { data, error } = await query.order('logged_on', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export function useFoodEntriesForDateRange(
  userId: string | undefined,
  fromDate: string,
  toDate: string,
  childProfileId?: string | null,
) {
  return useQuery({
    queryKey: foodEntriesRangeQueryKey(userId, fromDate, toDate, childProfileId),
    queryFn: () =>
      fetchFoodEntriesForDateRange({
        userId: userId as string,
        fromDate,
        toDate,
        childProfileId,
      }),
    enabled: Boolean(userId && fromDate && toDate),
  });
}

type PrivateMealLogRpcResponse = {
  data: PrivateMealLogCommandResult[] | PrivateMealLogCommandResult | null;
  error: { code?: string; message: string } | null;
  status: number;
};

type PrivateMealLogRpc = (
  functionName: 'save_private_meal_log',
  args: {
    p_operation_id: string;
    p_meal_log_id: string;
    p_action: MealLogCommandAction;
    p_occurred_at: string;
    p_domain_day: string;
    p_timezone_revision: number;
    p_logged_on: string | null;
    p_entries: readonly Record<string, unknown>[];
  },
) => PromiseLike<PrivateMealLogRpcResponse>;

export type PrivateMealLogCommandResult = {
  owner_account_id: string;
  meal_log_id: string;
  state: 'active' | 'deleted';
  logged_on: string;
  saved_at: string;
  domain_day: string;
  save_revision: number;
  source_state: 'active' | 'reversed';
  source_type: 'private_meal_log_saved';
  command_kind: 'complete' | 'edit' | 'reverse' | 'restore';
  source_occurred_at: string;
  source_domain_day: string;
  logical_source_key: string;
  operation_id: string;
  entry_ids: string[];
  updated_at: string;
};

export function privateMealLogsQueryKey(userId: string | undefined) {
  return ['meal-logs', userId] as const;
}

export async function fetchPrivateMealLogs(userId: string): Promise<PrivateMealLogRow[]> {
  const { data, error } = await (getSupabase() as unknown as PrivateMealLogClient)
    .from('private_meal_logs')
    .select('*')
    .eq('owner_account_id', userId)
    .order('domain_day', { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export function usePrivateMealLogs(userId: string | undefined) {
  return useQuery({
    queryKey: privateMealLogsQueryKey(userId),
    queryFn: () => fetchPrivateMealLogs(userId as string),
    enabled: Boolean(userId),
  });
}

function mealLogEntryPayload(entry: PrivateMealLogCommand['entries'][number]) {
  return {
    id: entry.id,
    meal_log_id: entry.mealLogId,
    logged_on: entry.loggedOn,
    logged_at: entry.loggedAt,
    meal_type: entry.mealType,
    name: entry.name,
    quantity: entry.quantity,
    unit: entry.unit,
    kcal: entry.kcal,
    protein_g: entry.proteinG,
    carbs_g: entry.carbsG,
    fat_g: entry.fatG,
    fiber_g: entry.fiberG,
    product_id: entry.productId,
    child_profile_id: null,
  } satisfies Record<string, unknown>;
}

/** Sends one whole-log command. The direct Food Entry path below remains network-only. */
export async function executePrivateMealLogCommand(
  command: PrivateMealLogCommand,
  client: TypedSupabaseClient = getSupabase(),
): Promise<PrivateMealLogCommandResult> {
  const rpc = client.rpc.bind(client) as unknown as PrivateMealLogRpc;
  const response = await rpc('save_private_meal_log', {
    p_operation_id: command.operationId,
    p_meal_log_id: command.mealLogId,
    p_action: command.action,
    p_occurred_at: command.occurredAt,
    p_domain_day: command.domainDay,
    p_timezone_revision: command.timezoneRevision,
    p_logged_on: command.loggedOn,
    p_entries: command.entries.map(mealLogEntryPayload),
  });

  if (response.error) {
    throw new Error(
      `${response.error.code ?? 'private_meal_log_failed'}: ${response.error.message}`,
    );
  }

  const result = Array.isArray(response.data) ? response.data[0] : response.data;
  if (!result) throw new Error('Der Private-Meal-Log-Command lieferte kein Ergebnis.');
  return result;
}

export const savePrivateMealLog = executePrivateMealLogCommand;

function invalidatePrivateMealLogQueries(
  queryClient: ReturnType<typeof useQueryClient>,
  command: PrivateMealLogCommand,
) {
  queryClient.invalidateQueries({ queryKey: privateMealLogsQueryKey(command.accountId) });
  // Die Serverantwort ist asynchron (Outbox): Tag und Bereich werden ueber
  // die Account-Praefixe invalidiert — React Query trifft alle Tages- und
  // Bereichsschluessel des Accounts mit einem Aufruf.
  queryClient.invalidateQueries({
    queryKey: ['calorie-tracking', 'food-entries', command.accountId],
  });
  queryClient.invalidateQueries({
    queryKey: foodEntriesRangeScopeQueryKey(command.accountId),
  });
  invalidateCorrelationSeries(queryClient, command.accountId, null);
}

/**
 * Schreibt den Whole-Log-Command atomar mit seiner lokalen Evidence in die
 * Outbox (Requirement 19.2). Der Push-Dispatcher fuehrt das RPC aus; die
 * Bestaetigung markiert die Evidence (Design 5.4) und der Pull konvergiert
 * den bestaetigten Log- und Projektionsstand.
 */
export async function enqueuePrivateMealLogCommand(command: PrivateMealLogCommand): Promise<void> {
  const db = await getDatabase();
  // Deterministische Evidence-ID: ein Retry desselben Commands bleibt ein Datensatz.
  const evidenceId = `${command.operationId}-evidence`;
  const action = command.commandKind === 'edit' ? 'complete' : command.commandKind;

  await enqueueMutationsInExclusiveTransaction(db, async () => [
    {
      ...gamificationCommandMutation({
        operationId: command.operationId,
        rpc: 'save_private_meal_log',
        args: {
          p_operation_id: command.operationId,
          p_meal_log_id: command.mealLogId,
          p_action: command.action,
          p_occurred_at: command.occurredAt,
          p_domain_day: command.domainDay,
          p_timezone_revision: command.timezoneRevision,
          p_logged_on: command.loggedOn,
          p_entries: command.entries.map(mealLogEntryPayload),
        },
        entity: 'gamification_private_evidence',
        entityId: evidenceId,
        confirm: { type: 'private_meal_log_evidence', evidenceId },
      }),
      applyLocally: async (txn) => {
        await txn.runAsync(
          `insert into gamification_private_evidence
            (id, owner_account_id, source_type, source_definition_version,
             source_completion_id, operation_id, action, occurred_at, domain_day,
             payload, projection_state, source_revision, timezone_revision,
             created_at, sync_revision)
           values (?, ?, 'private_meal_log_saved', 1, ?, ?, ?, ?, ?, ?,
                   'projection_pending', null, ?, ?, 1)
           on conflict(id) do nothing`,
          [
            evidenceId,
            command.accountId,
            command.mealLogId,
            command.operationId,
            action,
            command.occurredAt,
            command.domainDay,
            JSON.stringify(command.sourceOperation?.payload ?? {}),
            command.timezoneRevision,
            command.occurredAt,
          ],
        );
      },
    },
  ]);
}

export function usePrivateMealLogCommandMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (command: PrivateMealLogCommand) => enqueuePrivateMealLogCommand(command),
    onSuccess: (_, command) => invalidatePrivateMealLogQueries(queryClient, command),
  });
}

export function useSavePrivateMealLogMutation() {
  return usePrivateMealLogCommandMutation();
}

export function useDeletePrivateMealLogMutation() {
  return usePrivateMealLogCommandMutation();
}

export function useRestorePrivateMealLogMutation() {
  return usePrivateMealLogCommandMutation();
}

export type FoodEntryInput = {
  id?: string;
  userId: string;
  loggedOn: string;
  loggedAt?: string;
  mealType: MealType;
  name: string;
  quantity: number;
  unit: string;
  kcal: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  fiberG?: number | null;
  productId?: string | null;
  childProfileId?: string | null;
  mealLogId?: string | null;
};

export async function createFoodEntry(input: FoodEntryInput): Promise<FoodEntryRow> {
  if (input.mealLogId && input.childProfileId) {
    throw new Error('Ein Food Entry mit Meal-Log-ID darf kein Child Profile enthalten.');
  }

  const insert: FoodEntryInsert = {
    ...(input.id === undefined ? {} : { id: input.id }),
    user_id: input.userId,
    logged_on: input.loggedOn,
    logged_at: input.loggedAt ?? new Date().toISOString(),
    meal_type: input.mealType,
    name: input.name,
    quantity: input.quantity,
    unit: input.unit,
    kcal: input.kcal,
    protein_g: input.proteinG,
    carbs_g: input.carbsG,
    fat_g: input.fatG,
    fiber_g: input.fiberG ?? null,
    product_id: input.productId ?? null,
    child_profile_id: input.childProfileId ?? null,
    ...(input.mealLogId === undefined ? {} : { meal_log_id: input.mealLogId }),
  };

  const { data, error } = await getSupabase()
    .from('food_entries')
    .insert(insert as unknown as Database['public']['Tables']['food_entries']['Insert'])
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export function useAddFoodEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createFoodEntry,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: foodEntriesQueryKey(
          variables.userId,
          variables.loggedOn,
          variables.childProfileId,
        ),
      });
      queryClient.invalidateQueries({
        queryKey: foodEntriesRangeScopeQueryKey(variables.userId, variables.childProfileId),
      });
      invalidateCorrelationSeries(queryClient, variables.userId, variables.childProfileId);
    },
  });
}

export function useUpdateFoodEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      input: Partial<Omit<FoodEntryInput, 'userId' | 'loggedOn'>> & {
        id: string;
        userId: string;
        loggedOn: string;
      },
    ) => {
      const updates: Database['public']['Tables']['food_entries']['Update'] = {
        updated_at: new Date().toISOString(),
      };
      if (input.mealType !== undefined) updates.meal_type = input.mealType;
      if (input.name !== undefined) updates.name = input.name;
      if (input.quantity !== undefined) updates.quantity = input.quantity;
      if (input.unit !== undefined) updates.unit = input.unit;
      if (input.kcal !== undefined) updates.kcal = input.kcal;
      if (input.proteinG !== undefined) updates.protein_g = input.proteinG;
      if (input.carbsG !== undefined) updates.carbs_g = input.carbsG;
      if (input.fatG !== undefined) updates.fat_g = input.fatG;
      if (input.fiberG !== undefined) updates.fiber_g = input.fiberG;
      if (input.productId !== undefined) updates.product_id = input.productId;

      const { data, error } = await getSupabase()
        .from('food_entries')
        .update(updates)
        .eq('id', input.id)
        .select('*')
        .single();

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: foodEntriesQueryKey(
          variables.userId,
          variables.loggedOn,
          variables.childProfileId,
        ),
      });
      queryClient.invalidateQueries({
        queryKey: foodEntriesRangeScopeQueryKey(variables.userId, variables.childProfileId),
      });
      invalidateCorrelationSeries(queryClient, variables.userId, variables.childProfileId);
    },
  });
}

export function useDeleteFoodEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      userId: _userId,
      loggedOn: _loggedOn,
      childProfileId: _childProfileId,
    }: {
      id: string;
      userId: string;
      loggedOn: string;
      childProfileId?: string | null;
    }) => {
      // Soft-Delete: `deleted_at` statt Zeile loeschen, konsistent mit dem
      // Spaltendesign der Tabelle (Vergangenheit bleibt fuer Auswertungen erhalten).
      const { data, error } = await getSupabase()
        .from('food_entries')
        .update({ deleted_at: new Date().toISOString() })
        .eq('id', id);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: foodEntriesQueryKey(
          variables.userId,
          variables.loggedOn,
          variables.childProfileId,
        ),
      });
      queryClient.invalidateQueries({
        queryKey: foodEntriesRangeScopeQueryKey(variables.userId, variables.childProfileId),
      });
      invalidateCorrelationSeries(queryClient, variables.userId, variables.childProfileId);
    },
  });
}

/** Löscht einen Ernährungseintrag ohne zusätzlichen Sync-Layer. */
export function useRestoreFoodEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      userId: _userId,
      loggedOn: _loggedOn,
      childProfileId: _childProfileId,
    }: {
      id: string;
      userId: string;
      loggedOn: string;
      childProfileId?: string | null;
    }) => {
      const { data, error } = await getSupabase()
        .from('food_entries')
        .update({ deleted_at: null })
        .eq('id', id);

      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: foodEntriesQueryKey(
          variables.userId,
          variables.loggedOn,
          variables.childProfileId,
        ),
      });
      queryClient.invalidateQueries({
        queryKey: foodEntriesRangeScopeQueryKey(variables.userId, variables.childProfileId),
      });
      invalidateCorrelationSeries(queryClient, variables.userId, variables.childProfileId);
    },
  });
}

export function useUpdateTrackingDayStartTimeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, time }: { userId: string; time: string }) => {
      const { error } = await getSupabase()
        .from('profiles')
        .update({ tracking_day_start_time: time })
        .eq('id', userId);

      if (error) throw new Error(error.message);
    },
    onMutate: async ({ userId, time }) => {
      const queryKey = ['profile', userId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (old: Record<string, unknown> | undefined) =>
        old ? { ...old, tracking_day_start_time: time } : old,
      );
      return { previous, queryKey };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ['profile', variables.userId] });
    },
  });
}

export type TrackingMethod =
  | 'standard'
  | 'glp1'
  | 'fasting'
  | 'keto'
  | 'low_carb'
  | 'workouts'
  | 'cgm'
  | 'volumetrics';

export function useUpdateTrackingMethodMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, method }: { userId: string; method: TrackingMethod }) => {
      const { error } = await getSupabase()
        .from('profiles')
        .update({ tracking_method: method })
        .eq('id', userId);

      if (error) throw new Error(error.message);
    },
    onMutate: async ({ userId, method }) => {
      const queryKey = ['profile', userId];
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (old: Record<string, unknown> | undefined) =>
        old ? { ...old, tracking_method: method } : old,
      );
      return { previous, queryKey };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.queryKey, context.previous);
      }
    },
    onSettled: (_, __, variables) => {
      queryClient.invalidateQueries({ queryKey: ['profile', variables.userId] });
    },
  });
}
