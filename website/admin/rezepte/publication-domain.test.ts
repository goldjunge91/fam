import publicationDomain = require('./publication-domain.js');
import recipeDomain = require('./recipe-domain.js');

function makeDraft() {
  const keys = ['group-a', 'step-a'];
  const draft = recipeDomain.createDraft(() => keys.shift() ?? 'unused');
  draft.base.title = 'Olivenölpfanne';
  draft.base.titleEn = 'Olive oil pan';
  draft.components[0].name = 'Sauce';
  draft.components[0].items.push({
    key: 'oil-a',
    ingredientName: 'Olivenöl',
    ingredientNameEn: 'Olive oil',
    productId: 'product-a',
    quantity: 1,
    grams: 15,
    unit: 'piece',
    optional: false,
    note: '',
    noteEn: '',
  });
  draft.steps[0].segments[0] = { type: 'text', de: 'Rühren.', en: 'Stir.' };
  return draft;
}

type PublicationContext = Parameters<typeof publicationDomain.canPerform>[1];

function context(): PublicationContext {
  return {
    role: 'admin' as const,
    draft: makeDraft(),
    review: { stage: 'approved' as const, cooking: { version: 1 }, language: { version: 1 } },
    publication: {
      status: 'unpublished' as const,
      publishedVersion: null,
      languages: [] as string[],
    },
  };
}

describe('recipe publication rules', () => {
  it('requires completed reviews and total weights, while allowing live withdrawal during a review', () => {
    const current = context();
    expect(publicationDomain.allowedLanguages(current.review)).toEqual(['de', 'en']);
    expect(publicationDomain.canPerform('publish', current)).toBe(true);

    current.review.stage = 'cooking';
    current.publication = { status: 'published', publishedVersion: 2, languages: ['de', 'en'] };
    expect(publicationDomain.canPerform('publish', current)).toBe(false);
    expect(publicationDomain.canPerform('archive', current)).toBe(false);
    expect(publicationDomain.canPerform('restore', current)).toBe(false);
    expect(publicationDomain.canPerform('withdraw', current)).toBe(true);
    expect(publicationDomain.canPerform('withdrawEnglish', current)).toBe(true);
  });

  it('blocks English publication until language approval and requires missing weights', () => {
    const current = context();
    current.review = { stage: 'translation', cooking: { version: 1 }, language: null };
    expect(publicationDomain.allowedLanguages(current.review)).toEqual(['de']);
    expect(publicationDomain.canPerform('publish', current)).toBe(true);
    expect(
      publicationDomain.isLiveEnglishPublished({
        status: 'published',
        publishedVersion: 2,
        languages: ['de'],
      }),
    ).toBe(false);

    current.draft.components[0].items[0].grams = null;
    expect(publicationDomain.missingWeights(current.draft)).toEqual([
      { key: 'oil-a', label: 'Sauce · Zutat 1 · Olivenöl' },
    ]);
    expect(publicationDomain.canPerform('publish', current)).toBe(false);
  });

  it('does not allow reviewers to open publication actions or history restores', () => {
    const current = context();
    current.role = 'reviewer';
    current.publication = { status: 'published', publishedVersion: 3, languages: ['de'] };
    expect(publicationDomain.canPerform('withdraw', current)).toBe(false);
    expect(publicationDomain.canPerform('restore', current)).toBe(false);
  });

  it('shows stable ingredient targets when two same-named rows are linked differently', () => {
    const before = makeDraft();
    const second = {
      ...before.components[0],
      key: 'group-b',
      name: 'Röstgemüse',
      items: [{ ...before.components[0].items[0], key: 'oil-b' }],
    };
    before.components.push(second);
    before.steps[0].segments.push({ type: 'ingredient', itemKey: 'oil-a', quantity: null });
    const after = structuredClone(before);
    after.steps[0].segments[1] = { type: 'ingredient', itemKey: 'oil-b', quantity: null };

    const reference = publicationDomain
      .compareDrafts(before, after)
      .find((row) => row.key === 'steps.step-a.segments.1.itemKey');
    expect(reference?.before).toContain('Gruppe 1 · Sauce · Zeile 1 · Olivenöl');
    expect(reference?.after).toContain('Gruppe 2 · Röstgemüse · Zeile 1 · Olivenöl');
    const changedQuantity = structuredClone(before);
    changedQuantity.steps[0].segments[1] = { type: 'ingredient', itemKey: 'oil-a', quantity: 75 };
    const quantity = publicationDomain
      .compareDrafts(before, changedQuantity)
      .find((row) => row.key === 'steps.step-a.segments.1.quantity');
    expect(quantity?.before).toContain('Ohne Mengenangabe');
    expect(quantity?.after).toContain('75 piece');
  });

  it('detects an ingredient moved between groups at the same row position', () => {
    const before = makeDraft();
    before.components.push({ key: 'group-b', name: 'Füllung', nameEn: 'Filling', items: [] });
    const after = structuredClone(before);
    const item = after.components[0].items.pop();
    if (!item) throw new Error('Ingredient fixture missing');
    after.components[1].items.push(item);

    const group = publicationDomain
      .compareDrafts(before, after)
      .find((row) => row.key === 'items.oil-a.group');
    expect(group?.before).toBe('Gruppe 1 · Sauce');
    expect(group?.after).toBe('Gruppe 2 · Füllung');
  });
});
