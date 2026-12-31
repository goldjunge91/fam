import { isTaxCodeOnlyName } from './domain/parser/common';
import type { NormalizedLine } from './domain/parser/input';
import type { ReceiptOcrBoundingBox as Box, ReceiptDraftItem } from './domain/types';
import type { ReceiptOcrLine, ReceiptOcrWord } from './native';

export type ReceiptReadings = {
  rotation?: -90 | 90;
  scaled?: readonly (readonly ReceiptOcrLine[])[];
  unusualWidths?: ReadonlySet<number>;
  column?: Partial<Record<ColumnPass, readonly ReceiptOcrLine[]>>;
  whole: readonly ReceiptOcrLine[];
  sections: readonly ReceiptOcrLine[];
  retry?: readonly ReceiptOcrLine[];
  retryRows?: ReadonlySet<number>;
  detail?: readonly ReceiptOcrLine[];
  detailRows?: ReadonlySet<number>;
};

function samePlace(a: Box, b: Box) {
  const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return overlapX > Math.min(a.width, b.width) / 2 && overlapY > Math.min(a.height, b.height) / 2;
}

// Slanted rows can have overlapping bounds. Reject ties and words nearer to a neighbour.
function ambiguousPosition(word: Box, row: Box, other: Box) {
  if (!samePlace(word, other)) return false;
  const center = word.y + word.height / 2;
  const distance = (box: Box) => Math.abs(center - (box.y + box.height / 2));
  return distance(other) <= distance(row) + word.height * 0.1;
}

// For slanted rows, compare the height at the disputed word, not at the price.
function localBand(row: Box, words: readonly ReceiptOcrWord[], word: Box) {
  const center = word.x + word.width / 2;
  const distance = (b: Box) => Math.max(b.x - center, center - b.x - b.width, 0);
  const nearest = words.reduce((a, b) =>
    distance(a.boundingBox) <= distance(b.boundingBox) ? a : b,
  );
  const box = nearest.boundingBox;
  const pitch = box.width / [...nearest.text].length;
  return distance(box) <= 2 * pitch ? { ...row, y: box.y, height: box.height } : undefined;
}

// Use a contiguous observed span. A line containing a price can still supply its name.
function nameSpan(line: ReceiptOcrLine, row: NormalizedLine, region: Box, target?: string) {
  const words = line.elements;
  if (!words?.length || !samePlace(region, line.boundingBox)) return;
  const left = region.x,
    right = Math.min(row.priceFragment?.box.x ?? 1, region.x + region.width);
  let span = words.filter(({ boundingBox: b }) => {
    const center = b.x + b.width / 2;
    return center >= left && center < right && samePlace(b, region);
  });
  if (target) {
    const parts = target.split(/\s+/u);
    const start = span.findIndex((word) => word.text === parts[0]);
    if (start < 0) return;
    span = span.slice(start, start + parts.length);
  }
  const first = words.indexOf(span[0]);
  if (first < 0 || words.indexOf(span[span.length - 1]) - first + 1 !== span.length) return;
  // Slice the provider text. Rejoining elements would invent separators.
  const tokens = [...line.text.matchAll(/\S+/gu)];
  const last = first + span.length - 1;
  if (tokens.length !== words.length || span.some((word, i) => tokens[first + i][0] !== word.text))
    return;
  const text = line.text.slice(tokens[first].index, tokens[last].index + tokens[last][0].length);
  if (!/\p{L}/u.test(text) || /€|\d[.,]\d{2}(?!\d|[lL]\b)/u.test(text)) return;
  return { text, words: span };
}

