import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import goldManifest from '../testbilder/receipt-gold.json';
import expectedManifest from '../testbilder/receipt-ocr-expected.json';

// Usage: bun scripts/receipt-ocr-evaluate.ts <runner-report.json> [output.json]
// Reports keep raw OCR text out and retain one row per image variant.
// Example: bun scripts/receipt-ocr-evaluate.ts .tmp/luna6-bonreferenz/device-runs.json .tmp/luna6-bonreferenz/evaluation.json

type ExpectedItem = {
  name: string;
  quantity?: number;
  unit_price_cents?: number;
  line_total_cents: number;
};

export type ExpectedSource = {
  file: string;
  items: ExpectedItem[];
  total_cents: number;
  excluded_amounts?: { label: string; line_total_cents: number }[];
};

type GoldSource = {
  file: string;
  article_anchors: {
    label: string;
    quantity?: number;
    unit_price_cents?: number;
    line_total_cents: number;
    tax_code?: string;
  }[];
  total_cents: number;
  excluded_lines: { kind: string; visible: boolean; action: string }[];
};

export type ReceiptOcrObservedItem = {
  position: number;
  sourceIndex?: number;
  rawName?: string;
  review?: boolean;
  unit?: string;
  name: string;
  quantity?: number;
  unitPriceCents?: number;
  lineTotalCents?: number;
};

type ReceiptOcrSectionDigest = {
  index: number;
  inputSha256: string;
  processedSha256: string;
  width: number;
  height: number;
};

export type ReceiptOcrRun = {
  sourceFile: string;
  provider: string;
  status: string;
  errorCode?: string;
  items?: ReceiptOcrObservedItem[];
  candidate?: ReceiptOcrObservedItem[];
  alternativeHashes?: string[][];
  differenceCents?: number | null;
  reviewVerified?: boolean;
  sectionDigests?: ReceiptOcrSectionDigest[];
  totalCents?: number;
  totalReview?: boolean;
  totalReviewReasons?: string[];
  adjustments?: { kind: string; prices: number[] }[];
  excludedAmounts?: { label: string; lineTotalCents: number }[];
  durationMs?: number;
  memoryBytes?: number;
  deviceType?: 'physical' | 'simulator';
  buildNumber?: string;
  gitCommit?: string;
  overlayId?: string;
  deviceModel?: string;
  iosVersion?: string;
  sourceSha256?: string;
  sourceDimensions?: { width: number; height: number };
  preContrastSha256?: string;
  preContrastDimensions?: { width: number; height: number };
  processedSha256?: string;
  processedDimensions?: { width: number; height: number };
  normalizationVersion?: string;
  stagedSourcesSha256?: string;
  variant?: string;
  variantId?: string;
  variantRole?: 'A' | 'B' | 'C';
  variantName?: string;
};

export type ReceiptOcrInput = {
  runId?: string;
  runs: ReceiptOcrRun[];
};

type FieldScore = {
  matched: number;
  compared: number;
  missing: number;
};

type StrictIndexScore = Pick<FieldScore, 'matched' | 'compared'>;
type StrictIndexScores = {
  name: StrictIndexScore;
  lineTotal: StrictIndexScore;
  nameAndLineTotal: StrictIndexScore;
  completePosition: StrictIndexScore;
  quantity: StrictIndexScore;
  unitPrice: StrictIndexScore;
};

type AlignedPair = { expectedIndex: number; observedIndex: number };

export type ReceiptOcrRunResult = {
  sourceFile: string;
  variant: string;
  variantRole: string | null;
  variantName: string | null;
  provider: string;
  status: string;
  deviceType: string | null;
  errorCode: string | null;
  metadata: {
    buildNumber: string | null;
    gitCommit: string | null;
    overlayId: string | null;
    deviceModel: string | null;
    iosVersion: string | null;
    sourceSha256: string | null;
    sourceDimensions: { width: number; height: number } | null;
    preContrastSha256: string | null;
    preContrastDimensions: { width: number; height: number } | null;
    processedSha256: string | null;
    processedDimensions: { width: number; height: number } | null;
    normalizationVersion: string | null;
    stagedSourcesSha256: string | null;
    sectionDigests: ReceiptOcrSectionDigest[];
  };
  measurementComplete: boolean;
  captureComplete: boolean;
  reasons: string[];
  referenceMode: 'full-items' | 'anchors-only' | 'missing';
  goldReferenceMode: 'full-items' | 'selected-anchors' | 'missing';
  goldAnchorCount: number;
  goldAnchorMatches: number;
  expectedItemCount: number;
  observedItemCount: number;
  position: FieldScore;
  name: FieldScore;
  quantity: FieldScore;
  unitPrice: FieldScore;
  lineTotal: FieldScore;
  strictIndex: StrictIndexScores;
  positionDiagnostics: {
    expectedIndex: number;
    alignedObservedIndex: number | null;
    sameIndex: {
      name: boolean | null;
      lineTotal: boolean | null;
      quantity: boolean | null;
      unitPrice: boolean | null;
    };
    aligned: {
      name: boolean | null;
      lineTotal: boolean | null;
      quantity: boolean | null;
      unitPrice: boolean | null;
    };
  }[];
  unmatchedObservedIndexes: number[];
  missingItems: number;
  extraItems: number;
  wrongNameItems: number;
  falseOrDuplicateItems: number;
  totalMatched: boolean | null;
  excludedAmountMatched: boolean | null;
  adjustmentMatched: boolean | null;
  knownAmountsMatched: boolean | null;
  nameComparison: ReturnType<typeof compareCandidate>;
  differenceCents: number | null;
  reviewVerified: boolean | null;
  exactName: StrictIndexScore;
  nameReview: { marked: number; unmarkedMismatch: number; unknown: number };
  totalReview: boolean | null;
  totalReviewReasons: string[] | null;
  durationMs: number | null;
  memoryBytes: number | null;
};

