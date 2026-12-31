import {
  assertEuroCents,
  type EuroCents,
  RECEIPT_DRAFT_REVIEW_CONFIDENCE,
  type ReceiptDraftExcludedLine,
  type ReceiptDraftItem,
} from '../types';
import {
  classifyExcludedLine,
  FINAL_TOTAL_PATTERN,
  findSubtotalCents,
  isItemSectionEndLine,
  isMetadataLine,
  isTaxCodeOnlyName,
  parseMoneyTokens,
} from './common';
import { field, missingField, type NormalizedLine, scaleConfidence } from './input';
import { isKnownMarketLine } from './retailers';

// 102. Checks whether a normalized line can produce an item instead of metadata or an exclusion.
function isLikelyReceiptItemLine(line: NormalizedLine): boolean {
  if (
    line.text.length === 0 ||
    FINAL_TOTAL_PATTERN.test(line.text) ||
    isMetadataLine(line.text) ||
    isKnownMarketLine(line.text) ||
    classifyExcludedLine(line.text) !== null
  ) {
    return false;
  }

  return parseItem(line) !== null;
}

// 118. Extracts a leading quantity and removes barcode prefixes from the item name.
function parseQuantityAndName(nameText: string): {
  name: string;
  quantity: number | null;
  unit: string | null;
} {
  const quantityMatch = nameText.match(/^(\d+(?:[.,]\d+)?)\s*[x×]\s*/i);
  const textAfterQuantity = quantityMatch
    ? nameText.slice(quantityMatch[0].length).trim()
    : nameText;
  const withoutCode = textAfterQuantity
    .replace(/\s+\S*\*{2,}\S*(?:\s+\p{L})?$/u, '')
    .replace(/^(?:\*+\d{2,}\s+)?\d{8,14}(?=\s|$)\s*|^\*+\d{2,}(?=\s|$)\s*/u, '')
    .trim();
  const quantity = quantityMatch ? Number(quantityMatch[1].replace(',', '.')) : null;
  if (quantity === null || !Number.isFinite(quantity) || quantity <= 0) {
    return { name: withoutCode, quantity: null, unit: null };
  }

  return {
    name: withoutCode,
    quantity,
    unit: 'Stück',
  };
}

// 119. Recovers item name and quantity when OCR has truncated a printed unit price.
function parseNameWithTruncatedUnitPrice(
  text: string,
): ReturnType<typeof parseQuantityAndName> & { priceReview?: boolean } {
  const partial = text.match(
    /^(.*?)\s+(?:\d[\d\s.,]*|[.,]\d{1,2})\s*(?:€|EUR)\s*[x×]\s*(\d+(?:[.,]\d+)?)(?:\s+\d+[,.]\s*\d?)?\s*$/iu,
  );
  const parsed = parseQuantityAndName(partial?.[1] ?? text);
  if (!partial) return parsed;
  const observedQuantity = Number(partial[2].replace(',', '.'));
  if (!Number.isFinite(observedQuantity) || observedQuantity <= 0) return parsed;
  const quantity = parsed.quantity ?? observedQuantity;
  return Object.assign({}, parsed, { quantity, unit: 'Stück', priceReview: true });
}

// 120. Derives a quantity only when the unit and line prices divide consistently.
function deriveQuantityFromPrices(unitPriceCents: number, lineTotalCents: number): number | null {
  if (unitPriceCents <= 0 || lineTotalCents <= 0) return null;

  const quantity = lineTotalCents / unitPriceCents;
  if (!Number.isFinite(quantity) || quantity <= 0) return null;

  return Number.isSafeInteger(quantity) ? quantity : null;
}

