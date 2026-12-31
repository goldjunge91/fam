import {
  type ConfirmReceiptInput,
  type CreateReceiptInput,
  type CreateReceiptItemInput,
  confirmReceipt,
  confirmReceiptItem,
  createReceipt,
  createReceiptItem,
  type ReceiptApiDependencies,
  type ReceiptItemReference,
  saveReceiptReview,
} from '@/features/ocr/authority/api';
import { receiptCaptureAssetId } from '@/features/ocr/capture/capture/ids';
import { markReceiptCaptureFailed } from '@/features/ocr/capture/domain/actions';
import type {
  ReceiptCaptureDraft,
  ReceiptCaptureReviewSnapshot,
} from '@/features/ocr/capture/domain/types';
import { debugLogEvent } from '@/lib/observability/debug-log';
import { parseReceiptLines } from './domain/parser';
import { parseMoneyTokens } from './domain/parser/common';
import { normalizeInput } from './domain/parser/input';
import type { ReceiptDraft, ReceiptOcrLine } from './domain/types';
import {
  getReceiptOcrAvailability,
  prepareReceiptOcr,
  type ReceiptOcrErrorCode,
  type ReceiptOcrProvider,
  type ReceiptOcrResult,
} from './native';
import {
  compareReceiptNames,
  type ReceiptReadings,
  receiptColumnPlan,
  receiptNameTargets,
} from './receipt-name-comparison';
import { applyNameReadings, locateReceiptNames } from './receipt-name-consensus';
import {
  recognizeReceiptPageSections,
  rereadReceiptNames,
  scanNameColumn,
} from './receipt-page-sections';
import { planPrintedRows } from './receipt-print';
import { getReceiptReviewValidationErrors } from './review/model';

export type ReceiptProcessingFailure = {
  code: string;
  message: string;
  pageIndex: number;
};

export type ReceiptProcessingResult =
  | {
      kind: 'success';
      captureId: string;
      draft: ReceiptDraft;
    }
  | {
      kind: 'failed';
      captureId: string;
      failure: ReceiptProcessingFailure;
    };

export type ReceiptProcessingProgress =
  | { phase: 'preparing'; progress: number }
  | { phase: 'reading'; pageIndex: number; pageCount: number };

// 021. Extracts a stable failure code and message from processing errors.
function errorDetails(error: unknown): { code: string; message: string } {
  if (typeof error === 'object' && error !== null) {
    const candidate = error as { code?: unknown; message?: unknown };
    if (typeof candidate.code === 'string' && candidate.code.trim().length > 0) {
      return {
        code: candidate.code,
        message:
          typeof candidate.message === 'string' && candidate.message.trim().length > 0
            ? candidate.message
            : candidate.code,
      };
    }
  }

  return {
    code: 'RECEIPT_PROCESSING_FAILED',
    message: error instanceof Error && error.message ? error.message : 'Receipt processing failed.',
  };
}

// 064. Adds the capture-page index to each normalized OCR line.
function pageLines(result: ReceiptOcrResult, pageIndex: number): ReceiptOcrLine[] {
  return result.lines.map((line) => ({
    text: line.text,
    confidence: line.confidence,
    boundingBox: line.boundingBox,
    pageIndex,
  }));
}

