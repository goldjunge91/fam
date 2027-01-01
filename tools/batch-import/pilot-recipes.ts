import catalogV2 from './catalog.v2.json';
import lasagnaExample from './examples/mediterrane-gemuese-lasagne.json';
import type { Draft } from '../../website/recipe-drafts';
import { lasagnaProducts } from './lasagna-products';
import { batchSchema, type Batch } from './schema';

type BatchRecipe = Batch['recipes'][number];
type PilotSlug =
  | 'bananen-porridge'
  | 'linsensuppe-mit-karotten'
  | 'spaghetti-bolognese'
  | 'apfel-crumble'
  | 'mediterrane-gemuese-lasagne-beispiel';

export type PilotImage = {
  key: string;
  kind: 'cover' | 'step';
  stepKey: string | null;
  path: string;
  alt: string;
  altEn: string;
  license: string | null;
};

export type PilotIssue = {
  code: 'unmapped_product' | 'quantity_unit_mismatch' | 'image_step_mapping';
  itemKey?: string;
  stepPosition?: number;
  detail: string;
  candidateProductIds?: string[];
};

export type PilotRecipe = {
  externalId: string;
  slug: PilotSlug;
  draft: Draft;
  provenance: {
    kind: 'catalog-v2' | 'example';
    file: string;
    englishReview: 'unreviewed';
  };
  sourceRecord: BatchRecipe;
  imageAssets: PilotImage[];
  issues: PilotIssue[];
};

export type PilotEditorialData = {
  draft: Draft;
  imageAssets: PilotImage[];
};

type ProductLabel = { name: string; nameEn: string };

const productLabels: Record<string, ProductLabel> = {
  '3552bd53-8e7d-59a2-9f35-97600b9e858d': {
    name: 'Zarte Haferflocken',
    nameEn: 'Rolled oats',
  },
  '822dcf16-0c0a-5e06-b473-e15521ae62ad': {
    name: 'frische Vollmilch 3,5%',
    nameEn: 'Whole milk, 3.5% fat',
  },
  '5403b232-3d62-53ce-9515-d13982e70155': { name: 'Bananen', nameEn: 'Bananas' },
  '9fe8439d-9aec-5180-9370-c96a7fb8be23': {
    name: 'Blütenhonig flüssig',
    nameEn: 'Liquid blossom honey',
  },
  '1435bd1e-16b7-5b61-af7b-ba896491d677': {
    name: 'Hackfleisch gemischt',
    nameEn: 'Mixed ground meat',
  },
  '9769015e-92ed-54c9-bc23-f6a5677e8338': {
    name: 'Fein gehackte Tomaten',
    nameEn: 'Finely chopped tomatoes',
  },
  '7bd2cd4c-5c95-55d4-b6f6-6fdc15bacd04': { name: 'Tomatenmark', nameEn: 'Tomato paste' },
  '669fa5f9-cfe3-5c78-af75-964c9326efd8': { name: 'Zwiebeln', nameEn: 'Onions' },
  '2d5e8b74-f732-5ebb-bb29-87ad85bae5ea': { name: 'Knoblauch', nameEn: 'Garlic' },
  'ba00e36d-2a23-5607-b809-9b6f72d14e9d': {
    name: 'Natives Olivenöl Extra',
    nameEn: 'Extra virgin olive oil',
  },
  '2a1683a5-a292-5e88-b373-cf8d39b846be': { name: 'Jod Salz', nameEn: 'Iodized salt' },
  '869764ff-4322-5315-b401-d69d0da91252': { name: 'Spaghetti', nameEn: 'Spaghetti' },
  'd8fa049a-69b6-5519-bad9-5df38dbb11f0': { name: 'Äpfel', nameEn: 'Apples' },
  '7b419bb0-be87-5005-b0c6-4225c701d31d': {
    name: 'Weizenmehl 405',
    nameEn: 'Wheat flour type 405',
  },
  '9c1838fa-5ef3-58a4-a683-306cdcacc40e': { name: 'Butter', nameEn: 'Butter' },
  'd6a5a3dd-7f38-5627-8b30-e270a5a5fb96': { name: 'Zucker', nameEn: 'Sugar' },
  'b1210958-463a-585d-9c5d-373cc45981dc': { name: 'Rote Linsen', nameEn: 'Red lentils' },
  '297f392c-c806-5f90-b2b2-b2b54d055ca7': {
    name: 'Karotten-Scheiben',
    nameEn: 'Sliced carrots',
  },
  '061b09fe-9c2a-5a23-94c8-1c610861159f': {
    name: 'Kartoffeln vorwiegend festkochend',
    nameEn: 'Mostly waxy potatoes',
  },
};