// Require two matching neighbours with physical space for exactly one extra word.
function fillsGap(before: readonly ReceiptOcrWord[], after: readonly ReceiptOcrWord[]) {
  if (after.length !== before.length + 1 || before.length < 2) return false;
  const aligned = (word: ReceiptOcrWord, other: ReceiptOcrWord) =>
    word.text === other.text && samePlace(word.boundingBox, other.boundingBox);
  const i = before.findIndex((word, index) => !aligned(word, after[index]));
  if (i < 1 || !/^\p{L}{2,}$/u.test(after[i].text)) return false;
  const gap = after[i].boundingBox;
  const left = before[i - 1].boundingBox;
  const right = before[i].boundingBox;
  return (
    gap.x >= left.x + left.width &&
    gap.x + gap.width <= right.x &&
    before.slice(i).every((word, index) => aligned(word, after[i + 1 + index]))
  );
}

type Span = NonNullable<ReturnType<typeof nameSpan>>;

// Require the entire spelling twice at the same place. Never generate a replacement string.
function repeatedPrint(source: Span, readings: Span[]) {
  const votes = readings.filter((span) => span.text !== source.text);
  if (votes.length < 2 || votes.length <= readings.length + 1 - votes.length) return;
  const [candidate] = votes;
  if (votes.some((span) => span.text !== candidate.text)) return;
  const before = source.text;
  const after = candidate.text;
  // Only a missing final abbreviation dot, or spacing next to punctuation.
  if (
    (/\p{L}$/u.test(before) && after === `${before}.`) ||
    before.replace(/\s*([.,])\s*/gu, '$1') === after
  )
    return candidate;

  // A stroke at the end of a package size can resemble a digit.
  const unit = /(?:^|[\s.])\d+(?:[.,]\d+)?[lL]$/u;
  if (!unit.test(after) || !/[1I|]$/u.test(before)) return;
  if (before.slice(0, -1).replace(/,\s+/gu, ',') !== after.slice(0, -1)) return;
  return candidate;
}

// Missing whitespace is plausible only when the observed join spans both original words.
function gapInCharacters(a: ReceiptOcrWord, b: ReceiptOcrWord) {
  const left = a.boundingBox,
    right = b.boundingBox;
  const pitch = (left.width + right.width) / [...a.text, ...b.text].length;
  return (right.x - left.x - left.width) / pitch;
}

// A narrow gap beside punctuation is evidence of a split, never a spelling by itself.
function tightBoundary(left: ReceiptOcrWord, right: ReceiptOcrWord) {
  if (!/[.,]$/u.test(left.text) && !/^[.,]/u.test(right.text)) return false;
  const gap = gapInCharacters(left, right);
  // A leading dot may start a separate abbreviation. Require overlapping ink boxes.
  if (/^[.,]\p{L}/u.test(right.text) && gap >= 0) return false;
  return gap >= -0.25 && gap < 0.5;
}

function punctuationConflict(a: string, b: string) {
  const withoutGaps = (text: string) => text.replace(/ *([.,]) */gu, '$1');
  const first = a.replace(/\.$/u, '');
  const second = b.replace(/\.$/u, '');
  return first !== second && withoutGaps(first) === withoutGaps(second);
}

// Two column reads must locate the same accent. Select only an otherwise exact reading.
function accentedReading(source: Span, columns: Span[]) {
  if (source.words.length !== 1 || columns.length < 2) return;
  const word = source.words[0];
  const aligned = columns.filter(
    (s) => s.words.length === 1 && samePlace(word.boundingBox, s.words[0].boundingBox),
  );
  const candidates = aligned.filter(
    (s) => s.text !== source.text && s.text.normalize('NFD').replace(/\p{M}/gu, '') === source.text,
  );
  if (new Set(candidates.map((s) => s.text)).size !== 1) return;
  const [candidate] = candidates;
  if (!alignedSpelling(source, candidate)) return;
  // An extra stroke is harmless if the entire accented word is still visible in order.
  const corroborated = aligned.some((span) => {
    if (span === candidate) return false;
    if (span.text === candidate.text) return true;
    if (span.text.length !== candidate.text.length + 1) return false;
    const i = [...span.text].findIndex((c, j) => c !== candidate.text[j]);
    return i >= 0 && span.text.slice(i + 1) === candidate.text.slice(i);
  });
  return corroborated ? candidate : undefined;
}

