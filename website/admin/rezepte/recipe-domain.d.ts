export interface RecipeTextSegment {
  type: 'text';
  de: string;
  en: string;
}

export interface RecipeIngredientSegment {
  referenceOnly?: true;
  type: 'ingredient';
  itemKey: string;
  quantity: number | null;
}

export interface RecipeItem {
  key: string;
  ingredientName: string;
  ingredientNameEn: string;
  productId: string | null;
  quantity: number | null;
  grams?: number | null;
  unit: 'g' | 'kg' | 'ml' | 'l' | 'piece' | 'package' | 'portion';
  optional: boolean;
  note: string;
  noteEn: string;
}

export interface RecipeDraft {
  base: {
    title: string;
    titleEn: string;
    instructions?: string;
    instructionsEn?: string;
    defaultServings: number;
    prepTimeMinutes: number | null;
    cookTimeMinutes: number | null;
    source: string;
    license: string;
  };
  components: Array<{
    key: string;
    name: string;
    nameEn: string;
    servingGrams?: number | null;
    items: RecipeItem[];
  }>;
  steps: Array<{
    key: string;
    timerMinutes: number | null;
    segments: Array<RecipeTextSegment | RecipeIngredientSegment>;
  }>;
  images: Array<{
    key: string;
    stepKey: string | null;
    source: string;
    license: string;
    alt: string;
    altEn: string;
  }>;
}

export interface ValidationIssue {
  path: string;
  code: string;
}

declare const recipeDomain: {
  createDraft(key?: () => string): RecipeDraft;
  findItem(draft: RecipeDraft, itemKey: string): RecipeItem | null;
  linkIngredient(
    draft: RecipeDraft,
    stepKey: string,
    itemKey: string,
    quantity?: number | null,
  ): RecipeDraft;
  parseIngredientMention(value: string): { search: string; quantity: number | null };
  referencesToItem(draft: RecipeDraft, itemKey: string): Array<{ stepKey: string; count: number }>;
  removeIngredientReferences(draft: RecipeDraft, itemKey: string): RecipeDraft;
  remainingQuantity(draft: RecipeDraft, itemKey: string): number | null;
  reorderByKeys<T extends { key: string }>(values: T[], orderedKeys: string[]): T[];
  setProductLink(draft: RecipeDraft, itemKey: string, productId: string | null): RecipeDraft;
  stepKeysForItem(draft: RecipeDraft, itemKey: string): string[];
  usedQuantity(draft: RecipeDraft, itemKey: string): number;
  validateDraft(draft: RecipeDraft): ValidationIssue[];
};

export = recipeDomain;