type Translation = {
  titleEn: string;
  componentNames: Record<string, string>;
  itemNames: Record<string, string>;
  steps: Record<number, string>;
  instructionsEn?: string;
};

const translations: Record<PilotSlug, Translation> = {
  'bananen-porridge': {
    titleEn: 'Banana Porridge',
    componentNames: { zutaten: 'Ingredients' },
    itemNames: {},
    steps: {
      0: 'Bring the oats and milk to a boil in a pot. Leave them to thicken over low heat.',
      1: 'Mash the banana and stir it in.',
      2: 'Sweeten with honey and serve.',
    },
  },
  'linsensuppe-mit-karotten': {
    titleEn: 'Lentil Soup with Carrots',
    componentNames: { zutaten: 'Ingredients' },
    itemNames: {},
    steps: {
      0: 'Dice the carrots and potatoes.',
      1: 'Briefly sauté everything with the lentils in olive oil.',
      2: 'Stir in the tomato paste. Cover with water and bring to a boil.',
      3: 'Simmer for 20 minutes and season with salt.',
    },
  },
  'spaghetti-bolognese': {
    titleEn: 'Spaghetti Bolognese',
    componentNames: { sauce: 'Sauce', nudeln: 'Pasta' },
    itemNames: {},
    steps: {
      0: 'Finely dice the onion and garlic. Sweat them in olive oil until translucent.',
      1: 'Add the ground meat and fry it, breaking it up.',
      2: 'Briefly toast the tomato paste, then pour in the chopped tomatoes.',
      3: 'Simmer the sauce for 20 minutes and season with salt.',
      4: 'Cook the spaghetti in salted water until al dente. Drain and serve with the sauce.',
    },
  },
  'apfel-crumble': {
    titleEn: 'Apple Crumble',
    componentNames: { apfel: 'Apples', streusel: 'Crumble topping' },
    itemNames: {},
    steps: {
      0: 'Peel and core the apples, dice them, and place them in a baking dish.',
      1: 'Knead the flour, oats, sugar, and butter into a crumble topping.',
      2: 'Spread the topping over the apples.',
      3: 'Bake at 180°C for about 30 minutes.',
    },
  },
  'mediterrane-gemuese-lasagne-beispiel': {
    titleEn: 'Mediterranean Vegetable Lasagna',
    componentNames: {
      tomatensauce: 'Tomato sauce',
      'roasted-vegetables': 'Roasted vegetables',
      'pasta-topping': 'Pasta and cheese',
    },
    itemNames: {
      'olive-oil': 'Olive oil',
      onion: 'Onion',
      garlic: 'Garlic',
      tomatoes: 'Peeled tomatoes',
      basil: 'Basil',
      'sauce-salt': 'Salt',
      zucchini: 'Zucchini',
      eggplant: 'Eggplant',
      spinach: 'Baby spinach',
      'vegetable-oil': 'Olive oil for roasting',
      pepper: 'Black pepper',
      'lasagna-sheets': 'Lasagna sheets',
      ricotta: 'Ricotta',
      mozzarella: 'Grated mozzarella',
      parmesan: 'Parmesan',
    },
    instructionsEn:
      'An aromatic vegetable lasagna with roasted vegetables, seasoned tomato sauce, and a golden cheese crust.',
    steps: {
      0: 'Preheat the oven to 220°C, using top and bottom heat. Line two baking trays with parchment paper.',
      1: 'Wash the zucchini and eggplant, halve them lengthwise, and cut them into even slices.',
      2: 'Toss the vegetables with olive oil and pepper. Spread them over the trays.',
      3: 'Roast the zucchini and eggplant in the hot oven until the edges are browned and the slices are soft.',
      4: 'Meanwhile, finely dice the onion and garlic. Roughly tear the basil leaves.',
      5: 'Heat the olive oil in a pot. Sweat the onion and garlic until translucent.',
      6: 'Add the tomatoes, salt, and half of the basil. Simmer the sauce uncovered until reduced.',
      7: 'Pre-cook the lasagna sheets in salted water according to the package directions. Lay them separately on a towel.',
      8: 'Spread a thin layer of tomato sauce in the dish and cover it with lasagna sheets.',
      9: 'Spread roasted vegetables, spinach, and ricotta over the top. Repeat the layers until everything is used.',
      10: 'Finish with the remaining sauce. Sprinkle mozzarella and Parmesan evenly over the top.',
      11: 'Bake the lasagna until golden brown. Let it rest briefly, then garnish with basil.',
    },
  },
};

