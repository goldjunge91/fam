import type { NormalizedLine } from './domain/parser/input';
import type { ReceiptOcrBoundingBox as Box, ReceiptDraft } from './domain/types';
import type { ReceiptOcrLine } from './native';
import type { ReceiptReadings } from './receipt-name-comparison';
import { joinedAbbreviation } from './receipt-print';

const center = (b: Box) => b.y + b.height / 2;

// Use the actual word bounds. A tilted receipt can place the price closer to another row.
export function locateReceiptNames(
  draft: ReceiptDraft,
  layout: readonly NormalizedLine[],
  page: ReceiptReadings,
) {
  return draft.items.map((item) => {
    const box = layout[item.sourceLineIndex]?.boundingBox;
    if (!box) return undefined;
    const length = item.name.split(/\s+/u).length;
    const found = page.whole.flatMap((line) => {
      if (Math.abs(center(line.boundingBox) - center(box)) > box.height) return [];
      const words = line.elements ?? [];
      return words.flatMap((word, i) => {
        const part = words.slice(i, i + length);
        if (part.map((w) => w.text).join(' ') !== item.name) return [];
        const boxes = part.map((w) => w.boundingBox);
        const x = word.boundingBox.x,
          y = Math.min(...boxes.map((b) => b.y));
        return [
          {
            x,
            y,
            width: Math.max(...boxes.map((b) => b.x + b.width)) - x,
            height: Math.max(...boxes.map((b) => b.y + b.height)) - y,
          },
        ];
      });
    });
    return found.length === 1 ? found[0] : undefined;
  });
}

type Scan = readonly ReceiptOcrLine[];
export type ColumnReadings = {
  literal: Scan[];
  corrected: Scan[];
  ml: Scan[];
  pitch?: number;
  print?: Map<Box, string>;
  sizes?: Map<Box, string[]>;
  flat: Scan[];
  enhanced: Scan[];
};

function nameInRow(lines: Scan, anchor: Box, others: readonly (Box | undefined)[]) {
  const near = lines.filter(({ boundingBox: b }) => {
    const distance = Math.abs(center(anchor) - center(b));
    return (
      distance <= anchor.height * 0.55 &&
      b.x < anchor.x + anchor.width * 0.5 &&
      b.x + b.width > anchor.x + anchor.width * 0.5 &&
      !others.some(
        (other) =>
          other &&
          other !== anchor &&
          Math.abs(center(other) - center(b)) <= distance + b.height * 0.1,
      )
    );
  });
  return near.length === 1 ? near[0].text.trim() : undefined;
}
// A price misread as a prefixed letter can be glued to the last word.
// Require both the attached amount in the source and a separate name on the same row.
function priceFreeName(name: string, row: string) {
  const prefix = name.endsWith(' E') ? name.slice(0, -2) : undefined;
  const rest = row.replace(/\s+/gu, ' ').split(name);
  if (prefix && rest.length === 2 && /^\d+[,.]\d{1,2}\b/u.test(rest[1])) return prefix;
}

function readSize(name: string, row: string, observations: string[]) {
  const written = row.replace(/\s*([.,])\s*/gu, '$1');
  const candidates = observations.filter((text) => {
    if (!/\d+[,.]\d+l$/u.test(text)) return false;
    const numeric = text.slice(0, -1) + '1';
    if (name === numeric) return written.includes(numeric);
    return (
      numeric.startsWith(name + ' ') &&
      /^\d+[.,]\d{2}$/u.test(numeric.slice(name.length + 1)) &&
      written.includes(numeric + ' ') &&
      /\d+[,.]\d{2}/u.test(written.split(numeric + ' ')[1])
    );
  });
  if (
    candidates.length &&
    candidates.every((value) => value === candidates[0]) &&
    observations.some((value) => value === candidates[0].slice(0, -1) + '1')
  )
    return candidates[0];
}

// Keep the original punctuation. Only replace a complete, independently
// observed final token when the prefix and every digit are accounted for.
function readFinalToken(name: string, isolated: string[]) {
  const split = name.lastIndexOf(' ');
  if (split < 1 || !/^\d+1$/u.test(name.slice(split + 1))) return;
  const prefix = name.slice(0, split);
  const readings = isolated.flatMap((text) => {
    const at = text.lastIndexOf(' ');
    if (at < 1 || text.slice(0, at).replace(/\. +/gu, '.') !== prefix) return [];
    const token = text.slice(at + 1);
    if (!/^\d+l$/u.test(token) || token.slice(0, -1) !== name.slice(split + 1, -1)) return [];
    return [token];
  });
  if (readings.length && readings.every((value) => value === readings[0]))
    return name.slice(0, split + 1) + readings[0];
}

function narrowLetter(name: string, flat: string[]) {
  const match = winner(flat, 2);
  if (!match || match.length !== name.length || name === match) return;
  const changes = [...name].filter((c, i) => c !== match[i]);
  if (
    changes.length === 1 &&
    name.replaceAll('l', 'i') === match.replaceAll('l', 'i') &&
    changes[0] === 'l' &&
    /\p{L}i\p{L}/u.test(match)
  )
    return match;
}

