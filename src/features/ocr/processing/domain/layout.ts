import { marketHeading } from './market-layout';
import type {
  ReceiptConfidence,
  ReceiptOcrBoundingBox,
  ReceiptOcrLine,
  ReceiptOcrPage,
} from './types';

type LayoutInput = readonly ReceiptOcrLine[] | readonly ReceiptOcrPage[];

export type ReconstructedLine = ReceiptOcrLine & {
  priceFragment?: { box: ReceiptOcrBoundingBox; text: string };
};

type PageEntry = {
  inputIndex: number;
  line: ReceiptOcrLine;
  pageIndex: number;
  boundingBox: ReceiptOcrBoundingBox | null;
};

type LineGroup = {
  entries: PageEntry[];
  anchorBoxes: ReceiptOcrBoundingBox[];
  top: number | null;
  bottom: number | null;
  left: number | null;
  right: number | null;
  anchorCenter: number | null;
  anchorHeight: number | null;
  primaryRight: number | null;
};

const LAYOUT_MONEY_PATTERN =
  /(?:€|EUR)?\s*[-−+]?(?:(?:\d{1,3}(?:\.\d{3})+,\d{2})|(?:\d+[,.]\d{2}))(?!\d|\s*(?:kg|g|l|ml|cl)\b)/iu;

// 070. Distinguishes page containers from individual OCR lines.
function isReceiptOcrPage(value: ReceiptOcrLine | ReceiptOcrPage): value is ReceiptOcrPage {
  return 'lines' in value;
}

// 071. Replaces non-finite geometry values with the supplied fallback.
function finiteOr(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback;
}

// 072. Clamps an OCR box to known page bounds without moving it outside the page.
function normalizeBoundingBox(
  box: ReceiptOcrBoundingBox,
  page: Pick<ReceiptOcrPage, 'width' | 'height'>,
): ReceiptOcrBoundingBox {
  const pageWidth = finiteOr(page.width, 0);
  const pageHeight = finiteOr(page.height, 0);
  const rawX = Math.max(0, finiteOr(box.x, 0));
  const rawY = Math.max(0, finiteOr(box.y, 0));
  const rawRight = rawX + Math.max(0, finiteOr(box.width, 0));
  const rawBottom = rawY + Math.max(0, finiteOr(box.height, 0));
  const right = pageWidth > 0 ? Math.min(pageWidth, rawRight) : rawRight;
  const bottom = pageHeight > 0 ? Math.min(pageHeight, rawBottom) : rawBottom;
  const x = pageWidth > 0 ? Math.min(pageWidth, rawX) : rawX;
  const y = pageHeight > 0 ? Math.min(pageHeight, rawY) : rawY;

  return {
    x,
    y,
    width: Math.max(0, right - x),
    height: Math.max(0, bottom - y),
  };
}

// 073. Normalizes OCR whitespace while preserving the observed words and symbols.
export function normalizedText(text: string): string {
  return text
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// 074. Identifies the standalone EUR heading used above receipt price columns.
function isColumnHeaderText(text: string): boolean {
  return /^EUR$/iu.test(normalizedText(text));
}

// 075. Recognizes standalone customer or receipt metadata fragments.
function isStandaloneReceiptMetadata(text: string): boolean {
  return /^(?:\s*(?:kd\s*nr|kunden(?:nummer|nr))\s*:?\s*|\s*\*+\d{2,}\s*)$/iu.test(
    normalizedText(text),
  );
}

// 076. Selects left-side text fragments that can anchor an article row.
function isPrimaryRowEntry(entry: PageEntry, priceColumn: number | null): boolean {
  const text = normalizedText(entry.line.text);
  if (text.length === 0 || isColumnHeaderText(text) || isStandaloneReceiptMetadata(text)) {
    return false;
  }

  const moneyIndex = text.search(LAYOUT_MONEY_PATTERN);
  const textBeforeMoney = moneyIndex >= 0 ? text.slice(0, moneyIndex) : text;
  if (!/\p{L}{2,}/u.test(textBeforeMoney)) return false;

  const box = entry.boundingBox;
  return box === null || priceColumn === null || box.x < priceColumn;
}

// 077. Returns the weakest known fragment confidence, or null when any is unknown.
function confidenceFor(entries: readonly PageEntry[]): ReceiptConfidence {
  if (entries.some(({ line }) => line.confidence === null)) {
    return null;
  }

  const confidences = entries
    .map(({ line }) => line.confidence)
    .filter(
      (confidence): confidence is number => confidence !== null && Number.isFinite(confidence),
    );

  return confidences.length === entries.length ? Math.min(...confidences) : null;
}

// 078. Derives the enclosing geometry and vertical anchor for a grouped row.
function groupGeometry(group: LineGroup): {
  top: number;
  bottom: number;
  left: number;
  right: number;
  center: number;
  height: number;
} | null {
  if (group.top === null || group.bottom === null || group.left === null || group.right === null) {
    return null;
  }

  return {
    top: group.top,
    bottom: group.bottom,
    left: group.left,
    right: group.right,
    center: (group.top + group.bottom) / 2,
    height: Math.max(0, group.bottom - group.top),
  };
}

// 079. Returns the median value used for robust row anchors.
function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const lower = sorted[middle - 1];
  const upper = sorted[middle];
  return sorted.length % 2 === 0 && lower !== undefined && upper !== undefined
    ? (lower + upper) / 2
    : (upper ?? lower ?? 0);
}

