import * as Crypto from 'expo-crypto';

import { getSupabase, type TypedSupabaseClient } from '@/lib/backend/supabase/remote-client';

export const MEAL_PLAN_COMPLETION_ACTIONS = ['complete', 'reopen', 'recomplete'] as const;
export type MealPlanCompletionAction = (typeof MEAL_PLAN_COMPLETION_ACTIONS)[number];

export type MealPlanCompletionCommand = {
  readonly operation_id: string;
  readonly household_id: string;
  readonly meal_plan_id: string;
  readonly week_start_date: string;
  readonly action: MealPlanCompletionAction;
  readonly occurred_at: string;
};

export type MealPlanCompletionCommandInput = Omit<
  MealPlanCompletionCommand,
  'operation_id' | 'occurred_at'
> & {
  operation_id?: string;
  occurred_at?: string;
};

export type MealPlanCompletionResult = {
  household_id: string;
  meal_plan_id: string;
  week_start_date: string;
  completion_id: string;
  completion_state: 'open' | 'completed';
  completed_at: string | null;
  completion_revision: number;
  source_state: 'active' | 'reversed';
  logical_source_key: string;
  source_type: 'meal_plan_completed';
  operation_id: string;
  updated_at: string;
};

export class MealPlanCommandError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'MealPlanCommandError';
  }
}

type CommandFactoryOptions = {
  idFactory?: () => string;
  now?: () => string;
};

type MealPlanCompletionRpcResponse = {
  data: MealPlanCompletionResult[] | MealPlanCompletionResult | null;
  error: { code?: string; message: string } | null;
  status: number;
};

type MealPlanCompletionRpc = (
  functionName: 'set_meal_plan_completion',
  args: {
    p_operation_id: string;
    p_household_id: string;
    p_meal_plan_id: string;
    p_week_start_date: string;
    p_action: MealPlanCompletionAction;
    p_occurred_at: string;
  },
) => PromiseLike<MealPlanCompletionRpcResponse>;

export function createMealPlanCompletionCommand(
  input: MealPlanCompletionCommandInput,
  options: CommandFactoryOptions = {},
): MealPlanCompletionCommand {
  if (!MEAL_PLAN_COMPLETION_ACTIONS.includes(input.action)) {
    throw new MealPlanCommandError(
      'invalid_action',
      'Meal-Plan-Completion-Aktion ist nicht erlaubt.',
    );
  }

  return Object.freeze({
    operation_id: input.operation_id ?? (options.idFactory ?? Crypto.randomUUID)(),
    household_id: input.household_id,
    meal_plan_id: input.meal_plan_id,
    week_start_date: input.week_start_date,
    action: input.action,
    occurred_at: input.occurred_at ?? (options.now ?? (() => new Date().toISOString()))(),
  });
}

/** Sends one command. Retries must call this function with the same command object. */
export async function setMealPlanCompletion(
  command: MealPlanCompletionCommand,
  client: TypedSupabaseClient = getSupabase(),
): Promise<MealPlanCompletionResult> {
  const rpc = client.rpc.bind(client) as unknown as MealPlanCompletionRpc;
  const response = await rpc('set_meal_plan_completion', {
    p_operation_id: command.operation_id,
    p_household_id: command.household_id,
    p_meal_plan_id: command.meal_plan_id,
    p_week_start_date: command.week_start_date,
    p_action: command.action,
    p_occurred_at: command.occurred_at,
  });

  if (response.error) {
    throw new MealPlanCommandError(
      response.error.code ?? 'meal_plan_completion_failed',
      response.error.message,
    );
  }

  const result = Array.isArray(response.data) ? response.data[0] : response.data;
  if (!result) {
    throw new MealPlanCommandError(
      'invalid_response',
      'Der Meal-Plan-Command lieferte kein Ergebnis.',
    );
  }

  return result;
}

export const executeMealPlanCompletionCommand = setMealPlanCompletion;
