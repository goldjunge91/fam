import type { RecipeShoppingMode } from './recipe-shopping-mode';

export type { RecipeShoppingMode } from './recipe-shopping-mode';

export type AssistantPageContext =
  | { kind: 'recipe'; recipeId: string }
  | { kind: 'meal_plan'; weekStartDate: string };

export type AssistantAttachmentMimeType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'application/pdf';

/** A validated attachment sent only with the current Assistant request. */
export type AssistantAttachment = {
  filename: string;
  mimeType: AssistantAttachmentMimeType;
  data: string;
};

/** Local file metadata before the file is read and encoded for the Gateway. */
export type AssistantAttachmentInput = {
  uri: string;
  name: string;
  mimeType: AssistantAttachmentMimeType;
};

export type AssistantAttachmentMetadata = Pick<AssistantAttachment, 'filename' | 'mimeType'>;

export type AssistantRecipeReference = {
  recipeId: string;
  title: string;
  source: 'household' | 'catalog';
  alternative?: true;
  slug?: string;
  coverImagePath?: string | null;
  inventoryComplete?: boolean;
  inventory?: Array<{
    id: string;
    name: string;
    recipeQuantity: number | null;
    recipeUnit: string | null;
    status: 'sufficient' | 'insufficient' | 'unknown' | 'unlinked';
    availableQuantity: number | null;
    missingQuantity: number | null;
    unit: string | null;
    isLowerBound?: true;
    incompatibleUnits?: string[];
    pastBestBeforeDate?: string;
  }>;
};

export type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  attachmentName?: string;
  attachments?: AssistantAttachmentMetadata[];
  pageContext?: AssistantPageContext | null;
  /** Language chosen by the Gateway for the reply, when returned. */
  replyLanguage?: 'de' | 'en';
  recipeShoppingMode?: RecipeShoppingMode;
  recipeContext?: {
    focusedInventoryLotIds?: string[];
    inventoryFocus?: 'soon_to_use';
  } | null;
  suggestions?: string[];
  recipeReferences?: AssistantRecipeReference[];
  recipeAlternative?: AssistantRecipeProposal;
  proposals?: AssistantProposal[];
  /** Indizes erfolgreich übernommener Vorschläge, lokal im verschlüsselten Verlauf gespeichert. */
  appliedProposalIndexes?: number[];
  toolTrace?: AssistantToolName[];
};

export type AssistantToolName =
  | 'search_recipes'
  | 'get_inventory'
  | 'get_shopping_list'
  | 'propose_meal_plan'
  | 'suggest_ingredient_swap'
  | 'propose_shopping_list_item'
  | 'propose_shopping_list_items'
  | 'propose_recipe';

export type AssistantProposalFoodRuleCoverage = {
  status: 'clear';
  rulesUpdatedAt: string | null;
  recipeVersions: Array<{
    recipeId: string;
    recipeUpdatedAt: string;
    coverageVersion: string;
  }>;
};

export type AssistantRecipeInventoryCheck =
  | {
      status: 'sufficient' | 'insufficient';
      availableQuantity: number;
      missingQuantity: number;
      unit: string;
      isLowerBound?: true;
    }
  | {
      status: 'unknown';
      availableQuantity: number | null;
      missingQuantity: null;
      unit: string | null;
      availableLowerBound?: { quantity: number; unit: string };
      isLowerBound?: true;
      incompatibleUnits?: string[];
    }
  | {
      status: 'unlinked';
      availableQuantity: null;
      missingQuantity: null;
      unit: null;
    };

export type AssistantRecipeProposal = {
  kind: 'recipe_proposal.v1';
  /** Set only when a fully verified draft supplements a selected recipe check. */
  alternative?: true;
  title: string;
  servings: number | null;
  ingredients: Array<{
    name: string;
    quantity: number | null;
    unit: string | null;
    confidence: 'high' | 'medium' | 'low';
    inventoryLotId?: string | null;
    inventoryCheck?: AssistantRecipeInventoryCheck;
  }>;
  steps: string[];
  notes: string | null;
  warnings: string[];
};

export type AssistantProposal =
  | AssistantRecipeProposal
  | {
      kind: 'meal_plan_proposal.v1';
      foodRulesUpdatedAt: string | null;
      /** Absent only in saved conversations created before current evidence versions existed. */
      foodRuleCoverage?: AssistantProposalFoodRuleCoverage;
      meals: Array<{
        date: string;
        mealSlot: 'breakfast' | 'lunch' | 'dinner';
        recipeId: string;
        recipeTitle: string;
        recipeUpdatedAt: string;
        portions: number;
        rationale: string;
      }>;
      safetyNote: string;
    }
  | {
      kind: 'ingredient_swap_proposal.v1';
      foodRulesUpdatedAt: string | null;
      /** Absent only in saved conversations created before current evidence versions existed. */
      foodRuleCoverage?: AssistantProposalFoodRuleCoverage;
      recipeId: string;
      recipeTitle: string;
      ingredientItemId?: string;
      ingredientName: string;
      replacement: string;
      rationale: string;
      safetyNote: string;
    }
  | {
      kind: 'shopping_list_proposal.v1';
      summary: string;
      items: Array<{
        name: string;
        quantity: number;
        unit: 'g' | 'kg' | 'ml' | 'l' | 'piece' | 'package' | 'portion';
        foodRuleStatus: 'clear' | 'unknown';
      }>;
    }
  | {
      kind: 'shopping_list_item_proposal.v1';
      name: string;
      quantity: number;
      unit: 'g' | 'kg' | 'ml' | 'l' | 'piece' | 'package' | 'portion';
      foodRuleStatus: 'clear' | 'unknown';
    };

export type AssistantThread = {
  id: string;
  title: string;
  model: string;
  messages: AssistantMessage[];
  createdAt: string;
  updatedAt: string;
};

export type AssistantHistoryMessage = Pick<AssistantMessage, 'role' | 'text'>;

export type AssistantReply = {
  requestId: string;
  skill: 'fam-assistant';
  model: string;
  result: {
    kind: 'assistant_reply.v1';
    text: string;
    language?: 'de' | 'en';
    recipeShoppingMode?: RecipeShoppingMode;
    suggestions: string[];
    recipeReferences: AssistantRecipeReference[];
    recipeAlternative?: AssistantRecipeProposal;
    proposals: AssistantProposal[];
    toolTrace: AssistantToolName[];
  };
  usage?: {
    total_tokens?: number;
    cost?: number;
  };
};

export type AiCreditStatus = {
  creditsUsed: number;
  creditsRemaining: number;
  creditLimit: number;
  warningReached: boolean;
  blocked: boolean;
};

export const DEFAULT_AI_MODEL = 'qwen/qwen3.8-27b';

export function createLocalId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
