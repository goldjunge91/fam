export type RecipeResultFailure = {
  error: string;
  status: number;
  message?: string;
};

export type RecipeResultOutcome =
  | { kind: 'valid' }
  | {
    kind: 'invalid';
    retryable: boolean;
    terminalFailure?: RecipeResultFailure;
  }
  | { kind: 'provider_failure'; failure: RecipeResultFailure };

export type RecipeResultDecision =
  | { action: 'accept' }
  | { action: 'retry' }
  | { action: 'preserve_original' }
  | { action: 'refund'; failure: RecipeResultFailure };

export type DecideRecipeResultInput = {
  outcome: RecipeResultOutcome;
  correctionsUsed: number;
  hasOriginalRecipe: boolean;
  shoppingMode?: 'inventory_only' | 'shopping_allowed';
};

const MAX_CORRECTIONS = 1;

function finalDraftFailure(
  shoppingMode: DecideRecipeResultInput['shoppingMode'],
): RecipeResultFailure {
  if (shoppingMode === 'inventory_only') {
    return { error: 'inventory_recipe_unavailable', status: 422 };
  }
  if (shoppingMode === 'shopping_allowed') {
    return { error: 'invalid_recipe_proposal', status: 502 };
  }
  return { error: 'recipe_shopping_choice_required', status: 422 };
}

/** Chooses whether a recipe attempt succeeds, gets one correction, or ends safely. */
export function decideRecipeResult(
  input: DecideRecipeResultInput,
): RecipeResultDecision {
  if (input.outcome.kind === 'valid') return { action: 'accept' };
  if (input.hasOriginalRecipe) return { action: 'preserve_original' };
  if (input.outcome.kind === 'provider_failure') {
    return { action: 'refund', failure: input.outcome.failure };
  }
  if (
    input.outcome.retryable && Number.isInteger(input.correctionsUsed) &&
    input.correctionsUsed < MAX_CORRECTIONS
  ) return { action: 'retry' };
  return {
    action: 'refund',
    failure: input.outcome.terminalFailure ?? finalDraftFailure(input.shoppingMode),
  };
}

export function recipeDraftAssistantReply(language: 'de' | 'en'): string {
  return JSON.stringify({
    kind: 'assistant_reply.v1',
    language,
    text: language === 'en'
      ? 'Recipe draft created. Not saved yet.'
      : 'Rezeptentwurf erstellt. Noch nicht gespeichert.',
    suggestions: [],
  });
}

export function savedRecipeAssistantReply(language: 'de' | 'en'): string {
  return JSON.stringify({
    kind: 'assistant_reply.v1',
    language,
    text: language === 'en' ? 'Here is the saved recipe.' : 'Hier ist das gespeicherte Rezept.',
    suggestions: [],
  });
}
