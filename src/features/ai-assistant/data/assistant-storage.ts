import { getSupabase } from '@/lib/backend/supabase/remote-client';
import type { Json } from '@/lib/database.types';
import { isSharedTextRejection } from '@/lib/shared-text-guard';
import { getEncryptedAccountStorage } from '@/lib/storage/local-account-storage';
import type {
  AssistantAttachmentMetadata,
  AssistantPageContext,
  AssistantProposal,
  AssistantThread,
} from '../types';
import {
  isAssistantRecipeReference,
  isVerifiedAssistantRecipeAlternative,
} from './assistant-recipe-contract';

const LEGACY_THREADS_KEY = 'ai-assistant.threads.v1';
const LEGACY_MIGRATION_KEY = 'ai-assistant.threads.v2.legacy-household';
const THREADS_KEY_PREFIX = 'ai-assistant.threads.v2.';
const THREADS_TABLE = 'assistant_threads';
const MAX_THREADS = 20;

class AssistantThreadSyncError extends Error {
  readonly retryable: boolean;

  constructor(cause: unknown) {
    const rejected = isSharedTextRejection(cause);
    super(rejected ? 'shared_text_rejected' : 'assistant_threads_sync_failed', { cause });
    this.retryable = !rejected;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isAssistantPageContext(value: unknown): value is AssistantPageContext {
  if (!isRecord(value)) return false;
  if (value.kind === 'recipe') {
    return (
      Object.keys(value).length === 2 &&
      typeof value.recipeId === 'string' &&
      value.recipeId.trim().length > 0 &&
      value.recipeId.length <= 128
    );
  }
  return (
    value.kind === 'meal_plan' &&
    Object.keys(value).length === 2 &&
    isValidIsoDate(value.weekStartDate)
  );
}

function isAssistantAttachmentMetadata(value: unknown): value is AssistantAttachmentMetadata {
  return (
    isRecord(value) &&
    Object.keys(value).length === 2 &&
    typeof value.filename === 'string' &&
    value.filename.trim().length > 0 &&
    value.filename.length <= 100 &&
    ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(String(value.mimeType))
  );
}

function isAssistantProposal(value: unknown): value is AssistantProposal {
  if (!isRecord(value)) return false;
  if (value.kind === 'recipe_proposal.v1') {
    return isVerifiedAssistantRecipeAlternative(value);
  }
  if (value.kind === 'meal_plan_proposal.v1') {
    return (
      (typeof value.foodRulesUpdatedAt === 'string' || value.foodRulesUpdatedAt === null) &&
      typeof value.safetyNote === 'string' &&
      Array.isArray(value.meals) &&
      value.meals.length > 0 &&
      value.meals.length <= 7 &&
      value.meals.every(
        (meal) =>
          isRecord(meal) &&
          isValidIsoDate(meal.date) &&
          ['breakfast', 'lunch', 'dinner'].includes(String(meal.mealSlot)) &&
          typeof meal.recipeId === 'string' &&
          typeof meal.recipeTitle === 'string' &&
          typeof meal.recipeUpdatedAt === 'string' &&
          typeof meal.portions === 'number' &&
          Number.isInteger(meal.portions) &&
          meal.portions >= 1 &&
          meal.portions <= 12 &&
          typeof meal.rationale === 'string',
      )
    );
  }
  if (value.kind === 'shopping_list_proposal.v1') {
    return (
      typeof value.summary === 'string' &&
      value.summary.trim().length > 0 &&
      value.summary.trim().length <= 280 &&
      Array.isArray(value.items) &&
      value.items.length > 0 &&
      value.items.length <= 40 &&
      value.items.every(
        (item) =>
          isRecord(item) &&
          Object.keys(item).length === 4 &&
          typeof item.name === 'string' &&
          item.name.trim().length > 0 &&
          item.name.trim().length <= 200 &&
          typeof item.quantity === 'number' &&
          Number.isFinite(item.quantity) &&
          item.quantity > 0 &&
          item.quantity <= 1_000 &&
          Math.abs(Math.round(item.quantity * 1_000) - item.quantity * 1_000) < 1e-8 &&
          ['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion'].includes(String(item.unit)) &&
          ['clear', 'unknown'].includes(String(item.foodRuleStatus)),
      )
    );
  }
  if (value.kind === 'shopping_list_item_proposal.v1') {
    return (
      typeof value.name === 'string' &&
      value.name.trim().length > 0 &&
      value.name.trim().length <= 200 &&
      typeof value.quantity === 'number' &&
      Number.isFinite(value.quantity) &&
      value.quantity > 0 &&
      value.quantity <= 1_000 &&
      Math.abs(Math.round(value.quantity * 1_000) - value.quantity * 1_000) < 1e-8 &&
      ['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion'].includes(String(value.unit)) &&
      ['clear', 'unknown'].includes(String(value.foodRuleStatus))
    );
  }
  return (
    value.kind === 'ingredient_swap_proposal.v1' &&
    (typeof value.foodRulesUpdatedAt === 'string' || value.foodRulesUpdatedAt === null) &&
    typeof value.recipeId === 'string' &&
    typeof value.recipeTitle === 'string' &&
    (value.ingredientItemId === undefined ||
      (typeof value.ingredientItemId === 'string' &&
        value.ingredientItemId.trim().length > 0 &&
        value.ingredientItemId.length <= 128)) &&
    typeof value.ingredientName === 'string' &&
    typeof value.replacement === 'string' &&
    typeof value.rationale === 'string' &&
    typeof value.safetyNote === 'string'
  );
}

function isAssistantRecipeAlternative(value: unknown): value is AssistantProposal {
  return isAssistantProposal(value) && isRecord(value) && value.kind === 'recipe_proposal.v1';
}

function sanitizeStoredThreadContent(threads: readonly unknown[]): unknown[] {
  return threads.map((thread) => {
    if (!isRecord(thread) || !Array.isArray(thread.messages)) return thread;
    return {
      ...thread,
      messages: thread.messages.map((message) => {
        if (!isRecord(message)) return message;
        const sanitized = Object.fromEntries(
          Object.entries(message).filter(
            ([key, value]) => key !== 'recipeAlternative' || isAssistantRecipeAlternative(value),
          ),
        );
        if (message.recipeReferences !== undefined) {
          const validReferences = Array.isArray(message.recipeReferences)
            ? message.recipeReferences.filter(isAssistantRecipeReference)
            : [];
          if (validReferences.length > 0) sanitized.recipeReferences = validReferences;
          else delete sanitized.recipeReferences;
        }
        return sanitized;
      }),
    };
  });
}

function isAssistantThread(value: unknown): value is AssistantThread {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.model === 'string' &&
    isTimestamp(value.createdAt) &&
    isTimestamp(value.updatedAt) &&
    Array.isArray(value.messages) &&
    value.messages.every((message) => {
      if (!isRecord(message)) return false;
      const proposalCount = Array.isArray(message.proposals) ? message.proposals.length : -1;
      return (
        typeof message.id === 'string' &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.text === 'string' &&
        (message.replyLanguage === undefined ||
          message.replyLanguage === 'de' ||
          message.replyLanguage === 'en') &&
        (message.recipeShoppingMode === undefined ||
          message.recipeShoppingMode === 'inventory_only' ||
          message.recipeShoppingMode === 'shopping_allowed') &&
        typeof message.createdAt === 'string' &&
        (message.attachments === undefined ||
          (Array.isArray(message.attachments) &&
            message.attachments.length > 0 &&
            message.attachments.length <= 5 &&
            message.attachments.every(isAssistantAttachmentMetadata))) &&
        (message.pageContext === undefined ||
          message.pageContext === null ||
          isAssistantPageContext(message.pageContext)) &&
        (message.recipeContext === undefined ||
          message.recipeContext === null ||
          (isRecord(message.recipeContext) &&
            (message.recipeContext.focusedInventoryLotIds === undefined ||
              (Array.isArray(message.recipeContext.focusedInventoryLotIds) &&
                message.recipeContext.focusedInventoryLotIds.length <= 50 &&
                message.recipeContext.focusedInventoryLotIds.every(
                  (id) => typeof id === 'string' && id.length > 0,
                ))) &&
            (message.recipeContext.inventoryFocus === undefined ||
              message.recipeContext.inventoryFocus === 'soon_to_use'))) &&
        (message.proposals === undefined ||
          (Array.isArray(message.proposals) && message.proposals.every(isAssistantProposal))) &&
        (message.recipeReferences === undefined ||
          (Array.isArray(message.recipeReferences) &&
            message.recipeReferences.length <= 8 &&
            message.recipeReferences.every(isAssistantRecipeReference))) &&
        (message.recipeAlternative === undefined ||
          isAssistantRecipeAlternative(message.recipeAlternative)) &&
        (message.toolTrace === undefined ||
          (Array.isArray(message.toolTrace) &&
            message.toolTrace.every((tool) =>
              [
                'search_recipes',
                'get_inventory',
                'get_shopping_list',
                'propose_meal_plan',
                'suggest_ingredient_swap',
                'propose_shopping_list_item',
                'propose_shopping_list_items',
                'propose_recipe',
              ].includes(String(tool)),
            ))) &&
        (message.appliedProposalIndexes === undefined ||
          (Array.isArray(message.appliedProposalIndexes) &&
            Array.isArray(message.proposals) &&
            message.appliedProposalIndexes.length <= message.proposals.length &&
            message.appliedProposalIndexes.every(
              (index) =>
                typeof index === 'number' &&
                Number.isInteger(index) &&
                index >= 0 &&
                index < proposalCount,
            ) &&
            new Set(message.appliedProposalIndexes).size ===
              message.appliedProposalIndexes.length)) &&
        (message.suggestions === undefined ||
          (Array.isArray(message.suggestions) &&
            message.suggestions.every((suggestion) => typeof suggestion === 'string')))
      );
    })
  );
}

export async function loadAssistantThreads(
  userId: string,
  householdId: string,
): Promise<AssistantThread[]> {
  const storage = await getEncryptedAccountStorage(userId);
  const cacheKey = `${THREADS_KEY_PREFIX}${householdId}`;
  const stored = storage.getString(cacheKey);
  const migrationHouseholdId = storage.getString(LEGACY_MIGRATION_KEY);
  const legacyStored =
    stored || migrationHouseholdId ? null : storage.getString(LEGACY_THREADS_KEY);
  const localThreads = parseThreads(stored ?? legacyStored ?? null);
  if (legacyStored) {
    storage.set(cacheKey, JSON.stringify(localThreads));
    storage.set(LEGACY_MIGRATION_KEY, householdId);
    storage.remove(LEGACY_THREADS_KEY);
  }

  let cloudThreads: AssistantThread[] = [];
  try {
    const { data, error } = await getSupabase()
      .from(THREADS_TABLE)
      .select('thread_id, title, model, messages, created_at, updated_at, deleted_at')
      .eq('household_id', householdId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    const deletedThreadIds = new Set(
      data.filter((thread) => thread.deleted_at !== null).map((thread) => thread.thread_id),
    );
    const cloudCandidates = data
      .filter((thread) => thread.deleted_at === null)
      .map((thread) => ({
        id: thread.thread_id,
        title: thread.title,
        model: thread.model,
        messages: thread.messages,
        createdAt: thread.created_at,
        updatedAt: thread.updated_at,
      }));
    cloudThreads = sanitizeStoredThreadContent(cloudCandidates).filter(isAssistantThread);
    const mergedThreads = mergeAssistantThreads(localThreads, cloudThreads, deletedThreadIds);
    const threadsToSync = changedAssistantThreads(mergedThreads, cloudThreads);
    storage.set(cacheKey, JSON.stringify(mergedThreads));
    try {
      await saveCloudAssistantThreads(householdId, threadsToSync);
    } catch {
      // Keep the encrypted local copy available when the household is offline.
    }
    return mergedThreads;
  } catch {
    return localThreads;
  }
}

function parseThreads(stored: string | null): AssistantThread[] {
  if (!stored) return [];
  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return sanitizeStoredThreadContent(parsed).filter(isAssistantThread).slice(0, MAX_THREADS);
  } catch {
    return [];
  }
}

function mergeAssistantThreads(
  localThreads: readonly AssistantThread[],
  cloudThreads: readonly AssistantThread[],
  deletedThreadIds: ReadonlySet<string>,
): AssistantThread[] {
  const byId = new Map<string, AssistantThread>();
  for (const thread of [...cloudThreads, ...localThreads]) {
    if (deletedThreadIds.has(thread.id)) continue;
    const previous = byId.get(thread.id);
    if (!previous || thread.updatedAt > previous.updatedAt) byId.set(thread.id, thread);
  }
  return [...byId.values()]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, MAX_THREADS);
}

