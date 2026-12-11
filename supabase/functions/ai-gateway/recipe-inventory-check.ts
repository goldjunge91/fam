import { comparableMeasurement, type MeasurementDimension } from './recipe-suggestion-contract.ts';

export type RecipeInventoryLot = {
  lotId: string;
  normalizedName: string;
  quantity: number | null;
  unit: string | null;
  packageSize?: number | null;
  packageSizeUnit?: string | null;
};

export type RecipeInventoryIngredient = {
  name: string;
  quantity: number | null;
  unit: string | null;
  inventoryLotId?: string | null;
  inventoryLotIds?: string[];
};

export type RecipeInventoryCheck =
  | {
    status: 'sufficient' | 'insufficient';
    availableQuantity: number;
    missingQuantity: number;
    unit: string;
  }
  | {
    status: 'unknown' | 'unlinked';
    availableQuantity: null;
    missingQuantity: null;
    unit: null;
  };

/** Database amounts use integer thousandths; model amounts use the displayed unit. */
export function decodeInventoryAmount(value: unknown): number | null {
  const amount = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  return typeof amount === 'number' && Number.isSafeInteger(amount) && amount >= 0
    ? amount / 1_000
    : null;
}

/** Converts only matching dimensions or a package with a recorded content size. */
export function inventoryAmountInUnit(
  lot: RecipeInventoryLot,
  targetUnit: string,
): number | null {
  if (lot.quantity === null || !Number.isFinite(lot.quantity) || lot.quantity < 0 || !lot.unit) {
    return null;
  }
  const source = comparableMeasurement(lot.quantity, lot.unit);
  const target = comparableMeasurement(1, targetUnit);
  if (!source || !target) return null;
  if (source.dimension === target.dimension) return source.value / target.value;
  if (
    source.dimension !== 'package' || !lot.packageSizeUnit ||
    typeof lot.packageSize !== 'number' || !Number.isFinite(lot.packageSize) ||
    lot.packageSize <= 0
  ) return null;
  const contents = comparableMeasurement(lot.quantity * lot.packageSize, lot.packageSizeUnit);
  return contents?.dimension === target.dimension ? contents.value / target.value : null;
}

const BASE_UNIT_BY_DIMENSION: Record<MeasurementDimension, string> = {
  mass: 'g',
  volume: 'ml',
  count: 'piece',
  package: 'package',
  portion: 'portion',
};

function normalizedName(value: string): string {
  return value.trim().toLocaleLowerCase('de-DE');
}

/** Resolves exact inventory names to lot IDs for server-side recipe checks. */
export function linkExactInventoryLotReferences<T extends RecipeInventoryIngredient>(
  ingredients: readonly T[],
  lots: readonly RecipeInventoryLot[],
): Array<T & { inventoryLotIds?: string[] }> {
  return ingredients.map((ingredient) => {
    const matches = lots.filter((lot) =>
      normalizedName(lot.normalizedName) === normalizedName(ingredient.name)
    );
    if (matches.length === 1 && !ingredient.inventoryLotId) {
      return { ...ingredient, inventoryLotId: matches[0]!.lotId };
    }
    if (matches.length > 1) {
      return {
        ...ingredient,
        inventoryLotIds: [...new Set(matches.map((lot) => lot.lotId))].sort(),
      };
    }
    return ingredient;
  });
}

