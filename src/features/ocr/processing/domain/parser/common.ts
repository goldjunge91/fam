import {
  assertEuroCents,
  type EuroCents,
  type ReceiptDraft,
  type ReceiptDraftExcludedLine,
  type ReceiptDraftExcludedLineReason,
  type ReceiptDraftField,
  type ReceiptDraftItem,
  type TotalReviewReason,
} from '../types';
import { emptyField, field, type MoneyToken, type NormalizedLine, scaleConfidence } from './input';

type TotalCandidate = {
  priority: number;
  line: NormalizedLine;
  token: MoneyToken;
  confidence: NormalizedLine['confidence'];
  evidence: string;
};

const MONEY_PATTERN =
  /(?<![\d.])(?:€|EUR)?\s*[-−+]?(?:(?:\d{1,3}(?:\.\d{3})+,\d{2})|(?:\d+\s*[,.]\s*\d{2}))(?![\d.]|\s*(?:kg|g|l|ml|cl)\b)/gi;
const DATE_PATTERN =
  /\b(\d{4}|\d{1,2})\s*([./-])\s*(\d{1,2})\s*\2\s*(\d{4}|\d{1,2})(?=\b|T[0-2]\d:[0-5]\d)/iu;
export const FINAL_TOTAL_PATTERN =
  /\b(?:gesamt(?:summe|betrag)?|summe|zu\s+zahlen|zahlbetrag|endbetrag|rechnungsbetrag|total)\b/i;
const ITEM_SECTION_END_PATTERN =
  /\b(?:zwischensumme|sie\s+haben\s+insgesamt|gesamt(?:summe|betrag)?|summe|zu\s+zahlen|zahlbetrag|endbetrag|rechnungsbetrag|total)\b/i;
const SUBTOTAL_LABEL_PATTERN = /\b(?:zwischensumme|subtotal)\b/iu;

// Allow character errors only for a standalone label with one printed amount.
function isSubtotal(text: string): boolean {
  if (SUBTOTAL_LABEL_PATTERN.test(text)) return true;
  const label = text
    .match(/^(\p{L}+)\s*:?\s*(?:€|EUR)?\s*\d+[.,]\d{2}\s*(?:€|EUR)?$/iu)?.[1]
    ?.toLowerCase();
  if (!label) return false;
  return ['zwischensumme', 'subtotal'].some((word) => {
    const limit = Math.floor(word.length / 6);
    if (Math.abs(label.length - word.length) > limit) return false;
    let previous = Array.from({ length: word.length + 1 }, (_, i) => i);
    for (let i = 0; i < label.length; i++) {
      const row = [i + 1];
      for (let j = 0; j < word.length; j++) {
        row.push(
          Math.min(row[j] + 1, previous[j + 1] + 1, previous[j] + Number(label[i] !== word[j])),
        );
      }
      previous = row;
    }
    return previous[word.length] <= limit;
  });
}
const TOTAL_LABELS = [
  {
    pattern: /\b(?:zu\s+zahlen|zahlbetrag|endbetrag|rechnungsbetrag)\b/i,
    priority: 4,
    take: 'last',
  },
  { pattern: /\bgesamt(?:summe|betrag)?\b/i, priority: 4, take: 'last' },
  { pattern: /\bsumme\b/i, priority: 3, take: 'first' },
  { pattern: /\btotal\b/i, priority: 2, take: 'last' },
] as const;
const SAVINGS_LINE_PATTERN = /\b(?:gespart|rabatt|nachlass|coupon|gutschein)\b/i;
const ADDRESS_OR_RECEIPT_METADATA_PATTERN =
  /(?:filiale|markt|frischecenter|tel\.?|telefon|www\.|http|bon(?:-?nr)?|beleg(?:-?nr)?|kasse|kd\s*nr|kunden(?:nummer|nr)|zwischensumme|subtotal|posten|duplikat|öffnungszeiten|umtausch|rückzahlung|kassenbon|kartenkonto|steuerreferenz|filialfinder|ust\s*-?\s*id|gmbh)\b/i;