const imageAlts: Record<string, { alt: string; altEn: string }> = {
  'assets/rezepte/bananen-porridge.jpg': {
    alt: 'Haferbrei mit Bananenscheiben und Honig in einer Schale.',
    altEn: 'A bowl of oatmeal topped with banana slices and honey.',
  },
  'assets/rezepte/linsensuppe-mit-karotten.jpg': {
    alt: 'Linsensuppe mit Karottenstücken in einer Schale.',
    altEn: 'A bowl of lentil soup with pieces of carrot.',
  },
  'assets/rezepte/spaghetti-bolognese.jpg': {
    alt: 'Spaghetti mit Hackfleisch-Tomatensoße und geriebenem Käse.',
    altEn: 'Spaghetti with ground meat tomato sauce and grated cheese.',
  },
  'assets/rezepte/apfel-crumble.jpg': {
    alt: 'Gebackener Apfel-Crumble mit goldbraunen Streuseln.',
    altEn: 'Baked apple crumble with golden brown topping.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/cover.jpg': {
    alt: 'Mediterrane Gemüse-Lasagne mit Tomatensoße, Gemüse, Käse und Basilikum.',
    altEn: 'Mediterranean vegetable lasagna with tomato sauce, vegetables, cheese, and basil.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-01.jpg': {
    alt: 'Geschnittene Zwiebel und Knoblauch neben Zucchini und Aubergine auf einem Brett.',
    altEn: 'Cut onion and garlic beside zucchini and eggplant on a cutting board.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-02.jpg': {
    alt: 'Geschnittene Zucchini und Aubergine auf einem Brett.',
    altEn: 'Cut zucchini and eggplant on a cutting board.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-03.jpg': {
    alt: 'Feine Zwiebelwürfel werden im Öl glasig.',
    altEn: 'Finely diced onion turning translucent in oil.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-04.jpg': {
    alt: 'Geröstete Zucchini- und Auberginenscheiben auf einem Blech.',
    altEn: 'Roasted zucchini and eggplant slices on a tray.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-05.jpg': {
    alt: 'Tomatensoße mit Basilikum in einem Topf.',
    altEn: 'Tomato sauce with basil in a pot.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-06.jpg': {
    alt: 'Lasagneplatten kochen in einem Topf mit Wasser.',
    altEn: 'Lasagna sheets cooking in a pot of water.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-07.jpg': {
    alt: 'Gekochte Lasagneplatten liegen getrennt auf einem Tuch.',
    altEn: 'Cooked lasagna sheets laid separately on a towel.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-08.jpg': {
    alt: 'Die erste Lasagneschicht mit Tomatensoße und Gemüse in einer Form.',
    altEn: 'The first lasagna layer with tomato sauce and vegetables in a baking dish.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-09.jpg': {
    alt: 'Eine ungebackene Lasagne mit Gemüse und heller Käseschicht.',
    altEn: 'Unbaked vegetable lasagna with a pale cheese layer.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-10.jpg': {
    alt: 'Abgedeckte Lasagne steht im Backofen.',
    altEn: 'Covered lasagna in the oven.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-11.jpg': {
    alt: 'Goldbraun gebackene Gemüse-Lasagne in einer Form.',
    altEn: 'Golden brown baked vegetable lasagna in a dish.',
  },
  'tools/batch-import/example-assets/mediterranean-vegetable-lasagna/step-12.jpg': {
    alt: 'Ein Stück Gemüse-Lasagne mit Basilikum auf einem Teller.',
    altEn: 'A piece of vegetable lasagna with basil on a plate.',
  },
};

export const pilotSources = [
  {
    externalId: 'template:318a277c-4061-5ee9-8939-63839491ab4f',
    slug: 'bananen-porridge',
    kind: 'catalog-v2',
    file: 'tools/batch-import/catalog.v2.json',
  },
  {
    externalId: 'template:a1153937-1594-5402-b180-1ef70fbeb660',
    slug: 'linsensuppe-mit-karotten',
    kind: 'catalog-v2',
    file: 'tools/batch-import/catalog.v2.json',
  },
  {
    externalId: 'template:8d4bae92-90b5-5150-8647-2a96e5c38b7f',
    slug: 'spaghetti-bolognese',
    kind: 'catalog-v2',
    file: 'tools/batch-import/catalog.v2.json',
  },
  {
    externalId: 'template:99fc2ade-065a-5b99-bee4-b5a07e7686b1',
    slug: 'apfel-crumble',
    kind: 'catalog-v2',
    file: 'tools/batch-import/catalog.v2.json',
  },
  {
    externalId: 'fam-example-mediterrane-lasagne-001',
    slug: 'mediterrane-gemuese-lasagne-beispiel',
    kind: 'example',
    file: 'tools/batch-import/examples/mediterrane-gemuese-lasagne.json',
  },
] as const satisfies ReadonlyArray<{
  externalId: string;
  slug: PilotSlug;
  kind: PilotRecipe['provenance']['kind'];
  file: string;
}>;

const candidateProductIds: Record<string, string[]> = {
  'olive-oil': ['ba00e36d-2a23-5607-b809-9b6f72d14e9d'],
  onion: ['669fa5f9-cfe3-5c78-af75-964c9326efd8'],
  garlic: ['2d5e8b74-f732-5ebb-bb29-87ad85bae5ea'],
  'sauce-salt': ['2a1683a5-a292-5e88-b373-cf8d39b846be'],
  'vegetable-oil': ['ba00e36d-2a23-5607-b809-9b6f72d14e9d'],
};

const stepKey = (slug: PilotSlug, position: number) => `${slug}-step-${position + 1}`;

// null überspringt widersprüchliche Motive. Unbekannte Dateien erfordern eine neue Sichtprüfung.
const lasagnaEditorialImageAssignments: Readonly<Record<string, string | null>> = {
  'step-01.jpg': null,
  'step-02.jpg': null,
  'step-03.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-6',
  'step-04.jpg': null,
  'step-05.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-7',
  'step-06.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-8',
  'step-07.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-8',
  'step-08.jpg': null,
  'step-09.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-11',
  'step-10.jpg': null,
  'step-11.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-12',
  'step-12.jpg': 'mediterrane-gemuese-lasagne-beispiel-step-12',
};

const extraIngredientReferences: Readonly<Record<number, readonly string[]>> = {
  2: ['zucchini', 'eggplant'],
  7: ['sauce-salt'],
  10: ['tomatoes'],
};

function itemLabel(item: BatchRecipe['components'][number]['items'][number], slug: PilotSlug) {
  const mapped = item.productId ? productLabels[item.productId] : undefined;
  const name = item.ingredientName ?? mapped?.name;
  const nameEn = translations[slug].itemNames[item.key] ?? mapped?.nameEn;
  if (!name || !nameEn) {
    throw new Error(`Pilot ingredient has no bilingual label: ${slug}/${item.key}`);
  }
  return { name, nameEn };
}

function imageAsset(
  path: string,
  kind: PilotImage['kind'],
  key: string,
  linkedStepKey: string | null,
  sourceLicense: string | null = null,
): PilotImage {
  const alt = imageAlts[path];
  if (!alt) throw new Error(`Pilot image has no alt text: ${path}`);
  return { key, kind, stepKey: linkedStepKey, path, ...alt, license: sourceLicense };
}

function recipeIssues(recipe: BatchRecipe, slug: PilotSlug): PilotIssue[] {
  const issues: PilotIssue[] = [];
  for (const component of recipe.components) {
    for (const item of component.items) {
      if (!item.productId) {
        const candidates = candidateProductIds[item.key] ?? [];
        issues.push({
          code: 'unmapped_product',
          itemKey: item.key,
          detail: candidates.length
            ? 'Die Quelle enthält keine productId. Mögliche lokale Produkte sind Kandidaten, keine bestätigte Zuordnung.'
            : 'Die Quelle enthält keine productId. Die Produktzuordnung bleibt offen.',
          candidateProductIds: candidates,
        });
      }
      if (item.unit === 'g' && item.quantity !== undefined && item.grams !== item.quantity) {
        issues.push({
          code: 'quantity_unit_mismatch',
          itemKey: item.key,
          detail: `Quelle nennt ${item.quantity} g als Menge und ${item.grams} g als Gesamtgewicht.`,
        });
      }
    }
  }
  if (slug === 'mediterrane-gemuese-lasagne-beispiel') {
    issues.push({
      code: 'image_step_mapping',
      stepPosition: 0,
      detail:
        'step-01.jpg zeigt vorbereitetes Gemüse. Quellschritt 1 beschreibt nur das Vorheizen. Zuordnung nicht geändert.',
    });
  }
  return issues;
}

function toPilotRecipe(recipe: BatchRecipe, source: (typeof pilotSources)[number]): PilotRecipe {
  const translation = translations[source.slug];
  const orderedComponents = [...recipe.components].sort((a, b) => a.position - b.position);
  const items = orderedComponents.flatMap((component) =>
    [...component.items].sort((a, b) => a.position - b.position),
  );
  const stepKeys = new Map<number, string>();
  const orderedSteps = [...recipe.steps].sort((a, b) => a.position - b.position);
  for (const step of orderedSteps) stepKeys.set(step.position, stepKey(source.slug, step.position));

  const images: PilotImage[] = [];
  if (recipe.cover) {
    images.push(imageAsset(recipe.cover, 'cover', `${source.slug}-cover`, null));
  }
  for (const step of orderedSteps) {
    for (const [imageIndex, path] of (step.images ?? []).entries()) {
      images.push(
        imageAsset(
          path,
          'step',
          `${source.slug}-step-${step.position + 1}-image-${imageIndex + 1}`,
          stepKeys.get(step.position) ?? null,
        ),
      );
    }
  }
  for (const image of recipe.images ?? []) {
    if (image.localPath) {
      images.push(
        imageAsset(
          image.localPath,
          'step',
          `${source.slug}-image-${image.position + 1}`,
          null,
          image.license ?? null,
        ),
      );
    }
  }

  const draft: Draft = {
    base: {
      title: recipe.title,
      titleEn: translation.titleEn,
      ...(recipe.instructions ? { instructions: recipe.instructions } : {}),
      ...(translation.instructionsEn ? { instructionsEn: translation.instructionsEn } : {}),
      defaultServings: recipe.defaultServings,
      prepTimeMinutes: recipe.prepTimeMinutes ?? null,
      cookTimeMinutes: recipe.cookTimeMinutes ?? null,
      source: recipe.sourceUrl ?? '',
      license: '',
    },
    components: orderedComponents.map((component) => {
      const nameEn = translation.componentNames[component.key];
      if (!nameEn) {
        throw new Error(`Pilot component has no English name: ${source.slug}/${component.key}`);
      }
      return {
        key: component.key,
        name: component.name,
        nameEn,
        ...(component.servingGrams !== undefined ? { servingGrams: component.servingGrams } : {}),
        items: [...component.items]
          .sort((a, b) => a.position - b.position)
          .map((item) => {
            const label = itemLabel(item, source.slug);
            return {
              key: item.key,
              ingredientName: label.name,
              ingredientNameEn: label.nameEn,
              productId: item.productId ?? null,
              quantity: item.quantity ?? null,
              ...(item.grams !== undefined ? { grams: item.grams } : {}),
              unit: item.unit,
              optional: item.optional,
              note: item.source_note ?? '',
              noteEn: '',
            };
          }),
      };
    }),
    steps: orderedSteps.map((step) => {
      const stepTextEn = translation.steps[step.position];
      if (!stepTextEn)
        throw new Error(`Pilot step has no English text: ${source.slug}/${step.position}`);
      const references = (step.ingredientKeys ?? []).map((itemKey) => ({
        type: 'ingredient' as const,
        itemKey,
        quantity: null,
        referenceOnly: true as const,
      }));
      return {
        key: stepKeys.get(step.position) ?? stepKey(source.slug, step.position),
        timerMinutes: step.timerMinutes ?? null,
        segments: [{ type: 'text' as const, de: step.text, en: stepTextEn }, ...references],
      };
    }),
    images: [],
  };

  return {
    externalId: source.externalId,
    slug: source.slug,
    draft,
    provenance: { kind: source.kind, file: source.file, englishReview: 'unreviewed' },
    sourceRecord: recipe,
    imageAssets: images,
    issues: recipeIssues(recipe, source.slug),
  };
}

export function preparePilotRecipes(catalog: Batch, examples: Batch): PilotRecipe[] {
  const catalogRecipes = new Map(catalog.recipes.map((recipe) => [recipe.externalId, recipe]));
  const exampleRecipes = new Map(examples.recipes.map((recipe) => [recipe.externalId, recipe]));
  return pilotSources.map((source) => {
    const record = (source.kind === 'catalog-v2' ? catalogRecipes : exampleRecipes).get(
      source.externalId,
    );
    if (!record || record.slug !== source.slug) {
      throw new Error(`Pilot source is missing or changed: ${source.externalId}`);
    }
    return toPilotRecipe(record, source);
  });
}

export function applyPilotEditorialCorrections(recipe: PilotRecipe): PilotEditorialData {
  const draft = structuredClone(recipe.draft);
  if (recipe.slug === 'mediterrane-gemuese-lasagne-beispiel') {
    for (const component of draft.components) {
      for (const item of component.items) {
        const productId = lasagnaProducts[item.key]?.id;
        if (!productId) {
          throw new Error(`Lasagne pilot item has no product mapping: ${item.key}`);
        }
        item.productId = productId;
        if (item.key === 'olive-oil') {
          item.quantity = 30;
          item.unit = 'g';
          item.grams = 30;
        } else if (item.key === 'basil') {
          item.quantity = 10;
          item.unit = 'g';
          item.grams = 10;
        } else if (item.key === 'mozzarella') {
          item.quantity = 200;
          item.unit = 'g';
          item.grams = 200;
        }
      }
    }
    for (const [position, step] of draft.steps.entries()) {
      const currentKeys = new Set(
        step.segments.flatMap((segment) =>
          segment.type === 'ingredient' ? [segment.itemKey] : [],
        ),
      );
      const additionalSegments = (extraIngredientReferences[position] ?? [])
        .filter((itemKey) => !currentKeys.has(itemKey))
        .map((itemKey) => ({
          type: 'ingredient' as const,
          itemKey,
          quantity: null,
          referenceOnly: true as const,
        }));
      step.segments.push(...additionalSegments);
    }
  }

  const imageAssets = recipe.imageAssets.flatMap((asset) => {
    if (recipe.slug !== 'mediterrane-gemuese-lasagne-beispiel' || asset.kind !== 'step') {
      return [{ ...asset }];
    }
    const fileName = asset.path.split('/').at(-1);
    const correctedStepKey = fileName ? lasagnaEditorialImageAssignments[fileName] : undefined;
    if (correctedStepKey === null) return [];
    if (!correctedStepKey) {
      throw new Error(`Lasagne pilot image has no corrected step: ${asset.path}`);
    }
    return [{ ...asset, stepKey: correctedStepKey }];
  });

  return { draft, imageAssets };
}

export function loadPilotRecipes(): PilotRecipe[] {
  const catalog = batchSchema.parse(catalogV2);
  const examples = batchSchema.parse(lasagnaExample);
  return preparePilotRecipes(catalog, examples);
}