// 080. Measures vertical center distance when both row and fragment boxes are valid.
function rowDistance(group: LineGroup, entry: PageEntry): number | null {
  const box = entry.boundingBox;
  if (group.anchorCenter === null || group.anchorHeight === null || !box) {
    return null;
  }
  if (group.anchorHeight <= 0 || box.height <= 0) {
    return null;
  }

  const boxCenter = box.y + box.height / 2;
  return Math.abs(group.anchorCenter - boxCenter);
}

// 081. Checks whether two boxes overlap across at least half of the narrower width.
export function sharesHorizontalColumn(
  left: ReceiptOcrBoundingBox,
  right: ReceiptOcrBoundingBox,
): boolean {
  const leftRight = left.x + left.width;
  const rightRight = right.x + right.width;
  const overlap = Math.min(leftRight, rightRight) - Math.max(left.x, right.x);
  const smallerWidth = Math.min(left.width, right.width);
  return smallerWidth > 0 && overlap >= smallerWidth * 0.5;
}

// 082. Detects whether a fragment overlaps an existing column in the group.
function hasHorizontalColumnConflict(group: LineGroup, entry: PageEntry): boolean {
  const entryBox = entry.boundingBox;
  if (!entryBox || entryBox.width <= 0) return false;

  return group.entries.some(({ boundingBox }) => {
    return boundingBox !== null && sharesHorizontalColumn(boundingBox, entryBox);
  });
}

// 083. Tests row membership using vertical distance and horizontal-column conflicts.
function belongsToSameRow(group: LineGroup, entry: PageEntry): boolean {
  const distance = rowDistance(group, entry);
  const box = entry.boundingBox;
  if (distance === null || !box || group.anchorHeight === null) {
    return false;
  }
  if (hasHorizontalColumnConflict(group, entry)) {
    return false;
  }

  // Short price boxes can sit lower than product names; use the larger box for tolerance.
  // Keep the tolerance below the distance to the next receipt row.
  const centerTolerance = Math.max(group.anchorHeight, box.height) * 1.25;
  return distance <= centerTolerance;
}

// 084. Adds an observed fragment and updates the row's anchor and enclosing geometry.
function addToGroup(group: LineGroup, entry: PageEntry, isPrimaryEntry = false): void {
  group.entries.push(entry);
  const box = entry.boundingBox;
  if (!box) return;

  if (isPrimaryEntry && box.height > 0) {
    group.anchorBoxes.push(box);
    group.anchorCenter = median(
      group.anchorBoxes.map((entryBox) => entryBox.y + entryBox.height / 2),
    );
    group.anchorHeight = median(group.anchorBoxes.map((entryBox) => entryBox.height));
    const primaryRight = box.x + box.width;
    group.primaryRight =
      group.primaryRight === null ? primaryRight : Math.max(group.primaryRight, primaryRight);
  }

  const right = box.x + box.width;
  const bottom = box.y + box.height;
  group.top = group.top === null ? box.y : Math.min(group.top, box.y);
  group.bottom = group.bottom === null ? bottom : Math.max(group.bottom, bottom);
  group.left = group.left === null ? box.x : Math.min(group.left, box.x);
  group.right = group.right === null ? right : Math.max(group.right, right);
}