function changedAssistantThreads(
  threads: readonly AssistantThread[],
  previousThreads: readonly AssistantThread[],
): AssistantThread[] {
  const previousById = new Map(previousThreads.map((thread) => [thread.id, thread]));
  return threads.filter(
    (thread) => JSON.stringify(previousById.get(thread.id)) !== JSON.stringify(thread),
  );
}

async function saveCloudAssistantThreads(
  householdId: string,
  threads: readonly AssistantThread[],
): Promise<void> {
  if (threads.length === 0) return;
  const rows = threads.map((thread) => ({
    household_id: householdId,
    thread_id: thread.id,
    title: thread.title,
    model: thread.model,
    messages: JSON.parse(JSON.stringify(thread.messages)) as NonNullable<Json>,
    created_at: thread.createdAt,
    updated_at: thread.updatedAt,
    deleted_at: null,
  }));
  const supabase = getSupabase();
  const threadIds = rows.map((row) => row.thread_id);
  const { error: insertError } = await supabase
    .from(THREADS_TABLE)
    .upsert(rows, { onConflict: 'household_id,thread_id', ignoreDuplicates: true });
  if (insertError) throw insertError;

  const { data: existingRows, error: readError } = await supabase
    .from(THREADS_TABLE)
    .select('thread_id, title, model, messages, created_at, updated_at, deleted_at')
    .eq('household_id', householdId)
    .in('thread_id', threadIds);
  if (readError) throw readError;

  const existingById = new Map(existingRows.map((row) => [row.thread_id, row]));
  const rowsToUpdate = rows.filter((row) => {
    const existing = existingById.get(row.thread_id);
    return (
      existing?.deleted_at === null &&
      (existing.title !== row.title ||
        existing.model !== row.model ||
        JSON.stringify(existing.messages) !== JSON.stringify(row.messages) ||
        existing.created_at !== row.created_at ||
        existing.updated_at !== row.updated_at)
    );
  });

  const updates = await Promise.all(
    rowsToUpdate.map((row) =>
      supabase
        .from(THREADS_TABLE)
        .update({
          title: row.title,
          model: row.model,
          messages: row.messages,
          created_at: row.created_at,
          updated_at: row.updated_at,
        })
        .eq('household_id', householdId)
        .eq('thread_id', row.thread_id)
        .is('deleted_at', null)
        .lte('updated_at', row.updated_at),
    ),
  );
  const updateError = updates.find((result) => result.error)?.error;
  if (updateError) throw updateError;
}

