import reviewDomain = require('./review-domain.js');
import recipeDomain = require('./recipe-domain.js');

function draftWithText() {
  let key = 0;
  const draft = recipeDomain.createDraft(() => `stable-${++key}`);
  draft.base.title = 'Suppe';
  draft.base.titleEn = 'Soup';
  draft.components[0].name = 'Sauce';
  draft.components[0].nameEn = 'Sauce';
  draft.components[0].items.push({
    key: 'oil',
    ingredientName: 'Olivenöl',
    ingredientNameEn: 'Olive oil',
    productId: 'product-oil',
    quantity: 2,
    unit: 'g',
    optional: false,
    note: 'Zum Braten',
    noteEn: 'For frying',
  });
  draft.steps[0].segments[0] = {
    type: 'text',
    de: 'Mit 200 ml Milch und 2 Eiern kochen.',
    en: 'Cook with 200 ml milk and 2 eggs.',
  };
  return draft;
}

describe('recipe language comparison', () => {
  it('includes every translated recipe text field and shared values', () => {
    const draft = draftWithText();
    draft.images.push({
      key: 'image',
      stepKey: null,
      source: 'Example source',
      license: 'CC BY',
      alt: 'Suppe',
      altEn: 'Soup',
    });

    const textRows = reviewDomain.translationRows(draft);
    const sharedRows = reviewDomain.sharedRows(draft);

    expect(textRows.map((row) => row.key)).toEqual([
      'base.title',
      'components.stable-1.name',
      'items.oil.name',
      'items.oil.note',
      'steps.stable-2.segments.0',
      'images.image.alt',
    ]);
    expect(sharedRows).toContainEqual({
      key: 'items.oil.amount',
      label: 'Sauce · Olivenöl',
      value: 2,
      unit: 'g',
    });
    expect(sharedRows).toContainEqual({
      key: 'items.oil.totalWeight',
      label: 'Sauce · Olivenöl · Gesamtgewicht',
      value: 2,
      unit: 'g',
    });
    expect(sharedRows).toContainEqual({
      key: 'images.image.license',
      label: 'Bild 1 · Lizenz',
      value: 'CC BY',
    });
    expect(textRows).toContainEqual({
      key: 'items.oil.note',
      label: 'Sauce · Olivenöl · Hinweis',
      de: 'Zum Braten',
      en: 'For frying',
    });
    draft.steps[0].segments.push({ type: 'ingredient', itemKey: 'oil', quantity: 0.5 });
    expect(reviewDomain.sharedRows(draft)).toContainEqual({
      key: 'steps.stable-2.segments.1.quantity',
      label: 'Schritt 1 · Sauce · Olivenöl',
      value: 0.5,
      unit: 'g',
    });
  });

  it('normalizes equivalent numbers and units across languages', () => {
    expect(reviewDomain.normalizedNumbers('5 Minuten · 0,5 l')).toEqual(['5', '0.5']);
    expect(reviewDomain.normalizedUnits('5 Minuten · 0,5 l')).toEqual(['l', 'minute']);
    expect(reviewDomain.compareText('200 ml Milch und 2 Eier', '200 ml milk and 2 eggs')).toEqual(
      [],
    );
  });

  it('flags changed numbers, units, allergens, and missing translations', () => {
    expect(reviewDomain.compareText('200 g Erdnüsse', '250 ml peanuts')).toEqual([
      'number_difference',
      'unit_difference',
    ]);
    expect(reviewDomain.compareText('2 Eier', '2 portions')).toEqual([
      'unit_difference',
      'allergen_difference',
    ]);
    expect(reviewDomain.compareText('Mit Milch kochen.', '')).toContain('missing_translation');
    expect(reviewDomain.compareText('', '')).toEqual([]);
    expect(reviewDomain.allergens('Haferflocken, Vollmilch, Eiern, Erdnüsse')).toEqual(
      reviewDomain.allergens('oat flakes, milk, eggs, peanuts'),
    );
  });
});