function tightPunctuation(span: Span) {
  return span.words.some((w, i) => i > 0 && tightBoundary(span.words[i - 1], w));
}

function matchesTightGaps(source: Span, other: Span) {
  if (other.words.length >= source.words.length) return false;
  // Keep the original separators everywhere except at measured splits.
  if ([source, other].some((span) => span.text !== span.words.map((w) => w.text).join(' ')))
    return false;
  let j = 0;
  for (const word of other.words) {
    let text = '';
    do {
      const current = source.words[j];
      if (!current || !samePlace(current.boundingBox, word.boundingBox)) return false;
      if (text && !tightBoundary(source.words[j - 1], current)) return false;
      text += current.text;
      j++;
    } while (text.length < word.text.length);
    if (text !== word.text) return false;
  }
  return j === source.words.length;
}

function closePair(a: ReceiptOcrWord, b: ReceiptOcrWord, maxGap = 1) {
  if (!/^\p{L}+$/u.test(a.text) || !/^\p{Ll}+$/u.test(b.text)) return false;
  const gap = gapInCharacters(a, b);
  return gap >= -0.25 && gap < maxGap;
}

// Ignore column breaks and the disputed space itself when measuring normal spacing.
function wordSpacing(words: readonly ReceiptOcrWord[], disputed: number) {
  const gaps = words
    .slice(1)
    .map((w, i) => (i === disputed ? 0 : gapInCharacters(words[i], w)))
    .filter((gap) => gap >= 0.75 && gap <= 1.5)
    .sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)] ?? 1;
}

function observedJoin(
  source: Span,
  candidate: Span,
  evidence: { tight: boolean; isolated: boolean; repeated: boolean },
) {
  const before = source.words,
    after = candidate.words;
  if (before.length !== after.length + 1) return false;
  const i = before.findIndex((word, j) => word.text !== after[j]?.text);
  const { tight, isolated, repeated } = evidence;
  const spacing = isolated ? wordSpacing(before, i) : 1;
  if (!after[i] || !before[i + 1]) return false;
  const left = before[i],
    right = before[i + 1];
  // A dotted prefix may be part of a word. Require two complete readings and a tight gap.
  const gap = gapInCharacters(left, right);
  const dotted =
    repeated &&
    /^(?:\p{L}+\.)+\p{L}+$/u.test(left.text) &&
    /^\p{Ll}+$/u.test(right.text) &&
    gap >= -0.25 &&
    gap < 0.5;
  if (!dotted && !closePair(left, right, tight ? spacing / 2 : 1)) return false;
  const joined = after[i];
  return (
    joined.text === before[i].text + before[i + 1].text &&
    samePlace(joined.boundingBox, before[i].boundingBox) &&
    samePlace(joined.boundingBox, before[i + 1].boundingBox) &&
    after.every((word, j) => {
      if (j === i) return true;
      const original = before[j < i ? j : j + 1];
      return word.text === original.text && samePlace(word.boundingBox, original.boundingBox);
    })
  );
}

// A name must come from this row. Other rows can only corroborate an already observed word.
function confirmedWord(
  source: Span,
  candidate: Span,
  confirmed: boolean,
  peers: readonly string[],
) {
  if (source.words.length !== candidate.words.length) return false;
  let differences = 0;
  for (const [i, word] of candidate.words.entries()) {
    const original = source.words[i];
    if (!samePlace(word.boundingBox, original.boundingBox)) return false;
    if (word.text === original.text) continue;
    if (++differences > 1 || !/\p{L}/u.test(word.text) || /\d/u.test(word.text)) return false;
    const before = [...original.text],
      after = [...word.text];
    if (
      before.length !== after.length ||
      before.filter((char, j) => char !== after[j]).length !== 1
    )
      return false;
    if (!confirmed && peers.filter((name) => name.split(/\s+/u)[i] === word.text).length < 2)
      return false;
  }
  return differences === 1;
}

