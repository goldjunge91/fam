import { DEFAULT_LANGUAGE, i18n, resolveLanguage } from '@/i18n';
import { getSupabase } from '@/lib/backend/supabase/remote-client';
import { formatAmount } from '@/lib/format/package-size';
import { debugWarn } from '@/lib/observability/debug-log';
import type { AiProvider } from '../model-catalog';
import type { RecipeShoppingMode } from '../recipe-shopping-mode';
import type {
  AiCreditStatus,
  AssistantAttachment,
  AssistantHistoryMessage,
  AssistantPageContext,
  AssistantProposal,
  AssistantProposalFoodRuleCoverage,
  AssistantRecipeReference,
  AssistantReply,
  AssistantToolName,
} from '../types';
import { limitAssistantHistory } from './assistant-history';
import { getDevAiModelSelection } from './dev-ai-model-selection';

type SendAssistantMessageInput = {
  householdId: string;
  message: string;
  history: readonly AssistantHistoryMessage[];
  includeHouseholdContext: boolean;
  focusedInventoryLotIds?: readonly string[];
  recipeShoppingMode?: RecipeShoppingMode;
  inventoryFocus?: 'soon_to_use';
  pageContext?: AssistantPageContext;
  attachments?: readonly AssistantAttachment[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function gatewayError(message: string, retryable = false): Error {
  return Object.assign(new Error(message), { retryable });
}

function isAiCreditStatus(value: unknown): value is AiCreditStatus {
  return (
    isRecord(value) &&
    Number.isInteger(value.creditsUsed) &&
    Number.isInteger(value.creditsRemaining) &&
    Number.isInteger(value.creditLimit) &&
    typeof value.warningReached === 'boolean' &&
    typeof value.blocked === 'boolean'
  );
}

function isAssistantRecipeReference(value: unknown): value is AssistantRecipeReference {
  return (
    isRecord(value) &&
    typeof value.recipeId === 'string' &&
    value.recipeId.length > 0 &&
    value.recipeId.length <= 128 &&
    typeof value.title === 'string' &&
    value.title.length > 0 &&
    value.title.length <= 200 &&
    (value.source === 'household' || value.source === 'catalog') &&
    (value.source !== 'catalog' || (typeof value.slug === 'string' && value.slug.length > 0)) &&
    (value.slug === undefined || (typeof value.slug === 'string' && value.slug.length <= 160)) &&
    (value.coverImagePath === undefined ||
      value.coverImagePath === null ||
      (typeof value.coverImagePath === 'string' && value.coverImagePath.length <= 500)) &&
    (value.inventoryComplete === undefined || typeof value.inventoryComplete === 'boolean') &&
    (value.inventory === undefined ||
      (Array.isArray(value.inventory) &&
        value.inventory.length <= 60 &&
        value.inventory.every(
          (item) =>
            isRecord(item) &&
            typeof item.id === 'string' &&
            item.id.length > 0 &&
            item.id.length <= 180 &&
            typeof item.name === 'string' &&
            item.name.length > 0 &&
            item.name.length <= 300 &&
            (item.recipeQuantity === null ||
              (typeof item.recipeQuantity === 'number' &&
                Number.isFinite(item.recipeQuantity) &&
                item.recipeQuantity > 0)) &&
            (item.recipeUnit === null ||
              (typeof item.recipeUnit === 'string' && item.recipeUnit.length <= 20)) &&
            ['sufficient', 'insufficient', 'unknown', 'unlinked'].includes(String(item.status)) &&
            (item.availableQuantity === null ||
              (typeof item.availableQuantity === 'number' &&
                Number.isFinite(item.availableQuantity) &&
                item.availableQuantity >= 0)) &&
            (item.missingQuantity === null ||
              (typeof item.missingQuantity === 'number' &&
                Number.isFinite(item.missingQuantity) &&
                item.missingQuantity >= 0)) &&
            (item.unit === null || (typeof item.unit === 'string' && item.unit.length <= 20)),
        )))
  );
}

function isProposalFoodRuleCoverage(value: unknown): value is AssistantProposalFoodRuleCoverage {
  return (
    isRecord(value) &&
    value.status === 'clear' &&
    (typeof value.rulesUpdatedAt === 'string' || value.rulesUpdatedAt === null) &&
    Array.isArray(value.recipeVersions) &&
    value.recipeVersions.length > 0 &&
    value.recipeVersions.length <= 7 &&
    value.recipeVersions.every(
      (version) =>
        isRecord(version) &&
        typeof version.recipeId === 'string' &&
        version.recipeId.length > 0 &&
        typeof version.recipeUpdatedAt === 'string' &&
        version.recipeUpdatedAt.length > 0 &&
        typeof version.coverageVersion === 'string' &&
        version.coverageVersion.length > 0,
    )
  );
}

function isAssistantProposal(value: unknown): value is AssistantProposal {
  if (!isRecord(value)) return false;
  if (value.kind === 'meal_plan_proposal.v1') {
    const recipeIds = Array.isArray(value.meals)
      ? new Set(value.meals.filter(isRecord).map((meal) => meal.recipeId))
      : new Set<unknown>();
    const coverage = value.foodRuleCoverage;
    return (
      (typeof value.foodRulesUpdatedAt === 'string' || value.foodRulesUpdatedAt === null) &&
      isProposalFoodRuleCoverage(coverage) &&
      coverage.rulesUpdatedAt === value.foodRulesUpdatedAt &&
      new Set(coverage.recipeVersions.map((version) => version.recipeId)).size ===
        coverage.recipeVersions.length &&
      recipeIds.size === coverage.recipeVersions.length &&
      coverage.recipeVersions.every((version) => recipeIds.has(version.recipeId)) &&
      typeof value.safetyNote === 'string' &&
      Array.isArray(value.meals) &&
      value.meals.length > 0 &&
      value.meals.length <= 7 &&
      value.meals.every(
        (meal) =>
          isRecord(meal) &&
          validIsoDate(meal.date) &&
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
  const coverage = value.foodRuleCoverage;
  return (
    value.kind === 'ingredient_swap_proposal.v1' &&
    (typeof value.foodRulesUpdatedAt === 'string' || value.foodRulesUpdatedAt === null) &&
    isProposalFoodRuleCoverage(coverage) &&
    coverage.rulesUpdatedAt === value.foodRulesUpdatedAt &&
    coverage.recipeVersions.length === 1 &&
    coverage.recipeVersions[0]?.recipeId === value.recipeId &&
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

type RecipeInventoryCheck =
  | {
      status: 'sufficient' | 'insufficient';
      availableQuantity: number;
      missingQuantity: number;
      unit: string;
    }
  | {
      status: 'unknown' | 'unlinked';
      availableQuantity: null;
      missingQuantity: null;
      unit: null;
    };

function isRecipeInventoryCheck(value: unknown): value is RecipeInventoryCheck {
  if (!isRecord(value)) return false;
  if (value.status === 'unknown' || value.status === 'unlinked') {
    return (
      value.availableQuantity === null && value.missingQuantity === null && value.unit === null
    );
  }
  return (
    (value.status === 'sufficient' || value.status === 'insufficient') &&
    typeof value.availableQuantity === 'number' &&
    Number.isFinite(value.availableQuantity) &&
    value.availableQuantity >= 0 &&
    typeof value.missingQuantity === 'number' &&
    Number.isFinite(value.missingQuantity) &&
    (value.status === 'sufficient' ? value.missingQuantity === 0 : value.missingQuantity > 0) &&
    typeof value.unit === 'string' &&
    value.unit.trim().length > 0
  );
}

type AssistantRecipeDraft = {
  kind: 'recipe_proposal.v1';
  title: string;
  servings: number | null;
  ingredients: Array<{
    name: string;
    quantity: number | null;
    unit: string | null;
    confidence: 'high' | 'medium' | 'low';
    inventoryCheck?: RecipeInventoryCheck;
  }>;
  steps: string[];
  notes: string | null;
  warnings: string[];
};

/** Recognizes recipe drafts returned by the gateway before app UI support exists. */
function isAssistantRecipeDraft(value: unknown): value is AssistantRecipeDraft {
  return (
    isRecord(value) &&
    value.kind === 'recipe_proposal.v1' &&
    typeof value.title === 'string' &&
    value.title.trim().length > 0 &&
    value.title.length <= 160 &&
    (value.servings === null ||
      (typeof value.servings === 'number' &&
        Number.isInteger(value.servings) &&
        value.servings > 0)) &&
    Array.isArray(value.ingredients) &&
    value.ingredients.length > 0 &&
    value.ingredients.length <= 60 &&
    value.ingredients.every(
      (ingredient) =>
        isRecord(ingredient) &&
        typeof ingredient.name === 'string' &&
        ingredient.name.trim().length > 0 &&
        ingredient.name.length <= 300 &&
        (ingredient.quantity === null ||
          (typeof ingredient.quantity === 'number' &&
            Number.isFinite(ingredient.quantity) &&
            ingredient.quantity > 0)) &&
        (ingredient.unit === null ||
          (typeof ingredient.unit === 'string' && ingredient.unit.length <= 20)) &&
        ['high', 'medium', 'low'].includes(String(ingredient.confidence)) &&
        (ingredient.inventoryCheck === undefined ||
          isRecipeInventoryCheck(ingredient.inventoryCheck)),
    ) &&
    Array.isArray(value.steps) &&
    value.steps.length > 0 &&
    value.steps.length <= 40 &&
    value.steps.every(
      (step) => typeof step === 'string' && step.trim().length > 0 && step.length <= 2_000,
    ) &&
    (value.notes === null || (typeof value.notes === 'string' && value.notes.length <= 2_000)) &&
    Array.isArray(value.warnings) &&
    value.warnings.length <= 20 &&
    value.warnings.every((warning) => typeof warning === 'string' && warning.trim().length > 0)
  );
}

/** Preserves a gateway recipe draft as readable chat text without losing the reply. */
function formatAssistantRecipeDraft(draft: AssistantRecipeDraft): string {
  const amount = (quantity: number, unit: string) =>
    formatAmount(quantity, unit, i18n.t, i18n.language);
  const ingredientLines = draft.ingredients.map(({ name, quantity, unit, inventoryCheck }) => {
    const label = [quantity === null ? '' : amount(quantity, unit ?? ''), name.trim()]
      .filter(Boolean)
      .join(' ');
    const stock =
      inventoryCheck?.status === 'sufficient'
        ? i18n.t('aiAssistant.recipeDraft.stockSufficient', {
            amount: amount(inventoryCheck.availableQuantity, inventoryCheck.unit),
          })
        : inventoryCheck?.status === 'insufficient'
          ? i18n.t('aiAssistant.recipeDraft.stockInsufficient', {
              available: amount(inventoryCheck.availableQuantity, inventoryCheck.unit),
              missing: amount(inventoryCheck.missingQuantity, inventoryCheck.unit),
            })
          : inventoryCheck?.status === 'unlinked' && quantity !== null && unit
            ? i18n.t('aiAssistant.recipeDraft.purchaseNeeded', { amount: amount(quantity, unit) })
            : i18n.t('aiAssistant.recipeDraft.stockUnknown');
    const details = [
      quantity === null ? i18n.t('aiAssistant.recipeDraft.quantityUnknown') : null,
      stock,
    ]
      .filter(Boolean)
      .join('; ');
    return `• ${label} (${details})`;
  });
  const sections = [
    `${i18n.t('aiAssistant.recipeDraft.title')}: ${draft.title}`,
    i18n.t('aiAssistant.recipeDraft.notSaved'),
    draft.servings === null
      ? null
      : i18n.t('aiAssistant.recipeDraft.servings', { count: draft.servings }),
    i18n.t('aiAssistant.recipeDraft.ingredients'),
    ...ingredientLines,
    '',
    i18n.t('aiAssistant.recipeDraft.steps'),
    ...draft.steps.map((step, index) => `${index + 1}. ${step}`),
    draft.notes?.trim()
      ? `${i18n.t('aiAssistant.recipeDraft.notes')}: ${draft.notes.trim()}`
      : null,
    draft.warnings.length > 0
      ? `${i18n.t('aiAssistant.recipeDraft.warnings')}: ${draft.warnings.join(' ')}`
      : null,
  ];
  return sections.filter((section): section is string => section !== null).join('\n');
}

const ASSISTANT_TOOL_NAMES: AssistantToolName[] = [
  'search_recipes',
  'get_inventory',
  'get_shopping_list',
  'propose_meal_plan',
  'suggest_ingredient_swap',
  'propose_shopping_list_item',
  'propose_shopping_list_items',
  'propose_recipe',
];

async function getGatewayErrorCode(error: unknown, data: unknown): Promise<string | null> {
  if (isRecord(data) && typeof data.error === 'string') return data.error;
  if (!isRecord(error) || !isRecord(error.context) || typeof error.context.json !== 'function') {
    return null;
  }
  try {
    const response =
      typeof error.context.clone === 'function' ? error.context.clone() : error.context;
    const body: unknown = await response.json();
    return isRecord(body) && typeof body.error === 'string' ? body.error : null;
  } catch {
    return null;
  }
}

/** Returns the HTTP status when an invocation error contains a response. */
function getGatewayErrorStatus(error: unknown): number | null {
  if (!isRecord(error) || !isRecord(error.context)) return null;
  return typeof error.context.status === 'number' ? error.context.status : null;
}

function logProviderGatewayFailure(code: string, error: unknown): void {
  debugWarn('[Assistant] ai-gateway provider request failed', {
    code,
    status: getGatewayErrorStatus(error),
    errorType: error instanceof Error ? error.name : typeof error,
  });
}

function parseAssistantReply(value: unknown): AssistantReply {
  if (
    !isRecord(value) ||
    value.skill !== 'fam-assistant' ||
    typeof value.requestId !== 'string' ||
    typeof value.model !== 'string' ||
    !isRecord(value.result) ||
    value.result.kind !== 'assistant_reply.v1' ||
    typeof value.result.text !== 'string' ||
    !Array.isArray(value.result.suggestions) ||
    !value.result.suggestions.every((suggestion) => typeof suggestion === 'string') ||
    (value.result.recipeReferences !== undefined &&
      (!Array.isArray(value.result.recipeReferences) ||
        value.result.recipeReferences.length > 8 ||
        !value.result.recipeReferences.every(isAssistantRecipeReference))) ||
    !Array.isArray(value.result.proposals) ||
    !value.result.proposals.every(
      (proposal) => isAssistantProposal(proposal) || isAssistantRecipeDraft(proposal),
    ) ||
    !Array.isArray(value.result.toolTrace) ||
    !value.result.toolTrace.every((tool) =>
      ASSISTANT_TOOL_NAMES.includes(tool as AssistantToolName),
    )
  ) {
    throw new Error('Die Antwort des Assistant hatte ein ungültiges Format.');
  }

  const usage = isRecord(value.usage) ? value.usage : undefined;
  const totalTokens =
    typeof usage?.total_tokens === 'number' && Number.isFinite(usage.total_tokens)
      ? usage.total_tokens
      : undefined;
  const cost =
    typeof usage?.cost === 'number' && Number.isFinite(usage.cost) ? usage.cost : undefined;
  const recipeDrafts = value.result.proposals.filter(isAssistantRecipeDraft);
  const status = value.result.recipeReferenceStatus;
  const savedRecipeStatus = status === 'linked' || status === 'food_rules_checked';
  const language =
    value.result.language === 'de' || value.result.language === 'en'
      ? value.result.language
      : savedRecipeStatus
        ? (resolveLanguage(i18n.language) ?? DEFAULT_LANGUAGE)
        : undefined;
  // The checked draft owns amount and availability claims; model prose may contradict it.
  const replyText =
    recipeDrafts.length > 0
      ? recipeDrafts.map(formatAssistantRecipeDraft).join('\n\n')
      : savedRecipeStatus
        ? i18n.t(`aiAssistant.recipeInventory.${status}`, { lng: language })
        : value.result.text;
  return {
    requestId: value.requestId,
    skill: 'fam-assistant',
    model: value.model,
    result: {
      kind: 'assistant_reply.v1',
      text: replyText,
      ...(language ? { language } : {}),
      suggestions: value.result.suggestions,
      recipeReferences: Array.isArray(value.result.recipeReferences)
        ? value.result.recipeReferences
        : [],
      proposals: value.result.proposals.filter(isAssistantProposal),
      toolTrace: value.result.toolTrace as AssistantToolName[],
    },
    ...(totalTokens === undefined && cost === undefined
      ? {}
      : { usage: { total_tokens: totalTokens, cost } }),
  };
}

export async function sendAssistantMessage(
  input: SendAssistantMessageInput,
): Promise<AssistantReply> {
  const modelSelection = getDevAiModelSelection();
  const supabase = getSupabase();
  const gatewayBody = {
    skill: 'fam-assistant',
    householdId: input.householdId,
    ...(modelSelection ?? {}),
    message: input.message,
    history: limitAssistantHistory(input.history),
    includeHouseholdContext: input.includeHouseholdContext,
    ...(input.recipeShoppingMode ? { recipeShoppingMode: input.recipeShoppingMode } : {}),
    ...(input.focusedInventoryLotIds !== undefined
      ? { focusedInventoryLotIds: input.focusedInventoryLotIds }
      : {}),
    ...(input.pageContext ? { pageContext: input.pageContext } : {}),
    ...(input.attachments && input.attachments.length > 0
      ? { attachments: input.attachments }
      : {}),
  };
  const { data, error } = await supabase.functions.invoke('ai-gateway', {
    body: {
      ...gatewayBody,
      ...(input.inventoryFocus ? { inventoryFocus: input.inventoryFocus } : {}),
    },
  });

  if (error) {
    const code = await getGatewayErrorCode(error, data);
    if (code === 'inventory_recipe_unavailable') {
      throw gatewayError(i18n.t('aiAssistant.errors.inventoryRecipeUnavailable'));
    }
    if (code === 'recipe_shopping_choice_required') {
      throw Object.assign(
        gatewayError(i18n.t('aiAssistant.errors.recipeShoppingChoiceRequired'), true),
        {
          requiresRecipeShoppingChoice: true,
        },
      );
    }
    if (code === 'ai_subscription_required') {
      throw gatewayError('Für den Assistant brauchst du das AI-Abo dieses Haushalts.');
    }
    if (code === 'ai_credit_limit_exceeded') {
      throw gatewayError('Das monatliche AI-Credit-Limit ist erreicht.');
    }
    if (code === 'food_rule_snapshot_incomplete' || code === 'food_rule_snapshot_unavailable') {
      throw gatewayError(
        'Die Lebensmittelregeln aller Mitessenden konnten nicht vollständig geprüft werden. Deshalb erstellt der Assistant gerade keinen Essensvorschlag.',
      );
    }
    if (code === 'food_rule_snapshot_changed') {
      throw gatewayError(
        'Mitessende oder Lebensmittelregeln haben sich während der Anfrage geändert. Bitte sende sie erneut.',
        true,
      );
    }
    if (code === 'model_not_allowed') {
      throw gatewayError('Dieses AI-Modell ist derzeit nicht verfügbar.');
    }
    if (code === 'model_override_unavailable') {
      throw gatewayError(
        'Die Modellauswahl ist für den gehosteten Assistant nicht freigegeben. Deaktiviere den Modell-Override in den Entwicklerwerkzeugen.',
      );
    }
    if (code === 'invalid_assistant_reply') {
      throw gatewayError(
        'Die KI hat gerade eine ungültige Antwort geliefert. Bitte versuche es erneut.',
        true,
      );
    }
    if (code === 'invalid_recipe_proposal') {
      throw gatewayError(i18n.t('aiAssistant.errors.invalidRecipeProposal'), true);
    }
    if (code === 'provider_not_configured') {
      throw gatewayError(
        'Der ausgewählte KI-Anbieter ist serverseitig nicht konfiguriert. Bitte wähle ein anderes Modell.',
        false,
      );
    }
    if (code === 'provider_invalid_json') {
      debugWarn('[Assistant] ai-gateway could not parse provider output', {
        code,
        status: getGatewayErrorStatus(error),
        errorType: error instanceof Error ? error.name : typeof error,
      });
      throw gatewayError('Die KI konnte gerade keine passende Antwort erstellen.', true);
    }
    if (code === 'provider_invalid_response' || code === 'provider_empty_response') {
      debugWarn('[Assistant] ai-gateway returned an unusable provider response', {
        code,
        status: getGatewayErrorStatus(error),
        errorType: error instanceof Error ? error.name : typeof error,
      });
      throw gatewayError('Die KI konnte gerade keine passende Antwort erstellen.', true);
    }
    if (code === 'provider_unavailable') {
      logProviderGatewayFailure(code, error);
      throw gatewayError(
        'Die KI ist gerade nicht erreichbar. Bitte versuche es später erneut.',
        true,
      );
    }
    if (code === 'provider_rate_limited') {
      logProviderGatewayFailure(code, error);
      throw gatewayError(
        'Die KI ist gerade stark ausgelastet. Bitte versuche es später erneut.',
        true,
      );
    }
    if (code === 'provider_request_failed') {
      logProviderGatewayFailure(code, error);
      throw gatewayError(
        'Die Anfrage konnte gerade nicht verarbeitet werden. Bitte versuche es später erneut.',
      );
    }
    debugWarn('[Assistant] ai-gateway request failed', {
      code: code ?? 'missing',
      status: getGatewayErrorStatus(error),
      errorType: error instanceof Error ? error.name : typeof error,
    });
    throw gatewayError(
      'Der Assistant ist gerade nicht erreichbar. Bitte prüfe deine Verbindung und versuche es erneut.',
    );
  }
  return parseAssistantReply(data);
}

export type AiModelTestResult = {
  provider: AiProvider;
  model: string;
  text: string;
  durationMs: number;
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
};

export async function testAiModel(input: {
  householdId: string;
  provider: AiProvider;
  model: string;
  prompt: string;
}): Promise<AiModelTestResult> {
  const { data, error } = await getSupabase().functions.invoke('ai-gateway', {
    body: {
      skill: 'fam-ai-model-test',
      householdId: input.householdId,
      provider: input.provider,
      model: input.model,
      prompt: input.prompt,
    },
  });
  if (error) {
    const code = await getGatewayErrorCode(error, data);
    if (code === 'provider_not_configured') {
      throw gatewayError(
        `Der ${input.provider === 'groq' ? 'Groq' : 'OpenRouter'}-API-Key fehlt in der lokalen Functions-Umgebung.`,
        false,
      );
    }
    if (code === 'model_testing_unavailable') {
      throw new Error('Modelltests sind nur mit der lokalen Supabase-Instanz verfügbar.');
    }
    if (code === 'model_not_allowed') {
      throw new Error(
        `Die Modell-ID ist nicht in der lokalen Allowlist für ${input.provider === 'groq' ? 'Groq' : 'OpenRouter'} freigegeben.`,
      );
    }
    throw new Error(code ?? error.message);
  }
  if (
    !isRecord(data) ||
    data.skill !== 'fam-ai-model-test' ||
    data.provider !== input.provider ||
    data.model !== input.model ||
    typeof data.text !== 'string' ||
    typeof data.durationMs !== 'number'
  ) {
    throw new Error('Die Modelltest-Antwort hatte ein ungültiges Format.');
  }
  const usage = isRecord(data.usage) ? data.usage : undefined;
  return {
    provider: input.provider,
    model: input.model,
    text: data.text,
    durationMs: data.durationMs,
    ...(usage
      ? {
          usage: {
            ...(typeof usage.prompt_tokens === 'number'
              ? { prompt_tokens: usage.prompt_tokens }
              : {}),
            ...(typeof usage.completion_tokens === 'number'
              ? { completion_tokens: usage.completion_tokens }
              : {}),
            ...(typeof usage.total_tokens === 'number' ? { total_tokens: usage.total_tokens } : {}),
          },
        }
      : {}),
  };
}

export async function getAiCreditStatus(householdId: string): Promise<AiCreditStatus> {
  const { data, error } = await getSupabase().functions.invoke('ai-gateway', {
    body: { skill: 'fam-ai-credit-status', householdId },
  });
  if (error) {
    const code = await getGatewayErrorCode(error, data);
    throw new Error(code ?? error.message);
  }
  if (!isRecord(data) || data.skill !== 'fam-ai-credit-status' || !isAiCreditStatus(data.status)) {
    throw new Error('Das AI-Guthaben ist nicht verfügbar.');
  }
  return data.status;
}

export async function validateAssistantMealPlanProposal(input: {
  householdId: string;
  proposal: Extract<AssistantProposal, { kind: 'meal_plan_proposal.v1' }>;
}): Promise<{ valid: true } | { valid: false; reason: string }> {
  const coverage = input.proposal.foodRuleCoverage;
  if (coverage?.status !== 'clear') {
    return { valid: false, reason: 'invalid_proposal_snapshot' };
  }

  const recipeIds = [...new Set(input.proposal.meals.map((meal) => meal.recipeId))];
  const { data, error } = await getSupabase().functions.invoke('ai-gateway', {
    body: {
      skill: 'fam-assistant-proposal-validation',
      householdId: input.householdId,
      foodRulesUpdatedAt: input.proposal.foodRulesUpdatedAt,
      coverageRulesUpdatedAt: coverage.rulesUpdatedAt,
      recipeIds,
      recipeVersions: coverage.recipeVersions,
    },
  });
  if (error) {
    const code = await getGatewayErrorCode(error, data);
    throw new Error(code ?? error.message);
  }
  if (
    !isRecord(data) ||
    data.skill !== 'fam-assistant-proposal-validation' ||
    typeof data.valid !== 'boolean' ||
    (!data.valid && typeof data.reason !== 'string')
  ) {
    throw new Error('Der Vorschlag konnte nicht auf Aktualität geprüft werden.');
  }
  return data.valid ? { valid: true } : { valid: false, reason: data.reason as string };
}

export async function validateAssistantRecipeProposal(input: {
  householdId: string;
  proposal: Extract<AssistantProposal, { kind: 'ingredient_swap_proposal.v1' }>;
}): Promise<{ valid: true } | { valid: false; reason: string }> {
  const coverage = input.proposal.foodRuleCoverage;
  if (
    coverage?.status !== 'clear' ||
    coverage.recipeVersions.length !== 1 ||
    coverage.recipeVersions[0]?.recipeId !== input.proposal.recipeId
  ) {
    return { valid: false, reason: 'invalid_proposal_snapshot' };
  }

  const { data, error } = await getSupabase().functions.invoke('ai-gateway', {
    body: {
      skill: 'fam-assistant-proposal-validation',
      householdId: input.householdId,
      foodRulesUpdatedAt: input.proposal.foodRulesUpdatedAt,
      coverageRulesUpdatedAt: coverage.rulesUpdatedAt,
      recipeIds: [input.proposal.recipeId],
      recipeVersions: coverage.recipeVersions,
    },
  });
  if (error) {
    const code = await getGatewayErrorCode(error, data);
    throw new Error(code ?? error.message);
  }
  if (
    !isRecord(data) ||
    data.skill !== 'fam-assistant-proposal-validation' ||
    typeof data.valid !== 'boolean' ||
    (!data.valid && typeof data.reason !== 'string')
  ) {
    throw new Error('Der Vorschlag konnte nicht auf Aktualität geprüft werden.');
  }
  return data.valid ? { valid: true } : { valid: false, reason: data.reason as string };
}