// 085. Creates a row group initialized from one observed fragment.
function createGroup(entry: PageEntry, isPrimaryEntry = false): LineGroup {
  const group: LineGroup = {
    entries: [],
    anchorBoxes: [],
    top: null,
    bottom: null,
    left: null,
    right: null,
    anchorCenter: null,
    anchorHeight: null,
    primaryRight: null,
  };
  addToGroup(group, entry, isPrimaryEntry);
  return group;
}

// 086. Checks whether a secondary fragment falls within the primary row's vertical band.
function belongsToPrimaryRow(group: LineGroup, entry: PageEntry): boolean {
  const distance = rowDistance(group, entry);
  const box = entry.boundingBox;
  if (distance === null || !box || group.anchorHeight === null) return false;

  const centerTolerance = Math.max(group.anchorHeight, box.height) * 1.25;
  return distance <= centerTolerance;
}

// 087. Detects quantity notation among the row's existing fragments.
function hasQuantityMarker(group: LineGroup): boolean {
  return group.entries.some(({ line }) => {
    const text = normalizedText(line.text);
    return (
      /^(?:\d+(?:[.,]\d+)?)\s*[x×]\b/iu.test(text) ||
      /(?:€|EUR)?\s*[x×]\s*\d+(?:[.,]\d+)?\b/iu.test(text)
    );
  });
}

// 088. Recognizes a price fragment that begins with a currency marker.
function isLeadingCurrencyFragment(entry: PageEntry): boolean {
  return /^\s*(?:€|EUR)\s*\d/iu.test(normalizedText(entry.line.text));
}

// 089. Checks whether a fragment ends with a supported receipt tax code.
function hasTrailingTaxCode(entry: PageEntry): boolean {
  return /(?:^|\s)(?:A|B|AW|BW)\s*$/iu.test(normalizedText(entry.line.text));
}

// 090. Recognizes a tax-code fragment with no accompanying text.
function isStandaloneTaxCode(text: string): boolean {
  return /^(?:A|B|AW|BW)$/iu.test(normalizedText(text));
}

// 091. Measures a price fragment's horizontal distance from the row's primary text.
function horizontalDistance(group: LineGroup, entry: PageEntry): number {
  const box = entry.boundingBox;
  if (group.primaryRight === null || !box) return Number.POSITIVE_INFINITY;
  return Math.abs(box.x - group.primaryRight);
}

// 092. Measures vertical overlap as a fraction of the shorter OCR box.
function verticalOverlapRatio(left: ReceiptOcrBoundingBox, right: ReceiptOcrBoundingBox): number {
  const leftBottom = left.y + left.height;
  const rightBottom = right.y + right.height;
  const overlap = Math.max(0, Math.min(leftBottom, rightBottom) - Math.max(left.y, right.y));
  const smallerHeight = Math.min(left.height, right.height);
  return smallerHeight > 0 ? overlap / smallerHeight : 0;
}

// 093. Finds the nearest candidate row below the previously assigned row.
function nextRowAfter(
  candidates: readonly LineGroup[],
  previousGroup: LineGroup,
  entry: PageEntry,
): LineGroup | undefined {
  const previousCenter = previousGroup.anchorCenter;
  if (previousCenter === null || !entry.boundingBox) return undefined;

  return [...candidates]
    .filter(
      (candidate) =>
        candidate !== previousGroup &&
        candidate.anchorCenter !== null &&
        candidate.anchorCenter > previousCenter,
    )
    .sort(
      (left, right) =>
        (rowDistance(left, entry) ?? Number.POSITIVE_INFINITY) -
        (rowDistance(right, entry) ?? Number.POSITIVE_INFINITY),
    )[0];
}