/** Checks saved recipe totals without reusing one lot for repeated ingredient rows. */
export function checkSavedRecipeInventory(
  ingredients: readonly Omit<RecipeInventoryIngredient, 'inventoryLotId'>[],
  lots: readonly RecipeInventoryLot[],
): RecipeInventoryCheck[] {
  const lotsByName = new Map<string, RecipeInventoryLot[]>();
  for (const lot of lots) {
    const name = normalizedName(lot.normalizedName);
    const matching = lotsByName.get(name) ?? [];
    matching.push(lot);
    lotsByName.set(name, matching);
  }

  const dimensionsByName = new Map<string, Set<MeasurementDimension>>();
  const uncertainNames = new Set<string>();
  for (const ingredient of ingredients) {
    const name = normalizedName(ingredient.name);
    const measurement = ingredient.unit && ingredient.quantity !== null &&
        Number.isFinite(ingredient.quantity) && ingredient.quantity > 0
      ? comparableMeasurement(ingredient.quantity, ingredient.unit)
      : null;
    if (!measurement) {
      uncertainNames.add(name);
      continue;
    }
    const dimensions = dimensionsByName.get(name) ?? new Set<MeasurementDimension>();
    dimensions.add(measurement.dimension);
    dimensionsByName.set(name, dimensions);
  }
  const allocationByName = new Map<
    string,
    { dimension: MeasurementDimension; packageSizeInBaseUnit: number | null }
  >();
  for (const [name, dimensions] of dimensionsByName) {
    if (dimensions.size === 1) {
      allocationByName.set(name, {
        dimension: dimensions.values().next().value!,
        packageSizeInBaseUnit: null,
      });
      continue;
    }

    const nonPackageDimensions = [...dimensions].filter((dimension) => dimension !== 'package');
    const matchingLots = lotsByName.get(name) ?? [];
    const packageLots = matchingLots.filter((lot) =>
      lot.unit !== null && comparableMeasurement(1, lot.unit)?.dimension === 'package'
    );
    if (
      !dimensions.has('package') || nonPackageDimensions.length !== 1 || packageLots.length === 0
    ) {
      uncertainNames.add(name);
      continue;
    }

    const dimension = nonPackageDimensions[0]!;
    const baseUnit = BASE_UNIT_BY_DIMENSION[dimension];
    const packageSizes = packageLots.map((lot) =>
      inventoryAmountInUnit({ ...lot, quantity: 1 }, baseUnit)
    );
    const packageSizeInBaseUnit = packageSizes[0];
    const packageSizesAgree = packageSizeInBaseUnit !== null && packageSizeInBaseUnit > 0 &&
      packageSizes.every((size) =>
        size !== null &&
        Math.abs(size - packageSizeInBaseUnit) <=
          Number.EPSILON * Math.max(size, packageSizeInBaseUnit, 1) * 8
      );
    if (!packageSizesAgree) {
      uncertainNames.add(name);
      continue;
    }
    allocationByName.set(name, { dimension, packageSizeInBaseUnit });
  }

  const inventoryByNameAndDimension = new Map<string, { available: number; unknown: boolean }>();
  const usedByNameAndDimension = new Map<string, number>();
  return ingredients.map((ingredient) => {
    const name = normalizedName(ingredient.name);
    const matchingLots = lotsByName.get(name) ?? [];
    if (matchingLots.length === 0) return unavailableCheck('unlinked');
    if (uncertainNames.has(name)) return unavailableCheck('unknown');

    const measurement = ingredient.unit && ingredient.quantity !== null
      ? comparableMeasurement(ingredient.quantity, ingredient.unit)
      : null;
    const unitMeasurement = ingredient.unit ? comparableMeasurement(1, ingredient.unit) : null;
    if (!measurement || !unitMeasurement || unitMeasurement.value <= 0) {
      return unavailableCheck('unknown');
    }

    const allocation = allocationByName.get(name);
    if (!allocation) return unavailableCheck('unknown');
    const packageConversion = measurement.dimension === 'package' &&
      allocation.packageSizeInBaseUnit !== null;
    if (measurement.dimension !== allocation.dimension && !packageConversion) {
      return unavailableCheck('unknown');
    }
    const ingredientUnitAmount = packageConversion
      ? allocation.packageSizeInBaseUnit
      : unitMeasurement.value;
    const required = packageConversion
      ? measurement.value * allocation.packageSizeInBaseUnit!
      : measurement.value;
    const key = `${name}\u0000${allocation.dimension}`;
    const inventory = inventoryByNameAndDimension.get(key) ?? (() => {
      const amounts = matchingLots.map((lot) =>
        inventoryAmountInUnit(lot, BASE_UNIT_BY_DIMENSION[allocation.dimension])
      );
      return {
        available: amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0),
        unknown: amounts.some((amount) => amount === null),
      };
    })();
    inventoryByNameAndDimension.set(key, inventory);

    const used = usedByNameAndDimension.get(key) ?? 0;
    const available = Math.max(0, inventory.available - used);
    const missing = Math.max(0, required - available);
    const tolerance = Number.EPSILON * Math.max(required, available, 1) * 8;
    if (missing > tolerance && inventory.unknown) {
      usedByNameAndDimension.set(key, used + available);
      return unavailableCheck('unknown');
    }

    const satisfied = missing <= tolerance;
    const allocated = satisfied ? required : available;
    usedByNameAndDimension.set(key, used + allocated);
    return {
      status: satisfied ? 'sufficient' as const : 'insufficient' as const,
      availableQuantity: available / ingredientUnitAmount!,
      missingQuantity: satisfied ? 0 : missing / ingredientUnitAmount!,
      unit: ingredient.unit!,
    };
  });
}

function unavailableCheck(status: 'unknown' | 'unlinked'): RecipeInventoryCheck {
  return { status, availableQuantity: null, missingQuantity: null, unit: null };
}