// Require two independent observations at the same price and position.
// A collision can attach one name to both prices. Only move it when the
// second reading locates that exact text on the adjacent row.
function rotatedNames(
  original: ReceiptDraft,
  draft: ReceiptDraft,
  layout: ReturnType<typeof normalizeInput>,
  page: ReceiptReadings,
) {
  if (!page.rotation || !page.scaled?.length || draft.totalCents.value === null) return draft;
  const scans = [...page.scaled, page.sections].map((lines) => {
    const rows = normalizeInput(lines);
    const parsed = parseReceiptLines(rows);
    if (
      parsed.totalCents.value !== draft.totalCents.value ||
      parsed.items.length !== draft.items.length
    )
      return undefined;
    return parsed.items.map((item, i) => {
      const box = rows[item.sourceLineIndex].boundingBox;
      const sourceBox = layout[draft.items[i].sourceLineIndex].boundingBox;
      if (
        !box ||
        !sourceBox ||
        item.lineTotalCents.value === null ||
        item.lineTotalCents.value !== draft.items[i].lineTotalCents.value ||
        Math.abs(box.y - sourceBox.y) > Math.max(box.height, sourceBox.height) ||
        Math.abs(box.x - sourceBox.x) > sourceBox.height
      )
        return undefined;
      return item.name;
    });
  });
  const confirmed = draft.items.map((_, i) => {
    const alternatives = scans.flatMap((scan) => (scan?.[i] ? [scan[i]] : []));
    return alternatives.find((name, j) => alternatives.indexOf(name) !== j);
  });
  const items = draft.items.map((item, i) => {
    const repeated = confirmed[i];
    if (repeated)
      return repeated === item.name ? item : { ...item, name: repeated, needsReview: true };
    const previous = draft.items[i - 1];
    const upper = confirmed[i - 1];
    if (!previous || !upper || upper === previous.name) return item;
    const a = layout[previous.sourceLineIndex].boundingBox;
    const b = layout[item.sourceLineIndex].boundingBox;
    if (!a || !b || Math.abs(a.y - b.y) >= Math.min(a.height, b.height) / 4) return item;

    // The price boxes can cross on a slant. Verify the original label in
    // the left column below the independently confirmed upper label.
    const labels = page.whole
      .filter(
        ({ boundingBox: box }) =>
          Math.abs(box.x - a.x) < box.height &&
          box.y >= Math.min(a.y, b.y) &&
          box.y + box.height / 2 <= Math.max(a.y + a.height, b.y + b.height),
      )
      .sort((left, right) => left.boundingBox.y - right.boundingBox.y);
    if (
      labels.length !== 2 ||
      labels[0].text !== upper ||
      labels[1].text !== original.items[i - 1].name ||
      labels[1].boundingBox.y - labels[0].boundingBox.y < labels[0].boundingBox.height / 2
    )
      return item;
    return { ...item, name: previous.name, needsReview: true };
  });
  return { ...draft, items };
}

