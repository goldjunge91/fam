import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { applyPilotEditorialCorrections, loadPilotRecipes } from './pilot-recipes';
import { lasagnaProducts } from './lasagna-products';

describe('recipe pilot preparation', () => {
  it('loads the five requested sources with their stable IDs and slugs', async () => {
    const recipes = await loadPilotRecipes();

    expect(recipes.map(({ externalId, slug }) => [externalId, slug])).toEqual([
      ['template:318a277c-4061-5ee9-8939-63839491ab4f', 'bananen-porridge'],
      ['template:a1153937-1594-5402-b180-1ef70fbeb660', 'linsensuppe-mit-karotten'],
      ['template:8d4bae92-90b5-5150-8647-2a96e5c38b7f', 'spaghetti-bolognese'],
      ['template:99fc2ade-065a-5b99-bee4-b5a07e7686b1', 'apfel-crumble'],
      ['fam-example-mediterrane-lasagne-001', 'mediterrane-gemuese-lasagne-beispiel'],
    ]);
    expect(recipes[4]?.provenance).toEqual({
      kind: 'example',
      file: 'tools/batch-import/examples/mediterrane-gemuese-lasagne.json',
      englishReview: 'unreviewed',
    });
  });

  it('keeps catalog quantities, weights, IDs, serving weights, and source order', async () => {
    const recipes = await loadPilotRecipes();
    const porridge = recipes[0];
    const soup = recipes[1];
    const spaghetti = recipes[2];
    const crumble = recipes[3];

    expect(porridge?.draft.base.defaultServings).toBe(1);
    expect(porridge?.draft.base.cookTimeMinutes).toBe(10);
    expect(porridge?.draft.components[0]?.servingGrams).toBe(320);
    expect(
      porridge?.draft.components[0]?.items.map(({ key, productId, quantity, grams, unit }) => [
        key,
        productId,
        quantity,
        grams,
        unit,
      ]),
    ).toEqual([
      ['zarte-haferflocken', '3552bd53-8e7d-59a2-9f35-97600b9e858d', 50, 50, 'g'],
      ['frische-vollmilch-3-5', '822dcf16-0c0a-5e06-b473-e15521ae62ad', 200, 200, 'ml'],
      ['bananen', '5403b232-3d62-53ce-9515-d13982e70155', 60, 60, 'g'],
      ['blutenhonig-flussig', '9fe8439d-9aec-5180-9370-c96a7fb8be23', 10, 10, 'g'],
    ]);
    expect(soup?.draft.components[0]?.servingGrams).toBe(703);
    expect(spaghetti?.draft.components.map(({ key, servingGrams }) => [key, servingGrams])).toEqual(
      [
        ['sauce', 953],
        ['nudeln', 400],
      ],
    );
    expect(crumble?.draft.components.map(({ key, servingGrams }) => [key, servingGrams])).toEqual([
      ['apfel', 400],
      ['streusel', 340],
    ]);
    expect([
      soup?.draft.base.cookTimeMinutes,
      spaghetti?.draft.base.cookTimeMinutes,
      crumble?.draft.base.cookTimeMinutes,
    ]).toEqual([35, 35, 40]);
    for (const recipe of recipes) {
      expect(recipe.draft.components.every((component) => component.nameEn.length > 0)).toBe(true);
      expect(
        recipe.draft.components
          .flatMap((component) => component.items)
          .every((item) => item.ingredientNameEn.length > 0),
      ).toBe(true);
      expect(
        recipe.draft.components.map((component) => ({
          key: component.key,
          items: component.items.map(({ key, productId, quantity, grams, unit }) => ({
            key,
            productId,
            quantity,
            grams,
            unit,
          })),
        })),
      ).toEqual(
        [...recipe.sourceRecord.components]
          .sort((a, b) => a.position - b.position)
          .map((component) => ({
            key: component.key,
            items: [...component.items]
              .sort((a, b) => a.position - b.position)
              .map(({ key, productId, quantity, grams, unit }) => ({
                key,
                productId: productId ?? null,
                quantity: quantity ?? null,
                grams,
                unit,
              })),
          })),
      );
    }
  });

  it('links source ingredients as references without duplicating recipe text', async () => {
    const recipes = loadPilotRecipes();
    const spaghetti = recipes[2];

    expect(spaghetti?.draft.steps[0]?.segments).toEqual([
      {
        type: 'text',
        de: 'Zwiebel und Knoblauch fein würfeln, in Olivenöl glasig anschwitzen.',
        en: 'Finely dice the onion and garlic. Sweat them in olive oil until translucent.',
      },
      { type: 'ingredient', itemKey: 'zwiebeln', quantity: null, referenceOnly: true },
      { type: 'ingredient', itemKey: 'knoblauch', quantity: null, referenceOnly: true },
      {
        type: 'ingredient',
        itemKey: 'natives-olivenol-extra',
        quantity: null,
        referenceOnly: true,
      },
    ]);
    expect(spaghetti?.draft.steps[3]?.timerMinutes).toBeNull();
    expect(spaghetti?.draft.steps[3]?.segments[0]).toMatchObject({
      de: 'Sauce 20 Minuten köcheln lassen, mit Salz abschmecken.',
      en: 'Simmer the sauce for 20 minutes and season with salt.',
    });
  });

  it('uses product IDs present in the checked-in local recipe seed', async () => {
    const recipes = await loadPilotRecipes();
    const localSeed = await readFile(
      resolve(process.cwd(), 'supabase/seeds/recipe_templates.sql'),
      'utf8',
    );

    for (const recipe of recipes.slice(0, 4)) {
      for (const item of recipe.draft.components.flatMap((component) => component.items)) {
        expect(item.productId).not.toBeNull();
        expect(localSeed).toContain(`'${item.productId}'`);
      }
    }
  });

  it('keeps the lasagna example unresolved where its source lacks product IDs or has a quantity conflict', async () => {
    const lasagna = (await loadPilotRecipes())[4];
    const localSeed = await readFile(
      resolve(process.cwd(), 'supabase/seeds/recipe_templates.sql'),
      'utf8',
    );
    const unmapped = lasagna?.issues.filter((issue) => issue.code === 'unmapped_product') ?? [];

    expect(lasagna?.draft.base.instructions).toBe(
      'Eine aromatische Gemüse-Lasagne mit geröstetem Gemüse, würziger Tomatensauce und goldbrauner Käsekruste.',
    );
    expect(lasagna?.draft.base.instructionsEn).toBe(
      'An aromatic vegetable lasagna with roasted vegetables, seasoned tomato sauce, and a golden cheese crust.',
    );
    expect(lasagna?.sourceRecord).toMatchObject({
      difficulty: 'medium',
      dishTypes: ['dinner'],
      dietaryTags: ['vegetarian'],
      defaultServings: 6,
      status: 'published',
    });
    expect(unmapped).toHaveLength(15);
    expect(unmapped.find(({ itemKey }) => itemKey === 'garlic')?.candidateProductIds).toEqual([
      '2d5e8b74-f732-5ebb-bb29-87ad85bae5ea',
    ]);
    expect(unmapped.find(({ itemKey }) => itemKey === 'ricotta')?.candidateProductIds).toEqual([]);
    for (const candidate of unmapped.flatMap((issue) => issue.candidateProductIds ?? [])) {
      expect(localSeed).toContain(`'${candidate}'`);
    }
    expect(
      lasagna?.issues.find(
        ({ code, itemKey }) => code === 'quantity_unit_mismatch' && itemKey === 'olive-oil',
      ),
    ).toMatchObject({ code: 'quantity_unit_mismatch', itemKey: 'olive-oil' });
    expect(lasagna?.draft.components[0]?.items[0]).toMatchObject({
      key: 'olive-oil',
      productId: null,
      quantity: 2,
      unit: 'g',
      grams: 30,
    });
  });

  it('returns source image paths and bilingual alt text separately from the draft', async () => {
    const recipes = loadPilotRecipes();
    const lasagna = recipes[4];

    expect(
      recipes.flatMap((recipe) => recipe.imageAssets).filter(({ kind }) => kind === 'cover'),
    ).toHaveLength(5);
    expect(lasagna?.imageAssets).toHaveLength(13);
    expect(lasagna?.imageAssets[0]).toMatchObject({
      kind: 'cover',
      stepKey: null,
      path: 'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/cover.jpg',
    });
    expect(lasagna?.imageAssets[1]).toMatchObject({
      kind: 'step',
      stepKey: 'mediterrane-gemuese-lasagne-beispiel-step-1',
      path: 'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-01.jpg',
      alt: expect.stringContaining('Zucchini'),
      altEn: expect.stringContaining('zucchini'),
    });
    expect(lasagna?.draft.images).toEqual([]);
    expect(lasagna?.issues.some(({ code }) => code === 'image_step_mapping')).toBe(true);
    await expect(
      Promise.all(
        recipes.flatMap(({ imageAssets }) =>
          imageAssets.map(({ path }) => access(resolve(process.cwd(), path))),
        ),
      ),
    ).resolves.toHaveLength(17);
  });

  it('pins every German step to its source position', () => {
    const recipes = loadPilotRecipes();
    const expectedSteps = [
      [
        'Haferflocken mit Milch in einem Topf aufkochen und bei niedriger Hitze quellen lassen.',
        'Banane zerdrücken und unterrühren.',
        'Mit Honig süßen und servieren.',
      ],
      [
        'Karotten und Kartoffeln würfeln.',
        'Alles zusammen mit den Linsen in Olivenöl kurz anschwitzen.',
        'Tomatenmark einrühren, mit Wasser bedeckt aufkochen.',
        '20 Minuten köcheln lassen, mit Salz abschmecken.',
      ],
      [
        'Zwiebel und Knoblauch fein würfeln, in Olivenöl glasig anschwitzen.',
        'Hackfleisch dazugeben und krümelig anbraten.',
        'Tomatenmark kurz mitrösten, dann gehackte Tomaten zugießen.',
        'Sauce 20 Minuten köcheln lassen, mit Salz abschmecken.',
        'Spaghetti in Salzwasser bissfest kochen, abgießen und mit der Sauce servieren.',
      ],
      [
        'Äpfel schälen, entkernen und würfeln, in eine Auflaufform geben.',
        'Mehl, Haferflocken, Zucker und Butter zu Streuseln verkneten.',
        'Streusel über die Äpfel verteilen.',
        'Bei 180°C ca. 30 Minuten backen.',
      ],
      [
        'Backofen auf 220 °C Ober-/Unterhitze vorheizen. Zwei Bleche mit Backpapier auslegen.',
        'Zucchini und Aubergine waschen, längs halbieren und in gleichmäßige Scheiben schneiden.',
        'Das Gemüse mit Olivenöl und Pfeffer vermengen und auf den Blechen verteilen.',
        'Zucchini und Aubergine im heißen Ofen rösten, bis die Ränder gebräunt und die Scheiben weich sind.',
        'Währenddessen Zwiebel und Knoblauch fein würfeln und das Basilikum grob zupfen.',
        'Olivenöl in einem Topf erhitzen, Zwiebel und Knoblauch darin glasig anschwitzen.',
        'Tomaten, Salz und die Hälfte des Basilikums dazugeben und die Sauce offen einkochen lassen.',
        'Lasagneplatten nach Packungsangabe in Salzwasser vorkochen und anschließend getrennt auf einem Tuch ablegen.',
        'Eine dünne Schicht Tomatensauce in der Form verteilen und mit Lasagneplatten bedecken.',
        'Geröstetes Gemüse, Spinat und Ricotta darauf verteilen. Die Schichten wiederholen, bis alles aufgebraucht ist.',
        'Mit der restlichen Sauce abschließen und Mozzarella sowie Parmesan gleichmäßig darüberstreuen.',
        'Die Lasagne goldbraun backen, anschließend kurz ruhen lassen und mit Basilikum garnieren.',
      ],
    ];

    expect(
      recipes.map((recipe) =>
        recipe.draft.steps.map((step) => {
          const text = step.segments[0];
          return text?.type === 'text' ? text.de : null;
        }),
      ),
    ).toEqual(expectedSteps);
    expect(recipes[4]?.draft.steps.map((step) => step.timerMinutes)).toEqual([
      10,
      null,
      null,
      20,
      null,
      5,
      20,
      8,
      null,
      null,
      null,
      30,
    ]);
    expect(recipes[3]?.draft.steps[3]?.segments[0]).toMatchObject({
      en: 'Bake at 180°C for about 30 minutes.',
    });
    expect(recipes[4]?.draft.steps[0]?.segments[0]).toMatchObject({
      en: 'Preheat the oven to 220°C, using top and bottom heat. Line two baking trays with parchment paper.',
    });
  });

  it('applies the reviewed lasagna draft fixes without changing source records', () => {
    const lasagna = loadPilotRecipes()[4];
    if (!lasagna) throw new Error('Lasagna pilot missing');
    const originalDraft = structuredClone(lasagna.draft);
    const originalRecord = structuredClone(lasagna.sourceRecord);
    const originalImageAssets = structuredClone(lasagna.imageAssets);
    const corrected = applyPilotEditorialCorrections(lasagna);
    const correctedItems = corrected.draft.components.flatMap((component) => component.items);

    expect(lasagna.draft).toEqual(originalDraft);
    expect(lasagna.sourceRecord).toEqual(originalRecord);
    expect(lasagna.imageAssets).toEqual(originalImageAssets);
    expect(correctedItems).toHaveLength(15);
    expect(correctedItems.every((item) => item.productId === lasagnaProducts[item.key]?.id)).toBe(
      true,
    );
    expect(correctedItems.find(({ key }) => key === 'olive-oil')).toMatchObject({
      productId: lasagnaProducts['olive-oil']?.id,
      quantity: 30,
      unit: 'g',
      grams: 30,
    });
    expect(correctedItems.find(({ key }) => key === 'vegetable-oil')).toMatchObject({
      productId: lasagnaProducts['vegetable-oil']?.id,
      quantity: 20,
      unit: 'g',
      grams: 20,
    });
    expect(correctedItems.find(({ key }) => key === 'basil')).toMatchObject({
      quantity: 10,
      unit: 'g',
      grams: 10,
    });
    expect(correctedItems.find(({ key }) => key === 'mozzarella')).toMatchObject({
      quantity: 200,
      unit: 'g',
      grams: 200,
    });
    expect(correctedItems.find(({ key }) => key === 'tomatoes')).toMatchObject({
      quantity: 2,
      unit: 'package',
      grams: 800,
    });
    const sourceAmounts = new Map(
      originalDraft.components.flatMap((component) =>
        component.items.map((item) => [item.key, [item.quantity, item.unit, item.grams]]),
      ),
    );
    const changedAmountKeys = correctedItems
      .filter(
        (item) =>
          JSON.stringify([item.quantity, item.unit, item.grams]) !==
          JSON.stringify(sourceAmounts.get(item.key)),
      )
      .map(({ key }) => key)
      .sort();
    expect(changedAmountKeys).toEqual(['basil', 'mozzarella', 'olive-oil']);

    const referenceKeys = (position: number) =>
      corrected.draft.steps[position]?.segments.flatMap((segment) =>
        segment.type === 'ingredient' ? [segment.itemKey] : [],
      );
    expect(referenceKeys(2)).toEqual(['vegetable-oil', 'pepper', 'zucchini', 'eggplant']);
    expect(referenceKeys(7)).toEqual(['lasagna-sheets', 'sauce-salt']);
    expect(referenceKeys(10)).toEqual(['mozzarella', 'parmesan', 'tomatoes']);
  });

  it('retains the original photo set and selects only matching photos for the draft', () => {
    const lasagna = loadPilotRecipes()[4];
    const corrected = applyPilotEditorialCorrections(lasagna);
    expect(lasagna.imageAssets).toHaveLength(13);
    const byName = (path: string) => path.split('/').at(-1);
    expect(corrected.imageAssets.map((asset) => [byName(asset.path), asset.stepKey])).toEqual([
      ['cover.jpg', null],
      ['step-03.jpg', lasagna.draft.steps[5].key],
      ['step-05.jpg', lasagna.draft.steps[6].key],
      ['step-06.jpg', lasagna.draft.steps[7].key],
      ['step-07.jpg', lasagna.draft.steps[7].key],
      ['step-09.jpg', lasagna.draft.steps[10].key],
      ['step-11.jpg', lasagna.draft.steps[11].key],
      ['step-12.jpg', lasagna.draft.steps[11].key],
    ]);
    for (const asset of corrected.imageAssets) {
      expect(lasagna.imageAssets.find((source) => source.key === asset.key)).toMatchObject({
        path: asset.path,
        alt: asset.alt,
        altEn: asset.altEn,
      });
    }
    const correctedByFileName = new Map(
      corrected.imageAssets.map((asset) => [byName(asset.path), asset]),
    );
    expect(correctedByFileName.get('step-03.jpg')).toMatchObject({
      alt: 'Feine Zwiebelwürfel werden im Öl glasig.',
      altEn: 'Finely diced onion turning translucent in oil.',
    });

    expect(correctedByFileName.get('step-05.jpg')).toMatchObject({
      alt: 'Tomatensoße mit Basilikum in einem Topf.',
      altEn: 'Tomato sauce with basil in a pot.',
    });
    expect(correctedByFileName.get('step-06.jpg')).toMatchObject({
      alt: 'Lasagneplatten kochen in einem Topf mit Wasser.',
      altEn: 'Lasagna sheets cooking in a pot of water.',
    });
    expect(correctedByFileName.get('step-07.jpg')).toMatchObject({
      alt: 'Gekochte Lasagneplatten liegen getrennt auf einem Tuch.',
      altEn: 'Cooked lasagna sheets laid separately on a towel.',
    });

    expect(correctedByFileName.get('step-09.jpg')).toMatchObject({
      alt: 'Eine ungebackene Lasagne mit Gemüse und heller Käseschicht.',
      altEn: 'Unbaked vegetable lasagna with a pale cheese layer.',
    });

    expect(correctedByFileName.get('step-11.jpg')).toMatchObject({
      alt: 'Goldbraun gebackene Gemüse-Lasagne in einer Form.',
      altEn: 'Golden brown baked vegetable lasagna in a dish.',
    });
    expect(correctedByFileName.get('step-12.jpg')).toMatchObject({
      alt: 'Ein Stück Gemüse-Lasagne mit Basilikum auf einem Teller.',
      altEn: 'A piece of vegetable lasagna with basil on a plate.',
    });
  });

  it('requires a decision for a new step photo', () => {
    const lasagna = loadPilotRecipes()[4];
    lasagna.imageAssets[1].path = 'step-13.jpg';
    expect(() => applyPilotEditorialCorrections(lasagna)).toThrow('step-13.jpg');
  });

  it('fails when an editorial source item has no product mapping', () => {
    const lasagna = loadPilotRecipes()[4];
    if (!lasagna) throw new Error('Lasagna pilot missing');
    const unknownItem = structuredClone(lasagna);
    const firstItem = unknownItem.draft.components[0]?.items[0];
    if (!firstItem) throw new Error('Lasagna pilot has no ingredient item');
    firstItem.key = 'unknown-lasagna-item';

    expect(() => applyPilotEditorialCorrections(unknownItem)).toThrow(
      'Lasagne pilot item has no product mapping: unknown-lasagna-item',
    );
  });

  it('does not share the source image array with the corrected draft', () => {
    const lasagna = loadPilotRecipes()[4];
    if (!lasagna) throw new Error('Lasagna pilot missing');
    const corrected = applyPilotEditorialCorrections(lasagna);

    corrected.draft.images.push({
      key: 'preview-image',
      stepKey: null,
      source: 'local-preview',
      license: '',
      alt: 'Vorschau',
      altEn: 'Preview',
    });

    expect(lasagna.draft.images).toEqual([]);
  });
});
