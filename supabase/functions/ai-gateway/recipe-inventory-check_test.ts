import { assertEquals } from 'jsr:@std/assert@1';
import {
  checkRecipeInventory,
  checkSavedRecipeInventory,
  decodeInventoryAmount,
  hasCompleteRecipeInventoryCoverage,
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
      {
        status: 'sufficient',
        availableQuantity: 2,
        missingQuantity: 0,
        unit: 'piece',
        isLowerBound: true,
      },
    ],
  );
  assertEquals(
    checkSavedRecipeInventory([
      { name: 'Tomate', quantity: 3, unit: 'piece' },
    ], lots),
    [{
      status: 'unknown',
      availableQuantity: 2,
      missingQuantity: null,
      unit: 'piece',
      isLowerBound: true,
    }],
  );
});

Deno.test('excluded past-date items prevent an exact saved-recipe shortage', () => {
  assertEquals(
    checkSavedRecipeInventory(
      [{ name: 'Eier', quantity: 2, unit: 'piece' }],
      [],
      { pastDateLotsExcluded: 1 },
    ),
    [{
      status: 'unknown',
      availableQuantity: 0,
      missingQuantity: null,
      unit: 'piece',
      isLowerBound: true,
    }],
  );
});

Deno.test('names incompatible inventory units when a stock comparison is uncertain', () => {
  const eggs = {
    lotId: 'eggs',
    normalizedName: 'Eier',
    quantity: 4,
    unit: 'piece',
  };
  assertEquals(
    checkSavedRecipeInventory([{ name: 'Eier', quantity: 200, unit: 'g' }], [eggs]),
    [{
      status: 'unknown',
      availableQuantity: null,
      missingQuantity: null,
      unit: null,
      incompatibleUnits: ['piece'],
    }],
  );
  assertEquals(
    checkRecipeInventory([{
      name: 'Eier',
      quantity: 200,
      unit: 'g',
      inventoryLotId: eggs.lotId,
    }], [eggs]),
    {
      ok: true,
      checks: [{
        status: 'unknown',
        availableQuantity: null,
        missingQuantity: null,
        unit: null,
        incompatibleUnits: ['piece'],
      }],
    },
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
    checks: [{
      status: 'unknown',
      availableQuantity: 400,
      missingQuantity: null,
      unit: 'ml',
      isLowerBound: true,
    }],
  });
});

Deno.test('keeps known amounts as lower bounds when a lot has no usable conversion', () => {
  const lots: RecipeInventoryLot[] = [
    { ...TOMATO, lotId: 'tomato-known', quantity: 350, unit: 'g' },
    {
      ...TOMATO,
      lotId: 'tomato-unknown-package',
      quantity: 1,
      unit: 'package',
      packageSize: null,
      packageSizeUnit: null,
    },
  ];

  assertEquals(
    checkSavedRecipeInventory(
      [{ name: TOMATO.normalizedName, quantity: 300, unit: 'g' }],
      lots,
    ),
    [{
      status: 'sufficient',
      availableQuantity: 350,
      missingQuantity: 0,
      unit: 'g',
      isLowerBound: true,
    }],
  );
  assertEquals(
    checkSavedRecipeInventory(
      [{ name: TOMATO.normalizedName, quantity: 500, unit: 'g' }],
      lots,
    ),
    [{
      status: 'unknown',
      availableQuantity: 350,
      missingQuantity: null,
      unit: 'g',
      isLowerBound: true,
    }],
  );
});

