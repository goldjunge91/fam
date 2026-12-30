import expectedManifest from '../testbilder/receipt-ocr-expected.json';
import {
  evaluateReceiptOcr,
  type ReceiptOcrInput,
  type ReceiptOcrRun,
} from '../scripts/receipt-ocr-evaluate';

const sources = expectedManifest.sources as {
  file: string;
  items: {
    name: string;
    quantity?: number;
    unit_price_cents?: number;
    line_total_cents: number;
  }[];
  total_cents: number;
  excluded_amounts?: { label: string; line_total_cents: number }[];
}[];

function exactRun(file = 'IMG_4218.png'): ReceiptOcrRun {
  const source = sources.find((candidate) => candidate.file === file);
  if (!source) throw new Error(`Missing reference for ${file}`);
  return {
    sourceFile: source.file,
    provider: 'google-mlkit',
    status: 'complete',
    variant: 'B-original',
    items: source.items.map((item, index) => ({
      position: index + 1,
      name: item.name,
      quantity: item.quantity ?? 1,
      ...(item.unit_price_cents === undefined ? {} : { unitPriceCents: item.unit_price_cents }),
      lineTotalCents: item.line_total_cents,
    })),
    totalCents: source.total_cents,
    excludedAmounts: (source.excluded_amounts ?? []).map((item) => ({
      label: item.label,
      lineTotalCents: item.line_total_cents,
    })),
    durationMs: 1200,
    memoryBytes: 24000000,
    deviceType: 'physical',
    buildNumber: 'test-build',
    gitCommit: 'test-commit',
    overlayId: 'test-overlay',
    deviceModel: 'iPhone test fixture',
    iosVersion: 'test-iOS',
    sourceSha256: 'a'.repeat(64),
    sourceDimensions: { width: 1200, height: 2400 },
    preContrastSha256: 'c'.repeat(64),
    preContrastDimensions: { width: 1200, height: 2400 },
    processedSha256: 'b'.repeat(64),
    processedDimensions: { width: 1200, height: 2400 },
    stagedSourcesSha256: 'f'.repeat(64),
    sectionDigests: [
      {
        index: 0,
        inputSha256: 'd'.repeat(64),
        processedSha256: 'e'.repeat(64),
        width: 600,
        height: 800,
      },
    ],
    normalizationVersion: 'receipt-parser-v1',
    variantId: 'B',
    variantRole: 'B',
  };
}

function input(run: ReceiptOcrRun): ReceiptOcrInput {
  return { runId: 'offline-fixture', runs: [run] };
}