// Only use price evidence printed on the item row.
function parseItem(line: NormalizedLine): ReceiptDraftItem | null {
  const tokens = parseMoneyTokens(line.text);
  if (tokens.length === 0) {
    const { name, quantity, unit } = parseNameWithTruncatedUnitPrice(line.text);
    if (
      name.length === 0 ||
      !/\p{L}/u.test(name) ||
      isKnownMarketLine(name) ||
      isTaxCodeOnlyName(name)
    ) {
      return null;
    }

    const itemConfidence = scaleConfidence(line.confidence, 0.95);
    const lineTotalCents = missingField<EuroCents>(line);
    return {
      name,
      quantity,
      unit,
      lineTotalCents,
      unitPriceCents: null,
      confidence: itemConfidence,
      sourceLineIndex: line.index,
      evidence: line.text,
      needsReview: true,
    };
  }

  const finalToken = tokens.at(-1);
  if (!finalToken || finalToken.negative) {
    return null;
  }

  const firstToken = tokens[0];
  // A stray letter within a separate price box is not part of the article label.
  const price = line.priceFragment;
  const prefix = price?.text.match(/^\p{L}(?=\d+[.,]\d{2})/u)?.[0];
  const end =
    prefix &&
    line.text.slice(0, firstToken.start).endsWith(` ${prefix}`) &&
    line.text.slice(firstToken.start - 1).startsWith(price?.text ?? '')
      ? firstToken.start - 1
      : firstToken.start;
  const nameText = line.text.slice(0, end).trim();
  const parsedName = parseNameWithTruncatedUnitPrice(nameText);
  const trailingQuantityMatch = line.text
    .slice(firstToken.end, tokens.length > 1 ? finalToken.start : line.text.length)
    .match(/^\s*(?:€|EUR)?\s*[x×]\s*(\d+(?:[.,]\d+)?)/i);
  const trailingQuantity = trailingQuantityMatch
    ? Number(trailingQuantityMatch[1].replace(',', '.'))
    : null;
  const hasQuantityMarkerBeforeFinal =
    tokens.length > 1 &&
    /^\s*(?:€|EUR)?\s*[x×]\s*(?:[/|·•])?\s*$/i.test(
      line.text.slice(firstToken.end, finalToken.start),
    );
  const derivedQuantity = hasQuantityMarkerBeforeFinal
    ? deriveQuantityFromPrices(firstToken.cents, finalToken.cents)
    : null;
  // A damaged currency or multiplication symbol still leaves three printed numbers.
  const between = line.text.slice(firstToken.end, finalToken.start).trim();
  const printed =
    tokens.length === 2 && !firstToken.negative && firstToken.cents > 0
      ? Number(between.match(/^[€\p{L}×](?:\s*[€\p{L}×])?\s+(\d+)$/iu)?.[1])
      : NaN;
  const verified =
    Number.isSafeInteger(printed) && printed > 0 && printed * firstToken.cents === finalToken.cents
      ? printed
      : null;
  const quantity =
    parsedName.quantity ??
    (trailingQuantity !== null && Number.isFinite(trailingQuantity) && trailingQuantity > 0
      ? trailingQuantity
      : (verified ?? derivedQuantity));
  const unit = quantity === null ? null : 'Stück';
  const name = parsedName.name;
  if (name.length === 0 || !/\p{L}/u.test(name) || isTaxCodeOnlyName(name)) {
    return null;
  }

  const itemConfidence = scaleConfidence(line.confidence, 0.95);
  const hasTrailingQuantity = trailingQuantity !== null && quantity === trailingQuantity;
  const hasSeparateUnitAndLineTotal = quantity !== null && tokens.length > 1;
  const inconsistent =
    (hasSeparateUnitAndLineTotal && Math.round(firstToken.cents * quantity) !== finalToken.cents) ||
    (tokens.length > 1 && quantity === null) ||
    tokens.length > 2 ||
    (hasQuantityMarkerBeforeFinal && derivedQuantity !== null) ||
    (verified !== null && trailingQuantity === null && parsedName.quantity === null);
  const observed = field(assertEuroCents(finalToken.cents), itemConfidence, line.index, line.text);
  const lineTotalCents =
    hasTrailingQuantity && !hasSeparateUnitAndLineTotal
      ? missingField<EuroCents>(line)
      : inconsistent
        ? { ...observed, needsReview: true }
        : observed;
  const unitPriceCents =
    quantity !== null && (tokens.length > 1 || hasTrailingQuantity)
      ? field(assertEuroCents(firstToken.cents), itemConfidence, line.index, line.text)
      : null;

  return {
    name,
    quantity,
    unit,
    lineTotalCents,
    unitPriceCents,
    confidence: itemConfidence,
    sourceLineIndex: line.index,
    evidence: line.text,
    needsReview:
      itemConfidence === null ||
      itemConfidence < RECEIPT_DRAFT_REVIEW_CONFIDENCE ||
      lineTotalCents.needsReview ||
      parsedName.priceReview === true,
  };
}