// 020. Recognizes captured pages in order and parses one transient receipt draft.
//     Failures retain the page index; raw OCR lines stay internal to this step.
export async function processReceiptCapture(input: {
  capture: ReceiptCaptureDraft;
  provider?: ReceiptOcrProvider;
  onProgress?: (progress: ReceiptProcessingProgress) => void;
}): Promise<ReceiptProcessingResult> {
  const lines: ReceiptOcrLine[] = [];
  const readings: ReceiptReadings[] = [];

  try {
    input.onProgress?.({ phase: 'preparing', progress: 0 });
    if (input.provider !== 'google-mlkit') {
      const availability = await getReceiptOcrAvailability();
      if (availability.status !== 'available') {
        await prepareReceiptOcr({
          onProgress: (progress) => input.onProgress?.({ phase: 'preparing', progress }),
        });
      }
    }
  } catch (error: unknown) {
    const details = errorDetails(error);
    return {
      kind: 'failed',
      captureId: input.capture.id,
      failure: { ...details, pageIndex: 0 },
    };
  }

  for (const [pageIndex, page] of input.capture.pages.entries()) {
    try {
      input.onProgress?.({
        phase: 'reading',
        pageIndex,
        pageCount: input.capture.pages.length,
      });
      const result = await recognizeReceiptPageSections(page.localUri, {
        provider: input.provider,
      });
      lines.push(...pageLines(result, pageIndex));
      if (input.provider === 'google-mlkit' && result.readings)
        readings[pageIndex] = result.readings;
    } catch (error: unknown) {
      const details = errorDetails(error);
      return {
        kind: 'failed',
        captureId: input.capture.id,
        failure: { ...details, pageIndex },
      };
    }
  }

  try {
    const layout = normalizeInput(lines);
    let parsed = parseReceiptLines(layout);
    // Restore a missing multiplied amount only from the same printed row.
    if (
      readings.length === 1 &&
      readings[0]?.sections.length &&
      parsed.items.some((item) => item.lineTotalCents.value === null)
    ) {
      const sections = normalizeInput(readings[0].sections);
      const alternate = parseReceiptLines(sections);
      if (
        alternate.totalCents.value !== null &&
        alternate.totalCents.value === parsed.totalCents.value &&
        alternate.totalCents.differenceCents === 0
      ) {
        const repaired = layout.slice();
        for (const item of parsed.items) {
          if (item.lineTotalCents.value !== null) continue;
          const row = layout[item.sourceLineIndex];
          const box = row.boundingBox;
          if (!box || row.pageIndex !== 0) continue;
          const matches = alternate.items.filter((alt) => {
            const other = sections[alt.sourceLineIndex].boundingBox;
            const rate = alt.unitPriceCents?.value;
            return (
              other &&
              alt.name === item.name &&
              alt.quantity &&
              rate &&
              rate * alt.quantity === alt.lineTotalCents.value &&
              parseMoneyTokens(row.text).some((token) => token.cents === rate) &&
              Math.abs(box.y - other.y) < Math.min(box.height, other.height) / 2
            );
          });
          if (matches.length === 1)
            repaired[row.index] = {
              ...sections[matches[0].sourceLineIndex],
              index: row.index,
              pageIndex: 0,
              confidence: null,
            };
        }
        const checked = parseReceiptLines(repaired);
        if (checked.totalCents.differenceCents === 0) parsed = checked;
      }
    }
    for (const [pageIndex, page] of readings.entries()) {
      if (!page) continue;
      const targets = receiptNameTargets(parsed.items, layout, page, pageIndex);
      if (!targets.length) continue;
      page.retryRows = new Set(targets.map((target) => target.index));
      page.retry = await rereadReceiptNames(
        input.capture.pages[pageIndex].localUri,
        targets.map((target) => target.box),
        targets.flatMap((target) => target.words),
        false,
        undefined,
        page.rotation,
      );
      // Bound the extra work on long receipts. Each detail pass sees one name only.
      const remaining = receiptNameTargets(parsed.items, layout, page, pageIndex).slice(0, 4);
      if (!remaining.length) continue;
      page.detailRows = new Set(remaining.map((target) => target.index));
      const detail: ReceiptOcrResult['lines'][number][] = [];
      for (const target of remaining) {
        const words = await rereadReceiptNames(
          input.capture.pages[pageIndex].localUri,
          [target.box],
          target.words,
          true,
          undefined,
          page.rotation,
        );
        detail.push(...words);
      }
      page.detail = detail;
    }
    for (const [pageIndex, page] of readings.entries()) {
      if (!page) continue;
      const plan = receiptColumnPlan(parsed.items, layout, page, pageIndex);
      page.unusualWidths = plan.unusual;
      page.column = {};
      for (const pass of plan.passes) {
        page.column[pass] = await rereadReceiptNames(
          input.capture.pages[pageIndex].localUri,
          plan.words.map((word) => word.boundingBox),
          plan.words,
          false,
          pass,
          page.rotation,
        );
      }
    }
    const selection = readings.length ? compareReceiptNames(parsed.items, layout, readings) : null;
    const selected = selection ? { ...parsed, items: selection.items } : parsed;
    let draft =
      readings.length === 1 && readings[0]
        ? rotatedNames(parsed, selected, layout, readings[0])
        : selected;
    const page = readings[0];
    if (
      readings.length === 1 &&
      page &&
      !page.rotation &&
      draft.items.some((item) => item.needsReview)
    ) {
      const anchors = locateReceiptNames(parsed, layout, page);
      const boxes = anchors.filter((box) => box !== undefined);
      if (boxes.length) {
        const scans = await scanNameColumn(input.capture.pages[0].localUri, boxes, {
          print: planPrintedRows(draft.items, anchors),
          sizes: draft.items
            .flatMap((item, i) => {
              const box = anchors[i];
              if (!item.needsReview || !box || /\d\p{L}$/u.test(item.name)) return [];
              const extend = /\d[.,]\d1\s+\d+[,.]\d{2}/u.test(layout[item.sourceLineIndex].text);
              return extend || /\s\d+1$/u.test(item.name) ? [{ box, extend }] : [];
            })
            .slice(0, 3),
          thin: draft.items.some((item) => item.needsReview && /\p{L}l\p{L}/u.test(item.name)),
          decimal: draft.items.some(
            (item) =>
              item.needsReview && /\d[.,]\s*\d+1\b/u.test(layout[item.sourceLineIndex].text),
          ),
          faded: draft.items.some(
            (item, index) =>
              item.needsReview &&
              item.name !== parsed.items[index].name &&
              parsed.items[index].name.replaceAll(' ', '') === item.name,
          ),
        });
        draft = applyNameReadings(draft, parsed, layout, anchors, page, scans);
      }
    }
    debugLogEvent('receipt.processing.completed', {
      page_count: input.capture.pages.length,
      ocr_line_count: lines.length,
      item_count: draft.items.length,
      excluded_line_count: draft.excludedLines.length,
      warning_count: draft.warnings.length,
      has_market: draft.market.value !== null,
      has_date: draft.purchaseDate.value !== null,
      has_total: draft.totalCents.value !== null,
    });
    return {
      kind: 'success',
      captureId: input.capture.id,
      draft,
    };
  } catch (error: unknown) {
    const details = errorDetails(error);
    return {
      kind: 'failed',
      captureId: input.capture.id,
      failure: { ...details, pageIndex: Math.max(0, input.capture.pages.length - 1) },
    };
  }
}