const BARCODE_TOKEN_SEARCH_PATTERN = /\b\d{8,14}\b/;
const TAX_RATE_ROW_PATTERN = /^\s*(?:A|B|AW|BW)\s+\d{1,2}\s*%\b/i;
const TAX_CODE_ONLY_PATTERN = /^(?:A|B|AW|BW)(?:\s+\d{1,2}\s*%)?$/i;
// 105. Extracts signed EUR amounts as cents and retains their spans in the source line.
export function parseMoneyTokens(text: string): readonly MoneyToken[] {
  return [...text.matchAll(MONEY_PATTERN)].flatMap((match) => {
    const raw = match[0];
    const unsigned = raw
      .replace(/^(?:€|EUR)\s*/i, '')
      .replace(/\s*(?:€|EUR)$/i, '')
      .trim();
    const negative =
      /^[-−]/.test(unsigned) ||
      /^\s*[-−](?=\s|$)/u.test(text.slice((match.index ?? 0) + raw.length));
    const compactUnsigned = unsigned.replace(/\s+/g, '');
    const numberText = compactUnsigned.replace(/^[-−+]/, '').includes(',')
      ? compactUnsigned
          .replace(/^[-−+]/, '')
          .replace(/\./g, '')
          .replace(',', '.')
      : compactUnsigned.replace(/^[-−+]/, '');
    const [whole = '0', fraction = '0'] = numberText.split('.');
    const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2));

    if (!Number.isSafeInteger(cents)) {
      return [];
    }

    const start = match.index ?? 0;
    return [
      {
        cents,
        negative,
        start,
        end: start + raw.length,
      },
    ];
  });
}

function isStandaloneMoneyLine(line: NormalizedLine): MoneyToken | null {
  const [token, ...extraTokens] = parseMoneyTokens(line.text);
  if (!token || token.negative || extraTokens.length > 0) return null;
  const remainder = `${line.text.slice(0, token.start)}${line.text.slice(token.end)}`
    .replace(/\b(?:EUR|A|B|AW|BW)\b/giu, '')
    .replace(/[€\s:*|/()[\]{}+-]/gu, '');
  return remainder.length === 0 ? token : null;
}

