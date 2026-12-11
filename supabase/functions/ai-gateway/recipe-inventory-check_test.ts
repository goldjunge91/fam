import { assertEquals } from 'jsr:@std/assert@1';
import {
  checkRecipeInventory,
  checkSavedRecipeInventory,
  decodeInventoryAmount,
  inventoryAmountInUnit,
  linkExactInventoryLotReferences,
  type RecipeInventoryLot,
} from './recipe-inventory-check.ts';

const TOMATO: RecipeInventoryLot = {
  lotId: 'tomato',
  normalizedName: 'Passierte Tomaten',
  quantity: 1,
  unit: 'package',
  packageSize: 500,
  packageSizeUnit: 'g',
};

Deno.test('decodes stored thousandths without guessing malformed values', () => {
  assertEquals(decodeInventoryAmount(1000), 1);
  assertEquals(decodeInventoryAmount('1250'), 1.25);
  assertEquals(decodeInventoryAmount(500000), 500);
  assertEquals(decodeInventoryAmount(0), 0);
  for (const invalid of [null, undefined, -1, 1.2, Infinity, '1.2', '', 'NaN']) {
    assertEquals(decodeInventoryAmount(invalid), null);
  }
});

Deno.test('converts only compatible dimensions and documented package contents', () => {
  assertEquals(inventoryAmountInUnit(TOMATO, 'kg'), 0.5);
  assertEquals(inventoryAmountInUnit(TOMATO, 'Gramm'), 500);
  assertEquals(inventoryAmountInUnit(TOMATO, 'package'), 1);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, unit: 'kg', quantity: 1.5 }, 'g'), 1500);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, unit: 'l', quantity: 0.5 }, 'ml'), 500);
  assertEquals(
    inventoryAmountInUnit({ ...TOMATO, packageSize: 6, packageSizeUnit: 'piece' }, 'Stück'),
    6,
  );
  assertEquals(inventoryAmountInUnit(TOMATO, 'ml'), null);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, packageSize: null }, 'g'), null);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, unit: 'piece' }, 'g'), null);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, quantity: null }, 'g'), null);
  assertEquals(inventoryAmountInUnit({ ...TOMATO, packageSize: -1 }, 'g'), null);
  assertEquals(inventoryAmountInUnit(TOMATO, 'cup'), null);
});

Deno.test('reports exact sufficiency and shortages in the recipe unit', () => {
  const check = (quantity: number) =>
    checkRecipeInventory([{
      name: TOMATO.normalizedName,
      quantity,
      unit: 'g',
      inventoryLotId: TOMATO.lotId,
    }], [TOMATO]);
  assertEquals(check(500), {
    ok: true,
    checks: [{
      status: 'sufficient',
      availableQuantity: 500,
      missingQuantity: 0,
      unit: 'g',
    }],
  });
  assertEquals(check(750), {
    ok: true,
    checks: [{
      status: 'insufficient',
      availableQuantity: 500,
      missingQuantity: 250,
      unit: 'g',
    }],
  });
});

Deno.test('reserves repeated references so two lines cannot reuse the same stock', () => {
  const ingredient = {
    name: TOMATO.normalizedName,
    quantity: 300,
    unit: 'g',
    inventoryLotId: TOMATO.lotId,
  };
  assertEquals(checkRecipeInventory([ingredient, ingredient], [TOMATO]), {
    ok: true,
    checks: [
      { status: 'sufficient', availableQuantity: 500, missingQuantity: 0, unit: 'g' },
      { status: 'insufficient', availableQuantity: 200, missingQuantity: 100, unit: 'g' },
    ],
  });
});

Deno.test('reserves saved recipe stock across repeated ingredient rows and unit aliases', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { name: 'Tomate', quantity: 2, unit: 'piece' },
      { name: ' tomate ', quantity: 2, unit: 'Stück' },
    ], [{ ...TOMATO, normalizedName: 'Tomate', quantity: 2, unit: 'piece' }]),
    [
      { status: 'sufficient', availableQuantity: 2, missingQuantity: 0, unit: 'piece' },
      { status: 'insufficient', availableQuantity: 0, missingQuantity: 2, unit: 'Stück' },
    ],
  );
});

Deno.test('known saved recipe stock proves sufficiency despite an unknown matching lot', () => {
  const lots = [
    { ...TOMATO, normalizedName: 'Tomate', quantity: 2, unit: 'piece' },
    { ...TOMATO, lotId: 'tomato-unknown', normalizedName: 'Tomate', quantity: null, unit: 'piece' },
  ];
  assertEquals(
    checkSavedRecipeInventory([
      { name: 'Tomate', quantity: 1, unit: 'piece' },
    ], lots),
    [
      { status: 'sufficient', availableQuantity: 2, missingQuantity: 0, unit: 'piece' },
    ],
  );
  assertEquals(
    checkSavedRecipeInventory([
      { name: 'Tomate', quantity: 3, unit: 'piece' },
    ], lots),
    [
      { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
    ],
  );
});

Deno.test('converts and reserves mixed saved recipe package and content amounts', () => {
  const twoTomatoPackages = { ...TOMATO, quantity: 2 };
  assertEquals(
    checkSavedRecipeInventory([
      { name: TOMATO.normalizedName, quantity: 1, unit: 'package' },
      { name: TOMATO.normalizedName, quantity: 100, unit: 'g' },
    ], [twoTomatoPackages]),
    [
      { status: 'sufficient', availableQuantity: 2, missingQuantity: 0, unit: 'package' },
      { status: 'sufficient', availableQuantity: 500, missingQuantity: 0, unit: 'g' },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { name: TOMATO.normalizedName, quantity: 1, unit: 'package' },
      { name: TOMATO.normalizedName, quantity: 600, unit: 'g' },
    ], [twoTomatoPackages]),
    [
      { status: 'sufficient', availableQuantity: 2, missingQuantity: 0, unit: 'package' },
      { status: 'insufficient', availableQuantity: 500, missingQuantity: 100, unit: 'g' },
    ],
  );
});