export type ReceiptAuthorityWriter = {
  createReceipt: (
    input: CreateReceiptInput,
    dependencies?: ReceiptApiDependencies,
  ) => Promise<unknown>;
  createReceiptItem: (
    input: CreateReceiptItemInput,
    dependencies?: ReceiptApiDependencies,
  ) => Promise<unknown>;
  confirmReceiptItem: (
    input: ReceiptItemReference,
    dependencies?: ReceiptApiDependencies,
  ) => Promise<unknown>;
  confirmReceipt: (
    input: ConfirmReceiptInput,
    dependencies?: ReceiptApiDependencies,
  ) => Promise<unknown>;
  saveReceiptReview?: (
    input: Parameters<typeof saveReceiptReview>[0],
    dependencies?: ReceiptApiDependencies,
  ) => Promise<unknown>;
};

type ReceiptAssetUploadInput = {
  capture: ReceiptCaptureDraft;
  householdId: string;
  receiptId: string;
  createdBy: string;
};

type ReceiptAssetUploadResult = {
  draft: ReceiptCaptureDraft;
};

export type ReceiptAssetUploader = (
  input: ReceiptAssetUploadInput,
) => Promise<ReceiptAssetUploadResult>;

export type FinalizeReceiptReviewInput = {
  capture: ReceiptCaptureDraft;
  draft: ReceiptDraft;
  householdId: string;
  createdBy: string;
  receiptId?: string;
  storeId?: string | null;
  existingStoreIds?: readonly string[];
  confirmedBy?: string;
};

export type FinalizeReceiptDependencies = {
  authority?: ReceiptAuthorityWriter;
  uploadAssets?: ReceiptAssetUploader;
  authorityDependencies?: ReceiptApiDependencies;
  deferAssetUpload?: boolean;
};