Deno.test('uses visible amounts as lower bounds when inventory coverage is partial', () => {
  const truncated = { scope: 'household' as const, truncated: true, omittedCount: 1 };
  assertEquals(hasCompleteRecipeInventoryCoverage({}), true);
  assertEquals(hasCompleteRecipeInventoryCoverage({ scope: 'selected_lots' }), false);
  assertEquals(hasCompleteRecipeInventoryCoverage({ scope: 'soon_to_use' }), false);
  assertEquals(hasCompleteRecipeInventoryCoverage({ truncated: false, omittedCount: 1 }), false);

  assertEquals(
    checkSavedRecipeInventory(
      [
        { name: TOMATO.normalizedName, quantity: 750, unit: 'g' },
      ],
      [TOMATO],
      truncated,
    ),
    [{
      status: 'unknown',
      availableQuantity: 500,
      missingQuantity: null,
      unit: 'g',
      isLowerBound: true,
    }],
  );
  assertEquals(
    checkSavedRecipeInventory(
      [
        { name: TOMATO.normalizedName, quantity: 300, unit: 'g' },
      ],
      [TOMATO],
      truncated,
    ),
    [{
      status: 'sufficient',
      availableQuantity: 500,
      missingQuantity: 0,
      unit: 'g',
      isLowerBound: true,
    }],
  );
  assertEquals(
    checkSavedRecipeInventory([{ name: 'Zwiebel', quantity: 1, unit: 'piece' }], [], {
      scope: 'selected_lots',
    }),
    [{
      status: 'unknown',
      availableQuantity: 0,
      missingQuantity: null,
      unit: 'piece',
      isLowerBound: true,
    }],
  );
  assertEquals(
    checkSavedRecipeInventory([{ name: 'Zwiebel', quantity: 1, unit: 'piece' }], []),
    [{ status: 'insufficient', availableQuantity: 0, missingQuantity: 1, unit: 'piece' }],
  );

  assertEquals(
    checkRecipeInventory(
      [{
        name: TOMATO.normalizedName,
        quantity: 750,
        unit: 'g',
        inventoryLotId: TOMATO.lotId,
      }],
      [TOMATO],
      truncated,
    ),
    {
      ok: true,
      checks: [{
        status: 'unknown',
        availableQuantity: 500,
        missingQuantity: null,
        unit: 'g',
        isLowerBound: true,
      }],
    },
  );

  assertEquals(
    checkSavedRecipeInventory(
      [{ name: 'Salz', quantity: 1, unit: 'Prise' }],
      [],
      truncated,
    ),
    [{
      status: 'unknown',
      availableQuantity: 0,
      missingQuantity: null,
      unit: 'Prise',
      isLowerBound: true,
    }],
  );
  assertEquals(
    checkRecipeInventory(
      [{ name: 'Salz', quantity: 1, unit: 'Prise', inventoryLotId: null }],
      [],
      truncated,
    ),
    {
      ok: true,
      checks: [{
        status: 'unknown',
        availableQuantity: 0,
        missingQuantity: null,
        unit: 'Prise',
        isLowerBound: true,
      }],
    },
  );
});

Deno.test('saved products use unambiguous exact names on unlinked stock only once', () => {
  const rice = { productId: 'rice', name: 'Reis', quantity: 80, unit: 'g' };
  const lot = { lotId: 'loose', normalizedName: ' REIS ', quantity: 500, unit: 'g' };
  assertEquals(
    checkSavedRecipeInventory([{ ...rice, quantity: 600 }], [
      lot,
      { ...lot, lotId: 'linked', productId: 'rice', quantity: 150 },
    ])[0]?.availableQuantity,
    650,
  );
  const checks = checkSavedRecipeInventory([
    rice,
    { ...rice, productId: null, quantity: 450 },
  ], [lot]);
  assertEquals(checks.map((c) => [c.status, c.availableQuantity, c.missingQuantity]), [
    ['sufficient', 500, 0],
    ['insufficient', 420, 30],
  ]);
  const [spinach] = checkSavedRecipeInventory(
    [{ ...rice, productId: 'greens', name: 'Spinat', quantity: 120 }],
    [{ ...lot, normalizedName: 'Spinat', quantity: 0.35, unit: 'kg' }],
  );
  assertEquals(spinach?.availableQuantity, 350);
  const [mismatch] = checkSavedRecipeInventory([rice], [{ ...lot, unit: 'piece' }]);
  assertEquals(mismatch?.status === 'unknown' && mismatch.incompatibleUnits, ['piece']);
  assertEquals(mismatch?.missingQuantity, null);
  const [partial] = checkSavedRecipeInventory([rice], [{ ...lot, quantity: 50 }], {
    truncated: true,
  });
  assertEquals([partial?.availableQuantity, partial?.missingQuantity], [50, null]);
});

Deno.test('saved products use remaining loose stock across mixed references', () => {
  const rice = { productId: 'rice', name: 'Reis', quantity: 80, unit: 'g' };
  const lot = { lotId: 'loose', normalizedName: 'Reis', quantity: 100, unit: 'g' };
  const checks = checkSavedRecipeInventory([rice, { ...rice, productId: null }], [
    lot,
    { ...lot, lotId: 'linked', productId: 'rice', quantity: 60 },
  ]);
  assertEquals(checks.map((check) => check.status), ['sufficient', 'sufficient']);
});