type DetachedUnitPrice = { quantity: number; unitPriceCents: EuroCents };

// 124. Parses a bare quantity marker and unit price without accepting item or footer text.
function parseDetachedUnitPrice(line: NormalizedLine): DetachedUnitPrice | null {
  const tokens = parseMoneyTokens(line.text);
  const token = tokens[0];
  if (!token || token.negative || tokens.length !== 1) return null;
  const withoutPrice = `${line.text.slice(0, token.start)}${' '.repeat(token.end - token.start)}${line.text.slice(token.end)}`;

  const quantityMatches = [
    ...withoutPrice.matchAll(/(?:[x×]\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*[x×])/giu),
  ];
  if (quantityMatches.length !== 1) return null;
  const quantityMatch = quantityMatches[0];
  if (!quantityMatch) return null;
  const quantityText = quantityMatch[1] ?? quantityMatch[2];
  if (!quantityText) return null;
  const quantity = Number(quantityText.replace(',', '.'));
  if (!Number.isFinite(quantity) || quantity <= 0) return null;

  const remainder = `${line.text.slice(0, token.start)}${line.text.slice(token.end)}`
    .replace(quantityMatch[0], '')
    .replace(/\b(?:EUR|A|B|AW|BW)\b/giu, '')
    .replace(/[€\s:*|/()[\]{}+-]/gu, '');
  if (remainder.length > 0) return null;
  return { quantity, unitPriceCents: assertEuroCents(token.cents) };
}