const expectedSources = expectedManifest.sources as ExpectedSource[];
const goldSources = goldManifest.sources as GoldSource[];

function score(matched: number, compared: number, missing = 0): FieldScore {
  return { matched, compared, missing };
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

function isDimensions(value: unknown): value is { width: number; height: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'width' in value &&
    'height' in value &&
    isPositiveInteger(value.width) &&
    isPositiveInteger(value.height)
  );
}

function isSha256(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f\d]{64}$/u.test(value);
}

function expectedQuantity(item: ExpectedItem): number | undefined {
  return item.quantity;
}

function sameExcludedAmounts(
  expected: ExpectedSource['excluded_amounts'],
  actual: ReceiptOcrRun['excludedAmounts'],
): boolean | null {
  if (actual === undefined) return false;
  const wanted = expected ?? [];
  const key = (
    entry: { label: string; line_total_cents: number } | { label: string; lineTotalCents: number },
  ) =>
    'line_total_cents' in entry
      ? `${entry.label}:${entry.line_total_cents}`
      : `${entry.label}:${entry.lineTotalCents}`;
  const expectedKeys = wanted.map(key).sort();
  const actualKeys = actual.map(key).sort();
  return (
    expectedKeys.length === actualKeys.length &&
    expectedKeys.every((value, index) => value === actualKeys[index])
  );
}

// Compare signed monetary effects, independently of labels, payment and tax rows.
function sameAdjustments(
  expected: ExpectedSource | undefined,
  adjustments: ReceiptOcrRun['adjustments'],
) {
  if (!expected || !adjustments) return null;
  const wanted: string[] = [];
  for (const entry of expected.excluded_amounts ?? []) {
    const deposit = /\b(?:pfand|leergut|deposit)\b/iu.test(entry.label);
    if (
      !deposit &&
      !/\b(?:coupon(?:aktion)?|gutschein|rabatt|nachlass|discount|gespart)\b/iu.test(entry.label)
    )
      return null;
    wanted.push((deposit ? 'deposit' : 'saving') + entry.line_total_cents);
  }
  const observed: string[] = [];
  for (const { kind, prices } of adjustments) {
    if (kind === 'payment' || kind === 'tax') continue;
    if (
      !['coupon', 'discount', 'deposit'].includes(kind) ||
      prices.length !== 1 ||
      !Number.isSafeInteger(prices[0])
    )
      return null;
    observed.push(kind === 'deposit' ? `deposit${prices[0]}` : `saving${-Math.abs(prices[0])}`);
  }
  return JSON.stringify(wanted.sort()) === JSON.stringify(observed.sort());
}

// Compare the two selections from a single capture without exposing either text.
function compareCandidate(run: ReceiptOcrRun, expected: ExpectedSource | undefined) {
  const { items, candidate, alternativeHashes } = run;
  if (
    !items ||
    !candidate ||
    !expected ||
    run.provider !== 'google-mlkit' ||
    run.deviceType !== 'physical' ||
    run.status !== 'complete'
  )
    return null;
  const aligned =
    items.length === candidate.length &&
    items.length === expected.items.length &&
    items.every((before, i) => {
      const after = candidate[i];
      return (
        before.position === i + 1 &&
        before.position === after.position &&
        Number.isSafeInteger(before.sourceIndex) &&
        before.sourceIndex === after.sourceIndex &&
        before.lineTotalCents === after.lineTotalCents &&
        before.quantity === after.quantity &&
        before.unit === after.unit &&
        before.unitPriceCents === after.unitPriceCents
      );
    });
  if (!aligned) return { aligned: false as const };
  const verified =
    alternativeHashes?.length === items.length &&
    alternativeHashes.every((names) => Array.isArray(names) && names.every(isSha256));
  let exact = 0,
    matched = 0,
    marked = 0,
    unmarkedMismatch = 0,
    unknown = 0,
    available = 0,
    lost = 0,
    newUnmarked = 0;
  for (const [i, after] of candidate.entries()) {
    const target = expected.items[i].name;
    const correct = after.name === target;
    const previousCorrect = items[i].name === target;
    if (after.name === target) exact++;
    if (correct) matched++;
    if (previousCorrect && !correct) lost++;
    if (after.review === true) marked++;
    else if (after.review !== false) unknown++;
    else if (!correct) {
      unmarkedMismatch++;
      if (previousCorrect || items[i].review !== false) newUnmarked++;
    }
    if (
      !previousCorrect &&
      verified &&
      alternativeHashes[i].includes(createHash('sha256').update(target).digest('hex'))
    )
      available++;
  }
  return {
    aligned: true as const,
    exact,
    matched,
    marked,
    unmarkedMismatch,
    unknown,
    available: verified ? available : null,
    lost,
    newUnmarked,
  };
}

function itemMatchCost(expected: ExpectedItem, observed: ReceiptOcrObservedItem): number {
  const sameName = expected.name === observed.name;
  const sameLineTotal = observed.lineTotalCents === expected.line_total_cents;
  if (sameName && sameLineTotal) return 0;
  if (sameName) return 0.5;
  if (sameLineTotal) return 0.75;
  return 1.5;
}