Deno.test('ambiguous unlinked stock cannot prove a shortage or replace a different product', () => {
  const rice = { productId: 'rice', name: 'Reis', quantity: 80, unit: 'g' };
  const lot = { lotId: 'loose', normalizedName: 'Reis', quantity: 500, unit: 'g' };
  const other = { ...lot, lotId: 'other', productId: 'other-rice' };
  assertEquals(checkSavedRecipeInventory([rice], [other])[0]?.availableQuantity, 0);
  assertEquals(checkSavedRecipeInventory([rice], [other, lot])[0]?.status, 'unknown');
  const both = checkSavedRecipeInventory([rice, { ...rice, productId: 'other-rice' }], [lot]);
  assertEquals(both.map((c) => [c.status, c.missingQuantity]), [
    ['unknown', null],
    ['unknown', null],
  ]);
});

Deno.test('reserves one product lot across product and imported name references', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
    ], [{
      ...TOMATO,
      productId: 'product-tomato',
      normalizedName: 'Tomate',
      quantity: 250,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    }]),
    [
      {
        status: 'sufficient',
        availableQuantity: 250,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'insufficient',
        availableQuantity: 50,
        missingQuantity: 150,
        unit: 'g',
      },
    ],
  );
});

Deno.test('uses unlinked same-name lots after reserving the product-linked lot', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-unlinked',
        productId: null,
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('does not count a renamed product lot twice through its old name', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomaten offen', quantity: 200, unit: 'g' },
    ], [{
      ...TOMATO,
      productId: 'product-tomato',
      normalizedName: 'Tomaten offen',
      quantity: 250,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    }]),
    [
      {
        status: 'sufficient',
        availableQuantity: 250,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'insufficient',
        availableQuantity: 50,
        missingQuantity: 150,
        unit: 'g',
      },
    ],
  );
});

Deno.test('reserves package contents across package and mass recipe lines', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 1, unit: 'package' },
      { productId: null, name: 'Tomate', quantity: 500, unit: 'g' },
    ], [{
      ...TOMATO,
      productId: 'product-tomato',
      normalizedName: 'Tomate',
      quantity: 1,
      unit: 'package',
      packageSize: 500,
      packageSizeUnit: 'g',
    }]),
    [
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
      },
      {
        status: 'insufficient',
        availableQuantity: 0,
        missingQuantity: 500,
        unit: 'g',
      },
    ],
  );
});

Deno.test('keeps exact-name stock available for the narrower ingredient reference', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-renamed',
        productId: 'product-tomato',
        normalizedName: 'Tomaten offen',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('does not reuse a lot after a matching recipe line has unknown demand', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: null, unit: null },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
    ], [{
      ...TOMATO,
      productId: 'product-tomato',
      normalizedName: 'Tomate',
      quantity: 200,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    }]),
    [
      {
        status: 'unknown',
        availableQuantity: null,
        missingQuantity: null,
        unit: null,
      },
      {
        status: 'unknown',
        availableQuantity: null,
        missingQuantity: null,
        unit: null,
      },
    ],
  );
});

Deno.test('reserves an exclusive product lot when two recipe lines have equal lot counts', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-renamed',
        productId: 'product-tomato',
        normalizedName: 'Tomaten offen',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-unlinked-small',
        productId: null,
        normalizedName: 'Tomate',
        quantity: 10,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 210,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 210,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('keeps a package available when known loose stock satisfies another line', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 1, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-package-unknown-size',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
        isLowerBound: true,
      },
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
        isLowerBound: true,
      },
    ],
  );
});

Deno.test('allocates overlapping lots to the recipe lines with the fewest alternatives', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomaten offen', quantity: 10, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-renamed',
        productId: 'product-tomato',
        normalizedName: 'Tomaten offen',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-unlinked',
        productId: null,
        normalizedName: 'Tomate',
        quantity: 10,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-open-unlinked',
        productId: null,
        normalizedName: 'Tomaten offen',
        quantity: 10,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 210,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 210,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 10,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('allocates loose stock before an open package needed by a package line', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 500, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 1, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 500,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'tomato-loose',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 500,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 500,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
        isLowerBound: true,
      },
    ],
  );
});