// A five-digit prefix alone could also be an article number. Require address context.
function contactBlockEnd(lines: readonly NormalizedLine[]): number {
  for (const line of lines) {
    if (line.pageIndex !== lines[0].pageIndex || isItemSectionEndLine(line.text)) break;
    if (parseMoneyTokens(line.text).length && isLikelyReceiptItemLine(line)) break;
    if (!/^(?:D-)?\d{5}\s+\p{L}[\p{L}\p{M} .’'()-]*$/iu.test(line.text)) continue;
    const previous = lines[line.index - 1]?.text ?? '';
    const next = lines[line.index + 1];
    const street = /(?:stra(?:ß|ss)e|str\.?|weg|platz|allee|ring|gasse)\s*\d+/iu;
    const contact = /^(?:tel(?:efon)?\b[.:\s]*\+?\d|(?:https?:\/\/|www\.)\S+)/iu;
    if (
      street.test(previous) ||
      (next && next.pageIndex === line.pageIndex && contact.test(next.text))
    ) {
      return line.index + 1;
    }
  }
  return 0;
}

// Compare unpriced headings with the actual span of the following priced rows.
export function firstItemIndex(lines: readonly NormalizedLine[]): number {
  const afterContact = contactBlockEnd(lines);
  const first = lines.findIndex(
    (line) => line.index >= afterContact && isLikelyReceiptItemLine(line),
  );
  if (first < 0) return first;
  const candidates: NormalizedLine[] = [];
  const pricedRows: NormalizedLine[] = [];
  for (const line of lines.slice(first)) {
    if (line.pageIndex !== lines[first].pageIndex || isItemSectionEndLine(line.text)) break;
    if (!isLikelyReceiptItemLine(line)) continue;
    if (parseMoneyTokens(line.text).length > 0) {
      pricedRows.push(line);
      if (pricedRows.length === 2) break;
    } else if (pricedRows.length === 0) {
      candidates.push(line);
    }
  }
  const [start, next] = pricedRows;
  const a = start?.boundingBox;
  const b = next?.boundingBox;
  if (!a || !b || !candidates.length || b.y <= a.y) return first;
  const height = Math.max(a.height, b.height);
  // A centered slogan above the barcode table is outside the product column.
  const table = lines
    .slice(first)
    .filter((line) => line.pageIndex === lines[first].pageIndex && /\b\d{8,14}\b/u.test(line.text));
  const banner = lines[first].boundingBox;
  if (
    banner &&
    lines
      .slice(0, first)
      .some((line) => line.pageIndex === lines[first].pageIndex && isKnownMarketLine(line.text)) &&
    !parseMoneyTokens(lines[first].text).length &&
    table.length >= 3 &&
    table[0].index === first + 1 &&
    banner.x > a.x + height &&
    banner.x + banner.width < a.x + a.width - height &&
    banner.y + banner.height < (table[0].boundingBox?.y ?? 0)
  )
    return table[0].index;
  const currency = lines
    .slice(first, start.index)
    .find(
      (line) =>
        /^EUR$/iu.test(line.text) && line.boundingBox && line.boundingBox.x > a.x + a.width / 2,
    );
  if (
    currency &&
    candidates.every(
      (c) =>
        c.index < currency.index &&
        c.boundingBox &&
        c.boundingBox.x > a.x + height &&
        c.boundingBox.x + c.boundingBox.width < a.x + a.width - height,
    )
  )
    return start.index;
  const left = Math.max(a.x, b.x);
  const right = Math.min(a.x + a.width, b.x + b.width);
  for (const candidate of candidates) {
    const box = candidate.boundingBox;
    if (
      !box ||
      box.x <= left + height ||
      box.x + box.width >= right ||
      a.y - box.y - box.height <= Math.max(b.y - a.y, height) * 2
    )
      return candidate.index;
  }
  return start.index;
}

// Weight, rate and amount must all come from the same page. Round once to cents.
function weightDetail(line: NormalizedLine, next?: NormalizedLine) {
  const match = line.text.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml)\s*[x×]\s*(.*)$/iu);
  if (!match) return null;
  const quantity = Number(match[1].replace(',', '.'));
  const unit = match[2].toLowerCase();
  const inline = match[3] !== '';
  const rate = inline ? line : next;
  if (!rate || rate.pageIndex !== line.pageIndex) return null;
  const text = inline ? match[3] : rate.text;
  const tokens = parseMoneyTokens(text);
  const price = tokens[0];
  if (!price || tokens.length !== 1 || price.negative || quantity <= 0) return null;
  const remainder = (text.slice(0, price.start) + text.slice(price.end)).trim();
  const perUnit = remainder.match(/^(?:€|EUR|\p{L})?\s*\/\s*(kg|g|l|ml)$/iu);
  if (!perUnit || perUnit[1].toLowerCase() !== unit) return null;
  return { quantity, unit, price, rate, inline };
}