// Aligns receipt rows so one missing row does not shift every later comparison.
function alignItems(
  expected: readonly ExpectedItem[],
  observed: readonly ReceiptOcrObservedItem[],
): { pairs: AlignedPair[]; missing: number; extra: number } {
  const costs = Array.from({ length: expected.length + 1 }, () =>
    Array<number>(observed.length + 1).fill(Number.POSITIVE_INFINITY),
  );
  const steps = Array.from({ length: expected.length + 1 }, () =>
    Array<'pair' | 'missing' | 'extra' | undefined>(observed.length + 1),
  );
  costs[0][0] = 0;
  for (let expectedIndex = 0; expectedIndex <= expected.length; expectedIndex += 1) {
    for (let observedIndex = 0; observedIndex <= observed.length; observedIndex += 1) {
      const current = costs[expectedIndex][observedIndex];
      if (!Number.isFinite(current)) continue;
      if (expectedIndex < expected.length && observedIndex < observed.length) {
        const paired = current + itemMatchCost(expected[expectedIndex], observed[observedIndex]);
        if (paired < costs[expectedIndex + 1][observedIndex + 1]) {
          costs[expectedIndex + 1][observedIndex + 1] = paired;
          steps[expectedIndex + 1][observedIndex + 1] = 'pair';
        }
      }
      if (
        expectedIndex < expected.length &&
        current + 1 < costs[expectedIndex + 1][observedIndex]
      ) {
        costs[expectedIndex + 1][observedIndex] = current + 1;
        steps[expectedIndex + 1][observedIndex] = 'missing';
      }
      if (
        observedIndex < observed.length &&
        current + 1 < costs[expectedIndex][observedIndex + 1]
      ) {
        costs[expectedIndex][observedIndex + 1] = current + 1;
        steps[expectedIndex][observedIndex + 1] = 'extra';
      }
    }
  }

  const pairs: AlignedPair[] = [];
  let missing = 0;
  let extra = 0;
  let expectedIndex = expected.length;
  let observedIndex = observed.length;
  while (expectedIndex > 0 || observedIndex > 0) {
    const step = steps[expectedIndex][observedIndex];
    if (step === 'pair') {
      pairs.push({ expectedIndex: expectedIndex - 1, observedIndex: observedIndex - 1 });
      expectedIndex -= 1;
      observedIndex -= 1;
    } else if (step === 'missing') {
      missing += 1;
      expectedIndex -= 1;
    } else if (step === 'extra') {
      extra += 1;
      observedIndex -= 1;
    } else {
      break;
    }
  }
  return { pairs: pairs.reverse(), missing, extra };
}

function anchorsMatchInOrder(
  anchors: readonly GoldSource['article_anchors'][number][],
  observed: readonly ReceiptOcrObservedItem[],
): number {
  let cursor = 0;
  let matched = 0;
  for (const anchor of anchors) {
    const index = observed.findIndex((item, itemIndex) => {
      if (itemIndex < cursor || item.name !== anchor.label) return false;
      if (item.lineTotalCents !== anchor.line_total_cents) return false;
      if (anchor.quantity !== undefined && item.quantity !== anchor.quantity) return false;
      return (
        anchor.unit_price_cents === undefined || item.unitPriceCents === anchor.unit_price_cents
      );
    });
    if (index >= cursor) {
      matched += 1;
      cursor = index + 1;
    }
  }
  return matched;
}

function isCompleteGoldReference(
  gold: GoldSource | undefined,
  expected: ExpectedSource | undefined,
): boolean {
  if (!gold || !expected || gold.article_anchors.length !== expected.items.length) return false;
  return gold.article_anchors.every((anchor, index) => {
    const item = expected.items[index];
    return (
      anchor.label === item.name &&
      anchor.line_total_cents === item.line_total_cents &&
      anchor.quantity === item.quantity &&
      anchor.unit_price_cents === item.unit_price_cents
    );
  });
}

function uniqueReferenceCount(sources: readonly ExpectedSource[]): number {
  const signatures = new Set(
    sources.map((source) =>
      JSON.stringify({
        items: source.items,
        total: source.total_cents,
        excluded: source.excluded_amounts ?? [],
      }),
    ),
  );
  return signatures.size;
}

function referenceKey(sourceFile: string, sources: readonly ExpectedSource[]): string {
  const source = sources.find((candidate) => candidate.file === sourceFile);
  return source
    ? JSON.stringify({
        items: source.items,
        total: source.total_cents,
        excluded: source.excluded_amounts ?? [],
      })
    : sourceFile;
}

function ratio(matched: number, compared: number): number | null {
  return compared === 0 ? null : matched / compared;
}