/** Checks exact lot references and reserves each ingredient amount within this draft. */
export function checkRecipeInventory(
  ingredients: readonly RecipeInventoryIngredient[],
  lots: readonly RecipeInventoryLot[],
): { ok: true; checks: RecipeInventoryCheck[] } | { ok: false; error: string } {
  const groupedNames = new Set(
    ingredients.flatMap((ingredient) =>
      ingredient.inventoryLotIds && ingredient.inventoryLotIds.length > 1
        ? [normalizedName(ingredient.name)]
        : []
    ),
  );
  const aggregateChecks = new Map<number, RecipeInventoryCheck>();
  for (const name of groupedNames) {
    const groupIndexes = ingredients.flatMap((ingredient, index) =>
      normalizedName(ingredient.name) === name ? [index] : []
    );
    const matchingLots = lots
      .filter((lot) => normalizedName(lot.normalizedName) === name)
      .sort((left, right) => left.lotId.localeCompare(right.lotId));
    const expectedLotIds = matchingLots.map((lot) => lot.lotId);
    const expectedLotIdSet = new Set(expectedLotIds);
    for (const index of groupIndexes) {
      const ingredient = ingredients[index]!;
      const referencedLotIds = ingredient.inventoryLotIds;
      if (
        !referencedLotIds ||
        referencedLotIds.length !== expectedLotIds.length ||
        new Set(referencedLotIds).size !== expectedLotIdSet.size ||
        referencedLotIds.some((lotId) => !expectedLotIdSet.has(lotId)) ||
        (ingredient.inventoryLotId !== null && ingredient.inventoryLotId !== undefined &&
          !expectedLotIdSet.has(ingredient.inventoryLotId))
      ) return { ok: false, error: 'invalid_inventory_reference' };
    }
    const groupChecks = checkSavedRecipeInventory(
      groupIndexes.map((index) => {
        const { name: ingredientName, quantity, unit } = ingredients[index]!;
        return { name: ingredientName, quantity, unit };
      }),
      matchingLots,
    );
    groupIndexes.forEach((index, groupIndex) => {
      aggregateChecks.set(index, groupChecks[groupIndex]!);
    });
  }

  if (
    ingredients.some((ingredient) =>
      groupedNames.has(normalizedName(ingredient.name)) && !ingredient.inventoryLotIds
    )
  ) return { ok: false, error: 'inventory_reference_required' };

  const singleLotIngredients = ingredients.flatMap((ingredient, index) =>
    groupedNames.has(normalizedName(ingredient.name)) ? [] : [{ ingredient, index }]
  );
  const byId = new Map(lots.map((lot) => [lot.lotId, lot]));
  const remaining = new Map(lots.map((lot) => [lot.lotId, lot.quantity]));
  const checks: RecipeInventoryCheck[] = Array.from({ length: ingredients.length });
  for (const { ingredient, index } of singleLotIngredients) {
    if (!ingredient.inventoryLotId) {
      const exactNameExists = lots.some((lot) =>
        lot.normalizedName.trim().toLocaleLowerCase('de-DE') ===
          ingredient.name.trim().toLocaleLowerCase('de-DE')
      );
      if (exactNameExists) return { ok: false, error: 'inventory_reference_required' };
      checks[index] = unavailableCheck('unlinked');
      continue;
    }
    const lot = byId.get(ingredient.inventoryLotId);
    if (
      !lot ||
      lot.normalizedName.trim().toLocaleLowerCase('de-DE') !==
        ingredient.name.trim().toLocaleLowerCase('de-DE')
    ) return { ok: false, error: 'invalid_inventory_reference' };

    const quantity = remaining.get(lot.lotId) ?? null;
    const available = ingredient.unit
      ? inventoryAmountInUnit({ ...lot, quantity }, ingredient.unit)
      : null;
    if (
      !ingredient.unit || available === null || !Number.isFinite(available) ||
      ingredient.quantity === null ||
      !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0
    ) {
      checks[index] = unavailableCheck('unknown');
      // An unknown reservation must not leave the full lot available to a later line.
      remaining.set(lot.lotId, null);
      continue;
    }
    const missing = Math.max(0, ingredient.quantity - available);
    const tolerance = Number.EPSILON * Math.max(ingredient.quantity, available, 1) * 8;
    checks[index] = {
      status: missing <= tolerance ? 'sufficient' : 'insufficient',
      availableQuantity: available,
      missingQuantity: missing <= tolerance ? 0 : missing,
      unit: ingredient.unit,
    };
    remaining.set(
      lot.lotId,
      available > 0 && quantity !== null
        ? Math.max(0, quantity * (1 - ingredient.quantity / available))
        : 0,
    );
  }
  for (const [index, check] of aggregateChecks) checks[index] = check;
  return { ok: true, checks };
}