// On a slanted barcode table the first price may land on the following row.
// Require a detached rate which proves the next printed total and a separate last price.
function alignBarcodePrices(items: ReceiptDraftItem[], lines: readonly NormalizedLine[]) {
  for (let i = 2; i < items.length; i++) {
    const [missing, next, last] = items.slice(i - 2, i + 1);
    const qty = last.quantity;
    const total = last.unitPriceCents;
    if (
      missing.lineTotalCents.value !== null ||
      missing.quantity !== null ||
      next.lineTotalCents.value === null ||
      next.quantity !== null ||
      !total?.value ||
      !qty ||
      qty <= 1 ||
      !Number.isInteger(qty) ||
      last.lineTotalCents.value === null ||
      last.sourceLineIndex !== next.sourceLineIndex + 2
    )
      continue;
    const rows = [missing, next, last].map((item) => lines[item.sourceLineIndex]);
    const [first, second, third] = rows;
    if (
      !rows.every(
        (row) =>
          row.pageIndex === first.pageIndex && row.boundingBox && /\b\d{8,14}\b/u.test(row.text),
      ) ||
      !second.priceFragment ||
      !third.priceFragment ||
      !first.boundingBox ||
      second.priceFragment.box.y > first.boundingBox.y + first.boundingBox.height
    )
      continue;
    const rate = lines[second.index + 1];
    if (
      rate.pageIndex !== first.pageIndex ||
      !/^(?:€|EUR)?\s*\d+[,.]\d{2}$/iu.test(rate.text) ||
      !rate.boundingBox ||
      rate.boundingBox.x >= second.priceFragment.box.x
    )
      continue;
    const [token] = parseMoneyTokens(rate.text);
    if (!token || token.cents * qty !== total.value) continue;
    items[i - 2] = {
      ...missing,
      lineTotalCents: { ...next.lineTotalCents, needsReview: true },
      needsReview: true,
    };
    items[i - 1] = {
      ...next,
      quantity: qty,
      unit: last.unit,
      unitPriceCents: field(assertEuroCents(token.cents), null, rate.index, rate.text),
      lineTotalCents: { ...total, needsReview: true },
      needsReview: true,
    };
    items[i] = { ...last, quantity: null, unit: null, unitPriceCents: null, needsReview: true };
  }
}

// Only a single matching pair can explain the entire excess after discounts and deposits.
export function reconcileUnitPrice(
  items: readonly ReceiptDraftItem[],
  lines: readonly NormalizedLine[],
  excess: number,
  subtotal: number | null,
  requireColumnEvidence = false,
): readonly ReceiptDraftItem[] {
  if (subtotal !== null) {
    const gross = items.reduce((sum, item) => sum + (item.lineTotalCents.value ?? 0), 0);
    if (gross - excess !== subtotal) return items;
  }
  let match: { start: number; full: ReceiptDraftItem } | undefined;
  for (let i = 1; i < items.length; i++) {
    const left = items[i - 1];
    const right = items[i];
    const [full, partial] = left.quantity === null ? [right, left] : [left, right];
    if (
      full.quantity === null ||
      full.quantity <= 1 ||
      !Number.isInteger(full.quantity) ||
      full.unit !== 'Stück' ||
      full.unitPriceCents?.value !== excess ||
      full.quantity * excess !== full.lineTotalCents.value ||
      partial.quantity !== null ||
      partial.lineTotalCents.value !== excess ||
      partial.name !== full.name ||
      parseMoneyTokens(partial.evidence).length !== 1
    )
      continue;
    const a = lines[left.sourceLineIndex];
    const b = lines[right.sourceLineIndex];
    if (a.pageIndex !== b.pageIndex || b.index !== a.index + 1) continue;
    const first = a.boundingBox;
    const second = b.boundingBox;
    if (requireColumnEvidence) {
      const price = lines[full.sourceLineIndex].priceFragment?.box;
      const short = lines[partial.sourceLineIndex].boundingBox;
      if (
        !price ||
        !short ||
        !first ||
        !second ||
        short.x + short.width > price.x ||
        Math.abs(first.x - second.x) > Math.min(first.height, second.height) ||
        Math.abs(first.y - second.y) > Math.min(first.height, second.height) / 3
      )
        continue;
    }
    if (first && second) {
      const overlap =
        Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y);
      if (overlap < Math.min(first.height, second.height) / 2) continue;
    }
    if (match) return items;
    match = { start: i - 1, full };
  }
  if (!match) return items;
  const { start, full } = match;
  const result = items.slice();
  result.splice(start, 2, {
    ...full,
    evidence: [items[start].evidence, items[start + 1].evidence].join(' '),
    needsReview: true,
  });
  return result;
}