export function evaluateReceiptOcr(
  input: ReceiptOcrInput,
  references: readonly ExpectedSource[] = expectedSources,
) {
  const results: ReceiptOcrRunResult[] = input.runs.map((run) => {
    const expected = references.find((source) => source.file === run.sourceFile);
    const gold = goldSources.find((source) => source.file === run.sourceFile);
    const referenceItems =
      expected?.items ??
      gold?.article_anchors.map((anchor) => ({
        name: anchor.label,
        ...(anchor.quantity === undefined ? {} : { quantity: anchor.quantity }),
        ...(anchor.unit_price_cents === undefined
          ? {}
          : { unit_price_cents: anchor.unit_price_cents }),
        line_total_cents: anchor.line_total_cents,
      })) ??
      [];
    const observed = run.items ?? [];
    const alignment = alignItems(referenceItems, observed);
    const reasons: string[] = [];
    const referenceMode = expected ? 'full-items' : gold ? 'anchors-only' : 'missing';
    const goldReferenceMode = !gold
      ? 'missing'
      : isCompleteGoldReference(gold, expected)
        ? 'full-items'
        : 'selected-anchors';
    const goldAnchorCount = gold?.article_anchors.length ?? 0;

    if (!expected && !gold) reasons.push('unknown-source');
    if (run.provider !== 'google-mlkit') reasons.push('provider-not-google-mlkit');
    if (!run.variantId && !run.variant) reasons.push('variant-id-missing');
    if (!run.variantRole) reasons.push('variant-role-missing');
    if (run.status !== 'complete') reasons.push('run-incomplete');
    if (!expected) reasons.push('full-reference-missing');
    if (run.items === undefined) reasons.push('items-missing');
    if (observed.some((item) => !isPositiveInteger(item.position)))
      reasons.push('position-invalid');
    if (
      observed.some((item, index) => index > 0 && item.position <= observed[index - 1].position)
    ) {
      reasons.push('positions-not-increasing');
    }
    if (run.totalCents === undefined) reasons.push('total-missing');
    if (run.durationMs === undefined) reasons.push('duration-missing');
    if (run.excludedAmounts === undefined) reasons.push('excluded-amounts-missing');
    if (!run.buildNumber) reasons.push('build-number-missing');
    if (!run.gitCommit) reasons.push('git-commit-missing');
    if (run.deviceType !== 'physical') reasons.push('not-a-physical-device');
    if (!run.deviceModel) reasons.push('device-model-missing');
    if (!run.iosVersion) reasons.push('ios-version-missing');
    if (!isSha256(run.sourceSha256)) reasons.push('source-sha256-missing-or-invalid');
    if (!isDimensions(run.sourceDimensions)) reasons.push('source-dimensions-missing-or-invalid');
    if (!isSha256(run.preContrastSha256)) reasons.push('pre-contrast-sha256-missing-or-invalid');
    if (!isDimensions(run.preContrastDimensions))
      reasons.push('pre-contrast-dimensions-missing-or-invalid');
    if (!isSha256(run.processedSha256)) reasons.push('processed-sha256-missing-or-invalid');
    if (!isDimensions(run.processedDimensions))
      reasons.push('processed-dimensions-missing-or-invalid');
    if (!run.normalizationVersion) reasons.push('normalization-version-missing');
    if (!isSha256(run.stagedSourcesSha256)) reasons.push('staged-source-sha256-missing-or-invalid');

    let positionMatched = 0;
    let nameMatched = 0;
    let explicitQuantityMatched = 0;
    let explicitQuantityMissing = 0;
    let unitPriceMatched = 0;
    let unitPriceMissing = 0;
    let lineTotalMatched = 0;
    let lineTotalMissing = 0;
    for (const pair of alignment.pairs) {
      const expectedItem = referenceItems[pair.expectedIndex];
      const actualItem = observed[pair.observedIndex];
      const sameName = actualItem.name === expectedItem.name;
      const sameLineTotal = actualItem.lineTotalCents === expectedItem.line_total_cents;
      const statedQuantity = expectedQuantity(expectedItem);
      const sameQuantity = statedQuantity === undefined || actualItem.quantity === statedQuantity;
      const sameUnitPrice =
        expectedItem.unit_price_cents === undefined ||
        actualItem.unitPriceCents === expectedItem.unit_price_cents;
      if (sameName && sameLineTotal && sameQuantity && sameUnitPrice) positionMatched += 1;
      if (sameName) nameMatched += 1;
      const quantity = expectedQuantity(expectedItem);
      if (quantity !== undefined) {
        if (actualItem.quantity === undefined) explicitQuantityMissing += 1;
        else if (actualItem.quantity === quantity) explicitQuantityMatched += 1;
      }
      if (expectedItem.unit_price_cents !== undefined) {
        if (actualItem.unitPriceCents === undefined) unitPriceMissing += 1;
        else if (actualItem.unitPriceCents === expectedItem.unit_price_cents) unitPriceMatched += 1;
      }
      if (actualItem.lineTotalCents === undefined) lineTotalMissing += 1;
      else if (actualItem.lineTotalCents === expectedItem.line_total_cents) lineTotalMatched += 1;
    }

    const strictIndexMatched = {
      name: 0,
      lineTotal: 0,
      nameAndLineTotal: 0,
      completePosition: 0,
      quantity: 0,
      unitPrice: 0,
    };
    const strictIndexCompared = {
      name: referenceItems.length,
      lineTotal: referenceItems.length,
      nameAndLineTotal: referenceItems.length,
      completePosition: referenceItems.length,
      quantity: referenceItems.filter((item) => item.quantity !== undefined).length,
      unitPrice: referenceItems.filter((item) => item.unit_price_cents !== undefined).length,
    };
    for (const [index, expectedItem] of referenceItems.entries()) {
      const actualItem = observed[index];
      if (!actualItem) continue;
      const sameName = actualItem.name === expectedItem.name;
      const sameLineTotal = actualItem.lineTotalCents === expectedItem.line_total_cents;
      const sameQuantity =
        expectedItem.quantity === undefined || actualItem.quantity === expectedItem.quantity;
      const sameUnitPrice =
        expectedItem.unit_price_cents === undefined ||
        actualItem.unitPriceCents === expectedItem.unit_price_cents;
      if (sameName) strictIndexMatched.name += 1;
      if (sameLineTotal) strictIndexMatched.lineTotal += 1;
      if (sameName && sameLineTotal) strictIndexMatched.nameAndLineTotal += 1;
      if (
        actualItem.position === index + 1 &&
        sameName &&
        sameLineTotal &&
        sameQuantity &&
        sameUnitPrice
      ) {
        strictIndexMatched.completePosition += 1;
      }
      if (expectedItem.quantity !== undefined && sameQuantity) strictIndexMatched.quantity += 1;
      if (expectedItem.unit_price_cents !== undefined && sameUnitPrice)
        strictIndexMatched.unitPrice += 1;
    }
    const alignedObservedByExpected = new Map(
      alignment.pairs.map(({ expectedIndex, observedIndex }) => [expectedIndex, observedIndex]),
    );
    const positionDiagnostics = referenceItems.map((expectedItem, expectedIndex) => {
      const observedAtSameIndex = observed[expectedIndex];
      const alignedObservedIndex = alignedObservedByExpected.get(expectedIndex);
      const alignedItem =
        alignedObservedIndex === undefined ? undefined : observed[alignedObservedIndex];
      const fieldMatches = (item: ReceiptOcrObservedItem | undefined) => ({
        name: item ? item.name === expectedItem.name : null,
        lineTotal: item ? item.lineTotalCents === expectedItem.line_total_cents : null,
        quantity:
          expectedItem.quantity === undefined
            ? null
            : item
              ? item.quantity === expectedItem.quantity
              : null,
        unitPrice:
          expectedItem.unit_price_cents === undefined
            ? null
            : item
              ? item.unitPriceCents === expectedItem.unit_price_cents
              : null,
      });
      return {
        expectedIndex: expectedIndex + 1,
        alignedObservedIndex: alignedObservedIndex === undefined ? null : alignedObservedIndex + 1,
        sameIndex: fieldMatches(observedAtSameIndex),
        aligned: fieldMatches(alignedItem),
      };
    });
    const alignedObservedIndexes = new Set(alignment.pairs.map((pair) => pair.observedIndex));
    const unmatchedObservedIndexes = observed.flatMap((_, index) =>
      alignedObservedIndexes.has(index) ? [] : [index + 1],
    );
    const sectionDigests = (run.sectionDigests ?? []).filter(
      (section) =>
        isNonNegativeInteger(section.index) &&
        isSha256(section.inputSha256) &&
        isSha256(section.processedSha256) &&
        isPositiveInteger(section.width) &&
        isPositiveInteger(section.height),
    );

    const totalMatched = expected
      ? run.totalCents === expected.total_cents
      : gold
        ? run.totalCents === gold.total_cents
        : null;
    const excludedAmountMatched = sameExcludedAmounts(
      expected?.excluded_amounts,
      run.excludedAmounts,
    );
    const adjustmentMatched = sameAdjustments(expected, run.adjustments);
    const nameReview = { marked: 0, unmarkedMismatch: 0, unknown: 0 };
    let exact = 0;
    for (const [index, item] of observed.entries()) {
      const target = referenceItems[index];
      if (target?.name === item.name) exact++;
      if (item.review === true) nameReview.marked++;
      else if (item.review !== false) nameReview.unknown++;
      else if (target && target.name !== item.name) nameReview.unmarkedMismatch++;
    }
    const fractional = observed.filter(
      (item) => item.quantity !== undefined && !Number.isInteger(item.quantity),
    );
    if (fractional.some((item) => !item.unit)) reasons.push('quantity-unit-unknown');
    if (
      observed.some(
        ({ quantity, unit }) =>
          quantity !== undefined &&
          (!Number.isFinite(quantity) ||
            quantity <= 0 ||
            (!Number.isSafeInteger(quantity) &&
              (Number.isInteger(quantity) || (unit && !['kg', 'g', 'ml', 'l'].includes(unit))))),
      )
    ) {
      reasons.push('quantity-invalid');
    }
    if (observed.some((item) => !isNonNegativeInteger(item.lineTotalCents))) {
      reasons.push('line-total-invalid-or-missing');
    }
    if (run.totalCents !== undefined && !isNonNegativeInteger(run.totalCents))
      reasons.push('total-invalid');
    if (run.durationMs !== undefined && !isNonNegativeInteger(run.durationMs))
      reasons.push('duration-invalid');
    if (run.memoryBytes !== undefined && !isNonNegativeInteger(run.memoryBytes))
      reasons.push('memory-invalid');
    if (alignment.missing > 0) reasons.push('items-missing-from-output');
    if (alignment.extra > 0) reasons.push('extra-or-duplicate-items');
    if (explicitQuantityMissing > 0) reasons.push('explicit-quantity-missing');
    if (unitPriceMissing > 0) reasons.push('explicit-unit-price-missing');
    if (lineTotalMissing > 0) reasons.push('line-total-missing');
    if (totalMatched === false) reasons.push('total-mismatch');
    if (excludedAmountMatched === false) reasons.push('excluded-amount-mismatch');

    const measurementComplete =
      referenceMode === 'full-items' &&
      run.status === 'complete' &&
      run.items !== undefined &&
      run.totalCents !== undefined &&
      run.durationMs !== undefined &&
      run.excludedAmounts !== undefined;
    const captureComplete =
      referenceMode === 'full-items' &&
      run.status === 'complete' &&
      run.provider === 'google-mlkit' &&
      run.deviceType === 'physical' &&
      Boolean(
        (run.variantId || run.variant) &&
          run.variantRole &&
          run.buildNumber &&
          run.gitCommit &&
          run.overlayId &&
          isSha256(run.stagedSourcesSha256) &&
          run.deviceModel &&
          run.iosVersion,
      ) &&
      isSha256(run.sourceSha256) &&
      isDimensions(run.sourceDimensions) &&
      isSha256(run.preContrastSha256) &&
      isDimensions(run.preContrastDimensions) &&
      isSha256(run.processedSha256) &&
      isDimensions(run.processedDimensions) &&
      Boolean(run.normalizationVersion);
    return {
      sourceFile: run.sourceFile,
      variant: run.variantId ?? run.variant ?? 'unspecified',
      variantRole: run.variantRole ?? null,
      variantName: run.variantName ?? null,
      provider: run.provider,
      status: run.status,
      deviceType: run.deviceType ?? null,
      errorCode: run.errorCode ?? null,
      metadata: {
        buildNumber: run.buildNumber ?? null,
        gitCommit: run.gitCommit ?? null,
        overlayId: run.overlayId ?? null,
        deviceModel: run.deviceModel ?? null,
        iosVersion: run.iosVersion ?? null,
        sourceSha256: isSha256(run.sourceSha256) ? run.sourceSha256 : null,
        sourceDimensions: isDimensions(run.sourceDimensions) ? run.sourceDimensions : null,
        preContrastSha256: isSha256(run.preContrastSha256) ? run.preContrastSha256 : null,
        preContrastDimensions: isDimensions(run.preContrastDimensions)
          ? run.preContrastDimensions
          : null,
        processedSha256: isSha256(run.processedSha256) ? run.processedSha256 : null,
        processedDimensions: isDimensions(run.processedDimensions) ? run.processedDimensions : null,
        normalizationVersion: run.normalizationVersion ?? null,
        stagedSourcesSha256: isSha256(run.stagedSourcesSha256) ? run.stagedSourcesSha256 : null,
        sectionDigests,
      },
      measurementComplete,
      captureComplete,
      reasons,
      referenceMode,
      goldReferenceMode,
      goldAnchorCount,
      goldAnchorMatches: anchorsMatchInOrder(gold?.article_anchors ?? [], observed),
      expectedItemCount: referenceItems.length,
      observedItemCount: observed.length,
      position: score(positionMatched, referenceItems.length, alignment.missing),
      name: score(nameMatched, referenceItems.length, alignment.missing),
      quantity: score(
        explicitQuantityMatched,
        referenceItems.filter((item) => item.quantity !== undefined).length,
        explicitQuantityMissing,
      ),
      unitPrice: score(
        unitPriceMatched,
        referenceItems.filter((item) => item.unit_price_cents !== undefined).length,
        unitPriceMissing,
      ),
      strictIndex: {
        name: { matched: strictIndexMatched.name, compared: strictIndexCompared.name },
        lineTotal: {
          matched: strictIndexMatched.lineTotal,
          compared: strictIndexCompared.lineTotal,
        },
        nameAndLineTotal: {
          matched: strictIndexMatched.nameAndLineTotal,
          compared: strictIndexCompared.nameAndLineTotal,
        },
        completePosition: {
          matched: strictIndexMatched.completePosition,
          compared: strictIndexCompared.completePosition,
        },
        quantity: {
          matched: strictIndexMatched.quantity,
          compared: strictIndexCompared.quantity,
        },
        unitPrice: {
          matched: strictIndexMatched.unitPrice,
          compared: strictIndexCompared.unitPrice,
        },
      },
      positionDiagnostics,
      unmatchedObservedIndexes,
      lineTotal: score(
        lineTotalMatched,
        referenceItems.length,
        lineTotalMissing + alignment.missing,
      ),
      missingItems: alignment.missing,
      extraItems: alignment.extra,
      wrongNameItems: Math.max(0, referenceItems.length - nameMatched - alignment.missing),
      falseOrDuplicateItems:
        alignment.extra + Math.max(0, referenceItems.length - nameMatched - alignment.missing),
      totalMatched,
      excludedAmountMatched,
      adjustmentMatched,
      knownAmountsMatched: sameAdjustments(
        expected,
        run.adjustments?.filter((a) => a.prices.length > 0),
      ),
      nameComparison: compareCandidate(run, expected),
      differenceCents: run.differenceCents ?? null,
      reviewVerified: run.reviewVerified ?? null,
      exactName: { matched: exact, compared: referenceItems.length },
      nameReview,
      totalReview: run.totalReview ?? null,
      totalReviewReasons: run.totalReviewReasons ?? null,
      durationMs: isNonNegativeInteger(run.durationMs) ? run.durationMs : null,
      memoryBytes: isNonNegativeInteger(run.memoryBytes) ? run.memoryBytes : null,
    };
  });

  const runsBySource = new Map<string, number[]>();
  for (const [index, run] of input.runs.entries()) {
    runsBySource.set(run.sourceFile, [...(runsBySource.get(run.sourceFile) ?? []), index]);
  }
  for (const indexes of runsBySource.values()) {
    if (indexes.length < 2) continue;
    const sameValues = (select: (run: ReceiptOcrRun) => unknown) =>
      new Set(
        indexes
          .map((index) => JSON.stringify(select(input.runs[index])))
          .filter((value) => value !== undefined),
      ).size <= 1;
    const checks: [string, (run: ReceiptOcrRun) => unknown][] = [
      ['source-hash-mismatch-across-variants', (run) => run.sourceSha256],
      ['source-dimensions-mismatch-across-variants', (run) => run.sourceDimensions],
      ['pre-contrast-hash-mismatch-across-variants', (run) => run.preContrastSha256],
      ['pre-contrast-dimensions-mismatch-across-variants', (run) => run.preContrastDimensions],
      ['normalization-mismatch-across-variants', (run) => run.normalizationVersion],
      ['build-mismatch-across-variants', (run) => run.buildNumber],
      ['commit-mismatch-across-variants', (run) => run.gitCommit],
      ['overlay-mismatch-across-variants', (run) => run.overlayId],
      ['staged-sources-mismatch-across-variants', (run) => run.stagedSourcesSha256],
      ['device-type-mismatch-across-variants', (run) => run.deviceType],
      ['device-model-mismatch-across-variants', (run) => run.deviceModel],
      ['ios-version-mismatch-across-variants', (run) => run.iosVersion],
    ];
    const failures = checks.filter(([, select]) => !sameValues(select)).map(([reason]) => reason);
    if (failures.length > 0) {
      for (const index of indexes) {
        const result = results[index];
        result.reasons.push(...failures);
        result.captureComplete = false;
      }
    }
  }

  const googleRuns = results.filter(
    (result) => result.provider === 'google-mlkit' && result.referenceMode === 'full-items',
  );
  const accuracy = (
    runs: readonly ReceiptOcrRunResult[],
    field: keyof Pick<
      ReceiptOcrRunResult,
      'name' | 'position' | 'quantity' | 'unitPrice' | 'lineTotal'
    >,
    byReference: boolean,
  ) => {
    if (!byReference) {
      return ratio(
        runs.reduce((sum, result) => sum + result[field].matched, 0),
        runs.reduce((sum, result) => sum + result[field].compared, 0),
      );
    }
    const groups = new Map<string, ReceiptOcrRunResult[]>();
    for (const result of runs) {
      groups.set(referenceKey(result.sourceFile, references), [
        ...(groups.get(referenceKey(result.sourceFile, references)) ?? []),
        result,
      ]);
    }
    const caseScores = [...groups.values()]
      .map((group) =>
        ratio(
          group.reduce((sum, result) => sum + result[field].matched, 0),
          group.reduce((sum, result) => sum + result[field].compared, 0),
        ),
      )
      .filter((value): value is number => value !== null);
    return caseScores.length
      ? caseScores.reduce((sum, value) => sum + value, 0) / caseScores.length
      : null;
  };
  const strictIndexSummary = (
    runs: readonly ReceiptOcrRunResult[],
    field: keyof StrictIndexScores,
  ) => {
    const matched = runs.reduce((sum, result) => sum + result.strictIndex[field].matched, 0);
    const compared = runs.reduce((sum, result) => sum + result.strictIndex[field].compared, 0);
    const groups = new Map<string, ReceiptOcrRunResult[]>();
    for (const result of runs) {
      groups.set(referenceKey(result.sourceFile, references), [
        ...(groups.get(referenceKey(result.sourceFile, references)) ?? []),
        result,
      ]);
    }
    const referenceScores = [...groups.values()]
      .map((group) => {
        const groupMatched = group.reduce(
          (sum, result) => sum + result.strictIndex[field].matched,
          0,
        );
        const groupCompared = group.reduce(
          (sum, result) => sum + result.strictIndex[field].compared,
          0,
        );
        return ratio(groupMatched, groupCompared);
      })
      .filter((value): value is number => value !== null);
    return {
      matched,
      compared,
      imageWeightedAccuracy: ratio(matched, compared),
      referenceMeanAccuracy: referenceScores.length
        ? referenceScores.reduce((sum, value) => sum + value, 0) / referenceScores.length
        : null,
    };
  };
  const variantNames = [...new Set(googleRuns.map((result) => result.variant))].sort();
  const variantSummary = variantNames.map((variant) => {
    const variantRuns = googleRuns.filter((result) => result.variant === variant);
    const role = variantRuns[0]?.variantRole ?? null;
    return {
      variant,
      role,
      runs: variantRuns.length,
      nameAccuracy: accuracy(variantRuns, 'name', true),
      positionAccuracy: accuracy(variantRuns, 'position', true),
      quantityAccuracy: accuracy(variantRuns, 'quantity', true),
      unitPriceAccuracy: accuracy(variantRuns, 'unitPrice', true),
      lineTotalAccuracy: accuracy(variantRuns, 'lineTotal', true),
      imageWeightedNameAccuracy: accuracy(variantRuns, 'name', false),
      totalMatches: variantRuns.filter((result) => result.totalMatched === true).length,
      excludedAmountMatches: variantRuns.filter((result) => result.excludedAmountMatched === true)
        .length,
      meanDurationMs: mean(variantRuns.map((result) => result.durationMs)),
      meanMemoryBytes: mean(variantRuns.map((result) => result.memoryBytes)),
      strictIndex: {
        name: strictIndexSummary(variantRuns, 'name'),
        lineTotal: strictIndexSummary(variantRuns, 'lineTotal'),
        nameAndLineTotal: strictIndexSummary(variantRuns, 'nameAndLineTotal'),
        completePosition: strictIndexSummary(variantRuns, 'completePosition'),
        quantity: strictIndexSummary(variantRuns, 'quantity'),
        unitPrice: strictIndexSummary(variantRuns, 'unitPrice'),
      },
    };
  });
  const completeAbcSourceFiles = [...runsBySource.entries()].flatMap(([sourceFile, indexes]) => {
    const sourceRuns = indexes.map((index) => input.runs[index]);
    const roleCount = (role: 'A' | 'B' | 'C') =>
      sourceRuns.filter((run) => run.variantRole === role).length;
    const ids = sourceRuns.map((run) => run.variantId ?? run.variant).filter(Boolean);
    const complete =
      roleCount('A') === 1 &&
      roleCount('B') === 1 &&
      roleCount('C') === 4 &&
      ids.length === 6 &&
      new Set(ids).size === 6 &&
      indexes.every((index) => results[index].captureComplete);
    return complete ? [sourceFile] : [];
  });
  const completeASourceFiles = [...runsBySource.entries()].flatMap(([sourceFile, indexes]) => {
    const sourceRuns = indexes.map((index) => input.runs[index]);
    const complete =
      sourceRuns.length === 1 &&
      sourceRuns[0]?.variantRole === 'A' &&
      indexes.every((index) => results[index].captureComplete);
    return complete ? [sourceFile] : [];
  });
  const completeACorpus =
    results.length === references.length &&
    references.every((source) => completeASourceFiles.includes(source.file));
  const completeAbcCorpus =
    results.length === references.length * 6 &&
    references.every((source) => completeAbcSourceFiles.includes(source.file));
  return {
    runId: input.runId ?? null,
    providerRequirement: 'google-mlkit',
    measurementNote:
      'Completeness means the full reference and required measurements are present; it is not a quality pass.',
    strictIndexNote:
      'strictIndex compares each expected item only with the observed item at the same array index; it does not align rows. completePosition requires the exact printed name and line total plus every explicitly referenced quantity and unit price.',
    summary: {
      runs: results.length,
      googleMlKitFullReferenceRuns: googleRuns.length,
      measurementCompleteRuns: results.filter((result) => result.measurementComplete).length,
      captureCompleteRuns: results.filter((result) => result.captureComplete).length,
      nonGoogleOrUnsupportedRuns: results.length - googleRuns.length,
      incompleteDataRuns: googleRuns.filter((result) => !result.measurementComplete).length,
      uniqueFullReferenceCases: uniqueReferenceCount(references),
      imageVariants: results.length,
      completeAbcSourceGroups: completeAbcSourceFiles.length,
      completeAbcCorpus,
      completeASourceGroups: completeASourceFiles.length,
      completeACorpus,
      capturedCorpus: completeACorpus || completeAbcCorpus,
      incompleteAbcSources: references
        .filter((source) => !completeAbcSourceFiles.includes(source.file))
        .map((source) => source.file),
      meanNameAccuracy: accuracy(googleRuns, 'name', true),
      meanPositionAccuracy: accuracy(googleRuns, 'position', true),
      meanQuantityAccuracy: accuracy(googleRuns, 'quantity', true),
      meanUnitPriceAccuracy: accuracy(googleRuns, 'unitPrice', true),
      meanLineTotalAccuracy: accuracy(googleRuns, 'lineTotal', true),
      imageWeightedNameAccuracy: accuracy(googleRuns, 'name', false),
      imageWeightedPositionAccuracy: accuracy(googleRuns, 'position', false),
      imageWeightedQuantityAccuracy: accuracy(googleRuns, 'quantity', false),
      imageWeightedUnitPriceAccuracy: accuracy(googleRuns, 'unitPrice', false),
      imageWeightedLineTotalAccuracy: accuracy(googleRuns, 'lineTotal', false),
      totalMatches: googleRuns.filter((result) => result.totalMatched === true).length,
      excludedAmountMatches: googleRuns.filter((result) => result.excludedAmountMatched === true)
        .length,
      meanDurationMs: mean(googleRuns.map((result) => result.durationMs)),
      meanMemoryBytes: mean(googleRuns.map((result) => result.memoryBytes)),
      strictIndex: {
        name: strictIndexSummary(googleRuns, 'name'),
        lineTotal: strictIndexSummary(googleRuns, 'lineTotal'),
        nameAndLineTotal: strictIndexSummary(googleRuns, 'nameAndLineTotal'),
        completePosition: strictIndexSummary(googleRuns, 'completePosition'),
        quantity: strictIndexSummary(googleRuns, 'quantity'),
        unitPrice: strictIndexSummary(googleRuns, 'unitPrice'),
      },
    },
    variants: variantSummary,
    results,
  };
}