function nameReadings(row: NormalizedLine, name: string, page: ReceiptReadings) {
  const box = row.boundingBox;
  if (!box) return;
  const target = name;
  const original = page.whole.flatMap((line) => {
    const span = nameSpan(line, row, box, target);
    return span?.text === target ? [span] : [];
  });
  if (original.length !== 1) return;
  const source = original[0];
  const start = source.words[0].boundingBox,
    end = source.words[source.words.length - 1].boundingBox;
  const region = { ...box, x: start.x, width: end.x + end.width - start.x };
  const findMatches = (lines: readonly ReceiptOcrLine[]) =>
    lines.flatMap((line) => {
      const candidate = nameSpan(line, row, region);
      return candidate &&
        samePlace(start, candidate.words[0].boundingBox) &&
        samePlace(end, candidate.words[candidate.words.length - 1].boundingBox)
        ? [candidate]
        : [];
    });
  // The initial last box may itself be truncated. Only look beyond it on a priced row.
  const withEnding = (lines: readonly ReceiptOcrLine[]) => {
    const price = row.priceFragment?.box;
    if (!price) return [];
    const pitch = region.width / [...name].length;
    const right = Math.min(price.x - 2 * pitch, end.x + end.width + 7 * pitch);
    if (right <= end.x + end.width) return [];
    return lines.flatMap((line) => {
      const span = nameSpan(line, row, { ...region, width: right - start.x });
      if (!span || span.words.length !== source.words.length + 1) return [];
      const suffix = span.words[span.words.length - 1];
      const gap = (suffix.boundingBox.x - end.x - end.width) / pitch;
      if (
        gap < 0 ||
        gap > 2 ||
        suffix.boundingBox.x + suffix.boundingBox.width > right ||
        span.text !== `${name} ${suffix.text}` ||
        isTaxCodeOnlyName(suffix.text) ||
        !(/^[A-Z]$/u.test(suffix.text) || printedSize.test(suffix.text))
      )
        return [];
      return source.words.every((word, i) => samePlace(word.boundingBox, span.words[i].boundingBox))
        ? [span]
        : [];
    });
  };
  return { source, matches: findMatches(page.sections), findMatches, withEnding };
}

// A package suffix can be split after punctuation. Never infer a size from the price.
function observedPackage(source: Span, candidates: Span[]) {
  const match = /^(.*) [Il](kg|mg|ml|cl|dl|g|l)$/iu.exec(source.text);
  if (!match || candidates.length < 2) return;
  const [, prefix, unit] = match;
  const suffix = `1${unit}`;
  const join = prefix.endsWith('.') ? prefix + suffix : undefined;
  const split = `${prefix} ${suffix}`;
  if (!candidates.every((span) => span.text === split || span.text === join)) return;
  const last = source.words.length - 1;
  if (
    !candidates.every((span) =>
      source.words.every((word, i) => {
        const part = span.words[span.text === join && i === last ? i - 1 : i];
        return part && samePlace(word.boundingBox, part.boundingBox);
      }),
    )
  )
    return;
  return candidates.find((span) => span.text === join) ?? candidates[0];
}

// Select by name evidence alone. A questionable price must never authorize a spelling change.
export function receiptNameTargets(
  items: readonly ReceiptDraftItem[],
  layout: readonly NormalizedLine[],
  page: ReceiptReadings,
  pageIndex: number,
) {
  return items.flatMap((item) => {
    const row = layout[item.sourceLineIndex];
    if (!row?.boundingBox || (row.pageIndex ?? 0) !== pageIndex) return [];
    const read = nameReadings(row, item.name, page);
    if (!read || read.matches.length > 1) return [];
    const { source, matches } = read;
    const uncertain =
      matches[0]?.text !== source.text ||
      source.words.some(
        (w, i) => (i > 0 && closePair(source.words[i - 1], w)) || /\d/u.test(w.text),
      );
    if (!uncertain) return [];
    if (page.retryRows) {
      const first = read.findMatches(page.retry ?? []);
      const changed = [...matches, ...first].filter((span) => span.text !== source.text);
      if (first.length > 1) return [];
      // Three identical reads of a size need no isolated scan. Keep checking tight word gaps.
      if (
        !changed.length &&
        matches.length &&
        first.length &&
        !source.words.some((w, i) => i > 0 && closePair(source.words[i - 1], w))
      )
        return [];
      const differs = changed.filter(
        (span) => span.text.toLowerCase() !== source.text.toLowerCase(),
      );
      const caseConflict =
        changed.length === 2 && differs.length === 1 && confirmedWord(source, differs[0], true, []);
      if (changed.length > 1 && !caseConflict) return [];
      if (
        !caseConflict &&
        !source.words.some(
          (w, i) => (i > 0 && closePair(source.words[i - 1], w)) || /\d/u.test(w.text),
        )
      )
        return [];
    }
    return [{ index: row.index, box: row.boundingBox, words: source.words }];
  });
}