export type FinalizeReceiptResult =
  | {
      kind: 'saved';
      receiptId: string;
      itemIds: readonly string[];
      assets: { kind: 'skipped' } | { kind: 'uploaded'; draft: ReceiptCaptureDraft };
    }
  | {
      kind: 'saved_with_pending_assets';
      receiptId: string;
      itemIds: readonly string[];
      assets: { kind: 'failed'; message: string; draft: ReceiptCaptureDraft };
    };

/**
 * Rebuilds the authority item IDs for a persisted review. Resume flows only
 * have the review snapshot, but the scanner needs the same identity as the
 * original save to clear its resume entry once the pending upload succeeds.
 */
export function createReceiptItemIdsForReview(
  captureId: string,
  review: ReceiptCaptureReviewSnapshot,
): string[] {
  return review.source.items.map((item) =>
    receiptCaptureAssetId(`${captureId}:item:${item.id}`, 0),
  );
}

const DEFAULT_AUTHORITY: ReceiptAuthorityWriter = {
  createReceipt,
  createReceiptItem,
  confirmReceiptItem,
  confirmReceipt,
  saveReceiptReview,
};

// 126. Maps supported receipt units to the units accepted by receipt storage.
function authorityUnit(unit: string | null): string | null {
  if (unit === null) return null;
  if (unit === 'Stück' || unit === 'Stk') return 'piece';
  if (unit === 'Packung') return 'package';
  if (unit === 'Portion') return 'portion';
  if (unit === 'g' || unit === 'kg' || unit === 'ml' || unit === 'l') return unit;
  return null;
}

// 127. Selects the review identifier, falling back to source line or item position.
function reviewedItemId(item: ReceiptDraft['items'][number], index: number): string {
  const reviewId = (item as ReceiptDraft['items'][number] & { reviewId?: unknown }).reviewId;
  if (typeof reviewId === 'string' && reviewId.trim().length > 0) return reviewId;
  return item.sourceLineIndex >= 0 ? `line-${item.sourceLineIndex}` : `item-${index}`;
}

// 128. Trims required text and rejects an empty value with its field name.
function requireText(value: string, field: string): string {
  if (value.trim().length === 0) throw new Error(`${field} is required.`);
  return value.trim();
}