// The same text elsewhere is corroboration only. The damaged row must provide
// its own complete reading, with evidence of a single missing character.
function fadedCharacter(name: string, raw: string, enhanced: string[], otherNames: string[]) {
  if (raw.replaceAll(' ', '') !== name) return;
  const possible = enhanced.filter(
    (value) =>
      otherNames.includes(value) &&
      value.length === raw.length &&
      [...raw].every((c, i) => c === value[i] || (c === ' ' && /\p{L}/u.test(value[i]))),
  );
  if (possible.length === 1 && possible[0].replaceAll(' ', '').length === name.length + 1)
    return possible[0];
}

// Strip a fragment of a code or a price only when it is outside the known text.
function candidate(text: string, name: string) {
  const clean = /^\p{L}/u.test(name) ? text.replace(/^\d{1,3} +(?=\p{L})/u, '') : text;
  return /\d[,.]\d{2}$/u.test(name)
    ? clean
    : clean.replace(/\s+\d{1,4}[,.]\d{2}(?:\s*€\s*[x×])?$/iu, '');
}

function winner(names: string[], minimum: number) {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, 1 + (counts.get(name) ?? 0));
  const [best, second] = [...counts].sort((a, b) => b[1] - a[1]);
  return best && best[1] >= minimum && best[1] > (second?.[1] ?? 0) ? best[0] : undefined;
}

function confirmedName(
  name: string,
  literal: string[],
  corrected: string[],
  ml: string[],
  prior: string[],
) {
  const reads = [...literal, ...corrected, ...ml].map((text) => candidate(text, name));
  const base = name.replaceAll(' ', '');
  const compact = reads.map((text) => text.replaceAll(' ', ''));
  const best = winner(compact, Math.max(3, Math.floor(reads.length / 2) + 1));
  if (!best) return;
  const supported = reads.filter((_, i) => compact[i] === best);
  const proposed = winner(supported, 2);
  if (!proposed || proposed === name || !literal.some((text) => candidate(text, name) === proposed))
    return;
  if (base === best) {
    if (name.replace(/(\p{Ll}) +(?=\p{Ll})/gu, '$1') === proposed && prior.includes(proposed))
      return proposed;
    return;
  }
  if (best.length !== base.length || base.length < 5) return;
  let changes = 0;
  for (let i = 0; i < base.length; i++) {
    if (base[i] === best[i]) continue;
    if (/[\dÄÖÜäöüß]/u.test(best[i]) || /[ÄÖÜäöüß]/u.test(base[i])) return;
    changes++;
  }
  if (changes > 2 || !/^\p{L}[\p{L}\d.,&'()/ -]*$/u.test(proposed)) return;
  if (
    ![...prior, ...ml].some((text) => candidate(text, name) === proposed) &&
    (!/^[\p{Lu}\d ,.-]+$/u.test(name) ||
      !/^[\p{Lu}\d ,.-]+$/u.test(proposed) ||
      supported.length < 4)
  )
    return;
  return proposed;
}

export function applyNameReadings(
  draft: ReceiptDraft,
  raw: ReceiptDraft,
  layout: readonly NormalizedLine[],
  anchors: readonly (Box | undefined)[],
  page: ReceiptReadings,
  scans: ColumnReadings,
) {
  const names = draft.items.map((item) => item.name);
  const items = draft.items.map((item, index) => {
    if (!item.needsReview) return item;
    const source = raw.items[index];
    const row = layout[item.sourceLineIndex];
    const text = row.text;
    const pricePrefix = priceFreeName(item.name, text);
    const anchor = anchors[index] ?? (pricePrefix ? row.boundingBox : undefined);
    if (!anchor) return item;
    const collect = (passes: Scan[]) =>
      passes.flatMap((lines) => {
        const reading = nameInRow(lines, anchor, anchors);
        return reading ? [reading] : [];
      });
    const flat = collect(scans.flat);
    const enhanced = collect(scans.enhanced);
    const ml = collect(scans.ml);
    const prior = collect([
      page.sections,
      page.retry ?? [],
      page.detail ?? [],
      ...Object.values(page.column ?? {}),
    ]);
    if (pricePrefix) {
      const support = [
        page.whole,
        ...Object.values(page.column ?? {}),
        page.sections,
        page.retry ?? [],
        ...scans.literal,
        ...scans.ml,
      ].filter(
        (pass) =>
          pass.filter(({ text, boundingBox: b }) => {
            const cleaned = text
              .trim()
              .replace(/^\d+\s+/u, '')
              .replace(/\s+[€].*$/u, '');
            return (
              candidate(cleaned, item.name) === pricePrefix &&
              Math.abs(center(b) - center(anchor)) <= anchor.height * 0.65 &&
              !anchors.some(
                (other) =>
                  other &&
                  other !== anchor &&
                  Math.abs(center(b) - center(other)) <= Math.abs(center(b) - center(anchor)),
              )
            );
          }).length === 1,
      );
      if (support.length >= 2) return { ...item, name: pricePrefix };
      return item;
    }
    const isolated = scans.sizes?.get(anchor) ?? [];
    const literal = collect(scans.literal);
    const result =
      joinedAbbreviation(item.name, anchor, scans.pitch, literal) ??
      readFinalToken(item.name, isolated) ??
      readSize(item.name, text, [...ml, ...enhanced, ...prior, ...isolated]) ??
      scans.print?.get(anchor) ??
      fadedCharacter(item.name, source.name, enhanced, names) ??
      narrowLetter(item.name, flat) ??
      confirmedName(item.name, literal, collect(scans.corrected), ml, prior);
    return result ? { ...item, name: result } : item;
  });
  return { ...draft, items };
}