// Collapse only a unique overlapping observation confirmed by the printed subtotal.
function reconcileOverlaps(items: ReceiptDraftItem[], lines: readonly NormalizedLine[]) {
  const subtotal = findSubtotalCents(lines);
  if (subtotal === null || items.some((item) => item.lineTotalCents.value === null)) return;
  const excess = items.reduce((sum, item) => sum + (item.lineTotalCents.value ?? 0), 0) - subtotal;
  if (excess <= 0) return;
  const duplicates = items.filter((item, index) => {
    const previous = items[index - 1];
    if (
      !previous ||
      previous.lineTotalCents.value !== excess ||
      item.lineTotalCents.value !== excess ||
      item.quantity !== null ||
      previous.quantity !== null
    )
      return false;
    const a = lines[previous.sourceLineIndex];
    const b = lines[item.sourceLineIndex];
    if (a.pageIndex !== b.pageIndex || !a.boundingBox || !b.boundingBox) return false;
    const firstPrice = a.priceFragment?.box;
    const secondPrice = b.priceFragment?.box;
    if (firstPrice && secondPrice) {
      const overlap =
        Math.min(firstPrice.y + firstPrice.height, secondPrice.y + secondPrice.height) -
        Math.max(firstPrice.y, secondPrice.y);
      return (
        overlap >= Math.max(firstPrice.height, secondPrice.height) * 0.8 &&
        Math.abs(firstPrice.x - secondPrice.x) <=
          Math.min(firstPrice.width, secondPrice.width) * 0.2 &&
        b.boundingBox.x > a.boundingBox.x
      );
    }
    if (parseMoneyTokens(item.evidence).length < 2) return false;
    const left = a.boundingBox;
    const right = b.boundingBox;
    return (
      right.y < left.y + left.height &&
      left.y < right.y + right.height &&
      Math.abs(left.x + left.width - right.x - right.width) <= Math.max(left.height, right.height)
    );
  });
  const [duplicate] = duplicates;
  if (duplicates.length !== 1 || !duplicate) return;
  const index = items.indexOf(duplicate);
  const previous = items[index - 1];
  items.splice(index - 1, 2, {
    ...previous,
    evidence: [previous.evidence, duplicate.evidence].join(' '),
    needsReview: true,
  });
}

function adjacent(a: NormalizedLine, b: NormalizedLine | undefined): b is NormalizedLine {
  if (!b || b.pageIndex !== a.pageIndex || b.index !== a.index + 1) return false;
  const first = a.boundingBox,
    second = b.boundingBox;
  if (!first || !second) return true;
  return second.y - first.y <= 2 * Math.max(first.height, second.height);
}

