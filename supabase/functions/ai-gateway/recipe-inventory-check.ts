type MeasurementDimension = 'mass' | 'volume' | 'count' | 'package' | 'portion';
type ComparableMeasurement = { dimension: MeasurementDimension; value: number };

const MEASUREMENT_DEFINITIONS: ReadonlyMap<
  string,
  { dimension: MeasurementDimension; factor: number }
> = new Map([
  ['g', { dimension: 'mass', factor: 1 }],
  ['gram', { dimension: 'mass', factor: 1 }],
  ['grams', { dimension: 'mass', factor: 1 }],
  ['gramm', { dimension: 'mass', factor: 1 }],
  ['kg', { dimension: 'mass', factor: 1_000 }],
  ['kilogram', { dimension: 'mass', factor: 1_000 }],
  ['kilograms', { dimension: 'mass', factor: 1_000 }],
  ['kilogramm', { dimension: 'mass', factor: 1_000 }],
  ['kilo', { dimension: 'mass', factor: 1_000 }],
  ['ml', { dimension: 'volume', factor: 1 }],
  ['milliliter', { dimension: 'volume', factor: 1 }],
  ['millilitre', { dimension: 'volume', factor: 1 }],
  ['milliliters', { dimension: 'volume', factor: 1 }],
  ['millilitres', { dimension: 'volume', factor: 1 }],
  ['l', { dimension: 'volume', factor: 1_000 }],
  ['liter', { dimension: 'volume', factor: 1_000 }],
  ['litre', { dimension: 'volume', factor: 1_000 }],
  ['liters', { dimension: 'volume', factor: 1_000 }],
  ['litres', { dimension: 'volume', factor: 1_000 }],
  ['piece', { dimension: 'count', factor: 1 }],
  ['pieces', { dimension: 'count', factor: 1 }],
  ['stück', { dimension: 'count', factor: 1 }],
  ['stueck', { dimension: 'count', factor: 1 }],
  ['stk', { dimension: 'count', factor: 1 }],
  ['stk.', { dimension: 'count', factor: 1 }],
  ['package', { dimension: 'package', factor: 1 }],
  ['packages', { dimension: 'package', factor: 1 }],
  ['packung', { dimension: 'package', factor: 1 }],
  ['packungen', { dimension: 'package', factor: 1 }],
  ['paket', { dimension: 'package', factor: 1 }],
  ['pakete', { dimension: 'package', factor: 1 }],
  ['pkg', { dimension: 'package', factor: 1 }],
  ['pck', { dimension: 'package', factor: 1 }],
  ['portion', { dimension: 'portion', factor: 1 }],
  ['portions', { dimension: 'portion', factor: 1 }],
  ['portionen', { dimension: 'portion', factor: 1 }],
]);

export function comparableMeasurement(
  quantity: number,
  unit: string,
): ComparableMeasurement | null {
  const definition = MEASUREMENT_DEFINITIONS.get(unit.trim().toLocaleLowerCase('de-DE'));
  if (definition === undefined) return null;
  const value = quantity * definition.factor;
  return Number.isFinite(value) ? { dimension: definition.dimension, value } : null;
}

export type RecipeInventoryLot = {
  lotId: string;
  bestBefore?: string | null;
  productId?: string | null;
  normalizedName: string;
  quantity: number | null;
  unit: string | null;
  packageSize?: number | null;
  packageSizeUnit?: string | null;
};

export type RecipeInventoryIngredient = {
  productId?: string | null;
  name: string;
  quantity: number | null;
  unit: string | null;
  inventoryLotId?: string | null;
  inventoryLotIds?: string[];
};

export type RecipeInventoryCoverage = {
  scope?: 'household' | 'selected_lots' | 'soon_to_use';
  truncated?: boolean;
  omittedCount?: number;
  pastDateLotsExcluded?: number;
};

export type RecipeInventoryCheck =
  | {
    status: 'sufficient' | 'insufficient';
    availableQuantity: number;
    missingQuantity: number;
    unit: string;
    isLowerBound?: true;
  }
  | {
    status: 'unknown';
    availableQuantity: number | null;
    missingQuantity: null;
    unit: string | null;
    isLowerBound?: true;
    incompatibleUnits?: string[];
  }
  | {
    status: 'unlinked';
    availableQuantity: null;
    missingQuantity: null;
    unit: null;
  };

export function hasCompleteRecipeInventoryCoverage(
  coverage: RecipeInventoryCoverage,
): boolean {
  const { omittedCount, scope, truncated } = coverage;
  if (
    (scope !== undefined && scope !== 'household') || truncated === true ||
    (omittedCount !== undefined && (!Number.isSafeInteger(omittedCount) || omittedCount !== 0)) ||
    (coverage.pastDateLotsExcluded !== undefined &&
      (!Number.isSafeInteger(coverage.pastDateLotsExcluded) ||
        coverage.pastDateLotsExcluded !== 0))
  ) return false;
  return true;
}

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