// 094. Chooses a candidate row for a price fragment using vertical and column cues.
function closestSecondaryRow(
  entry: PageEntry,
  candidates: readonly LineGroup[],
  previousPriceEntry?: PageEntry,
  previousPriceGroup?: LineGroup,
): LineGroup | undefined {
  const ordered = [...candidates].sort(
    (left, right) =>
      (rowDistance(left, entry) ?? Number.POSITIVE_INFINITY) -
      (rowDistance(right, entry) ?? Number.POSITIVE_INFINITY),
  );
  const nearest = ordered[0];
  if (!nearest || candidates.length < 2) {
    return nearest;
  }

  const previousPriceBox = previousPriceEntry?.boundingBox;
  const currentPriceBox = entry.boundingBox;
  if (
    previousPriceBox &&
    currentPriceBox &&
    previousPriceGroup &&
    sharesHorizontalColumn(previousPriceBox, currentPriceBox) &&
    verticalOverlapRatio(previousPriceBox, currentPriceBox) < 0.5
  ) {
    const nextRow = nextRowAfter(candidates, previousPriceGroup, entry);
    if (
      nextRow &&
      (rowDistance(nextRow, entry) ?? Infinity) <=
        (rowDistance(nearest, entry) ?? 0) + currentPriceBox.height * 0.35
    )
      return nextRow;
  }

  const alternative = ordered[1];
  if (
    currentPriceBox &&
    alternative &&
    LAYOUT_MONEY_PATTERN.test(entry.line.text) &&
    Math.abs((rowDistance(nearest, entry) ?? 0) - (rowDistance(alternative, entry) ?? 0)) <=
      currentPriceBox.height * 0.1
  ) {
    return undefined;
  }
  if (!isLeadingCurrencyFragment(entry) || hasTrailingTaxCode(entry)) {
    return nearest;
  }

  const quantityRow = [...candidates]
    .filter((candidate) => hasQuantityMarker(candidate))
    .sort((left, right) => horizontalDistance(left, entry) - horizontalDistance(right, entry))[0];
  if (quantityRow && horizontalDistance(quantityRow, entry) < horizontalDistance(nearest, entry)) {
    return quantityRow;
  }
  return nearest;
}

// Prefer the most consistent price column. Break ties at the right edge.
export function detectPriceColumn(
  entries: readonly Pick<PageEntry, 'line' | 'boundingBox'>[],
): ReceiptOcrBoundingBox | null {
  const columns: ReceiptOcrBoundingBox[][] = [];
  for (const { line, boundingBox: box } of entries) {
    if (!box || box.width <= 0 || box.height <= 0) continue;
    const text = normalizedText(line.text);
    if (!LAYOUT_MONEY_PATTERN.test(text) || /\p{L}{2,}/u.test(text.replace(/\bEUR\b/giu, '')))
      continue;
    const column = columns.find(([anchor]) => sharesHorizontalColumn(anchor, box));
    if (column) column.push(box);
    else columns.push([box]);
  }
  const recurring = columns.filter((column) => column.length > 1);
  const selected = (recurring.length ? recurring : columns).sort(
    (left, right) => right.length - left.length || right[0].x - left[0].x,
  )[0];
  if (!selected) return null;
  return {
    ...selected[0],
    x: median(selected.map((box) => box.x)),
    width: median(selected.map((box) => box.width)),
  };
}

// Match a recurring vertical displacement. Gaps remain gaps in either column.
function alignedPriceColumn(
  groups: readonly LineGroup[],
  secondaryEntries: readonly PageEntry[],
  column: ReceiptOcrBoundingBox | null,
): Map<PageEntry, LineGroup> {
  const result = new Map<PageEntry, LineGroup>();
  if (!column) return result;
  const prices = secondaryEntries.filter(
    ({ line, boundingBox: box }) =>
      box && sharesHorizontalColumn(box, column) && LAYOUT_MONEY_PATTERN.test(line.text),
  );
  const height = median(prices.map((price) => price.boundingBox?.height ?? 0));
  if (height <= 0 || prices.length < 3) return result;

  const pairs = prices.flatMap((price) => {
    const box = price.boundingBox;
    if (!box) return [];
    const center = box.y + box.height / 2;
    return groups.flatMap((row) => {
      if (row.anchorCenter === null || row.primaryRight === null || row.primaryRight > box.x)
        return [];
      const offset = (center - row.anchorCenter) / height;
      return Math.abs(offset) <= 1.15 ? [{ offset, price, row }] : [];
    });
  });
  const offsets = new Set(pairs.map(({ offset }) => Math.round(offset * 10) / 10));
  let best = { matches: [] as typeof pairs, cost: Infinity };
  for (const offset of offsets) {
    const candidates = pairs
      .filter((pair) => Math.abs(pair.offset - offset) <= 0.55)
      .sort((a, b) => Math.abs(a.offset - offset) - Math.abs(b.offset - offset));
    const taken = new Set<PageEntry | LineGroup>();
    const matches = [];
    let cost = Math.abs(offset);
    for (const pair of candidates) {
      if (taken.has(pair.row) || taken.has(pair.price)) continue;
      taken.add(pair.row);
      taken.add(pair.price);
      matches.push(pair);
      cost += Math.abs(pair.offset - offset);
    }
    if (
      matches.length > best.matches.length ||
      (matches.length === best.matches.length && cost < best.cost)
    ) {
      best = { matches, cost };
    }
  }
  if (best.matches.length < Math.max(3, prices.length / 2)) return result;
  for (const { price, row } of best.matches) result.set(price, row);
  return result;
}