function mean(values: readonly (number | null)[]): number | null {
  const present = values.filter((value): value is number => value !== null);
  return present.length
    ? Math.round(present.reduce((sum, value) => sum + value, 0) / present.length)
    : null;
}

function usage(): string {
  return 'Usage: bun scripts/receipt-ocr-evaluate.ts <runner-report.json> [output.json]';
}

function parseInput(value: unknown): ReceiptOcrInput {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('runs' in value) ||
    !Array.isArray(value.runs)
  ) {
    throw new Error('Runner report must contain a runs array.');
  }
  const runs = value.runs as unknown[];
  if (
    runs.some(
      (run) =>
        typeof run !== 'object' ||
        run === null ||
        !('sourceFile' in run) ||
        typeof run.sourceFile !== 'string' ||
        !('provider' in run) ||
        typeof run.provider !== 'string' ||
        !('status' in run) ||
        typeof run.status !== 'string',
    )
  ) {
    throw new Error('Runner report contains a record without source file, provider, or status.');
  }
  return value as ReceiptOcrInput;
}

if (import.meta.main) {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath) {
    process.stderr.write(`${usage()}\n`);
    process.exitCode = 2;
  } else {
    try {
      const input = parseInput(JSON.parse(fs.readFileSync(path.resolve(inputPath), 'utf8')));
      const result = evaluateReceiptOcr(input);
      const serialized = `${JSON.stringify(result, null, 2)}\n`;
      if (outputPath) {
        const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
        const target = path.resolve(outputPath);
        if (!target.startsWith(`${repositoryRoot}${path.sep}`)) {
          throw new Error('Report output must stay inside the project workspace.');
        }
        fs.writeFileSync(target, serialized, { mode: 0o600 });
        fs.chmodSync(target, 0o600);
      } else {
        process.stdout.write(serialized);
      }
    } catch (error) {
      process.stderr.write(
        `${error instanceof Error ? error.message : 'Invalid runner report.'}\n`,
      );
      process.exitCode = 1;
    }
  }
}
