export type AssistantRecipeIntent =
  | 'new_recipe'
  | 'recipe_search'
  | 'saved_recipe'
  | 'recommendation'
  | 'other';

const EXPLICIT_SAVED_RECIPE_REFERENCE_PATTERN =
  /\b(?:show|open|view|display|zeige|öffne|oeffne|zeige mir)\b[\s\S]{0,40}\b(?:this|that|the|selected|saved|dieses?|dieser|diesen|das|der|die|ausgewählte[nrs]?|gespeicherte[nrs]?)\s+(?:recipe|rezept|dish|gericht|meal)\b/iu;
const EXPLICIT_RECIPE_SEARCH_PATTERN =
  /\b(?:show|find|search for|look for|browse|zeige(?: mir)?|zeig(?: mir)?|such(?:e)?|finde)\b[\s\S]{0,40}\b(?:a|an|the|ein|eine|einen)?\s*(?:recipe|rezept|gericht|dish)\s+(?:with|using|mit|aus)\b/iu;
const EXPLICIT_RECIPE_CREATION_PATTERN =
  /^\s*(?:please\s+|bitte\s+)?(?:make|cook|koche|prepare|create|generate|suggest|recommend|erstelle|schlage|empfiehl|empfehle|nenn(?:e)?)\b/iu;
export const EXPLICIT_RECIPE_FOR_MEAL_PATTERN =
  /\b(?:scrambled\s+eggs?|r(?:ü|ue)hrei|frittata|omelet(?:te?)?)\s+(?:for|zum|für|fuer)\s+(?:breakfast|lunch|dinner|frühstück|fruehstueck|mittagessen|abendessen|\d+|one|two|three|four|fünf|fuenf|ein(?:e|en)?|zwei|drei|vier)\b/iu;
export const EXPLICIT_PERSONAL_RECIPE_REQUEST_PATTERN =
  /\b(?:(?:ich\s+)?(?:hätte|haette|möchte|moechte)\s+(?:gerne?\s+)?|i(?:['’]d| would)\s+like\s+|i want\s+)(?:(?:eine?|an?)\s+)?(?:(?:eier|brokkoli|spinat|gemüse|gemues|kartoffel|reis|nudel)[\p{L}-]*pfanne|[\p{L}-]*(?:suppe|auflauf|salat)|omelett|omelet(?:te)?|frittata|curry|pasta|risotto|eintopf|gericht|r(?:ü|ue)hrei|scrambled\s+eggs?)\b/iu;

export function asksToCreateAnotherRecipe(value: string): boolean {
  const namesRecipe = /\b(?:recipe(?:s)?|dish|meal|rezept(?:s|es)?|gericht)\b/iu.test(value);
  const createsRecipe =
    /\b(?:create|generate|suggest|erstelle|empfiehl|schlage|möchte|moechte|hätte|haette|would like|want)\b[\s\S]{0,80}\b(?:recipe|dish|meal|rezept(?:s|es)?|gericht|new|another|different|variation|variant|version|neu\w*|weitere|andere|variante)\b/iu
      .test(value);
  const makesNewRecipe =
    /\b(?:make|cook|prepare|mache|koche)\b[\s\S]{0,80}\b(?:new|another|different|variation|variant|version|neu\w*|weitere|andere|variante)\b[\s\S]{0,40}\b(?:recipe|dish|meal|rezept|gericht)\b/iu
      .test(value) ||
    /\b(?:make|cook|prepare|mache|koche)\s+(?:me\s+)?(?:a|an|the|ein|eine)\s+(?:recipe|dish|meal|rezept|gericht)\b/iu
      .test(value);
  return namesRecipe && (createsRecipe || makesNewRecipe);
}

export function classifyAssistantRecipeIntent(
  message: string,
  isRecipeRequest: boolean,
  isSavedRecipeCheck: boolean,
  hasShoppingChoice = false,
): AssistantRecipeIntent {
  if (asksToCreateAnotherRecipe(message)) return 'new_recipe';
  if (EXPLICIT_SAVED_RECIPE_REFERENCE_PATTERN.test(message)) return 'saved_recipe';
  if (isSavedRecipeCheck) return 'saved_recipe';
  if (EXPLICIT_RECIPE_SEARCH_PATTERN.test(message)) return 'recipe_search';
  if (
    hasShoppingChoice &&
    /^\s*(?:(?:und|and)\s+)?(?:(?:noch\s+)?(?:(?:eine?|weitere|andere)\s+)?(?:alternative?|variante|vorschlag|idee|gericht)|(?:mit|ohne|with|without|no|not with)\s+\p{L}+)/iu
      .test(message)
  ) return 'new_recipe';
  if (
    isRecipeRequest && (
      EXPLICIT_RECIPE_CREATION_PATTERN.test(message) ||
      EXPLICIT_RECIPE_FOR_MEAL_PATTERN.test(message) ||
      EXPLICIT_PERSONAL_RECIPE_REQUEST_PATTERN.test(message)
    )
  ) return 'new_recipe';
  return isRecipeRequest ? 'recommendation' : 'other';
}