// A Kaufland multiplier and both prices can share one line below the name.
function kauflandPosition(nameLine: NormalizedLine, priceLine: NormalizedLine) {
  const separate = priceLine !== nameLine;
  const parts = priceLine.text.match(
    /^(?:(.+?)\s+)?(\d+)(?=[\s*×x])\s*([*×x]?)\s*(\d+(?:[.,]\s*\d{2})?)\s+(\d+[,.]\s*\d{2}|\d+\s+\d{2})(?:\s*(?:€|EUR)?\s*[A-Z\d])?$/iu,
  );
  if (!parts || (separate ? parts[1] : !parts[1] || !parts[3])) return null;
  const [, prefix, count, marker, rate, amount] = parts;
  const quantity = Number(count);
  const unit = parseMoneyTokens(rate)[0]?.cents;
  const printed = parseMoneyTokens(amount)[0]?.cents;
  const product = unit === undefined ? undefined : quantity * unit;
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !Number.isSafeInteger(printed ?? product))
    return null;
  if (!marker && (printed === undefined || printed !== product)) return null;
  // A missing separator is not a reliable price. Retain the calculation as a review candidate.
  const total = printed ?? product;
  if (total === undefined || (printed === undefined && total % 100 !== Number(amount.slice(-2))))
    return null;
  const name = separate ? nameLine.text : prefix;
  if (!/\p{L}{2}/u.test(name) || isTaxCodeOnlyName(name)) return null;
  const confirmed = !!marker && printed !== undefined && printed === product;
  const confidence = confirmed ? scaleConfidence(priceLine.confidence, 0.95) : null;
  const lineTotalCents = field(assertEuroCents(total), confidence, priceLine.index, priceLine.text);
  const item = {
    name,
    quantity,
    unit: 'Stück',
    unitPriceCents:
      unit === undefined
        ? null
        : field(assertEuroCents(unit), confidence, priceLine.index, priceLine.text),
    lineTotalCents,
    sourceLineIndex: nameLine.index,
    confidence,
    evidence: separate ? `${nameLine.text} ${priceLine.text}` : priceLine.text,
    needsReview:
      lineTotalCents.needsReview || (nameLine.confidence ?? 0) < RECEIPT_DRAFT_REVIEW_CONFIDENCE,
  } satisfies ReceiptDraftItem;
  return { item, calculated: printed === undefined };
}