Deno.test('splits product stock across two constrained name references', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 200, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 150, unit: 'g' },
      { productId: null, name: 'Tomaten offen', quantity: 150, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-renamed',
        productId: 'product-tomato',
        normalizedName: 'Tomaten offen',
        quantity: 200,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-unlinked',
        productId: null,
        normalizedName: 'Tomate',
        quantity: 50,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
      {
        ...TOMATO,
        lotId: 'tomato-open-unlinked',
        productId: null,
        normalizedName: 'Tomaten offen',
        quantity: 50,
        unit: 'g',
        packageSize: null,
        packageSizeUnit: null,
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 200,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 150,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 150,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('assigns shared-name lots after all later product requirements', () => {
  const lots: RecipeInventoryLot[] = [
    {
      ...TOMATO,
      lotId: 'p-a',
      productId: 'product-p',
      normalizedName: 'A',
      quantity: 100,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    },
    {
      ...TOMATO,
      lotId: 'p-b',
      productId: 'product-p',
      normalizedName: 'B',
      quantity: 100,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    },
    {
      ...TOMATO,
      lotId: 'q-a',
      productId: 'product-q',
      normalizedName: 'A',
      quantity: 100,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    },
    {
      ...TOMATO,
      lotId: 'q-c',
      productId: 'product-q',
      normalizedName: 'C',
      quantity: 100,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    },
    {
      ...TOMATO,
      lotId: 'r-c',
      productId: 'product-r',
      normalizedName: 'C',
      quantity: 100,
      unit: 'g',
      packageSize: null,
      packageSizeUnit: null,
    },
  ];
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 100, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 200, unit: 'g' },
      { productId: null, name: 'A', quantity: 100, unit: 'g' },
    ], lots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 200, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 100, unit: 'g' },
      { productId: null, name: 'A', quantity: 100, unit: 'g' },
    ], lots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 200, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 100, unit: 'g' },
      { productId: null, name: 'A', quantity: 100, unit: 'g' },
      { productId: null, name: 'C', quantity: 100, unit: 'g' },
    ], lots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  const unequalLots: RecipeInventoryLot[] = [
    {
      ...TOMATO,
      lotId: 'p-a-unequal',
      productId: 'product-p',
      normalizedName: 'A',
      quantity: 100,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'p-b-unequal',
      productId: 'product-p',
      normalizedName: 'B',
      quantity: 100,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'q-a-unequal',
      productId: 'product-q',
      normalizedName: 'A',
      quantity: 200,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'q-b-unequal',
      productId: 'product-q',
      normalizedName: 'B',
      quantity: 50,
      unit: 'g',
    },
  ];
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 100, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 100, unit: 'g' },
      { productId: null, name: 'A', quantity: 100, unit: 'g' },
      { productId: null, name: 'B', quantity: 150, unit: 'g' },
    ], unequalLots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  const partialLots: RecipeInventoryLot[] = [
    {
      ...TOMATO,
      lotId: 'p-a-partial',
      productId: 'product-p',
      normalizedName: 'A',
      quantity: 200,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'p-b-partial',
      productId: 'product-p',
      normalizedName: 'B',
      quantity: 200,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'q-a-partial',
      productId: 'product-q',
      normalizedName: 'A',
      quantity: 100,
      unit: 'g',
    },
    {
      ...TOMATO,
      lotId: 'q-b-partial',
      productId: 'product-q',
      normalizedName: 'B',
      quantity: 100,
      unit: 'g',
    },
  ];
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 250, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 50, unit: 'g' },
      { productId: null, name: 'A', quantity: 150, unit: 'g' },
      { productId: null, name: 'B', quantity: 150, unit: 'g' },
    ], partialLots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 250, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 50, unit: 'g' },
      { productId: null, name: 'A', quantity: 150, unit: 'g' },
      { productId: null, name: 'B', quantity: 151, unit: 'g' },
    ], partialLots).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'insufficient', missingQuantity: 1 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 250, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 50, unit: 'g' },
      { productId: null, name: 'A', quantity: 150, unit: 'g' },
      { productId: null, name: 'B', quantity: 150, unit: 'g' },
      { productId: null, name: 'Salz', quantity: 10, unit: 'g' },
    ], [
      ...partialLots,
      { ...TOMATO, lotId: 'salt-1', normalizedName: 'Salz', quantity: 1, unit: 'g' },
      { ...TOMATO, lotId: 'salt-2', normalizedName: 'Salz', quantity: 1, unit: 'g' },
      { ...TOMATO, lotId: 'salt-3', normalizedName: 'Salz', quantity: 1, unit: 'g' },
    ]).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'insufficient', missingQuantity: 7 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 250, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 1, unit: 'package' },
      { productId: null, name: 'A', quantity: 150, unit: 'g' },
      { productId: null, name: 'B', quantity: 150, unit: 'g' },
    ], [
      {
        ...TOMATO,
        lotId: 'p-a-pack',
        productId: 'product-p',
        normalizedName: 'A',
        quantity: 4,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'p-b-pack',
        productId: 'product-p',
        normalizedName: 'B',
        quantity: 4,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'q-a-pack',
        productId: 'product-q',
        normalizedName: 'A',
        quantity: 2,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'q-b-pack',
        productId: 'product-q',
        normalizedName: 'B',
        quantity: 2,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
    ]).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-p', name: 'P', quantity: 250, unit: 'g' },
      { productId: 'product-q', name: 'Q', quantity: 1, unit: 'package' },
      { productId: null, name: 'A', quantity: 150, unit: 'g' },
      { productId: null, name: 'B', quantity: 150, unit: 'g' },
    ], [
      {
        ...TOMATO,
        lotId: 'p-a-variable-pack',
        productId: 'product-p',
        normalizedName: 'A',
        quantity: 4,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'p-b-variable-pack',
        productId: 'product-p',
        normalizedName: 'B',
        quantity: 4,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'q-a-variable-pack',
        productId: 'product-q',
        normalizedName: 'A',
        quantity: 1,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'q-b-variable-pack',
        productId: 'product-q',
        normalizedName: 'B',
        quantity: 2,
        unit: 'package',
        packageSize: 50,
        packageSizeUnit: 'g',
      },
    ]).map(({ status, missingQuantity }) => ({ status, missingQuantity })),
    [
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
      { status: 'sufficient', missingQuantity: 0 },
    ],
  );
});

