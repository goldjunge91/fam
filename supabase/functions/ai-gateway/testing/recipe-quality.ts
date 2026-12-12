export type RecipeQualityInput = {
  language: 'de' | 'en';
  title: string;
  steps: readonly string[];
  ingredientNames: readonly string[];
};

export type RecipeQualityMetrics = {
  hasDishTitle: boolean;
  concreteStepCount: number;
  observableDonenessCueCount: number;
  completeIngredientListStepCount: number;
};

/** Measures visible recipe quality signals for repeatable DE/EN draft comparisons. */
export function measureRecipeDraftQuality(input: RecipeQualityInput): RecipeQualityMetrics {
  const dishTitlePattern = input.language === 'de'
    ? /\b[\p{L}-]*(?:pfanne|auflauf|eintopf|suppe|salat|omelett|rührei)\b/iu
    : /\b(?:[\p{L}-]*(?:skillet|casserole|stew|soup|salad|omelet(?:te)?|frittata)|scrambled eggs)\b/iu;
  const concreteStepPatterns = input.language === 'de'
    ? [
      /\b(?:schneide|schäle|raspele)\b.+\b(?:\d+\s?cm|würfel|scheiben|streifen|stücke|dünn)\b/iu,
      /\berhitze\b.+\b(?:pfanne|topf)\b.+\b(?:mittler|hoher|niedriger)\w*\s+hitze\b/iu,
      /\b(?:brat|röst|back|koch|köchel)\w*\b.+\bbis\b.+\b(?:weich|gold|gebräunt|gabel|gestockt|glasig|durchgegart)\w*\b/iu,
      /\b(?:gib|rühre)\b.+\b(?:dazu|ein|unter)\b/iu,
      /\b(?:vermische|mische)\b.+\b(?:mit|bis|dazu)\b/iu,
    ]
    : [
      /\b(?:cut|chop|dice|peel|grate|slice)\b.+\b(?:\d+\s?cm|cubes?|slices?|strips?|pieces?|thinly)\b/iu,
      /\bheat\b.+\b(?:pan|pot)\b.+\b(?:medium|high|low)\s+heat\b/iu,
      /\b(?:fry|roast|bake|cook|simmer|boil)\b.+\buntil\b.+\b(?:tender|gold|brown|fork|set|translucent|cooked through)\w*\b/iu,
      /\b(?:add|stir)\b.+\b(?:in|into)\b/iu,
      /\bmix\b.+\b(?:with|until)\b/iu,
    ];
  const donenessPattern = input.language === 'de'
    ? /\b(?:gabelweich|mit (?:einer )?gabel leicht (?:zu )?(?:durchstechen|zerdrücken)|goldbraun|gebräunt|glasig|schimmert|gerade gestockt|weich(?:e|en|er|es)?|zart|durchgegart)\b/iu
    : /\b(?:fork[- ]tender|easily pierced with a fork|golden(?: brown)?|brown(?:ed)?|translucent|shimmer(?:s|ing)|just set|softened|tender|cooked through)\b/iu;
  const locale = input.language === 'de' ? 'de-DE' : 'en-US';
  const normalizedIngredients = input.ingredientNames.map((name) =>
    name.trim().toLocaleLowerCase(locale)
  ).filter(Boolean);

  return {
    hasDishTitle: dishTitlePattern.test(input.title),
    concreteStepCount:
      input.steps.filter((step) => concreteStepPatterns.some((pattern) => pattern.test(step)))
        .length,
    observableDonenessCueCount: input.steps.filter((step) => donenessPattern.test(step)).length,
    completeIngredientListStepCount: normalizedIngredients.length > 0
      ? input.steps.filter((step) => {
        const normalizedStep = step.toLocaleLowerCase(locale);
        return normalizedIngredients.every((ingredient) => normalizedStep.includes(ingredient));
      }).length
      : 0,
  };
}