function isIsolatedTotalLabel(text: string, matchIndex: number, matchLength: number): boolean {
  const remainder = `${text.slice(0, matchIndex)}${text.slice(matchIndex + matchLength)}`
    .replace(/\bEUR\b/giu, '')
    .replace(/[€\s:*]/gu, '');
  return remainder.length === 0;
}
// 106. Validates a printed date and returns it in YYYY-MM-DD form.
export function parseDate(text: string): string | null {
  const match = text.match(DATE_PATTERN);
  if (!match) {
    return null;
  }

  const [, first, , second, third] = match;
  const isIso = first.length === 4;
  if (isIso ? third.length > 2 : third.length !== 2 && third.length !== 4) return null;
  const year = Number(isIso ? first : third);
  const month = Number(second);
  const day = Number(isIso ? third : first);
  const normalizedYear = !isIso && third.length === 2 ? 2000 + year : year;
  const date = new Date(Date.UTC(normalizedYear, month - 1, day));

  if (
    date.getUTCFullYear() !== normalizedYear ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(normalizedYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(
    day,
  ).padStart(2, '0')}`;
}

// 107. Finds the first valid date line and preserves its confidence and evidence.
export function findDate(lines: readonly NormalizedLine[]): ReceiptDraftField<string> {
  for (const line of lines) {
    const value = parseDate(line.text);
    if (value !== null) {
      return field(value, scaleConfidence(line.confidence, 0.98), line.index, line.text);
    }
  }
  return emptyField();
}

// 108. Reads a single non-negative amount from a labeled subtotal line.
export function findSubtotalCents(lines: readonly NormalizedLine[]): number | null {
  for (const line of lines) {
    if (!isSubtotal(line.text) || BARCODE_TOKEN_SEARCH_PATTERN.test(line.text)) {
      continue;
    }
    const tokens = parseMoneyTokens(line.text).filter(({ negative }) => !negative);
    if (tokens.length === 1) return tokens[0]?.cents ?? null;
  }
  return null;
}

// 109. Selects the strongest labeled paid-total candidate not exceeding a known subtotal.
export function findTotal(lines: readonly NormalizedLine[]): ReceiptDraftField<EuroCents> {
  const candidates: TotalCandidate[] = [];
  const subtotalCents = findSubtotalCents(lines);

  for (const [lineIndex, line] of lines.entries()) {
    if (SAVINGS_LINE_PATTERN.test(line.text)) continue;

    for (const label of TOTAL_LABELS) {
      const labelMatch = line.text.match(label.pattern);
      if (!labelMatch) continue;

      const tokens = parseMoneyTokens(line.text).filter(({ negative }) => !negative);
      const labelEnd = (labelMatch.index ?? 0) + labelMatch[0].length;
      let token =
        label.take === 'first'
          ? (tokens.find(({ start }) => start >= labelEnd) ?? tokens[0])
          : tokens.at(-1);
      let confidence = line.confidence;
      let evidence = line.text;
      if (
        !token &&
        tokens.length === 0 &&
        isIsolatedTotalLabel(line.text, labelMatch.index ?? 0, labelMatch[0].length)
      ) {
        const amountLine = lines[lineIndex + 1];
        const amountToken = amountLine ? isStandaloneMoneyLine(amountLine) : null;
        if (amountLine && amountLine.pageIndex === line.pageIndex && amountToken) {
          token = amountToken;
          confidence =
            line.confidence === null || amountLine.confidence === null
              ? null
              : Math.min(line.confidence, amountLine.confidence);
          evidence = `${line.text} ${amountLine.text}`;
        }
      }
      if (!token) continue;

      candidates.push({ priority: label.priority, line, token, confidence, evidence });
    }
  }

  const subtotalIndex = lines.findIndex(({ text }) => isSubtotal(text));
  const candidate = candidates
    .filter(({ token, line }) => {
      if (subtotalCents === null || token.cents <= subtotalCents) return true;
      let limit = subtotalCents;
      for (const extra of lines.slice(subtotalIndex + 1, line.index)) {
        if (classifyExcludedLine(extra.text) !== 'deposit') continue;
        const charges = parseMoneyTokens(extra.text);
        if (charges.length === 1 && !charges[0].negative && !/\bleergut\b/iu.test(extra.text)) {
          limit += charges[0].cents;
        }
      }
      return token.cents <= limit;
    })
    .sort((left, right) => left.priority - right.priority || left.line.index - right.line.index)
    .at(-1);
  if (!candidate) return emptyField();

  return field(
    assertEuroCents(candidate.token.cents),
    scaleConfidence(candidate.confidence, 0.98),
    candidate.line.index,
    candidate.evidence,
  );
}

// An isolated caption belongs to its next priced coupon only on the same page.
function couponCaption(
  line: ReceiptDraftExcludedLine,
  next: ReceiptDraftExcludedLine | undefined,
  lines: readonly NormalizedLine[],
) {
  return (
    line.reason === 'coupon' &&
    /^(?:coupons?|gutscheine?)\s*:?$/iu.test(line.evidence) &&
    next?.reason === 'coupon' &&
    next.sourceLineIndex === line.sourceLineIndex + 1 &&
    lines[line.sourceLineIndex]?.pageIndex === lines[next.sourceLineIndex]?.pageIndex &&
    parseMoneyTokens(next.evidence).length === 1
  );
}

export function adjustmentCents(line: ReceiptDraftExcludedLine): number | null {
  if (line.reason !== 'deposit' && line.reason !== 'discount' && line.reason !== 'coupon')
    return null;
  const tokens = parseMoneyTokens(line.evidence);
  if (line.reason === 'deposit' && /^pfand\b/iu.test(line.evidence) && tokens.length >= 2) {
    const [rate, total] = tokens.slice(-2);
    const between = line.evidence.slice(rate.end, total.start).trim();
    const count = between.match(/^[x×]\s*(\d+)?$/iu)?.[1];
    if (
      tokens.length <= 3 &&
      tokens.every((token) => !token.negative) &&
      tokens[0].cents === rate.cents &&
      rate.cents > 0 &&
      total.cents > 0 &&
      (count
        ? Number(count) * rate.cents === total.cents
        : /^[x×]$/iu.test(between) && total.cents % rate.cents === 0)
    )
      return total.cents;
  }
  // A deposit row may repeat the rate in its label before the charged amount.
  if (line.reason === 'deposit' && /^pfandwert\b/iu.test(line.evidence) && tokens.length === 2) {
    const [rate, total] = tokens;
    return !rate.negative && rate.cents > 0 && total.cents % rate.cents === 0
      ? total.negative
        ? -total.cents
        : total.cents
      : null;
  }
  if (tokens.length !== 1) return null;
  const [amount] = tokens;
  return line.reason !== 'deposit' || amount.negative || /\bleergut\b/iu.test(line.evidence)
    ? -amount.cents
    : amount.cents;
}

export function receiptAdjustments(
  total: ReceiptDraftField<EuroCents>,
  excluded: readonly ReceiptDraftExcludedLine[],
  lines: readonly NormalizedLine[],
) {
  const relevant = excluded.filter(
    (line, i) =>
      (total.sourceLineIndex === null || line.sourceLineIndex < total.sourceLineIndex) &&
      (line.reason === 'discount' || line.reason === 'coupon' || line.reason === 'deposit') &&
      !couponCaption(line, excluded[i + 1], lines),
  );
  const summaries = relevant.filter(
    (line) => line.reason === 'discount' && /\bsie\s+haben\s+insgesamt\b/iu.test(line.evidence),
  );
  const summary = summaries[0];
  if (!summary) return { entries: relevant, conflict: false };
  const details = relevant.filter((line) => line.reason !== 'deposit' && !summaries.includes(line));
  const summaryAmount = adjustmentCents(summary);
  const conflict =
    summaries.length !== 1 ||
    summaryAmount === null ||
    (details.length > 0 &&
      (details.some((line) => adjustmentCents(line) === null) ||
        details.reduce((sum, line) => sum + (adjustmentCents(line) ?? 0), 0) !== summaryAmount));
  return {
    entries: relevant.filter((line) => line.reason === 'deposit' || line === summary),
    conflict,
  };
}

// Keep the printed amount even when the arithmetic or the reading is uncertain.
export function checkBalance(
  total: ReceiptDraftField<EuroCents>,
  items: readonly ReceiptDraftItem[],
  excluded: readonly ReceiptDraftExcludedLine[],
  lines: readonly NormalizedLine[],
): ReceiptDraft['totalCents'] {
  const reviewReasons: TotalReviewReason[] = [];
  if (total.value === null) reviewReasons.push('missing_total');
  else if (total.needsReview) reviewReasons.push('unconfirmed_total');
  const amounts = items.map((item) => item.lineTotalCents.value);
  const { entries, conflict } = receiptAdjustments(total, excluded, lines);
  const changes = entries.map(adjustmentCents);
  if (!amounts.length || amounts.includes(null)) reviewReasons.push('missing_line_amount');
  if (changes.includes(null)) reviewReasons.push('ambiguous_adjustment');
  if (conflict) reviewReasons.push('conflicting_savings');
  const cents = [...amounts, ...changes];
  const differenceCents =
    total.value !== null &&
    amounts.length > 0 &&
    !conflict &&
    cents.every((value): value is number => value !== null)
      ? cents.reduce((sum, value) => sum + value, 0) - total.value
      : null;
  if (differenceCents !== null && differenceCents !== 0) reviewReasons.push('balance_difference');
  return { ...total, reviewReasons, differenceCents, needsReview: reviewReasons.length > 0 };
}

// 110. Clears a contradicted observed amount and marks its field for review.
function clearInconsistentObservedAmount<T>(source: ReceiptDraftField<T>): ReceiptDraftField<T> {
  return {
    ...source,
    value: null,
    confidence: null,
    needsReview: true,
  };
}

// 111. Subtotal bounds item amounts; without it, paid total is safe only when no savings or
// negative amounts can make it lower than the gross item sum.
export function amountCeilingCents(
  lines: readonly NormalizedLine[],
  subtotalCents: number | null,
  totalCents: number | null,
): number | null {
  if (subtotalCents !== null) return subtotalCents;
  if (totalCents === null) return null;
  return lines.some(
    ({ text }) =>
      SAVINGS_LINE_PATTERN.test(text) || parseMoneyTokens(text).some(({ negative }) => negative),
  )
    ? null
    : totalCents;
}

// 112. Clears item amounts above the reliable ceiling and requires manual review.
export function filterAmountsAboveCeiling(
  items: readonly ReceiptDraftItem[],
  ceilingCents: number | null,
): readonly ReceiptDraftItem[] {
  if (ceilingCents === null) return items;

  return items.map((item) => ({
    ...item,
    lineTotalCents:
      item.lineTotalCents.value !== null && item.lineTotalCents.value > ceilingCents
        ? clearInconsistentObservedAmount(item.lineTotalCents)
        : item.lineTotalCents,
    unitPriceCents:
      item.unitPriceCents !== null &&
      item.unitPriceCents.value !== null &&
      item.unitPriceCents.value > ceilingCents &&
      !(
        item.quantity !== null &&
        item.quantity < 1 &&
        item.lineTotalCents.value !== null &&
        Math.round(item.quantity * item.unitPriceCents.value) === item.lineTotalCents.value
      )
        ? clearInconsistentObservedAmount(item.unitPriceCents)
        : item.unitPriceCents,
    needsReview:
      item.needsReview ||
      (item.lineTotalCents.value !== null && item.lineTotalCents.value > ceilingCents) ||
      (item.unitPriceCents !== null &&
        item.unitPriceCents.value !== null &&
        item.unitPriceCents.value > ceilingCents &&
        !(
          item.quantity !== null &&
          item.quantity < 1 &&
          item.lineTotalCents.value !== null &&
          Math.round(item.quantity * item.unitPriceCents.value) === item.lineTotalCents.value
        )),
  }));
}
// 113. Classifies receipt lines that represent barcodes, discounts, taxes, or payment details.
export function classifyExcludedLine(text: string): ReceiptDraftExcludedLineReason | null {
  const lowerText = text.toLowerCase();
  const barcodeText = lowerText.replace(/[\s-]/g, '');
  if (/^(?:barcode|ean|gtin):?\d{8,14}$/.test(barcodeText) || /^\d{8,14}$/.test(barcodeText)) {
    return 'barcode';
  }
  if (/\b(?:unterschrift|signatur|signature)\b/.test(lowerText)) {
    return 'signature';
  }
  if (/\b(?:coupons?|gutscheine?)\b/.test(lowerText)) {
    return 'coupon';
  }
  if (
    /\b(?:rabatt|positionsrabatt|nachlass|preisnachlass|discount|gespart|sie\s+haben\s+insgesamt)\b/.test(
      lowerText,
    )
  ) {
    return 'discount';
  }
  if (/\b(?:pfand|pfandwert|leergut|deposit)\b/.test(lowerText)) {
    return 'deposit';
  }
  if (/\b(?:mwst|ust|mehrwertsteuer|umsatzsteuer|vat|steuer)\b/.test(lowerText)) {
    return 'tax';
  }
  if (TAX_RATE_ROW_PATTERN.test(text)) {
    return 'tax';
  }
  if (/\b(?:treuekarte|kundenkarte|bonus|punkte)\b/.test(lowerText)) {
    return 'loyalty';
  }
  if (
    /\b(?:ec|girocard|kartenzahlung|kreditkarte|visa|mastercard|barzahlung|zahlung|bezahlt|rückgeld|wechselgeld)\b/.test(
      lowerText,
    )
  ) {
    return 'payment';
  }
  return null;
}

// 114. Identifies date, address, and other non-item receipt metadata.
export function isMetadataLine(text: string): boolean {
  return (
    parseDate(text) !== null ||
    /^(?:preis\s+)?EUR$/iu.test(text) ||
    /^DE\s*\d{9}$/iu.test(text) ||
    (/(?:straße|str\.?|weg|platz)\b/iu.test(text) && parseMoneyTokens(text).length === 0) ||
    ADDRESS_OR_RECEIPT_METADATA_PATTERN.test(text)
  );
}

// 115. Detects the labeled boundary after receipt item rows.
export function isItemSectionEndLine(text: string): boolean {
  return (
    (ITEM_SECTION_END_PATTERN.test(text) || isSubtotal(text)) &&
    !BARCODE_TOKEN_SEARCH_PATTERN.test(text)
  );
}

// 116. Checks whether a parsed item name contains only a tax code.
export function isTaxCodeOnlyName(name: string): boolean {
  return TAX_CODE_ONLY_PATTERN.test(name.trim());
}
