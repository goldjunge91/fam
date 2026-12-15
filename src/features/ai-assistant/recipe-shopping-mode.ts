import { Alert } from 'react-native';

export type RecipeShoppingMode = 'inventory_only' | 'shopping_allowed';

const RECIPE_REQUEST_PATTERNS = [
  /(?:^|[^\p{L}])\p{L}*rezept(?:e|en|s|es|ideen?|vorschlag(?:e)?|vorschläge?)?(?=$|[^\p{L}])/iu,
  /\b(?:new|another|different|variation|variant|version|neue|weitere|andere|variante|version)\b[\s\S]{0,80}\b(?:recipe|rezept(?:s|es)?|dish|gericht)\b/iu,
  /^\s*(?:bitte\s+)?erstelle\s+(?:mir\s+)?eine\s+(?:(?:neue|andere)\s+)?variante\s+(?:des|vom)\s+(?:(?:geöffneten|ausgewählten|gespeicherten)\s+)?auflaufs?(?:\s+(?:als|mit|ohne)\b|[.!?]?\s*$)/iu,
  /^\s*(?:please\s+)?(?:create|make|suggest)\s+(?:me\s+)?a\s+(?:(?:new|different)\s+)?(?:variation|variant|version)\s+of\s+(?:this|the|that)\s+(?:(?:open|selected|saved)\s+)?casserole(?:\s+(?:as|with|without)\b|[.!?]?\s*$)/iu,
  /\b(?:recipe(?:s)?|koch(?:e|en|idee|vorschlag)?|cook(?:ing)?|meal idea|dish with|what can i (?:cook|make)|what should we eat|was kann ich (?:heute )?(?:kochen|essen)|was (?:koche ich aus|mache ich mit)|was essen wir|gericht mit)\b/iu,
  /\bwhat\b[\s\S]{0,40}\b(?:dinner|lunch|breakfast|meal|dish|recipe)\b[\s\S]{0,40}\b(?:can|could|should)\s+i\s+(?:quickly\s+)?(?:make|cook|prepare)\b/iu,
  /\b(?:make|cook|create)\s+(?:me\s+)?(?:a|an|the)\s+(?:frittata|omelet(?:te)?|pasta|curry|risotto|soup|salad|stew|casserole|dish)\b/iu,
  /\b(?:frittata|omelet(?:te?)?)\s+(?:for|zum|für|fuer)\s+(?:breakfast|lunch|dinner|frühstück|fruehstueck|mittagessen|abendessen|\d+|one|two|three|four|fünf|fuenf|ein(?:e|en)?|zwei|drei|vier)\b/iu,
  /\b(?:scrambled\s+eggs?|rührei|ruehrei)\b/iu,
  /\b(?:(?:ich\s+)?(?:hätte|haette|möchte|moechte)\s+(?:gerne?\s+)?|i(?:['’]d| would)\s+like\s+|i want\s+)(?:(?:eine?|an?)\s+)?(?:(?:eier|brokkoli|spinat|gemüse|gemues|kartoffel|reis|nudel)[\p{L}-]*pfanne|[\p{L}-]*(?:suppe|auflauf|salat)|omelett|omelet(?:te)?|frittata|curry|pasta|risotto|eintopf|gericht|r(?:ü|ue)hrei|scrambled\s+eggs?)\b/iu,
  /\b(?:abendessen|mittagessen)[\s-]+idee\b/iu,
  /\b(?:eine?\s+)?(?:(?:einfache?|schnelle?|leckere?|gute?|neue?)\s+)?(?:idee|vorschlag)\s+(?:fürs|für\s+(?:das|den)|zum)\s+(?:(?:heute|morgige|heutige)\s+)?(?:abendessen|mittagessen|essen)\b/iu,
  /\bwas\s+gibt\s+es(?:\s+heute)?\s+zu\s+essen\b/iu,
  /\bwas\s+(?:kann|kannst|könnte|könntest)\s+(?:ich|du|wir)\s+(?:heute\s+)?(?:aus|mit)\b/iu,
  /\b(?:schlage|empfiehl|empfehle|nenn(?:e)?)\b[^.!?\n]*\b(?:(?:eier|brokkoli|spinat|gemüse|gemues|kartoffel|reis|nudel)[\p{L}-]*pfanne|[\p{L}-]*(?:suppe|auflauf|salat|gericht)|omelett|frittata|curry|pasta|risotto|eintopf)\b/iu,
  /\b(?:zubereite|zubereitest|zubereitet|zubereiten)\b/iu,
] as const;

const RECIPE_FOLLOWUP_PATTERNS = [
  /^\s*(?:und\s+)?noch\s+(?:(?:eine?|ein)\s+)?(?:idee|vorschlag|variante|alternative|gericht)\b/iu,
  /^\s*(?:und\s+)?(?:eine|weitere|andere)\s+(?:idee|vorschlag|variante|alternative)\b/iu,
  /^\s*(?:und\s+)?alternativ(?:e)?(?:\s+dazu)?\b/iu,
  /^\s*(?:und\s+)?(?:mit|ohne)\s+[\p{L}-]+\b/iu,
  /^\s*(?:and\s+)?(?:with|without|no|not with)\s+[\p{L}-]+\b/iu,
  /^\s*(?:und\s+)?welche(?:n|r)?\s+(?:mengen?|zutaten?)\s+(?:fehlen|brauche ich)\b/iu,
  /^\s*(?:und\s+)?wie viel(?:e)?\s+(?:fehlt|fehlen)\b/iu,
  /^\s*(?:and\s+)?(?:what|which)\s+(?:amounts|quantities|ingredients)(?:\s+are)?(?:\s+still)?\s+missing\b/iu,
  /^\s*(?:and\s+)?how much(?:\s+is)?\s+missing\b/iu,
  /^\s*(?:and\s+)?what is still missing\b/iu,
] as const;

const SAVED_RECIPE_REFERENCE_PATTERN =
  /\b(?:(?:(?:this|that|the|a|an|selected|saved|dieses?|dieser|diesen|diesem|das|der|die|ein|eine|einen|ausgewählte[nrs]?|gespeicherte[nrs]?)\s+)?(?:recipe|rezept|dish|gericht|meal|casserole|frittata|omelet(?:te)?|omelette)|[\p{L}-]*(?:auflauf|pfanne|suppe|salat|eintopf|omelett|frittata))\b/iu;
const RECIPE_STOCK_INTENT_PATTERN =
  /\b(?:do i have (?:everything|all ingredients|enough (?:for|ingredients? for))|have i got (?:everything|all ingredients|enough (?:for|ingredients? for))|is there enough (?:for|ingredients? for)|are there enough (?:for|ingredients? for)|can i make (?:this|that|the) (?:recipe|dish|meal|casserole|frittata|omelet(?:te)?|omelette)|everything for|all ingredients for|enough ingredients for|what (?:ingredients? )?(?:are )?(?:still )?missing for|what is (?:still )?missing (?:for|from (?:our |the )?stock)|what's (?:still )?missing (?:for|from (?:our |the )?stock)|which (?:amounts?|quantities?|ingredients?) (?:are )?(?:still )?missing for|how much (?:is )?(?:still )?missing for|check\s+(?:this|that|the|saved)\s+(?:recipe|dish|meal)[\s\S]{0,60}\b(?:stock|inventory|pantry)|prüf\p{L}*[\s\S]{0,60}\b(?:zutaten|fehlen|vorrat|bestand|fehlmengen?)|was fehlt(?: noch)?\s+(?:für|fuer)\s+(?:dieses?|das)\s+(?:rezept|gericht)|welche zutaten fehlen\s+(?:für|fuer)\s+(?:dieses?|das)\s+(?:rezept|gericht)|reicht\s+(?:der\s+)?vorrat\s+(?:für|fuer)|habe ich\s+alles|habe ich\s+genug\s+(?:für|fuer|zutaten?\s+(?:für|fuer))|habe ich\s+alle zutaten|alles für|alles fuer|alle zutaten für|alle zutaten fuer)\b/iu;
const SAVED_RECIPE_QUANTITY_QUESTION_PATTERN =
  /^\s*(?:(?:und|and)\s+)?(?:(?:which|what)\s+(?:amounts?|quantit(?:y|ies))\s+(?:(?:are|is)\s+)?(?:still\s+)?missing(?:\s+still)?|what(?:'s|\s+is)(?:\s+still)?\s+missing|(?:what|which)\s+ingredients\s+are(?:\s+still)?\s+missing|how\s+much\s+(?:is\s+)?(?:still\s+)?missing(?:\s+still)?|welche(?:n|r)?\s+mengen?\s+(?:(?:noch)\s+)?(?:fehlen|fehlt)(?:\s+noch)?|was\s+fehlt(?:\s+noch)?(?:\s+an\s+mengen?)?|wie\s+viel(?:e)?\s+(?:fehlt|fehlen)(?:\s+noch)?)\s*[?.!]*$/iu;
const NAMED_RECIPE_STOCK_CHECK_PATTERN =
  /\b(?:do i have (?:everything|all ingredients)\s+for|habe ich (?:alles|alle zutaten)\s+(?:für|fuer))\s+(?:(?:the|a|an|this|that|my|our|die|der|das|diese|dieses?|diesen|mein(?:e|en)?|unser(?:e|en)?)\s+)?[\p{L}][\p{L}\d'’\p{Pd}]*(?:\s+(?:[\p{L}][\p{L}\d'’\p{Pd}]*|&)){0,6}(?:\s+(?:in\s+(?:the\s+)?(?:stock|inventory|pantry)|im\s+(?:vorrat|bestand))\b)?[?.!]*$/iu;

const SHOPPING_LIST_REQUEST_PATTERN =
  /\b(?:einkaufsliste|einkaufszettel|shopping list|grocery list|auf die liste setzen|zur liste hinzufügen|zur liste hinzufuegen)\b/iu;
const INVENTORY_STATUS_QUESTION_PATTERN =
  /(?:\b(?:do we|do i|have we|have i|is there|are there|how (?:much|many)|haben wir|habe ich|gibt es)\b[\s\S]{0,100}\b(?:stock|inventory|pantry|vorrat|bestand)\b|\bwhat(?:'s| is)\s+(?:available\s+)?in\s+(?:the\s+)?(?:stock|inventory|pantry|vorrat|bestand)\b)/iu;
const BARE_INVENTORY_QUESTION_PATTERN =
  /\b(?:do we|do i|have we|have i)\s+(?:currently\s+)?have\s+(?:(?:a|an|the)\s+)?[\p{L}][\p{L}\s-]{1,60}\?\s*$|\b(?:haben wir|habe ich)\s+(?:noch\s+)?[\p{L}][\p{L}\s-]{1,60}\?\s*$/iu;
const NON_INVENTORY_BARE_QUESTION_PATTERN =
  /\b(?:schon|bereits|gegessen|gekocht|gekauft|gespeichert|eingetragen|notiert|already|eaten|cooked|bought|saved|added|recipe|rezept|einkaufsliste|shopping list)\b/iu;
const SHOPPING_LIST_ACTION_PATTERN =
  /\b(?:setz(?:e)?|füge|fuege|packe|lege|trage|schreib(?:e)?|add|put|place)\b[\s\S]{0,140}\b(?:auf|zur|in|to|on)\s+(?:(?:die|den|der|das|the)\s+)?(?:einkaufsliste|einkaufszettel|shopping\s+list|grocery\s+list)\b/iu;

export function isShoppingListActionText(value: string): boolean {
  return SHOPPING_LIST_ACTION_PATTERN.test(value);
}

/** Detects common requests that can lead to a new recipe draft. */
export function isRecipeRequestText(value: string): boolean {
  const isBareInventoryQuestion =
    BARE_INVENTORY_QUESTION_PATTERN.test(value) && !NON_INVENTORY_BARE_QUESTION_PATTERN.test(value);
  return (
    !isShoppingListActionText(value) &&
    !INVENTORY_STATUS_QUESTION_PATTERN.test(value) &&
    !isBareInventoryQuestion &&
    RECIPE_REQUEST_PATTERNS.some((pattern) => pattern.test(value))
  );
}

/** Detects short follow-ups that refer to the current recipe conversation. */
export function isRecipeFollowupText(value: string): boolean {
  return (
    RECIPE_FOLLOWUP_PATTERNS.some((pattern) => pattern.test(value)) &&
    !SHOPPING_LIST_REQUEST_PATTERN.test(value) &&
    !isShoppingListActionText(value)
  );
}

/** Detects stock checks that refer to a recipe already selected in the UI or chat. */
export function isRecipeInventoryCheckText(value: string): boolean {
  return (
    !SHOPPING_LIST_REQUEST_PATTERN.test(value) &&
    !isShoppingListActionText(value) &&
    (SAVED_RECIPE_QUANTITY_QUESTION_PATTERN.test(value.trim()) ||
      (SAVED_RECIPE_REFERENCE_PATTERN.test(value) && RECIPE_STOCK_INTENT_PATTERN.test(value)) ||
      NAMED_RECIPE_STOCK_CHECK_PATTERN.test(value))
  );
}

/** Detects quantity-only follow-ups that need a saved recipe reference. */
export function isGenericRecipeInventoryQuestion(value: string): boolean {
  return SAVED_RECIPE_QUANTITY_QUESTION_PATTERN.test(value.trim());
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
