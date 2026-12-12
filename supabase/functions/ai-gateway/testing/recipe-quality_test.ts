import { assertEquals } from 'jsr:@std/assert@1';

import { measureRecipeDraftQuality } from './recipe-quality.ts';

Deno.test('measures the weak potato draft with a repeatable baseline', () => {
  assertEquals(
    measureRecipeDraftQuality({
      language: 'de',
      title: 'Kartoffeln, Karotten',
      ingredientNames: [
        'Kartoffeln',
        'Karotten',
        'Zwiebeln',
        'Olivenöl',
        'Eier',
        'Salz',
        'Schwarzgeriebener Pfeffer',
      ],
      steps: [
        'Bereite Kartoffeln, Karotten, Zwiebeln vor.',
        'Schneide Zwiebeln, Karotten, Kartoffeln klein.',
        'Erhitze Olivenöl.',
        'Gare Zwiebeln, Karotten, Olivenöl, bis alles gar ist.',
        'Vermische Kartoffeln, Salz, Schwarzgeriebener Pfeffer.',
        'Gare Kartoffeln, Karotten, Zwiebeln, Olivenöl, Eier, Salz, Schwarzgeriebener Pfeffer, bis alles gar ist.',
        'Serviere Kartoffeln, Karotten, Zwiebeln, Olivenöl, Eier, Salz, Schwarzgeriebener Pfeffer.',
      ],
    }),
    {
      hasDishTitle: false,
      concreteStepCount: 0,
      observableDonenessCueCount: 0,
      completeIngredientListStepCount: 2,
    },
  );
});

Deno.test('measures a non-potato English stew without rewarding generic preparation', () => {
  assertEquals(
    measureRecipeDraftQuality({
      language: 'en',
      title: 'Lentil and spinach stew',
      ingredientNames: ['Lentils', 'Spinach', 'Onion', 'Salt'],
      steps: [
        'Prepare the ingredients.',
        'Chop the onion into small pieces.',
        'Simmer the lentils and spinach gently until tender.',
        'Serve warm.',
      ],
    }),
    {
      hasDishTitle: true,
      concreteStepCount: 2,
      observableDonenessCueCount: 1,
      completeIngredientListStepCount: 0,
    },
  );
});

Deno.test('recognizes the scrambled egg dish title from the English simulator draft', () => {
  assertEquals(
    measureRecipeDraftQuality({
      language: 'en',
      title: 'Scrambled eggs with Kartoffeln, Karotten and Zwiebeln',
      ingredientNames: ['Kartoffeln', 'Karotten', 'Zwiebeln', 'Eier', 'Olivenöl'],
      steps: ['Prepare the ingredients.', 'Serve the skillet hot.'],
    }).hasDishTitle,
    true,
  );
});