function inventoryAmountInStoredUnits(
  lot: RecipeInventoryLot,
  amount: number,
  unit: string,
): number | null {
  const requested = comparableMeasurement(amount, unit);
  const stored = comparableMeasurement(1, lot.unit ?? '');
  if (!requested || !stored) return null;
  if (requested.dimension === stored.dimension) return requested.value / stored.value;
  if (
    stored.dimension !== 'package' || !lot.packageSizeUnit ||
    typeof lot.packageSize !== 'number' || lot.packageSize <= 0
  ) return null;
  const contents = comparableMeasurement(lot.packageSize, lot.packageSizeUnit);
  return contents?.dimension === requested.dimension ? requested.value / contents.value : null;
}

function incompatibleInventoryUnits(
  targetUnit: string | null,
  lots: readonly RecipeInventoryLot[],
): string[] | undefined {
  const target = comparableMeasurement(1, targetUnit ?? '');
  if (!target) return undefined;
  const units = [
    ...new Set(lots.flatMap((lot) => {
      const inventory = comparableMeasurement(1, lot.unit ?? '');
      return lot.unit && inventory && inventory.dimension !== target.dimension &&
          inventory.dimension !== 'package'
        ? [lot.unit]
        : [];
    })),
  ].sort();
  return units.length > 0 ? units : undefined;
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
  coverage: RecipeInventoryCoverage = {},
  today?: string,
): (RecipeInventoryCheck & { pastBestBeforeDate?: string })[] {
  const coverageComplete = hasCompleteRecipeInventoryCoverage(coverage);
  const lotsByName = new Map<string, RecipeInventoryLot[]>();
  const lotsByProductId = new Map<string, RecipeInventoryLot[]>();
  for (const lot of lots) {
    const name = normalizedName(lot.normalizedName);
    const matching = lotsByName.get(name) ?? [];
    matching.push(lot);
    lotsByName.set(name, matching);
    if (lot.productId) {
      const productLots = lotsByProductId.get(lot.productId) ?? [];
      productLots.push(lot);
      lotsByProductId.set(lot.productId, productLots);
    }
  }

  const identityFor = (ingredient: RecipeInventoryIngredient): string => {
    if (ingredient.productId) return `product:${ingredient.productId}`;
    return `name:${normalizedName(ingredient.name)}`;
  };
  const uncertainIdentities = new Set<string>();
  const lotsByIdentity = new Map<string, RecipeInventoryLot[]>();
  const ambiguousStock = new Set<string>();
  for (const ingredient of ingredients) {
    const identity = identityFor(ingredient);
    if (!lotsByIdentity.has(identity)) {
      const { productId } = ingredient;
      const name = normalizedName(ingredient.name);
      const named = lotsByName.get(name) ?? [];
      if (!productId) {
        lotsByIdentity.set(identity, named);
        continue;
      }
      // Prefer explicit links, including renamed products. Never borrow another product's lot.
      const linked = lotsByProductId.get(productId) ?? [];
      const loose = named.filter((lot) => !lot.productId);
      const conflicting = named.some((lot) => lot.productId && lot.productId !== productId) ||
        ingredients.some((other) =>
          other.productId && other.productId !== productId && normalizedName(other.name) === name
        );
      if (loose.length && conflicting) ambiguousStock.add(identity);
      lotsByIdentity.set(identity, conflicting ? linked : [...linked, ...loose]);
    }
  }

  const dimensionsByIdentity = new Map<string, Set<MeasurementDimension>>();
  for (const ingredient of ingredients) {
    const identity = identityFor(ingredient);
    const measurement = ingredient.unit && ingredient.quantity !== null &&
        Number.isFinite(ingredient.quantity) && ingredient.quantity > 0
      ? comparableMeasurement(ingredient.quantity, ingredient.unit)
      : null;
    if (!measurement) {
      uncertainIdentities.add(identity);
      continue;
    }
    const dimensions = dimensionsByIdentity.get(identity) ?? new Set<MeasurementDimension>();
    dimensions.add(measurement.dimension);
    dimensionsByIdentity.set(identity, dimensions);
  }
  const allocationByIdentity = new Map<
    string,
    { dimension: MeasurementDimension; packageSizeInBaseUnit: number | null }
  >();
  for (const [identity, dimensions] of dimensionsByIdentity) {
    if (dimensions.size === 1) {
      const dimension = dimensions.values().next().value!;
      const matchingLots = lotsByIdentity.get(identity) ?? [];
      if (
        dimension === 'package' && matchingLots.length > 0 &&
        matchingLots.every((lot) =>
          lot.unit !== null && comparableMeasurement(1, lot.unit)?.dimension === 'package'
        )
      ) {
        const contentMeasurements = matchingLots.map((lot) =>
          lot.packageSizeUnit && typeof lot.packageSize === 'number' && lot.packageSize > 0
            ? comparableMeasurement(lot.packageSize, lot.packageSizeUnit)
            : null
        );
        const contentDimension = contentMeasurements[0]?.dimension;
        if (
          contentDimension && contentDimension !== 'package' &&
          contentMeasurements.every((measurement) => measurement?.dimension === contentDimension)
        ) {
          const baseUnit = BASE_UNIT_BY_DIMENSION[contentDimension];
          const packageSizes = matchingLots.map((lot) =>
            inventoryAmountInUnit({ ...lot, quantity: 1 }, baseUnit)
          );
          const packageSizeInBaseUnit = packageSizes[0];
          const packageSizesAgree = packageSizeInBaseUnit !== null && packageSizeInBaseUnit > 0 &&
            packageSizes.every((size) =>
              size !== null &&
              Math.abs(size - packageSizeInBaseUnit) <=
                Number.EPSILON * Math.max(size, packageSizeInBaseUnit, 1) * 8
            );
          if (packageSizesAgree) {
            allocationByIdentity.set(identity, {
              dimension: contentDimension,
              packageSizeInBaseUnit,
            });
            continue;
          }
        }
      }
      allocationByIdentity.set(identity, {
        dimension,
        packageSizeInBaseUnit: null,
      });
      continue;
    }

    const nonPackageDimensions = [...dimensions].filter((dimension) => dimension !== 'package');
    const matchingLots = lotsByIdentity.get(identity) ?? [];
    const packageLots = matchingLots.filter((lot) =>
      lot.unit !== null && comparableMeasurement(1, lot.unit)?.dimension === 'package'
    );
    if (
      !dimensions.has('package') || nonPackageDimensions.length !== 1 || packageLots.length === 0
    ) {
      uncertainIdentities.add(identity);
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
      uncertainIdentities.add(identity);
      continue;
    }
    allocationByIdentity.set(identity, { dimension, packageSizeInBaseUnit });
  }

  const requirementFor = (
    ingredient: RecipeInventoryIngredient,
  ): { baseUnit: string; required: number } | null => {
    const identity = identityFor(ingredient);
    if (uncertainIdentities.has(identity)) return null;
    const measurement = ingredient.unit && ingredient.quantity !== null
      ? comparableMeasurement(ingredient.quantity, ingredient.unit)
      : null;
    const allocation = allocationByIdentity.get(identity);
    if (!measurement || !allocation) return null;
    const packageConversion = measurement.dimension === 'package' &&
      allocation.packageSizeInBaseUnit !== null;
    if (measurement.dimension !== allocation.dimension && !packageConversion) return null;
    return {
      baseUnit: BASE_UNIT_BY_DIMENSION[allocation.dimension],
      required: packageConversion
        ? measurement.value * allocation.packageSizeInBaseUnit!
        : measurement.value,
    };
  };
  const requirementsByIndex = new Map<number, { baseUnit: string; required: number }>();
  ingredients.forEach((ingredient, index) => {
    const requirement = requirementFor(ingredient);
    if (requirement) requirementsByIndex.set(index, requirement);
  });

  const usedByLotInInventoryUnits = new Map<string, number>();
  const unavailableLots = new Set<string>();
  for (const identity of uncertainIdentities) {
    for (const lot of lotsByIdentity.get(identity) ?? []) unavailableLots.add(lot.lotId);
  }
  const remainingInUnit = (lot: RecipeInventoryLot, unit: string): number | null => {
    if (unavailableLots.has(lot.lotId)) return null;
    const available = inventoryAmountInUnit(lot, unit);
    if (available === null) return null;
    const used = usedByLotInInventoryUnits.get(lot.lotId) ?? 0;
    if (used === 0) return available;
    const usedInUnit = inventoryAmountInUnit({ ...lot, quantity: used }, unit);
    return usedInUnit === null ? null : Math.max(0, available - usedInUnit);
  };
  const reserve = (
    matchingLots: readonly RecipeInventoryLot[],
    unit: string,
    quantity: number,
    protectedByLot: ReadonlyMap<string, number>,
  ) => {
    let remaining = quantity;
    for (const lot of matchingLots) {
      if (remaining <= 0) break;
      const available = remainingInUnit(lot, unit);
      if (available === null) continue;
      const protectedAmount = protectedByLot.get(lot.lotId) ?? 0;
      const allocated = Math.min(remaining, Math.max(0, available - protectedAmount));
      if (allocated > 0) {
        const usedInInventoryUnits = inventoryAmountInStoredUnits(lot, allocated, unit);
        if (usedInInventoryUnits === null) {
          unavailableLots.add(lot.lotId);
          continue;
        }
        usedByLotInInventoryUnits.set(
          lot.lotId,
          (usedByLotInInventoryUnits.get(lot.lotId) ?? 0) + usedInInventoryUnits,
        );
        remaining -= allocated;
      }
    }
  };
  // Keep the priority of directly linked lots even when loose stock can cover a shortfall.
  const primaryLotCount = (ingredient: RecipeInventoryIngredient) => {
    const linked = ingredient.productId && lotsByProductId.get(ingredient.productId);
    return linked ? linked.length : lotsByIdentity.get(identityFor(ingredient))?.length ?? 0;
  };
  const evaluationOrder = ingredients.map((ingredient, index) => ({ ingredient, index }))
    .sort((left, right) => {
      return primaryLotCount(left.ingredient) - primaryLotCount(right.ingredient) ||
        Number(Boolean(right.ingredient.productId)) -
          Number(Boolean(left.ingredient.productId)) ||
        left.index - right.index;
    });
  const processedIndices = new Set<number>();
  const checks: RecipeInventoryCheck[] = Array.from({ length: ingredients.length });
  for (const { ingredient, index } of evaluationOrder) {
    processedIndices.add(index);
    const identity = identityFor(ingredient);
    const complete = coverageComplete && !ambiguousStock.has(identity);
    const matchingLots = lotsByIdentity.get(identity) ?? [];
    const requirementForCurrent = requirementsByIndex.get(index);
    const protectedByLot = new Map<string, number>();
    const currentCompatible = requirementForCurrent
      ? matchingLots.filter((lot) =>
        (remainingInUnit(lot, requirementForCurrent.baseUnit) ?? 0) > 0
      )
      : [];
    const currentLotIds = new Set(currentCompatible.map((lot) => lot.lotId));
    const activeDemandRows = requirementForCurrent
      ? evaluationOrder.flatMap(({ ingredient: rowIngredient, index: rowIndex }) => {
        if (
          rowIndex !== index &&
          (processedIndices.has(rowIndex) || identityFor(rowIngredient) === identity)
        ) return [];
        const requirement = requirementsByIndex.get(rowIndex);
        if (!requirement) return [];
        const rowIdentity = identityFor(rowIngredient);
        const rowLots = (lotsByIdentity.get(rowIdentity) ?? []).filter(
          (lot) => (remainingInUnit(lot, requirement.baseUnit) ?? 0) > 0,
        );
        return [{ index: rowIndex, ...requirement, lots: rowLots }];
      })
      : [];
    const connectedRowIndexes = new Set([index]);
    const connectedLotIds = new Set(currentCompatible.map((lot) => lot.lotId));
    let expandedConnections = true;
    while (expandedConnections) {
      expandedConnections = false;
      for (const row of activeDemandRows) {
        if (
          connectedRowIndexes.has(row.index) ||
          !row.lots.some((lot) => connectedLotIds.has(lot.lotId))
        ) continue;
        connectedRowIndexes.add(row.index);
        for (const lot of row.lots) connectedLotIds.add(lot.lotId);
        expandedConnections = true;
      }
    }
    const connectedDemandRows = activeDemandRows.filter((row) =>
      connectedRowIndexes.has(row.index)
    );
    const activeRowsWithLots = connectedDemandRows.filter((row) => row.lots.length > 0);
    const onlySharedLotPair = activeRowsWithLots.length === 2 &&
      currentCompatible.length === 1 &&
      activeRowsWithLots.some((row) =>
        row.index !== index && row.lots.length === 1 &&
        row.lots[0]!.lotId === currentCompatible[0]!.lotId
      );
    const rowsForPlanning = onlySharedLotPair
      ? connectedDemandRows.filter((row) => row.index === index)
      : connectedDemandRows;
    const allocationPlan = requirementForCurrent
      ? planRecipeAllocation(rowsForPlanning, index, currentLotIds, remainingInUnit)
      : null;
    if (allocationPlan) {
      for (const [rowIndex, rowAllocations] of allocationPlan.allocations) {
        if (rowIndex === index) continue;
        for (const [lotId, quantity] of rowAllocations) {
          if (currentLotIds.has(lotId)) {
            protectedByLot.set(lotId, (protectedByLot.get(lotId) ?? 0) + quantity);
          }
        }
      }
    }
    if (!allocationPlan && requirementForCurrent) {
      const currentAvailable = currentCompatible.reduce(
        (total, lot) => total + (remainingInUnit(lot, requirementForCurrent.baseUnit) ?? 0),
        0,
      );
      const currentSurplus = Math.max(0, currentAvailable - requirementForCurrent.required);
      const plannedFutureInStoredUnits = new Map<string, number>();
      const plannedInUnit = (lot: RecipeInventoryLot, unit: string): number => {
        const planned = plannedFutureInStoredUnits.get(lot.lotId) ?? 0;
        return inventoryAmountInUnit({ ...lot, quantity: planned }, unit) ?? 0;
      };
      const futureRows = evaluationOrder.flatMap(({ ingredient, index }) => {
        const futureIdentity = identityFor(ingredient);
        const futureRequirement = requirementsByIndex.get(index);
        if (
          processedIndices.has(index) || futureIdentity === identity || !futureRequirement
        ) return [];
        const futureLots = (lotsByIdentity.get(futureIdentity) ?? []).filter(
          (lot) => (remainingInUnit(lot, futureRequirement.baseUnit) ?? 0) > 0,
        );
        return [{ futureIdentity, futureRequirement, futureLots }];
      });
      futureRows.sort((left, right) => {
        const availableAmount = (row: typeof futureRows[number]): number =>
          row.futureLots.reduce(
            (total, lot) => total + (remainingInUnit(lot, row.futureRequirement.baseUnit) ?? 0),
            0,
          );
        const leftSlack = availableAmount(left) - left.futureRequirement.required;
        const rightSlack = availableAmount(right) - right.futureRequirement.required;
        if (leftSlack !== rightSlack) return leftSlack - rightSlack;
        const availableOutsideCurrent = (row: typeof futureRows[number]): number =>
          row.futureLots.filter((lot) =>
            !currentLotIds.has(lot.lotId) &&
            (remainingInUnit(lot, row.futureRequirement.baseUnit) ?? 0) > 0
          ).length;
        return availableOutsideCurrent(left) - availableOutsideCurrent(right);
      });
      const futureIdentitiesByLot = new Map<string, Set<string>>();
      for (const { futureIdentity, futureLots } of futureRows) {
        for (const lot of futureLots) {
          const identities = futureIdentitiesByLot.get(lot.lotId) ?? new Set<string>();
          identities.add(futureIdentity);
          futureIdentitiesByLot.set(lot.lotId, identities);
        }
      }
      for (const { futureRequirement, futureLots } of futureRows) {
        if (
          currentCompatible.length === 1 && futureLots.length === 1 &&
          currentCompatible[0]!.lotId === futureLots[0]!.lotId
        ) continue;

        const preferredLots = [...futureLots].sort((left, right) => {
          const leftShared = currentLotIds.has(left.lotId);
          const rightShared = currentLotIds.has(right.lotId);
          if (leftShared !== rightShared) return Number(leftShared) - Number(rightShared);
          const leftCompetition = futureIdentitiesByLot.get(left.lotId)?.size ?? 0;
          const rightCompetition = futureIdentitiesByLot.get(right.lotId)?.size ?? 0;
          if (leftCompetition !== rightCompetition) return leftCompetition - rightCompetition;
          if (futureRequirement.baseUnit === 'package') {
            const contentSize = (lot: RecipeInventoryLot) => {
              if (!lot.packageSizeUnit || typeof lot.packageSize !== 'number') return null;
              const measurement = comparableMeasurement(lot.packageSize, lot.packageSizeUnit);
              return measurement && measurement.dimension !== 'package'
                ? { dimension: measurement.dimension, value: measurement.value }
                : null;
            };
            const leftSize = contentSize(left);
            const rightSize = contentSize(right);
            if (leftSize && rightSize && leftSize.dimension === rightSize.dimension) {
              return leftSize.value - rightSize.value;
            }
          }
          if (!leftShared) return 0;
          const currentCost = (lot: RecipeInventoryLot): number => {
            const stored = inventoryAmountInStoredUnits(lot, 1, futureRequirement.baseUnit);
            if (stored === null) return Number.POSITIVE_INFINITY;
            return inventoryAmountInUnit(
              { ...lot, quantity: stored },
              requirementForCurrent.baseUnit,
            ) ?? Number.POSITIVE_INFINITY;
          };
          return currentCost(left) - currentCost(right);
        });
        let remainingDemand = futureRequirement.required;
        for (const lot of preferredLots) {
          if (remainingDemand <= 0) break;
          let available = Math.max(
            0,
            (remainingInUnit(lot, futureRequirement.baseUnit) ?? 0) -
              plannedInUnit(lot, futureRequirement.baseUnit),
          );
          if (currentLotIds.has(lot.lotId)) {
            const alreadyReservedCurrent = [...protectedByLot.values()].reduce(
              (sum, amount) => sum + amount,
              0,
            );
            const currentSurplusRemaining = Math.max(0, currentSurplus - alreadyReservedCurrent);
            const currentLotRemaining = Math.max(
              0,
              (remainingInUnit(lot, requirementForCurrent.baseUnit) ?? 0) -
                (protectedByLot.get(lot.lotId) ?? 0),
            );
            const currentReservation = Math.min(currentSurplusRemaining, currentLotRemaining);
            const currentReservationInStoredUnits = inventoryAmountInStoredUnits(
              lot,
              currentReservation,
              requirementForCurrent.baseUnit,
            );
            const currentReservationInFutureUnit = currentReservationInStoredUnits === null
              ? 0
              : inventoryAmountInUnit(
                { ...lot, quantity: currentReservationInStoredUnits },
                futureRequirement.baseUnit,
              ) ?? 0;
            available = Math.min(available, currentReservationInFutureUnit);
          }
          const reservedInFutureUnit = Math.min(remainingDemand, available);
          const reservedInStoredUnits = inventoryAmountInStoredUnits(
            lot,
            reservedInFutureUnit,
            futureRequirement.baseUnit,
          );
          if (reservedInStoredUnits === null) continue;
          plannedFutureInStoredUnits.set(
            lot.lotId,
            (plannedFutureInStoredUnits.get(lot.lotId) ?? 0) + reservedInStoredUnits,
          );
          if (currentLotIds.has(lot.lotId)) {
            const reservedInCurrentUnit = inventoryAmountInUnit(
              { ...lot, quantity: reservedInStoredUnits },
              requirementForCurrent.baseUnit,
            );
            if (reservedInCurrentUnit !== null) {
              protectedByLot.set(
                lot.lotId,
                (protectedByLot.get(lot.lotId) ?? 0) + reservedInCurrentUnit,
              );
            }
          }
          remainingDemand -= reservedInFutureUnit;
        }
      }
    }
    const lotsForAllocation = [...matchingLots].sort((left, right) =>
      (protectedByLot.get(left.lotId) ?? 0) - (protectedByLot.get(right.lotId) ?? 0) ||
      (requirementForCurrent
        ? (remainingInUnit(right, requirementForCurrent.baseUnit) ?? -Infinity) -
          (remainingInUnit(left, requirementForCurrent.baseUnit) ?? -Infinity)
        : 0)
    );
    if (matchingLots.length === 0) {
      const hasKnownRequirement = ingredient.unit?.trim() && ingredient.quantity !== null &&
        Number.isFinite(ingredient.quantity) && ingredient.quantity > 0;
      if (!complete && hasKnownRequirement && ingredient.unit) {
        checks[index] = unknownCheck(0, ingredient.unit, true);
        continue;
      }
      if (complete && hasKnownRequirement && ingredient.unit) {
        checks[index] = {
          status: 'insufficient',
          availableQuantity: 0,
          missingQuantity: ingredient.quantity!,
          unit: ingredient.unit,
        };
        continue;
      }
      checks[index] = unavailableCheck('unlinked');
      continue;
    }
    if (uncertainIdentities.has(identity)) {
      for (const lot of matchingLots) unavailableLots.add(lot.lotId);
      checks[index] = unavailableCheck(
        'unknown',
        incompatibleInventoryUnits(ingredient.unit, matchingLots),
      );
      continue;
    }

    const measurement = ingredient.unit && ingredient.quantity !== null
      ? comparableMeasurement(ingredient.quantity, ingredient.unit)
      : null;
    const unitMeasurement = ingredient.unit ? comparableMeasurement(1, ingredient.unit) : null;
    if (!measurement || !unitMeasurement || unitMeasurement.value <= 0) {
      for (const lot of matchingLots) unavailableLots.add(lot.lotId);
      checks[index] = unavailableCheck(
        'unknown',
        incompatibleInventoryUnits(ingredient.unit, matchingLots),
      );
      continue;
    }

    const allocation = allocationByIdentity.get(identity);
    if (!allocation) {
      for (const lot of matchingLots) unavailableLots.add(lot.lotId);
      checks[index] = unavailableCheck(
        'unknown',
        incompatibleInventoryUnits(ingredient.unit, matchingLots),
      );
      continue;
    }
    const allocationDimension = allocation.dimension;
    const packageConversion = measurement.dimension === 'package' &&
      allocation.packageSizeInBaseUnit !== null;
    if (measurement.dimension !== allocationDimension && !packageConversion) {
      for (const lot of matchingLots) unavailableLots.add(lot.lotId);
      checks[index] = unavailableCheck(
        'unknown',
        incompatibleInventoryUnits(ingredient.unit, matchingLots),
      );
      continue;
    }
    const ingredientUnitAmount = packageConversion
      ? allocation.packageSizeInBaseUnit
      : unitMeasurement.value;
    const required = packageConversion
      ? measurement.value * allocation.packageSizeInBaseUnit!
      : measurement.value;
    const lotsWithRemaining = lotsForAllocation.map((lot) => {
      const unit = BASE_UNIT_BY_DIMENSION[allocationDimension];
      const remaining = remainingInUnit(lot, unit);
      return {
        lot,
        remaining,
        allocatable: remaining === null
          ? null
          : Math.max(0, remaining - (protectedByLot.get(lot.lotId) ?? 0)),
      };
    });
    const available = lotsWithRemaining.reduce(
      (total, item) => total + (item.allocatable ?? 0),
      0,
    );
    const inventoryUnknown = lotsWithRemaining.some((item) => item.remaining === null);
    const missing = Math.max(0, required - available);
    const tolerance = Number.EPSILON * Math.max(required, available, 1) * 8;
    if (missing > tolerance && inventoryUnknown) {
      for (const item of lotsWithRemaining) {
        if (item.remaining === null) unavailableLots.add(item.lot.lotId);
      }
      reserve(
        lotsForAllocation,
        BASE_UNIT_BY_DIMENSION[allocationDimension],
        available,
        protectedByLot,
      );
      if (available <= tolerance) {
        checks[index] = unavailableCheck(
          'unknown',
          incompatibleInventoryUnits(ingredient.unit, matchingLots),
        );
        continue;
      }
      checks[index] = unknownCheck(
        available / ingredientUnitAmount!,
        ingredient.unit,
        true,
        incompatibleInventoryUnits(ingredient.unit, matchingLots),
      );
      continue;
    }

    if (missing > tolerance && !complete) {
      reserve(
        lotsForAllocation,
        BASE_UNIT_BY_DIMENSION[allocationDimension],
        available,
        protectedByLot,
      );
      checks[index] = unknownCheck(available / ingredientUnitAmount!, ingredient.unit, true);
      continue;
    }

    const satisfied = missing <= tolerance;
    const allocated = satisfied ? required : available;
    reserve(
      lotsForAllocation,
      BASE_UNIT_BY_DIMENSION[allocationDimension],
      allocated,
      protectedByLot,
    );
    checks[index] = {
      status: satisfied ? 'sufficient' as const : 'insufficient' as const,
      availableQuantity: available / ingredientUnitAmount!,
      missingQuantity: satisfied ? 0 : missing / ingredientUnitAmount!,
      unit: ingredient.unit!,
      ...(!complete || inventoryUnknown ? { isLowerBound: true as const } : {}),
    };
  }
  if (!today) return checks;
  // Use the same candidate lots for the date warning and the quantity check.
  return checks.map((check, index) => {
    const matching = lotsByIdentity.get(identityFor(ingredients[index]!)) ?? [];
    const pastBestBeforeDate = matching.flatMap(({ bestBefore }) =>
      bestBefore && bestBefore < today ? [bestBefore] : []
    ).sort()[0];
    return pastBestBeforeDate ? { ...check, pastBestBeforeDate } : check;
  });
}