// 129. Validates and persists the reviewed receipt, then reports any pending image upload.
export async function finalizeReceiptReview(
  input: FinalizeReceiptReviewInput,
  dependencies: FinalizeReceiptDependencies = {},
): Promise<FinalizeReceiptResult> {
  const authority = dependencies.authority ?? DEFAULT_AUTHORITY;
  const receiptId = requireText(input.receiptId ?? input.capture.id, 'Receipt ID');
  const confirmedBy = requireText(input.confirmedBy ?? input.createdBy, 'Confirming member');
  const authorityDependencies = dependencies.authorityDependencies;
  const validationErrors = getReceiptReviewValidationErrors(
    input.draft,
    input.storeId ?? null,
    input.existingStoreIds ?? [],
  );
  if (validationErrors.length > 0) {
    throw new Error(`Receipt review is invalid: ${validationErrors[0]?.code ?? 'unknown'}.`);
  }

  const receiptInput = {
    id: receiptId,
    householdId: requireText(input.householdId, 'Household'),
    createdBy: requireText(input.createdBy, 'Creator'),
    storeId: input.storeId ?? null,
    purchaseDate: input.draft.purchaseDate.value,
    totalCents: input.draft.totalCents.value,
    processingStatus: 'needs_review' as const,
  };
  const itemInputs = input.draft.items.map((item, position) => ({
    id: receiptCaptureAssetId(`${receiptId}:item:${reviewedItemId(item, position)}`, 0),
    receiptId,
    householdId: input.householdId,
    position,
    name: requireText(item.name, 'Item name'),
    productId: null,
    categoryId: null,
    quantity: item.quantity,
    unit: authorityUnit(item.unit),
    packageSize: null,
    packageSizeUnit: null,
    lineTotalCents: item.lineTotalCents.value,
    reviewStatus: 'needs_review' as const,
  }));
  const itemIds = itemInputs.map(({ id }) => id);

  debugLogEvent('receipt.capture.save.authority_started', {
    item_count: itemInputs.length,
    has_store: input.storeId !== null && input.storeId !== undefined,
    has_total: input.draft.totalCents.value !== null,
  });
  try {
    if (authority.saveReceiptReview) {
      await authority.saveReceiptReview(
        { receipt: receiptInput, items: itemInputs, confirmedBy },
        authorityDependencies,
      );
    } else {
      await authority.createReceipt(receiptInput, authorityDependencies);
      for (const item of itemInputs) {
        await authority.createReceiptItem(item, authorityDependencies);
      }
      for (const itemId of itemIds) {
        await authority.confirmReceiptItem(
          { householdId: input.householdId, itemId },
          authorityDependencies,
        );
      }
      await authority.confirmReceipt(
        { householdId: input.householdId, receiptId, confirmedBy },
        authorityDependencies,
      );
    }
  } catch (error: unknown) {
    const details = errorDetails(error);
    debugLogEvent('receipt.capture.save.authority_failed', {
      ...details,
      item_count: itemInputs.length,
    });
    throw error;
  }
  debugLogEvent('receipt.capture.save.authority_completed', { item_count: itemInputs.length });

  if (dependencies.deferAssetUpload && dependencies.uploadAssets) {
    const draft = markReceiptCaptureFailed(input.capture, {
      failure: {
        code: 'receipt_asset_pending_sync',
        message: 'Receipt images are queued until the receipt sync completes.',
        phase: 'saving',
      },
      updatedAt: new Date().toISOString(),
    });
    debugLogEvent('receipt.capture.save.assets_deferred', {
      page_count: input.capture.pages.length,
      reason: 'parent_sync_pending',
    });
    return {
      kind: 'saved_with_pending_assets',
      receiptId,
      itemIds,
      assets: {
        kind: 'failed',
        message: draft.failure?.message ?? 'Receipt images are waiting for sync.',
        draft,
      },
    };
  }

  if (!dependencies.uploadAssets) {
    debugLogEvent('receipt.capture.save.assets_skipped');
    return { kind: 'saved', receiptId, itemIds, assets: { kind: 'skipped' } };
  }

  debugLogEvent('receipt.capture.save.assets_started', { page_count: input.capture.pages.length });
  try {
    const uploaded = await dependencies.uploadAssets({
      capture: input.capture,
      householdId: input.householdId,
      receiptId,
      createdBy: input.createdBy,
    });
    if (uploaded.draft.status !== 'uploaded') {
      debugLogEvent('receipt.capture.save.assets_pending', {
        error_message: uploaded.draft.failure?.message ?? 'Asset upload failed.',
      });
      return {
        kind: 'saved_with_pending_assets',
        receiptId,
        itemIds,
        assets: {
          kind: 'failed',
          message: uploaded.draft.failure?.message ?? 'Asset upload failed.',
          draft: uploaded.draft,
        },
      };
    }
    debugLogEvent('receipt.capture.save.assets_completed', {
      page_count: uploaded.draft.pages.length,
    });
    return {
      kind: 'saved',
      receiptId,
      itemIds,
      assets: { kind: 'uploaded', draft: uploaded.draft },
    };
  } catch (error: unknown) {
    const details = errorDetails(error);
    debugLogEvent('receipt.capture.save.assets_failed', details);
    const message = details.message;
    const failedDraft =
      input.capture.status === 'pending'
        ? markReceiptCaptureFailed(input.capture, {
            failure: { code: 'upload_failed', message, phase: input.capture.phase },
            updatedAt: new Date().toISOString(),
          })
        : input.capture;
    return {
      kind: 'saved_with_pending_assets',
      receiptId,
      itemIds,
      assets: {
        kind: 'failed',
        message,
        draft: failedDraft,
      },
    };
  }
}

export type { ReceiptOcrErrorCode };