// Compare glyph widths only on a page with consistent fixed-width print.
function printPitch(words: readonly ReceiptOcrWord[]) {
  const values = words
    .filter((w) => /^[\p{L}.]{5,}$/u.test(w.text))
    .map((w) => w.boundingBox.width / [...w.text].length)
    .sort((a, b) => a - b);
  const median = values[Math.floor(values.length / 2)];
  if (
    values.length < 5 ||
    !median ||
    values.filter((p) => Math.abs(p / median - 1) <= 0.1).length < values.length * 0.75
  )
    return;
  return median;
}

function unusualWidth(word: ReceiptOcrWord, pitch: number) {
  if (!/^[\p{L}.]{5,}\p{L}$/u.test(word.text)) return false;
  const delta = word.boundingBox.width / pitch - [...word.text].length;
  return delta >= 1.5 || (delta <= -1 && /\p{L}[Il]\p{L}/u.test(word.text));
}

const decimalStroke = /\d+[,.]\d+1$/u;
const thinSuffix = /\s1{2,}$/u;
const printedSize = /^\d+(?:[.,]\d+)?(?:kg|mg|ml|cl|dl|g|l)$/iu;
export type ColumnPass = 'small' | 'large' | 'contrast' | 'wide' | 'wideContrast';

// Read the column once per required setting. Only disputed rows can take a replacement.
export function receiptColumnPlan(
  items: readonly ReceiptDraftItem[],
  layout: readonly NormalizedLine[],
  page: ReceiptReadings,
  pageIndex: number,
) {
  const readings = items.flatMap((item) => {
    const row = layout[item.sourceLineIndex];
    if (!row?.boundingBox || (row.pageIndex ?? 0) !== pageIndex) return [];
    const read = nameReadings(row, item.name, page);
    return read ? [{ row, read }] : [];
  });
  const words = readings.flatMap(({ read }) => read.source.words);
  const pitch = printPitch(words);
  const unusual = new Set<number>();
  const passes = new Set<ColumnPass>();
  for (const { row, read } of readings) {
    const { source, matches } = read;
    if (pitch && source.words.some((word) => unusualWidth(word, pitch))) unusual.add(row.index);
    const punctuation = tightPunctuation(source) || /\p{L}\.\p{L}/u.test(source.text);
    if (punctuation) {
      passes.add('large');
      passes.add('small');
    }
    const suffix = source.words.at(-1)?.text ?? '';
    if (
      punctuation ||
      (row.priceFragment && source.words.length >= 2 && /^\p{L}+$/u.test(suffix)) ||
      (/^\d+(?:[.,]\d+)?\p{L}{1,2}$/u.test(suffix) && !printedSize.test(suffix))
    ) {
      passes.add('wide');
      passes.add('wideContrast');
    }
    if (thinSuffix.test(source.text)) passes.add('small');
    if (matches.length !== 1 || matches[0].text === source.text || !page.retryRows?.has(row.index))
      continue;
    const retry = read.findMatches(page.retry ?? []);
    if (retry.length !== 1 || retry[0].text === matches[0].text) continue;
    passes.add('large');
    if (/\p{L}1\b/u.test(source.text)) passes.add('contrast');
    if (retry[0].text !== source.text) passes.add('small');
  }
  return { words, unusual, passes };
}