// 125. Parses the item section and records recognized non-item lines with their evidence.
export function parseItems(
  lines: readonly NormalizedLine[],
  articleSectionStartIndex = 0,
  traceArticleLines = false,
  market: string | null = null,
): {
  items: readonly ReceiptDraftItem[];
  excludedLines: readonly ReceiptDraftExcludedLine[];
  calculated: ReadonlySet<ReceiptDraftItem>;
  articleLineIndices?: readonly number[];
} {
  const items: ReceiptDraftItem[] = [];
  const calculated = new Set<ReceiptDraftItem>();
  const excludedLines: ReceiptDraftExcludedLine[] = [];
  const articleLineIndices = traceArticleLines ? ([] as number[]) : null;
  const leadingRate = market?.startsWith('ALDI');
  let itemSectionOpen = true;
  let consumedRate = -1;

  for (const line of lines) {
    if (line.index === consumedRate) continue;
    if (itemSectionOpen && items.length > 0 && isItemSectionEndLine(line.text)) {
      itemSectionOpen = false;
      if (classifyExcludedLine(line.text) !== 'discount') continue;
    }
    if (!itemSectionOpen) {
      const reason = classifyExcludedLine(line.text);
      if (reason !== null) {
        excludedLines.push({
          sourceLineIndex: line.index,
          reason,
          confidence: line.confidence,
          evidence: line.text,
        });
      }
      continue;
    }

    if (
      line.text.length === 0 ||
      FINAL_TOTAL_PATTERN.test(line.text) ||
      isMetadataLine(line.text)
    ) {
      continue;
    }

    if (
      isKnownMarketLine(line.text) ||
      ((articleSectionStartIndex < 0 || line.index < articleSectionStartIndex) &&
        isLikelyReceiptItemLine(line))
    ) {
      continue;
    }

    const reason = classifyExcludedLine(line.text);
    if (reason !== null) {
      excludedLines.push({
        sourceLineIndex: line.index,
        reason,
        confidence: line.confidence,
        evidence: line.text,
      });
      continue;
    }

    if (
      articleLineIndices &&
      line.index >= articleSectionStartIndex &&
      !/\b\d{8,14}\b/u.test(line.text)
    ) {
      articleLineIndices.push(line.index);
    }

    if (market === 'KAUFLAND') {
      const next = lines[line.index + 1];
      const separate = !parseMoneyTokens(line.text).length && adjacent(line, next);
      const position = kauflandPosition(line, separate ? next : line);
      if (position) {
        if (separate) consumedRate = next.index;
        if (position.calculated) calculated.add(position.item);
        items.push(position.item);
        continue;
      }
    }
    const previousItem = items.at(-1);
    const weight = weightDetail(line, lines[line.index + 1]);
    if (
      weight &&
      previousItem &&
      previousItem.sourceLineIndex + 1 === line.index &&
      lines[previousItem.sourceLineIndex].pageIndex === line.pageIndex
    ) {
      if (!weight.inline) consumedRate = weight.rate.index;
      const evidence = weight.inline ? line.text : [line.text, weight.rate.text].join(' ');
      const matches =
        previousItem.quantity === null &&
        previousItem.unitPriceCents === null &&
        Math.round(weight.quantity * weight.price.cents) === previousItem.lineTotalCents.value;
      items[items.length - 1] = {
        ...previousItem,
        ...(matches
          ? {
              quantity: weight.quantity,
              unit: weight.unit,
              unitPriceCents: field(
                assertEuroCents(weight.price.cents),
                weight.rate.confidence,
                weight.rate.index,
                evidence,
              ),
            }
          : {}),
        evidence: [previousItem.evidence, evidence].join(' '),
        needsReview:
          previousItem.needsReview ||
          !matches ||
          (line.confidence ?? 0) < RECEIPT_DRAFT_REVIEW_CONFIDENCE ||
          (weight.rate.confidence ?? 0) < RECEIPT_DRAFT_REVIEW_CONFIDENCE,
      };
      continue;
    }
    const detachedPrice = parseDetachedUnitPrice(line);
    if (leadingRate && detachedPrice) continue;
    if (
      detachedPrice &&
      previousItem &&
      previousItem.sourceLineIndex + 1 === line.index &&
      lines[previousItem.sourceLineIndex]?.pageIndex === line.pageIndex &&
      previousItem.quantity === null &&
      previousItem.unitPriceCents === null &&
      previousItem.lineTotalCents.value !== null &&
      Number.isSafeInteger(detachedPrice.unitPriceCents * detachedPrice.quantity) &&
      detachedPrice.unitPriceCents * detachedPrice.quantity === previousItem.lineTotalCents.value
    ) {
      const confidence =
        previousItem.confidence === null || line.confidence === null
          ? null
          : Math.min(previousItem.confidence, line.confidence);
      items[items.length - 1] = {
        ...previousItem,
        quantity: detachedPrice.quantity,
        unit: 'Stück',
        unitPriceCents: field(detachedPrice.unitPriceCents, confidence, line.index, line.text),
        evidence: `${previousItem.evidence} ${line.text}`,
        needsReview:
          previousItem.needsReview ||
          confidence === null ||
          confidence < RECEIPT_DRAFT_REVIEW_CONFIDENCE,
      };
      continue;
    }

    if (
      detachedPrice &&
      previousItem &&
      previousItem.sourceLineIndex + 1 === line.index &&
      lines[previousItem.sourceLineIndex]?.pageIndex === line.pageIndex
    ) {
      items[items.length - 1] = { ...previousItem, needsReview: true };
      continue;
    }
    const item = parseItem(line);
    if (!item) continue;
    const prior = lines[line.index - 1];
    const rate = leadingRate && prior && adjacent(prior, line) && parseDetachedUnitPrice(prior);
    if (rate && item.quantity === null && item.unitPriceCents === null) {
      if (rate.quantity * rate.unitPriceCents !== item.lineTotalCents.value) {
        items.push({ ...item, needsReview: true });
      } else {
        const unitPriceCents = field(
          rate.unitPriceCents,
          prior.confidence,
          prior.index,
          prior.text,
        );
        items.push({
          ...item,
          quantity: rate.quantity,
          unit: 'Stück',
          unitPriceCents,
          needsReview: item.needsReview || unitPriceCents.needsReview,
          evidence: `${prior.text} ${item.evidence}`,
        });
      }
    } else items.push(item);
  }

  alignBarcodePrices(items, lines);
  reconcileOverlaps(items, lines);
  return {
    items,
    calculated,
    excludedLines,
    ...(articleLineIndices ? { articleLineIndices } : {}),
  };
}
