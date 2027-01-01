import recipeDomain = require('./recipe-domain.js');

type RecipeDraft = Parameters<typeof recipeDomain.validateDraft>[0];

export interface TranslationRow {
  key: string;
  label: string;
  de: string;
  en: string;
}

export interface SharedRow {
  key: string;
  label: string;
  value: string | number | boolean | null;
  unit?: string;
}

declare const reviewDomain: {
  allergens(value: string): string[];
  compareText(
    de: string,
    en: string,
  ): Array<
    | 'missing_translation'
    | 'missing_original'
    | 'number_difference'
    | 'unit_difference'
    | 'allergen_difference'
  >;
  normalizedNumbers(value: string): string[];
  normalizedUnits(value: string): string[];
  sharedRows(draft: RecipeDraft): SharedRow[];
  translationRows(draft: RecipeDraft): TranslationRow[];
};

export = reviewDomain;