describe('receipt OCR JSON evaluation', () => {
  it('compares only identical captured positions and flags newly silent errors', () => {
    const run = exactRun();
    if (!run.items) throw new Error('Missing items');
    run.items = run.items.map((row, i) => ({ ...row, review: false, sourceIndex: i }));
    run.candidate = run.items.map((row) => ({ ...row }));
    run.candidate[0].name = 'Lauch';
    run.alternativeHashes = run.items.map(() => []);
    const check = () => evaluateReceiptOcr(input(run)).results[0].nameComparison;
    expect(check()).toMatchObject({
      aligned: true,
      lost: 1,
      newUnmarked: 1,
      available: 0,
      matched: run.items.length - 1,
    });
    run.candidate[0].review = true;
    expect(check()).toMatchObject({ marked: 1, newUnmarked: 0 });
    run.candidate[0].quantity = 7;
    expect(check()).toEqual({ aligned: false });
    run.deviceType = 'simulator';
    expect(check()).toBeNull();
  });

  it('reports distinct names, unmarked differences and the actual total warning', () => {
    const run = exactRun();
    if (!run.items) throw new Error('Missing items');
    for (const item of run.items) item.review = false;
    run.items[0].name = run.items[0].name.toUpperCase();
    run.items[1].name = 'Pflaumen';
    run.items[2].review = true;
    run.totalReview = true;
    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.exactName.matched).toBe(run.items.length - 2);
    expect(result.strictIndex.name.matched).toBe(run.items.length - 2);
    expect(result.nameReview).toEqual({ marked: 1, unmarkedMismatch: 2, unknown: 0 });
    expect(result.totalReview).toBe(true);
    expect(result.adjustmentMatched).toBeNull();
  });

  it('keeps discounts, deposits and the older exclusion list separate', () => {
    const run = exactRun('IMG_4219_rabatt_1.29.png');
    run.adjustments = [
      { kind: 'payment', prices: [4337] },
      { kind: 'coupon', prices: [129] },
      { kind: 'deposit', prices: [25] },
    ];
    run.excludedAmounts = [];
    const evaluate = () => evaluateReceiptOcr(input(run)).results[0];
    expect(evaluate()).toMatchObject({ adjustmentMatched: true, excludedAmountMatched: false });
    run.adjustments[2].prices = [-25];
    expect(evaluate().adjustmentMatched).toBe(false);
    run.adjustments[2].prices = [25];
    run.adjustments.push({ kind: 'coupon', prices: [129] });
    expect(evaluate().adjustmentMatched).toBe(false);
    run.adjustments[3].prices = [];
    expect(evaluate().adjustmentMatched).toBeNull();
    expect(evaluate().knownAmountsMatched).toBe(true);
  });

  it('distinguishes a fractional weight from an invalid count and absent units', () => {
    const run = exactRun();
    const item = run.items?.[0];
    if (!item) throw new Error('No item');
    item.quantity = 0.36;
    const evaluate = () => evaluateReceiptOcr(input(run)).results[0];
    expect(evaluate().reasons).toContain('quantity-unit-unknown');
    item.unit = 'kg';
    expect(evaluate().reasons).not.toContain('quantity-invalid');
    expect(evaluate().strictIndex.quantity.compared).toEqual(3);
    item.unit = 'Stück';
    expect(evaluate().reasons).toContain('quantity-invalid');
  });

  it('requires printed punctuation without penalizing price and quantity scores', () => {
    const run = exactRun('IMG_4219_rabatt_1.29.png');
    if (run.items?.[0]) run.items[0].name = run.items[0].name.replaceAll('.', ' ');
    const report = evaluateReceiptOcr(input(run));
    const result = report.results[0];

    expect(result.measurementComplete).toBe(true);
    expect(result.referenceMode).toBe('full-items');
    expect(result.name).toEqual({ matched: 18, compared: 19, missing: 0 });
    expect(result.position).toEqual({ matched: 18, compared: 19, missing: 0 });
    expect(result.quantity.matched).toBe(4);
    expect(result.quantity.compared).toBe(4);
    expect(result.lineTotal.matched).toBe(19);
    expect(result.totalMatched).toBe(true);
    expect(result.excludedAmountMatched).toBe(true);
    expect(result.measurementComplete).toBe(true);
    expect(result.durationMs).toBe(1200);
    expect(result.memoryBytes).toBe(24000000);
  });

  it('uses exact names and reports wrong order, duplicates and extra items', () => {
    const run = exactRun();
    run.items = [...(run.items ?? [])].reverse();
    run.items.push({
      position: run.items.length + 1,
      name: run.items[0].name,
      quantity: 1,
      lineTotalCents: 0,
    });

    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.measurementComplete).toBe(true);
    expect(result.reasons).toContain('extra-or-duplicate-items');
    expect(result.position.matched).toBe(1);
    expect(result.name.matched).toBe(2);
    expect(result.extraItems).toBe(1);
    expect(result.falseOrDuplicateItems).toBe(result.wrongNameItems + result.extraItems);
    expect(result.wrongNameItems).toBeGreaterThan(0);
  });

  it('keeps partial Google ML Kit output in the comparison without marking it ready', () => {
    const run = exactRun();
    run.status = 'partial';
    run.items = run.items?.slice(0, 1);
    run.totalCents = undefined;

    const report = evaluateReceiptOcr(input(run));
    expect(report.summary.measurementCompleteRuns).toBe(0);
    expect(report.summary.googleMlKitFullReferenceRuns).toBe(1);
    expect(report.results[0].reasons).toEqual(
      expect.arrayContaining(['run-incomplete', 'total-missing', 'items-missing-from-output']),
    );
    expect(report.summary.meanNameAccuracy).not.toBeNull();
  });

  it('does not count another OCR provider in Google ML Kit metrics or acceptance', () => {
    const run = exactRun();
    run.provider = 'apple-vision';

    const report = evaluateReceiptOcr(input(run));
    expect(report.summary.nonGoogleOrUnsupportedRuns).toBe(1);
    expect(report.summary.googleMlKitFullReferenceRuns).toBe(0);
    expect(report.results[0].measurementComplete).toBe(true);
    expect(report.results[0].reasons).toContain('provider-not-google-mlkit');
  });

  it('does not count simulator data as a complete device measurement', () => {
    const run = exactRun();
    run.deviceType = 'simulator';

    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.measurementComplete).toBe(true);
    expect(result.captureComplete).toBe(false);
    expect(result.reasons).toContain('not-a-physical-device');
  });

  it('aligns items after a missing row without shifting later item comparisons', () => {
    const run = exactRun();
    run.items?.splice(3, 1);

    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.measurementComplete).toBe(true);
    expect(result.missingItems).toBe(1);
    expect(result.extraItems).toBe(0);
    expect(result.name.matched).toBe(result.name.compared - 1);
    expect(result.lineTotal.matched).toBe(result.lineTotal.compared - 1);
  });

  it('keeps complete captures separate from OCR quality errors', () => {
    const run = exactRun();
    run.items?.splice(3, 1);

    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.measurementComplete).toBe(true);
    expect(result.captureComplete).toBe(true);
    expect(result.missingItems).toBe(1);
    expect(result.reasons).toContain('items-missing-from-output');

    run.totalCents = undefined;
    const missingTotal = evaluateReceiptOcr(input(run)).results[0];
    expect(missingTotal.measurementComplete).toBe(false);
    expect(missingTotal.captureComplete).toBe(true);
    expect(missingTotal.reasons).toContain('total-missing');
  });

  it('reports strict index scores separately when an extra item shifts later rows', () => {
    const run = exactRun('IMG_4219_rabatt_1.29.png');
    run.items?.unshift({ position: 1, name: 'Zusätzlicher Artikel', lineTotalCents: 1 });
    run.items?.forEach((item, index) => {
      item.position = index + 1;
    });

    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.name.matched).toBe(result.expectedItemCount);
    expect(result.lineTotal.matched).toBe(result.expectedItemCount);
    expect(result.strictIndex.nameAndLineTotal.compared).toBe(result.expectedItemCount);
    expect(result.strictIndex.nameAndLineTotal.matched).toBeLessThan(result.expectedItemCount);
    expect(result.strictIndex.lineTotal.matched).toBeLessThan(result.expectedItemCount);
    expect(result.positionDiagnostics).toHaveLength(result.expectedItemCount);
    expect(result.positionDiagnostics[0].alignedObservedIndex).toBe(2);
    expect(result.positionDiagnostics[0].sameIndex.name).toBe(false);
    expect(result.positionDiagnostics[0].aligned.name).toBe(true);
    expect(result.unmatchedObservedIndexes).toHaveLength(1);
    expect(result.metadata.sectionDigests).toEqual([
      {
        index: 0,
        inputSha256: 'd'.repeat(64),
        processedSha256: 'e'.repeat(64),
        width: 600,
        height: 800,
      },
    ]);
  });

  it('marks a complete six-source A-only capture corpus independently of OCR quality', () => {
    const runs = sources.map((source) => {
      const run = exactRun(source.file);
      run.variantId = 'A-percentile';
      run.variantRole = 'A';
      run.variantName = 'A';
      return run;
    });

    const report = evaluateReceiptOcr({ runs });
    expect(report.summary.completeACorpus).toBe(true);
    expect(report.summary.completeASourceGroups).toBe(6);
    expect(report.summary.completeAbcCorpus).toBe(false);
    expect(report.summary.capturedCorpus).toBe(true);
  });

  it('does not count the identical X1 and X2 manifests as separate reference cases', () => {
    const report = evaluateReceiptOcr({ runs: [] });
    expect(report.summary.uniqueFullReferenceCases).toBe(5);
  });

  it('distinguishes selected gold anchors from the full 4231 gold reference', () => {
    const thinGold = evaluateReceiptOcr(input(exactRun('IMG_4218.png'))).results[0];
    const fullGold = evaluateReceiptOcr(input(exactRun('IMG_4231.png'))).results[0];

    expect(thinGold.goldReferenceMode).toBe('selected-anchors');
    expect(thinGold.goldAnchorCount).toBe(4);
    expect(fullGold.goldReferenceMode).toBe('full-items');
    expect(fullGold.goldAnchorCount).toBe(17);
  });

  it('weights identical X1 and X2 reference content once in the case mean', () => {
    const edeka = exactRun('IMG_4218.png');
    const x1 = exactRun('IMG_4232_zoomX1_rabatt_2.20.png');
    const x2 = exactRun('IMG_4232_zoomX2_rabatt_2.20.png');
    for (const run of [edeka, x1, x2]) {
      run.variantId = 'B';
      run.variantRole = 'B';
    }
    x2.items = x2.items?.map((item) => ({ ...item, name: 'Karotten' }));

    const report = evaluateReceiptOcr({ runs: [edeka, x1, x2] });
    expect(report.summary.meanNameAccuracy).toBeCloseTo(0.75);
    expect(report.summary.imageWeightedNameAccuracy).toBeGreaterThan(
      report.summary.meanNameAccuracy ?? 0,
    );
  });

  it('requires A, B and four distinct C variants for a complete comparison group', () => {
    const runs = ['A', 'B', 'C1', 'C2', 'C3', 'C4'].map((variantId) => {
      const run = exactRun();
      run.variantId = variantId;
      run.variantRole = variantId === 'A' ? 'A' : variantId === 'B' ? 'B' : 'C';
      return run;
    });

    expect(evaluateReceiptOcr({ runs }).summary.completeAbcSourceGroups).toBe(1);
  });

  it('requires exactly one A and one B rather than merely their presence', () => {
    const runs = ['A', 'A-copy', 'B', 'C1', 'C2', 'C3', 'C4'].map((variantId) => {
      const run = exactRun();
      run.variantId = variantId;
      run.variantRole = variantId.startsWith('A') ? 'A' : variantId === 'B' ? 'B' : 'C';
      return run;
    });

    expect(evaluateReceiptOcr({ runs }).summary.completeAbcSourceGroups).toBe(0);

    const duplicateAcrossRoles = runs.slice(0, 6);
    duplicateAcrossRoles[1].variantId = duplicateAcrossRoles[0].variantId;
    expect(evaluateReceiptOcr({ runs: duplicateAcrossRoles }).summary.completeAbcSourceGroups).toBe(
      0,
    );
  });

  it('marks the entire six-image corpus complete only when every image has a full A/B/C set', () => {
    const variants = [
      { id: 'A', role: 'A' },
      { id: 'B', role: 'B' },
      { id: 'C1', role: 'C' },
      { id: 'C2', role: 'C' },
      { id: 'C3', role: 'C' },
      { id: 'C4', role: 'C' },
    ] as const;
    const runs = sources.flatMap((source) =>
      variants.map((variant) => {
        const run = exactRun(source.file);
        run.variantId = variant.id;
        run.variantRole = variant.role;
        return run;
      }),
    );

    const report = evaluateReceiptOcr({ runs });
    expect(report.summary.completeAbcSourceGroups).toBe(6);
    expect(report.summary.completeAbcCorpus).toBe(true);
    expect(report.summary.incompleteAbcSources).toEqual([]);
  });

  it('rejects repeated C IDs and input or pre-contrast hash mismatches', () => {
    const runs = ['A', 'B', 'C1', 'C2', 'C3', 'C3'].map((variantId) => {
      const run = exactRun();
      run.variantId = variantId;
      run.variantRole = variantId === 'A' ? 'A' : variantId === 'B' ? 'B' : 'C';
      return run;
    });
    runs[1].sourceSha256 = 'd'.repeat(64);
    runs[2].preContrastSha256 = 'e'.repeat(64);
    runs[4].buildNumber = 'different-build';
    runs[5].deviceModel = 'different-device';

    const report = evaluateReceiptOcr({ runs });
    expect(report.summary.completeAbcSourceGroups).toBe(0);
    expect(report.results[0].reasons).toContain('source-hash-mismatch-across-variants');
    expect(report.results[0].reasons).toContain('pre-contrast-hash-mismatch-across-variants');
    expect(report.results[0].reasons).toContain('build-mismatch-across-variants');
    expect(report.results[0].reasons).toContain('device-model-mismatch-across-variants');
  });

  it('marks unknown sources and invalid values as not ready', () => {
    const run: ReceiptOcrRun = {
      sourceFile: 'IMG_9999.png',
      provider: 'google-mlkit',
      status: 'complete',
      items: [{ position: 0, name: 'Haferflocken', quantity: 0, lineTotalCents: -1 }],
      totalCents: -1,
    };
    const result = evaluateReceiptOcr(input(run)).results[0];
    expect(result.measurementComplete).toBe(false);
    expect(result.reasons).toEqual(
      expect.arrayContaining(['unknown-source', 'full-reference-missing']),
    );
    expect(result.referenceMode).toBe('missing');
  });
});