function unavailableCheck(
  status: 'unknown' | 'unlinked',
  incompatibleUnits?: string[],
): RecipeInventoryCheck {
  return status === 'unknown'
    ? unknownCheck(null, null, false, incompatibleUnits)
    : { status, availableQuantity: null, missingQuantity: null, unit: null };
}

function unknownCheck(
  availableQuantity: number | null = null,
  unit: string | null = null,
  isLowerBound = false,
  incompatibleUnits?: string[],
): RecipeInventoryCheck {
  return {
    status: 'unknown',
    availableQuantity,
    missingQuantity: null,
    unit,
    ...(isLowerBound ? { isLowerBound: true } : {}),
    ...(incompatibleUnits ? { incompatibleUnits } : {}),
  };
}

type RecipeDemandRow = {
  index: number;
  baseUnit: string;
  required: number;
  lots: readonly RecipeInventoryLot[];
};

type RecipeFlowEdge = { to: number; reverse: number; capacity: number; cost: number };

type RecipeAllocationPlan = {
  allocations: Map<number, Map<string, number>>;
  complete: boolean;
};

/** Allocates shared lots and keeps future demand off current lots when possible. */
function planRecipeAllocation(
  rows: readonly RecipeDemandRow[],
  currentRowIndex: number,
  currentLotIds: ReadonlySet<string>,
  remainingInUnit: (lot: RecipeInventoryLot, unit: string) => number | null,
): RecipeAllocationPlan | null {
  const rowsByUnit = new Map<string, RecipeDemandRow[]>();
  const unitByLot = new Map<string, string>();
  for (const row of rows) {
    const sameUnitRows = rowsByUnit.get(row.baseUnit) ?? [];
    sameUnitRows.push(row);
    rowsByUnit.set(row.baseUnit, sameUnitRows);
    for (const lot of row.lots) {
      const available = remainingInUnit(lot, row.baseUnit);
      if (available === null || available <= 0) continue;
      const existingUnit = unitByLot.get(lot.lotId);
      if (existingUnit && existingUnit !== row.baseUnit) return null;
      unitByLot.set(lot.lotId, row.baseUnit);
    }
  }

  const allocations = new Map<number, Map<string, number>>();
  let complete = true;
  for (const sameUnitRows of rowsByUnit.values()) {
    const lotsById = new Map<string, RecipeInventoryLot>();
    for (const row of sameUnitRows) {
      for (const lot of row.lots) lotsById.set(lot.lotId, lot);
    }
    const baseUnit = sameUnitRows[0]!.baseUnit;
    const activeLots = [...lotsById.values()].filter((lot) =>
      (remainingInUnit(lot, baseUnit) ?? 0) > 0
    );
    const rowStart = 1;
    const lotStart = rowStart + sameUnitRows.length;
    const sink = lotStart + activeLots.length;
    const graph: RecipeFlowEdge[][] = Array.from({ length: sink + 1 }, () => []);
    const addEdge = (from: number, to: number, capacity: number, cost: number): RecipeFlowEdge => {
      const forward: RecipeFlowEdge = { to, reverse: graph[to]!.length, capacity, cost };
      const reverse: RecipeFlowEdge = {
        to: from,
        reverse: graph[from]!.length,
        capacity: 0,
        cost: -cost,
      };
      graph[from]!.push(forward);
      graph[to]!.push(reverse);
      return forward;
    };
    const lotIndexes = new Map(activeLots.map((lot, index) => [lot.lotId, lotStart + index]));
    const demandEdges = new Map<number, Array<{ lotId: string; edge: RecipeFlowEdge }>>();

    sameUnitRows.forEach((row, rowIndex) => {
      const rowNode = rowStart + rowIndex;
      addEdge(0, rowNode, row.required, rowIndex * (sameUnitRows.length + 1));
      const rowEdges: Array<{ lotId: string; edge: RecipeFlowEdge }> = [];
      for (const lot of row.lots) {
        const lotNode = lotIndexes.get(lot.lotId);
        if (lotNode === undefined) continue;
        const cost = row.index !== currentRowIndex && currentLotIds.has(lot.lotId) ? 1 : 0;
        rowEdges.push({ lotId: lot.lotId, edge: addEdge(rowNode, lotNode, row.required, cost) });
      }
      demandEdges.set(row.index, rowEdges);
    });
    activeLots.forEach((lot, lotIndex) => {
      addEdge(lotStart + lotIndex, sink, remainingInUnit(lot, baseUnit) ?? 0, 0);
    });

    const tolerance = Number.EPSILON *
      Math.max(1, ...sameUnitRows.map((row) => row.required)) * 8;
    let totalFlow = 0;
    while (true) {
      const distance = Array<number>(graph.length).fill(Number.POSITIVE_INFINITY);
      const previousNode = Array<number>(graph.length).fill(-1);
      const previousEdge = Array<number>(graph.length).fill(-1);
      distance[0] = 0;
      for (let pass = 0; pass < graph.length - 1; pass += 1) {
        let changed = false;
        for (let node = 0; node < graph.length; node += 1) {
          if (!Number.isFinite(distance[node])) continue;
          graph[node]!.forEach((edge, edgeIndex) => {
            const candidateDistance = distance[node]! + edge.cost;
            if (
              edge.capacity > tolerance &&
              candidateDistance < distance[edge.to]! - tolerance
            ) {
              distance[edge.to] = candidateDistance;
              previousNode[edge.to] = node;
              previousEdge[edge.to] = edgeIndex;
              changed = true;
            }
          });
        }
        if (!changed) break;
      }
      if (previousNode[sink] === -1) break;

      let flow = Number.POSITIVE_INFINITY;
      for (let node = sink; node !== 0; node = previousNode[node]!) {
        flow = Math.min(flow, graph[previousNode[node]!]![previousEdge[node]!]!.capacity);
      }
      if (flow <= tolerance) break;
      for (let node = sink; node !== 0; node = previousNode[node]!) {
        const from = previousNode[node]!;
        const edge = graph[from]![previousEdge[node]!]!;
        edge.capacity -= flow;
        graph[node]![edge.reverse]!.capacity += flow;
      }
      totalFlow += flow;
    }

    const totalRequired = sameUnitRows.reduce((total, row) => total + row.required, 0);
    if (totalFlow < totalRequired - tolerance) complete = false;
    for (const [rowIndex, rowEdges] of demandEdges) {
      const rowAllocations = allocations.get(rowIndex) ?? new Map<string, number>();
      for (const { lotId, edge } of rowEdges) {
        const flow = graph[edge.to]![edge.reverse]!.capacity;
        if (flow > tolerance) rowAllocations.set(lotId, flow);
      }
      allocations.set(rowIndex, rowAllocations);
    }
  }
  return { allocations, complete };
}