// Require a complete observed name at the same word positions. Never add digits or alter quantities.
function alignedSpelling(source: Span, candidate: Span) {
  if (candidate.words.length !== source.words.length) return false;
  let differences = 0;
  for (const [i, word] of candidate.words.entries()) {
    const original = source.words[i];
    if (!samePlace(original.boundingBox, word.boundingBox)) return false;
    const before = [...original.text],
      after = [...word.text];
    if (before.length !== after.length) return false;
    let edits = 0;
    for (const [j, char] of after.entries()) {
      if (char === before[j]) continue;
      if (++edits > 1 || !/\p{L}/u.test(char)) return false;
      if (
        !/\p{L}/u.test(before[j]) &&
        !(before[j] === '1' && /[ilI]/u.test(char) && /^\p{L}[\p{L}.]+1$/u.test(original.text))
      )
        return false;
      differences++;
    }
  }
  return differences > 0 && differences <= 2;
}

function columnSpelling(source: Span, extra: Span[], retry: Span[]) {
  const supported = extra.filter(
    (candidate) =>
      candidate.text !== source.text &&
      alignedSpelling(source, candidate) &&
      [...extra, ...retry].filter(
        (span) => span.text === candidate.text && alignedSpelling(source, span),
      ).length >= 2,
  );
  return new Set(supported.map((s) => s.text)).size === 1 ? supported[0] : undefined;
}

// Require the same letters and a visible gap at a punctuation boundary in two views.
function observedSplit(source: Span, candidate: Span, others: Span[]) {
  if (source.words.length !== 1 || candidate.words.length !== 2) return false;
  const [left, right] = candidate.words;
  if (
    candidate.text !== `${left.text} ${right.text}` ||
    left.text + right.text !== source.text ||
    !punctuationConflict(source.text, candidate.text)
  )
    return false;
  const gap = gapInCharacters(left, right);
  return (
    gap >= 0.65 &&
    gap <= 1.5 &&
    others.some(
      (span) =>
        span.words.length === 2 &&
        span.text.replace(/\.$/u, '') === candidate.text.replace(/\.$/u, '') &&
        span.words.every((word, i) =>
          samePlace(word.boundingBox, candidate.words[i].boundingBox),
        ) &&
        gapInCharacters(span.words[0], span.words[1]) >= 0.65,
    )
  );
}

// A size must be read in full. Both views must agree on the label and the printed digits.
function observedSize(source: Span, a: Span, b: Span) {
  const original = source.words.at(-1);
  if (
    !original ||
    printedSize.test(original.text) ||
    !/^\d+(?:[.,]\d+)?\p{L}{1,2}$/u.test(original.text)
  )
    return;
  const prefix = source.text.slice(0, -original.text.length);
  const valid = [a, b].filter((s) => printedSize.test(s.words.at(-1)?.text ?? ''));
  if (!valid.length || (valid.length === 2 && a.text !== b.text)) return;
  const digits = original.text.match(/^[\d.,]+/u)?.[0];
  if (
    !digits ||
    ![a, b].every((s) => {
      const last = s.words.at(-1);
      return (
        last &&
        last.text.length === original.text.length &&
        last.text.match(/^[\d.,]+/u)?.[0] === digits &&
        s.text.slice(0, -last.text.length).toLowerCase() === prefix.toLowerCase() &&
        s.words.length === source.words.length &&
        s.words.every((w, i) => samePlace(w.boundingBox, source.words[i].boundingBox))
      );
    })
  )
    return;
  const candidate = valid[0];
  const suffix = candidate.words[candidate.words.length - 1].text;
  if (a.text.slice(0, -suffix.length) !== b.text.slice(0, -suffix.length)) return;
  return candidate;
}