// Join isolated quantity and rate fragments only for a unique nearby printed product.
function alignMultipliers(assignments: Map<PageEntry, LineGroup>, entries: readonly PageEntry[]) {
  const cents = (entry: PageEntry) => {
    const match = normalizedText(entry.line.text).match(
      /^(?:€|EUR|\p{L})?\s*(\d+)[.,](\d{2})(?:\s+[^\d+\-−]{1,3})?$/iu,
    );
    return match ? Number(match[1]) * 100 + Number(match[2]) : null;
  };
  const rates = entries.filter(
    (entry) => !assignments.has(entry) && isLeadingCurrencyFragment(entry) && cents(entry) !== null,
  );
  for (const marker of entries) {
    const quantity = Number(normalizedText(marker.line.text).match(/^(\d+)\s*[x×]$/iu)?.[1]);
    const box = marker.boundingBox;
    if (!box || !Number.isSafeInteger(quantity) || quantity <= 1) continue;
    const matches = [];
    for (const [amount, row] of assignments) {
      const total = cents(amount);
      if (
        !total ||
        !amount.boundingBox ||
        row.left === null ||
        box.x + box.width > row.left ||
        !belongsToPrimaryRow(row, marker) ||
        hasQuantityMarker(row)
      )
        continue;
      for (const rate of rates) {
        const unit = cents(rate);
        if (
          !rate.boundingBox ||
          assignments.has(rate) ||
          row.primaryRight === null ||
          rate.boundingBox.x < row.primaryRight ||
          rate.boundingBox.x + rate.boundingBox.width > amount.boundingBox.x ||
          !belongsToPrimaryRow(row, rate) ||
          !unit ||
          quantity * unit !== total
        )
          continue;
        matches.push({ row, rate });
      }
    }
    const [match] = matches;
    if (matches.length === 1 && match) {
      assignments.set(marker, match.row);
      assignments.set(match.rate, match.row);
    }
  }
}

function isColumnPrice(entry: PageEntry, column: ReceiptOcrBoundingBox | null) {
  return (
    column &&
    entry.boundingBox &&
    sharesHorizontalColumn(entry.boundingBox, column) &&
    LAYOUT_MONEY_PATTERN.test(entry.line.text) &&
    !isPrimaryRowEntry(entry, column.x)
  );
}

// Keep standalone multiplier lines intact until the store's reading direction is known.
function physicalRows(entries: PageEntry[], column: ReceiptOcrBoundingBox | null) {
  const rows: LineGroup[] = [];
  const prices: PageEntry[] = [];
  function place(entry: PageEntry) {
    const box = entry.boundingBox;
    const target =
      box &&
      rows
        .filter(
          (row) =>
            !hasHorizontalColumnConflict(row, entry) &&
            (rowDistance(row, entry) ?? Infinity) < Math.min(row.anchorHeight ?? 0, box.height) / 2,
        )
        .sort(
          (a, b) => (rowDistance(a, entry) ?? Infinity) - (rowDistance(b, entry) ?? Infinity),
        )[0];
    if (target) addToGroup(target, entry, true);
    else rows.push(createGroup(entry, true));
  }
  // Keep quantity lines separate. Estimate tilt before attaching the price column.
  for (const entry of entries) {
    if (isColumnPrice(entry, column)) prices.push(entry);
    else place(entry);
  }
  const aligned = alignedPriceColumn(rows, prices, column);
  for (const [price, row] of aligned) addToGroup(row, price);
  for (const price of prices) {
    if (!aligned.has(price)) place(price);
  }
  return rows;
}