export async function saveAssistantThreads(
  userId: string,
  householdId: string,
  threads: readonly AssistantThread[],
): Promise<void> {
  const storage = await getEncryptedAccountStorage(userId);
  const cacheKey = `${THREADS_KEY_PREFIX}${householdId}`;
  const sortedThreads = [...threads]
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, MAX_THREADS);
  storage.set(cacheKey, JSON.stringify(sortedThreads));
  try {
    await saveCloudAssistantThreads(householdId, sortedThreads);
  } catch (error) {
    throw new AssistantThreadSyncError(error);
  }
}

/** Entfernt lokale Chats sofort nach bestaetigtem Verlust der Mitgliedschaft. */
export async function purgeAssistantThreadsForHouseholds(
  userId: string,
  householdIds: readonly string[],
): Promise<void> {
  if (householdIds.length === 0) return;
  const storage = await getEncryptedAccountStorage(userId);
  for (const householdId of householdIds) {
    storage.remove(`${THREADS_KEY_PREFIX}${householdId}`);
  }
  if (householdIds.includes(storage.getString(LEGACY_MIGRATION_KEY) ?? '')) {
    storage.remove(LEGACY_MIGRATION_KEY);
  }
  storage.remove(LEGACY_THREADS_KEY);
}

export async function deleteAssistantThread(householdId: string, threadId: string): Promise<void> {
  const supabase = getSupabase();
  const deletedAt = new Date().toISOString();
  const { error: insertError } = await supabase.from(THREADS_TABLE).upsert(
    {
      household_id: householdId,
      thread_id: threadId,
      title: '',
      model: '',
      messages: [],
      created_at: deletedAt,
      updated_at: deletedAt,
      deleted_at: deletedAt,
    },
    { onConflict: 'household_id,thread_id', ignoreDuplicates: true },
  );
  if (insertError) throw new AssistantThreadSyncError(insertError);

  const { error } = await supabase
    .from(THREADS_TABLE)
    .update({
      deleted_at: deletedAt,
      title: '',
      model: '',
      messages: [],
    })
    .eq('household_id', householdId)
    .eq('thread_id', threadId);
  if (error) throw new AssistantThreadSyncError(error);
}