/** Checks exact lot references and reserves each ingredient amount within this draft. */
export function checkRecipeInventory(
  ingredients: readonly RecipeInventoryIngredient[],
  lots: readonly RecipeInventoryLot[],
  coverage: RecipeInventoryCoverage = {},
): { ok: true; checks: RecipeInventoryCheck[] } | { ok: false; error: string } {
  const coverageComplete = hasCompleteRecipeInventoryCoverage(coverage);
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
      coverage,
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
      const hasKnownRequirement = ingredient.unit?.trim() && ingredient.quantity !== null &&
        Number.isFinite(ingredient.quantity) && ingredient.quantity > 0;
      checks[index] = !coverageComplete && hasKnownRequirement && ingredient.unit
        ? unknownCheck(0, ingredient.unit, true)
        : unavailableCheck('unlinked');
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
      checks[index] = unavailableCheck(
        'unknown',
        incompatibleInventoryUnits(ingredient.unit, [lot]),
      );
      // An unknown reservation must not leave the full lot available to a later line.
      remaining.set(lot.lotId, null);
      continue;
    }
    const missing = Math.max(0, ingredient.quantity - available);
    const tolerance = Number.EPSILON * Math.max(ingredient.quantity, available, 1) * 8;
    checks[index] = missing > tolerance && !coverageComplete
      ? unknownCheck(available, ingredient.unit, true)
      : {
        status: missing <= tolerance ? 'sufficient' : 'insufficient',
        availableQuantity: available,
        missingQuantity: missing <= tolerance ? 0 : missing,
        unit: ingredient.unit,
        ...(!coverageComplete ? { isLowerBound: true as const } : {}),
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