// 069. Groups fragments by row, sorting geometry and preserving source order for ties.
function reconstructPage(entries: PageEntry[]): ReconstructedLine[] {
  entries.sort(
    (left, right) =>
      (left.boundingBox?.y ?? Number.POSITIVE_INFINITY) -
        (right.boundingBox?.y ?? Number.POSITIVE_INFINITY) ||
      (left.boundingBox?.x ?? Number.POSITIVE_INFINITY) -
        (right.boundingBox?.x ?? Number.POSITIVE_INFINITY) ||
      left.inputIndex - right.inputIndex,
  );
  const groups: LineGroup[] = [];
  const column = detectPriceColumn(entries);
  if (entries.slice(0, 6).some(({ line }) => marketHeading(line.text))) {
    return renderRows(physicalRows(entries, column), column);
  }
  const primaryEntries = entries.filter((entry) => isPrimaryRowEntry(entry, column?.x ?? null));
  const secondaryEntries = entries.filter((entry) => !isPrimaryRowEntry(entry, column?.x ?? null));

  for (const entry of primaryEntries) {
    const group =
      entry.boundingBox === null
        ? undefined
        : groups
            .filter((candidate) => belongsToSameRow(candidate, entry))
            .sort(
              (left, right) =>
                (rowDistance(left, entry) ?? Number.POSITIVE_INFINITY) -
                (rowDistance(right, entry) ?? Number.POSITIVE_INFINITY),
            )[0];

    if (group) {
      addToGroup(group, entry, true);
      continue;
    }

    groups.push(createGroup(entry, true));
  }

  const priceColumnRows = alignedPriceColumn(groups, secondaryEntries, column);

  alignMultipliers(priceColumnRows, secondaryEntries);
  let previousSecondaryEntry: PageEntry | undefined;
  let previousSecondaryGroup: LineGroup | undefined;
  let previousPriceEntry: PageEntry | undefined;
  let previousPriceGroup: LineGroup | undefined;

  for (const [secondaryIndex, entry] of secondaryEntries.entries()) {
    if (isColumnHeaderText(entry.line.text) || isStandaloneReceiptMetadata(entry.line.text)) {
      groups.push(createGroup(entry));
      previousSecondaryEntry = undefined;
      previousSecondaryGroup = undefined;
      previousPriceEntry = undefined;
      previousPriceGroup = undefined;
      continue;
    }

    const isPrice = LAYOUT_MONEY_PATTERN.test(entry.line.text);
    const candidates = groups.filter(
      (candidate) =>
        belongsToPrimaryRow(candidate, entry) &&
        (!isPrice ||
          !candidate.entries.some(
            (other) =>
              other.boundingBox &&
              entry.boundingBox &&
              sharesHorizontalColumn(other.boundingBox, entry.boundingBox) &&
              LAYOUT_MONEY_PATTERN.test(other.line.text) &&
              !hasQuantityMarker(candidate),
          )),
    );
    const nextEntry = secondaryEntries[secondaryIndex + 1];
    const nextEntryHasMoney =
      nextEntry !== undefined && LAYOUT_MONEY_PATTERN.test(normalizedText(nextEntry.line.text));
    const previousSecondaryDistance = previousSecondaryGroup
      ? rowDistance(previousSecondaryGroup, entry)
      : null;
    const continuation =
      isStandaloneTaxCode(entry.line.text) &&
      previousSecondaryEntry &&
      previousSecondaryGroup &&
      LAYOUT_MONEY_PATTERN.test(normalizedText(previousSecondaryEntry.line.text)) &&
      previousSecondaryDistance !== null &&
      previousSecondaryDistance <=
        Math.max(previousSecondaryGroup.anchorHeight ?? 0, entry.boundingBox?.height ?? 0) * 1.5;
    const lookaheadCandidates = nextEntryHasMoney
      ? groups.filter((candidate) => belongsToPrimaryRow(candidate, nextEntry))
      : [];
    const group =
      priceColumnRows.get(entry) ??
      (continuation
        ? previousSecondaryGroup
        : isStandaloneTaxCode(entry.line.text) && nextEntryHasMoney
          ? closestSecondaryRow(
              nextEntry,
              lookaheadCandidates,
              previousPriceEntry,
              previousPriceGroup,
            )
          : closestSecondaryRow(entry, candidates, previousPriceEntry, previousPriceGroup));

    if (group) {
      addToGroup(group, entry);
      previousSecondaryEntry = entry;
      previousSecondaryGroup = group;
      if (LAYOUT_MONEY_PATTERN.test(normalizedText(entry.line.text))) {
        previousPriceEntry = entry;
        previousPriceGroup = group;
      }
    } else {
      groups.push(createGroup(entry));
      previousSecondaryEntry = undefined;
      previousSecondaryGroup = undefined;
      if (LAYOUT_MONEY_PATTERN.test(normalizedText(entry.line.text))) {
        previousPriceEntry = entry;
        previousPriceGroup = groups.at(-1);
      }
    }
  }

  return renderRows(groups, column);
}