// Compare after parsing so an alternative cannot insert, reorder or reprice an item.
export function compareReceiptNames(
  items: readonly ReceiptDraftItem[],
  layout: readonly NormalizedLine[],
  pages: readonly ReceiptReadings[],
) {
  const alternatives: string[][] = items.map(() => []);
  const stats = { wholeWords: 0, sectionWords: 0, paired: 0, conflicts: 0, replaced: 0 };
  for (const page of pages) {
    if (!page) continue;
    for (const line of page.whole) stats.wholeWords += line.elements?.length ?? 0;
    for (const line of page.sections) stats.sectionWords += line.elements?.length ?? 0;
  }
  const rows = items.map((item) => layout[item.sourceLineIndex]);
  const selected = items.map((item, index) => {
    const row = rows[index];
    const page = pages[row?.pageIndex ?? 0];
    const box = row?.boundingBox;
    if (!row || !box || !page) return item;
    const read = nameReadings(row, item.name, page);
    if (!read) return item;
    const { source, matches, findMatches } = read;
    const retry = page.retryRows?.has(row.index) ? findMatches(page.retry ?? []) : [];
    const detail = page.detailRows?.has(row.index) ? findMatches(page.detail ?? []) : [];
    const candidates = [...matches, ...retry, ...detail];
    const changes = candidates.filter((span) => span.text !== source.text);
    const tight = tightPunctuation(source);
    const { wide, wideContrast, ...regular } = page.column ?? {};
    const columns = Object.values(regular).map(findMatches);
    const aligned = columns.flatMap((scan) => (scan.length === 1 ? scan : []));
    const broader = [wide, wideContrast].flatMap((lines) => {
      if (!lines) return [];
      const spans = findMatches(lines);
      return spans.length === 1 ? spans : [];
    });
    const endings =
      wide && wideContrast ? [read.withEnding(wide), read.withEnding(wideContrast)] : [];
    const ending = endings[0]?.[0];
    const extended =
      ending &&
      endings.every(
        (scan) =>
          scan.length === 1 &&
          scan[0].text === ending.text &&
          samePlace(
            scan[0].words[scan[0].words.length - 1].boundingBox,
            ending.words[ending.words.length - 1].boundingBox,
          ),
      );
    const split = broader.find((s) => observedSplit(source, s, aligned));
    const sizeReading =
      broader.length === 2 ? observedSize(source, broader[0], broader[1]) : undefined;
    alternatives[index] = [
      ...new Set([...candidates, ...broader, ...endings.flat()].map((s) => s.text)),
    ];
    const accent = !changes.length ? accentedReading(source, aligned) : undefined;
    const conflict = () => {
      stats.conflicts++;
      return { ...item, needsReview: true };
    };
    if (new Set(endings.flat().map((span) => span.text)).size > 1) return conflict();
    if (!changes.length && !tight && !accent && !extended && !split && !sizeReading) {
      const spacingDispute = aligned.some((span) => punctuationConflict(source.text, span.text));
      if (
        spacingDispute ||
        page.unusualWidths?.has(row.index) ||
        (!thinSuffix.test(source.text) &&
          [...aligned, ...broader].some((span) => span.text !== source.text)) ||
        decimalStroke.test(source.text)
      )
        return { ...item, needsReview: true };
      if (!thinSuffix.test(source.text)) return item;
      const small = findMatches(page.column?.small ?? []);
      const suffix = source.text.split(' ').at(-1);
      const alternate = small[0]?.text.split(' ').at(-1);
      if (
        small.length === 1 &&
        alternate &&
        small[0].text.slice(0, -alternate.length) === source.text.slice(0, -alternate.length) &&
        alternate !== suffix &&
        alternate.length === suffix?.length &&
        /^[1Il|]+$/u.test(alternate) &&
        samePlace(
          source.words[source.words.length - 1].boundingBox,
          small[0].words[small[0].words.length - 1].boundingBox,
        )
      )
        return { ...item, needsReview: true };
      return item;
    }
    const replace = (name: string) => {
      stats.replaced++;
      return { ...item, name, needsReview: true };
    };
    const ambiguous = (span: Span) =>
      rows.some((other, i) => {
        const neighbor = other?.boundingBox;
        return (
          i !== index &&
          neighbor &&
          (other.pageIndex ?? 0) === (row.pageIndex ?? 0) &&
          span.words.some(({ boundingBox: word }) => {
            if (!ambiguousPosition(word, box, neighbor)) return false;
            if (!extended) return true;
            const adjacent = nameReadings(other, items[i].name, page)?.source;
            const here = localBand(box, source.words, word);
            const there = adjacent && localBand(neighbor, adjacent.words, word);
            return (
              !here || !there || !samePlace(word, here) || ambiguousPosition(word, here, there)
            );
          })
        );
      });
    if (
      detail.length > 1 ||
      matches.length > 1 ||
      retry.length > 1 ||
      [source, ...changes].some(ambiguous)
    )
      return conflict();
    if (extended) return endings.flat().some(ambiguous) ? conflict() : replace(ending.text);
    if (split) return [...aligned, split].some(ambiguous) ? conflict() : replace(split.text);
    if (sizeReading) return broader.some(ambiguous) ? conflict() : replace(sizeReading.text);
    if (accent) return aligned.some(ambiguous) ? conflict() : replace(accent.text);
    if (tight) {
      const joined = [...changes, ...aligned, ...broader].filter(
        (s) => !ambiguous(s) && matchesTightGaps(source, s),
      );
      const best = joined.sort((a, b) => a.words.length - b.words.length)[0];
      if (best && joined.every((s) => s.words.length !== best.words.length || s.text === best.text))
        return replace(best.text);
      if (!changes.length) return conflict();
    }
    const print = repeatedPrint(source, candidates);
    if (print) return replace(print.text);
    const chooseColumn = () => {
      if (!page.column || !retry.length || !matches.length || matches[0].text === retry[0].text)
        return conflict();
      if (columns.some((scan) => scan.length > 1 || scan.some(ambiguous))) return conflict();
      const supported = columnSpelling(source, aligned, retry);
      if (!supported) return conflict();
      return replace(supported.text);
    };
    const size = observedPackage(source, candidates);
    stats.paired++;
    if (size) return replace(size.text);
    if (new Set(changes.map((span) => span.text)).size !== 1) {
      const distinct = changes.filter(
        (span) => span.text.toLowerCase() !== source.text.toLowerCase(),
      );
      if (
        distinct.length === 2 &&
        distinct[0].text === distinct[1].text &&
        distinct.every((span) => confirmedWord(source, span, true, []))
      ) {
        return replace(distinct[0].text);
      }
      return chooseColumn();
    }
    const [candidate] = changes;
    const repeatedSource = candidates.length > changes.length;
    if (
      changes.every((span) =>
        observedJoin(source, span, {
          tight: repeatedSource && changes.length === 1,
          isolated: detail.includes(span),
          repeated: changes.length >= 2,
        }),
      )
    )
      return replace(candidate.text);
    if (!repeatedSource && fillsGap(source.words, candidate.words)) return replace(candidate.text);
    const peers = items.flatMap((other, i) =>
      i !== index && (rows[i]?.pageIndex ?? 0) === (row.pageIndex ?? 0) ? [other.name] : [],
    );
    if (confirmedWord(source, candidate, changes.length >= 2, peers))
      return replace(candidate.text);
    if (/\p{L}1\b/u.test(source.text)) {
      return chooseColumn();
    }
    return conflict();
  });
  // Check adjacent size suffixes after resolving spacing in the decimal field.
  // Leave the digits intact even if the final stroke resembles a unit.
  for (const [i, item] of selected.entries()) {
    if (item.needsReview || !thinSuffix.test(item.name)) continue;
    if (
      [i - 1, i + 1].some(
        (j) =>
          selected[j] &&
          rows[j]?.pageIndex === rows[i]?.pageIndex &&
          decimalStroke.test(selected[j].name),
      )
    )
      selected[i] = { ...item, needsReview: true };
  }
  return { items: selected, stats, alternatives };
}
