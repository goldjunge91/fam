import {
  amountCeilingCents,
  checkBalance,
  classifyExcludedLine,
  filterAmountsAboveCeiling,
  findDate,
  findSubtotalCents,
  findTotal,
  parseMoneyTokens,
} from './parser/common';
import { field, type NormalizedLine, normalizeInput, type ParserInput } from './parser/input';
import { firstItemIndex, parseItems, reconcileUnitPrice } from './parser/items';
import { edekaLayoutHint, findMarket, lidlLayoutHint } from './parser/retailers';
import {
  assertEuroCents,
  type ReceiptDraft,
  type ReceiptDraftWarning,
  type ReceiptOcrLine,
} from './types';

export type ReceiptParserArticleLine = Pick<
  ReceiptOcrLine,
  'text' | 'confidence' | 'boundingBox'
> & { sourceLineIndex: number; pageIndex: number };

export type ParseGermanReceiptOptions = {
  onArticleLines?: (lines: readonly ReceiptParserArticleLine[]) => void;
};

// 065. Builds a receipt draft from normalized lines, detected market, date, total, and items.
export function parseGermanReceipt(
  input: ParserInput,
  options?: ParseGermanReceiptOptions,
): ReceiptDraft {
  return parseReceiptLines(normalizeInput(input), options);
}

// If the total label is damaged, require a prominent amount followed by payment evidence.
function prominentTotal(lines: readonly NormalizedLine[]) {
  const heights = lines
    .flatMap((line) => (line.priceFragment ? [line.priceFragment.box.height] : []))
    .sort((a, b) => a - b);
  const median = heights[Math.floor(heights.length / 2)];
  if (!median || heights.length < 3) return;
  const candidates = lines.filter((line, i) => {
    const next = lines[i + 1];
    return (
      next &&
      next.pageIndex === line.pageIndex &&
      classifyExcludedLine(next.text) === 'payment' &&
      (line.priceFragment?.box.height ?? 0) > median * 1.5 &&
      !classifyExcludedLine(line.text)
    );
  });
  if (candidates.length !== 1) return;
  const [line] = candidates;
  const [token, extra] = parseMoneyTokens(line.text);
  if (token && !extra && !token.negative)
    return field(assertEuroCents(token.cents), null, line.index, line.text);
}

export function parseReceiptLines(
  lines: readonly NormalizedLine[],
  options?: ParseGermanReceiptOptions,
): ReceiptDraft {
  const firstItemLineIndex = firstItemIndex(lines);
  const headerLines = firstItemLineIndex === -1 ? lines : lines.slice(0, firstItemLineIndex);
  const header = findMarket(headerLines);
  const purchaseDate = findDate(lines);
  const printedTotal = findTotal(lines);
  const market =
    header.value === null
      ? (lidlLayoutHint(lines, printedTotal.sourceLineIndex) ??
        edekaLayoutHint(lines, printedTotal.sourceLineIndex) ??
        header)
      : header;
  const subtotalCents = findSubtotalCents(lines);
  const fallback =
    market.value === 'KAUFLAND' && printedTotal.value === null ? prominentTotal(lines) : undefined;
  const readItems = (body: readonly NormalizedLine[]) =>
    parseItems(body, firstItemLineIndex, options?.onArticleLines !== undefined, market.value);
  let printed = fallback ?? printedTotal;
  let parsedItems = readItems(
    fallback ? lines.slice(0, fallback.sourceLineIndex ?? lines.length) : lines,
  );
  const balances = () =>
    checkBalance(printed, parsedItems.items, parsedItems.excludedLines, lines).differenceCents ===
    0;
  if (fallback && !balances()) {
    printed = printedTotal;
    parsedItems = readItems(lines);
  }
  if (options?.onArticleLines && parsedItems.articleLineIndices) {
    options.onArticleLines(
      lines
        .filter(
          ({ index }) => firstItemLineIndex >= 0 && parsedItems.articleLineIndices?.includes(index),
        )
        .map(({ index, text, confidence, boundingBox, pageIndex }) => ({
          sourceLineIndex: index,
          pageIndex: pageIndex ?? 0,
          text,
          confidence,
          ...(boundingBox ? { boundingBox } : {}),
        })),
    );
  }
  const { excludedLines, calculated } = parsedItems;
  // A single missing line amount can only be verified by an independent receipt total.
  const verified = calculated.size === 0 || (calculated.size === 1 && balances());
  const amounts = verified
    ? parsedItems.items
    : parsedItems.items.map((item) =>
        calculated.has(item)
          ? {
              ...item,
              lineTotalCents: { ...item.lineTotalCents, value: null, needsReview: true },
              needsReview: true,
            }
          : item,
      );
  const ceilingCents = amountCeilingCents(lines, subtotalCents, printed.value);
  const observed = filterAmountsAboveCeiling(amounts, ceilingCents);
  const balance = checkBalance(printed, observed, excludedLines, lines);
  // Unpriced coupon captions can prevent reconciliation. The gross amount alone
  // is only supporting evidence when the short row ends before the price column.
  const excess =
    balance.differenceCents ??
    (printed.value !== null && observed.every((item) => item.lineTotalCents.value !== null)
      ? observed.reduce((sum, item) => sum + (item.lineTotalCents.value ?? 0), 0) - printed.value
      : 0);
  const items =
    excess > 0
      ? reconcileUnitPrice(observed, lines, excess, subtotalCents, balance.differenceCents === null)
      : observed;
  const totalCents =
    items === observed ? balance : checkBalance(printed, items, excludedLines, lines);
  const warnings: ReceiptDraftWarning[] = [];

  if (market.value === null) warnings.push('missing_market');
  if (purchaseDate.value === null) warnings.push('missing_date');
  if (totalCents.value === null) warnings.push('missing_total');
  if (items.length === 0) warnings.push('no_items');

  return {
    currency: 'EUR',
    market,
    purchaseDate,
    totalCents,
    items,
    excludedLines,
    warnings,
  };
}
