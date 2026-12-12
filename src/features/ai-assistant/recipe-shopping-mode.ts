import { Alert } from 'react-native';

export type RecipeShoppingMode = 'inventory_only' | 'shopping_allowed';

const RECIPE_REQUEST_PATTERNS = [
  /(?:^|[^\p{L}])\p{L}*rezept(?:e|en|ideen?|vorschlag(?:e)?|vorschläge?)?(?=$|[^\p{L}])/iu,
  /\b(?:recipe(?:s)?|koch(?:e|en|idee|vorschlag)?|cook(?:ing)?|meal idea|dish with|what can i (?:cook|make)|what should we eat|was kann ich (?:heute )?(?:kochen|essen)|was (?:koche ich aus|mache ich mit)|was essen wir|gericht mit)\b/iu,
  /\b(?:abendessen|mittagessen)[\s-]+idee\b/iu,
  /\b(?:eine?\s+)?(?:(?:einfache?|schnelle?|leckere?|gute?|neue?)\s+)?(?:idee|vorschlag)\s+(?:fürs|für\s+(?:das|den)|zum)\s+(?:(?:heute|morgige|heutige)\s+)?(?:abendessen|mittagessen|essen)\b/iu,
  /\bwas\s+gibt\s+es(?:\s+heute)?\s+zu\s+essen\b/iu,
  /\bwas\s+(?:kann|kannst|könnte|könntest)\s+(?:ich|du|wir)\s+(?:heute\s+)?(?:aus|mit)\b/iu,
  /\b(?:schlage|empfiehl|empfehle|nenn(?:e)?)\b[^.!?\n]*\b(?:(?:eier|brokkoli|spinat|gemüse|gemues|kartoffel|reis|nudel)[\p{L}-]*pfanne|[\p{L}-]*(?:suppe|auflauf|salat)|omelett|frittata|curry|pasta|risotto|eintopf|gericht)\b/iu,
  /\b(?:zubereite|zubereitest|zubereitet|zubereiten)\b/iu,
] as const;

const RECIPE_FOLLOWUP_PATTERN =
  /^\s*(?:und\s+)?(?:(?:noch\s+(?:(?:eine?|ein)\s+)?(?:idee|vorschlag|variante|alternative|gericht)|(?:eine|weitere|andere)\s+(?:idee|vorschlag|variante|alternative)|alternativ(?:e)?(?:\s+dazu)?|(?:mit|ohne)\s+[\p{L}-]+|(?:with|without|no|not\s+with)\s+(?:(?:the|a|an|any)\s+)?[\p{L}-]+))\b/iu;

const SHOPPING_LIST_REQUEST_PATTERN =
  /\b(?:einkaufsliste|einkaufszettel|shopping list|grocery list|auf die liste setzen|zur liste hinzufügen|zur liste hinzufuegen)\b/iu;
const SHOPPING_LIST_ACTION_PATTERN =
  /\b(?:setz(?:e)?|füge|fuege|packe|lege|trage|schreib(?:e)?|add|put|place)\b[\s\S]{0,140}\b(?:auf|zur|in|to|on)\s+(?:(?:die|den|der|das|the)\s+)?(?:einkaufsliste|einkaufszettel|shopping\s+list|grocery\s+list)\b/iu;

function isShoppingListAction(value: string): boolean {
  return SHOPPING_LIST_ACTION_PATTERN.test(value);
}

/** Detects common requests that can lead to a new recipe draft. */
export function isRecipeRequestText(value: string): boolean {
  return (
    !isShoppingListAction(value) && RECIPE_REQUEST_PATTERNS.some((pattern) => pattern.test(value))
  );
}

/** Detects short follow-ups that refer to the current recipe conversation. */
export function isRecipeFollowupText(value: string): boolean {
  return (
    RECIPE_FOLLOWUP_PATTERN.test(value) &&
    !SHOPPING_LIST_REQUEST_PATTERN.test(value) &&
    !isShoppingListAction(value)
  );
}

/** Local choice only: no model request, credits, or shopping-list mutation. */
export function requestRecipeShoppingMode(
  t: (key: string) => string,
  onSelect: (mode: RecipeShoppingMode) => void,
) {
  Alert.alert(t('aiAssistant.recipeChoice.title'), t('aiAssistant.recipeChoice.message'), [
    { text: t('common.actions.cancel'), style: 'cancel' },
    {
      text: t('aiAssistant.recipeChoice.inventoryOnly'),
      onPress: () => onSelect('inventory_only'),
    },
    {
      text: t('aiAssistant.recipeChoice.shoppingAllowed'),
      onPress: () => onSelect('shopping_allowed'),
    },
  ]);
}