Deno.test('keeps mixed saved recipe dimensions unknown when package contents disagree', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { name: TOMATO.normalizedName, quantity: 1, unit: 'package' },
      { name: TOMATO.normalizedName, quantity: 100, unit: 'g' },
    ], [
      { ...TOMATO, lotId: 'tomato-1', quantity: 1 },
      { ...TOMATO, lotId: 'tomato-2', quantity: 1, packageSize: 400 },
    ]),
    [
      { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
      { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
    ],
  );
});

Deno.test('keeps unknown amounts distinct from unlinked ingredients', () => {
  assertEquals(
    checkRecipeInventory([
      { name: TOMATO.normalizedName, quantity: 500, unit: 'g', inventoryLotId: TOMATO.lotId },
      { name: 'Zwiebel', quantity: 1, unit: 'piece', inventoryLotId: null },
    ], [{ ...TOMATO, packageSize: null }]),
    {
      ok: true,
      checks: [
        { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
        { status: 'unlinked', availableQuantity: null, missingQuantity: null, unit: null },
      ],
    },
  );
  assertEquals(
    checkRecipeInventory([
      {
        name: TOMATO.normalizedName,
        quantity: null,
        unit: 'package',
        inventoryLotId: TOMATO.lotId,
      },
      { name: TOMATO.normalizedName, quantity: 1, unit: 'package', inventoryLotId: TOMATO.lotId },
    ], [TOMATO]),
    {
      ok: true,
      checks: [
        { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
        { status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null },
      ],
    },
  );
});

Deno.test('rejects invented or mismatched lot references', () => {
  for (
    const ingredient of [
      { name: TOMATO.normalizedName, quantity: 1, unit: 'package', inventoryLotId: 'foreign-lot' },
      { name: 'Zwiebel', quantity: 1, unit: 'package', inventoryLotId: TOMATO.lotId },
    ]
  ) {
    assertEquals(checkRecipeInventory([ingredient], [TOMATO]), {
      ok: false,
      error: 'invalid_inventory_reference',
    });
  }
});

Deno.test('requires the exact lot id when an ingredient name exists in stock', () => {
  assertEquals(
    checkRecipeInventory([{
      name: ' passierte tomaten ',
      quantity: 1,
      unit: 'package',
      inventoryLotId: null,
    }], [TOMATO]),
    {
      ok: false,
      error: 'inventory_reference_required',
    },
  );
});

Deno.test('links exact names to one or all matching lot ids', () => {
  const ingredients = [
    { name: ' passierte tomaten ', quantity: 300, unit: 'g', inventoryLotId: null },
    { name: 'Zwiebel', quantity: 1, unit: 'piece', inventoryLotId: null },
    { name: 'Tomate', quantity: 1, unit: 'piece', inventoryLotId: null },
  ];
  const lots = [
    TOMATO,
    { ...TOMATO, lotId: 'tomato-second' },
  ];

  assertEquals(linkExactInventoryLotReferences(ingredients, [TOMATO]), [
    { ...ingredients[0]!, inventoryLotId: 'tomato' },
    ingredients[1],
    ingredients[2],
  ]);
  assertEquals(linkExactInventoryLotReferences(ingredients, lots), [
    { ...ingredients[0]!, inventoryLotIds: ['tomato', 'tomato-second'] },
    ingredients[1],
    ingredients[2],
  ]);
});

Deno.test('aggregates two exact compatible lots and keeps incompatible totals unknown', () => {
  const spinachLots: RecipeInventoryLot[] = [
    { lotId: 'spinach-a', normalizedName: 'Blattspinat', quantity: 120, unit: 'g' },
    { lotId: 'spinach-b', normalizedName: 'Blattspinat', quantity: 80, unit: 'g' },
  ];
  const spinachIngredients = linkExactInventoryLotReferences([
    { name: 'Blattspinat', quantity: 150, unit: 'g', inventoryLotId: null },
    { name: 'Blattspinat', quantity: 100, unit: 'g', inventoryLotId: null },
  ], spinachLots);
  assertEquals(checkRecipeInventory(spinachIngredients, spinachLots), {
    ok: true,
    checks: [
      { status: 'sufficient', availableQuantity: 200, missingQuantity: 0, unit: 'g' },
      { status: 'insufficient', availableQuantity: 50, missingQuantity: 50, unit: 'g' },
    ],
  });

  const mixedUnitLots: RecipeInventoryLot[] = [
    { lotId: 'milk-volume', normalizedName: 'Milch', quantity: 400, unit: 'ml' },
    { lotId: 'milk-package', normalizedName: 'Milch', quantity: 1, unit: 'package' },
  ];
  const milk = linkExactInventoryLotReferences([
    { name: 'Milch', quantity: 500, unit: 'ml', inventoryLotId: null },
  ], mixedUnitLots);
  assertEquals(checkRecipeInventory(milk, mixedUnitLots), {
    ok: true,
    checks: [{ status: 'unknown', availableQuantity: null, missingQuantity: null, unit: null }],
  });
});