Deno.test('uses the larger package for a mass requirement and preserves a smaller package', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 1_000, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 1, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'tomato-large-package',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 1_000,
        packageSizeUnit: 'g',
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 1_000,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
      },
    ],
  );
});

Deno.test('counts each documented package size toward package requirements', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-flour', name: 'Mehl', quantity: 2, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-flour',
        normalizedName: 'Mehl',
        quantity: 1,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'flour-large-package',
        productId: 'product-flour',
        normalizedName: 'Mehl',
        quantity: 1,
        unit: 'package',
        packageSize: 500,
        packageSizeUnit: 'g',
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 2,
        missingQuantity: 0,
        unit: 'package',
      },
    ],
  );
});

Deno.test('allocates package quantities according to each lot content in both row orders', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 500, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 10, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 10,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'tomato-large-package',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 500,
        packageSizeUnit: 'g',
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 500,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 10,
        missingQuantity: 0,
        unit: 'package',
      },
    ],
  );

  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 1, unit: 'package' },
      { productId: null, name: 'Tomate', quantity: 1_000, unit: 'g' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 1_000,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'tomato-small-package',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
      },
      {
        status: 'sufficient',
        availableQuantity: 1_000,
        missingQuantity: 0,
        unit: 'g',
      },
    ],
  );
});

Deno.test('keeps one small package free after a partial multi-package mass demand', () => {
  assertEquals(
    checkSavedRecipeInventory([
      { productId: 'product-tomato', name: 'Tomate', quantity: 1_400, unit: 'g' },
      { productId: null, name: 'Tomate', quantity: 1, unit: 'package' },
    ], [
      {
        ...TOMATO,
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 10,
        unit: 'package',
        packageSize: 100,
        packageSizeUnit: 'g',
      },
      {
        ...TOMATO,
        lotId: 'tomato-large-package',
        productId: 'product-tomato',
        normalizedName: 'Tomate',
        quantity: 1,
        unit: 'package',
        packageSize: 500,
        packageSizeUnit: 'g',
      },
    ]),
    [
      {
        status: 'sufficient',
        availableQuantity: 1_400,
        missingQuantity: 0,
        unit: 'g',
      },
      {
        status: 'sufficient',
        availableQuantity: 1,
        missingQuantity: 0,
        unit: 'package',
      },
    ],
  );
});
