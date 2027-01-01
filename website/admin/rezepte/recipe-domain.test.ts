import recipeDomain = require('./recipe-domain.js');

const keys = () => {
  const values = ['component-1', 'step-1'];
  return () => values.shift() ?? 'unused-key';
};

function sampleDraft() {
  const draft = recipeDomain.createDraft(keys());
  draft.base.title = 'Zucchinipfanne';
  draft.components[0].name = 'Gemüse';
  draft.components[0].items.push({
    key: 'zucchini',
    ingredientName: 'Zucchini',
    ingredientNameEn: 'Courgette',
    productId: 'product-zucchini',
    quantity: 400,
    unit: 'g',
    optional: false,
    note: '',
    noteEn: '',
  });
  draft.steps[0].segments[0] = {
    type: 'text',
    de: 'Zucchini schneiden.',
    en: 'Cut the courgette.',
  };
  return draft;
}

describe('recipe ingredient links', () => {
  it('keeps links through renaming and reordering by stable keys', () => {
    const draft = sampleDraft();
    draft.components[0].items.push({
      key: 'salt',
      ingredientName: 'Salz',
      ingredientNameEn: 'Salt',
      productId: null,
      quantity: 1,
      unit: 'g',
      optional: false,
      note: '',
      noteEn: '',
    });
    draft.steps.push({
      key: 'step-2',
      timerMinutes: null,
      segments: [{ type: 'text', de: 'Rühren.', en: 'Stir.' }],
    });
    const linked = recipeDomain.linkIngredient(draft, 'step-1', 'zucchini', 200);
    linked.components[0].items[0].ingredientName = 'Grüne Zucchini';
    linked.components[0].items[0].ingredientNameEn = 'Green courgette';
    linked.components[0].items = recipeDomain.reorderByKeys(linked.components[0].items, [
      'salt',
      'zucchini',
    ]);
    linked.steps = recipeDomain.reorderByKeys(linked.steps, ['step-2', 'step-1']);

    expect(recipeDomain.stepKeysForItem(linked, 'zucchini')).toEqual(['step-1']);
    expect(recipeDomain.findItem(linked, 'zucchini')?.ingredientName).toBe('Grüne Zucchini');
  });

  it('reports the remaining quantity after a partial inline reference', () => {
    const draft = recipeDomain.linkIngredient(sampleDraft(), 'step-1', 'zucchini', 200);

    expect(recipeDomain.usedQuantity(draft, 'zucchini')).toBe(200);
    expect(recipeDomain.remainingQuantity(draft, 'zucchini')).toBe(200);
  });

  it('parses ingredient mentions with a trailing amount, including decimal commas', () => {
    expect(recipeDomain.parseIngredientMention('Zucchini200')).toEqual({
      search: 'Zucchini',
      quantity: 200,
    });
    expect(recipeDomain.parseIngredientMention('Olivenöl0,25')).toEqual({
      search: 'Olivenöl',
      quantity: 0.25,
    });
    expect(recipeDomain.parseIngredientMention('Olivenöl')).toEqual({
      search: 'Olivenöl',
      quantity: null,
    });
  });

  it('reports ingredients that have no step reference', () => {
    expect(recipeDomain.validateDraft(sampleDraft())).toContainEqual({
      path: 'items.zucchini.stepKey',
      code: 'missing_step_link',
    });
  });

  it('lets the editor resolve and remove a product without changing the ingredient label', () => {
    const linked = sampleDraft();
    const unlinked = recipeDomain.setProductLink(linked, 'zucchini', null);

    expect(unlinked.components[0].items[0]).toMatchObject({
      ingredientName: 'Zucchini',
      productId: null,
    });
    expect(recipeDomain.validateDraft(unlinked)).toContainEqual({
      path: 'components.0.items.0.productId',
      code: 'missing_product_link',
    });
  });

  it('does not subtract a reference without an amount', () => {
    const draft = recipeDomain.linkIngredient(sampleDraft(), 'step-1', 'zucchini');

    expect(recipeDomain.remainingQuantity(draft, 'zucchini')).toBe(400);
  });

  it('shows affected steps before ingredient references are removed', () => {
    const draft = sampleDraft();
    draft.steps.push({
      key: 'step-2',
      timerMinutes: null,
      segments: [{ type: 'ingredient', itemKey: 'zucchini', quantity: null }],
    });
    const affected = recipeDomain.referencesToItem(draft, 'zucchini');
    const cleaned = recipeDomain.removeIngredientReferences(draft, 'zucchini');

    expect(affected).toEqual([{ stepKey: 'step-2', count: 1 }]);
    expect(recipeDomain.findItem(cleaned, 'zucchini')).toBeNull();
    expect(recipeDomain.stepKeysForItem(cleaned, 'zucchini')).toEqual([]);
  });

  it('flags missing ingredient links and quantities above the recipe amount', () => {
    const draft = sampleDraft();
    draft.steps[0].segments.push(
      { type: 'ingredient', itemKey: 'zucchini', quantity: 250 },
      { type: 'ingredient', itemKey: 'zucchini', quantity: 200 },
      { type: 'ingredient', itemKey: 'missing', quantity: null },
    );

    expect(recipeDomain.validateDraft(draft)).toEqual([
      { path: 'steps.0.segments.3.itemKey', code: 'ingredient_not_found' },
      { path: 'items.zucchini.quantity', code: 'step_quantity_exceeded' },
    ]);
  });

  it('rejects reorders that do not name every stable key once', () => {
    expect(() => recipeDomain.reorderByKeys([{ key: 'a' }, { key: 'b' }], ['a', 'a'])).toThrow(
      'Die neue Reihenfolge passt nicht zu den Einträgen.',
    );
  });

  it('compares decimal step quantities without floating point over-allocation', () => {
    const draft = sampleDraft();
    const item = draft.components[0].items[0];
    item.quantity = 0.3;
    draft.steps[0].segments.push(
      { type: 'ingredient', itemKey: 'zucchini', quantity: 0.1 },
      { type: 'ingredient', itemKey: 'zucchini', quantity: 0.2 },
    );

    expect(recipeDomain.remainingQuantity(draft, 'zucchini')).toBe(0);
    expect(recipeDomain.validateDraft(draft)).not.toContainEqual({
      path: 'items.zucchini.quantity',
      code: 'step_quantity_exceeded',
    });
  });

  it('keeps missing total weights valid for old drafts and limits entered weights', () => {
    const draft = sampleDraft();
    const item = draft.components[0].items[0];
    delete item.grams;
    expect(recipeDomain.validateDraft(draft)).not.toContainEqual({
      path: 'components.0.items.0.grams',
      code: 'invalid_total_weight',
    });

    item.grams = 250.25;
    expect(recipeDomain.validateDraft(draft)).not.toContainEqual({
      path: 'components.0.items.0.grams',
      code: 'invalid_total_weight',
    });
    for (const invalid of [0, 1000000, 250.251]) {
      item.grams = invalid;
      expect(recipeDomain.validateDraft(draft)).toContainEqual({
        path: 'components.0.items.0.grams',
        code: 'invalid_total_weight',
      });
    }
  });
});