function renderRows(groups: LineGroup[], column: ReceiptOcrBoundingBox | null) {
  return groups
    .sort((left, right) => {
      const leftGeometry = groupGeometry(left);
      const rightGeometry = groupGeometry(right);
      if (leftGeometry && rightGeometry) {
        return leftGeometry.top - rightGeometry.top || leftGeometry.left - rightGeometry.left;
      }
      if (leftGeometry) return -1;
      if (rightGeometry) return 1;
      return left.entries[0].inputIndex - right.entries[0].inputIndex;
    })
    .map((group) => {
      const entriesInReadingOrder = [...group.entries].sort((left, right) => {
        if (left.boundingBox && right.boundingBox) {
          return left.boundingBox.x - right.boundingBox.x || left.inputIndex - right.inputIndex;
        }
        return left.inputIndex - right.inputIndex;
      });
      const text = entriesInReadingOrder
        .map(({ line }) => line.text.trim())
        .filter((value) => value.length > 0)
        .join(' ');
      const geometry = groupGeometry(group);
      const firstLine = entriesInReadingOrder[0].line;
      const price = entriesInReadingOrder.findLast((entry) => isColumnPrice(entry, column));
      const priceFragment = price?.boundingBox
        ? { box: price.boundingBox, text: normalizedText(price.line.text) }
        : undefined;

      return {
        text,
        ...(priceFragment ? { priceFragment } : {}),
        confidence: confidenceFor(entriesInReadingOrder),
        pageIndex: entriesInReadingOrder[0].pageIndex,
        ...(geometry
          ? {
              boundingBox: {
                x: geometry.left,
                y: geometry.top,
                width: geometry.right - geometry.left,
                height: geometry.bottom - geometry.top,
              },
            }
          : { boundingBox: firstLine.boundingBox }),
      } satisfies ReconstructedLine;
    })
    .filter(({ text }) => text.length > 0);
}

// 068. Normalizes flat lines or page containers into per-page geometry entries.
function pageEntries(
  input: LayoutInput,
): Array<{ page: ReceiptOcrPage; entries: PageEntry[]; order: number }> {
  if (input.length === 0) return [];

  if (isReceiptOcrPage(input[0])) {
    const pages = input as readonly ReceiptOcrPage[];
    return pages.map((page, order) => ({
      page,
      order,
      entries: page.lines.map((line, inputIndex) => ({
        inputIndex,
        line,
        pageIndex: line.pageIndex ?? page.pageIndex ?? order,
        boundingBox: line.boundingBox ? normalizeBoundingBox(line.boundingBox, page) : null,
      })),
    }));
  }

  const lines = input as readonly ReceiptOcrLine[];
  const byPage = new Map<number, { page: ReceiptOcrPage; entries: PageEntry[]; order: number }>();
  lines.forEach((line, inputIndex) => {
    const pageIndex = line.pageIndex ?? 0;
    const existing = byPage.get(pageIndex);
    const page = existing ?? {
      page: { pageIndex, width: 0, height: 0, lines: [] },
      entries: [],
      order: byPage.size,
    };
    page.entries.push({
      inputIndex,
      line,
      pageIndex,
      boundingBox: line.boundingBox ? normalizeBoundingBox(line.boundingBox, page.page) : null,
    });
    byPage.set(pageIndex, page);
  });

  return [...byPage.values()];
}

// 067. Orders pages and rebuilds their OCR fragments without adding unobserved text.
export function reconstructReceiptLines(input: LayoutInput): readonly ReconstructedLine[] {
  return pageEntries(input)
    .sort((left, right) => {
      const leftPageIndex = left.page.pageIndex ?? left.entries[0]?.pageIndex ?? left.order;
      const rightPageIndex = right.page.pageIndex ?? right.entries[0]?.pageIndex ?? right.order;
      return leftPageIndex - rightPageIndex || left.order - right.order;
    })
    .flatMap(({ entries }) => reconstructPage(entries));
}
