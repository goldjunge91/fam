import type { ReceiptOcrBoundingBox as Box } from './domain/types';
import type { ReceiptPixels } from './receipt-contrast';

// Estimate one printed cell from long names on this page. Proportional
// fonts and mixed print sizes do not give enough evidence to change a gap.
function columnPitch(names: readonly string[], anchors: readonly (Box | undefined)[]) {
  const widths = anchors
    .flatMap((box, i) => {
      const length = [...names[i]].length;
      return box && length >= 8 ? [box.width / length] : [];
    })
    .sort((a, b) => a - b);
  const pitch = widths[Math.floor(widths.length / 2)];
  if (
    widths.length >= 5 &&
    widths.filter((v) => Math.abs(v / pitch - 1) < 0.06).length >= widths.length * 0.75
  )
    return pitch;
}
export function joinedAbbreviation(
  name: string,
  box: Box,
  pitch: number | undefined,
  literal: string[],
) {
  if (!pitch || !/\p{L} \.\p{L}/u.test(name)) return;
  const printed = literal.find(
    (text) => literal.filter((other) => other === text).length > literal.length / 2,
  );
  if (literal.length < 2) return;
  if (!printed || printed === name || printed !== name.replace(/ \.(?=\p{L})/gu, '.')) return;
  if (Math.abs(box.width / pitch - [...printed].length) < 0.5) return printed;
}

// Compare the visible ink in an incomplete abbreviation with the same typeface
// elsewhere on the page. A blank cell never supplies a letter.
type Raster = { width: number; height: number; pixel: (x: number, y: number) => number };
const columns = 10,
  rows = 16;
function cell(image: Raster, count: number, index: number) {
  const values: number[] = [];
  const pitch = image.width / count;
  if (pitch < columns || image.height < rows) return;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const left = Math.round((index + x / columns) * pitch);
      const right = Math.round((index + (x + 1) / columns) * pitch);
      const top = Math.round((y * image.height) / rows);
      const bottom = Math.round(((y + 1) * image.height) / rows);
      let sum = 0;
      for (let j = top; j < bottom; j++)
        for (let i = left; i < right; i++) sum += image.pixel(i, j);
      values.push(sum / ((right - left) * (bottom - top)));
    }
  }
  const sorted = values.slice().sort((a, b) => a - b);
  const paper = sorted[Math.floor(sorted.length * 0.65)];
  const contrast = paper - sorted[3];
  if (contrast < 12) return;
  const ink = values.map((v) => Math.max(0, paper - v - Math.max(7, contrast * 0.25)));
  const norm = Math.hypot(...ink);
  if (norm > 0) return ink.map((value) => value / norm);
}
function similarity(a: number[], b: number[]) {
  let best = 0;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      let score = 0;
      for (let i = 0; i < a.length; i++) {
        const x = (i % columns) + dx;
        if (x >= 0 && x < columns) score += a[i] * (b[i + dy * columns + dx] ?? 0);
      }
      best = Math.max(score, best);
    }
  return best;
}
function matchesPrint(
  source: Raster,
  length: number,
  example: Raster,
  exampleLength: number,
  letters: number,
) {
  const scores = [];
  for (let i = 0; i < letters; i++) {
    const actual = cell(source, length, i),
      known = cell(example, exampleLength, i);
    if (!actual || !known) return false;
    scores.push(similarity(actual, known));
  }
  return (
    scores.reduce((sum, v) => sum + v, 0) / letters >= 0.55 &&
    scores.every((value) => value >= 0.3) &&
    scores[0] >= 0.65 &&
    scores[letters - 1] >= 0.5
  );
}

// Distinguish two narrow stems using the shape of the printed head.
// A numeral rises above its lead-in. A lower-case ell has a flat top.
function strokeHead(image: Raster, end: number, pitch: number) {
  const left = Math.round(end - pitch * 0.75),
    right = Math.min(image.width, Math.round(end + pitch * 0.15));
  if (left < Math.round(pitch * 0.22) || right <= left) return;
  const pixels: number[] = [];
  for (let y = 0; y < image.height; y++)
    for (let x = left; x < right; x++) pixels.push(image.pixel(x, y));
  pixels.sort((a, b) => a - b);
  const white = pixels[Math.floor(pixels.length * 0.7)];
  const range = white - pixels[Math.floor(pixels.length * 0.05)];
  if (range < 30) return;
  const dark = (x: number, y: number) => image.pixel(x, y) < white - range * 0.5;
  let longest = 0,
    stem = left;
  for (let x = left; x < right; x++) {
    let size = 0;
    for (let y = 0; y < image.height; y++) if (dark(x, y)) size++;
    if (size > longest) {
      longest = size;
      stem = x;
    }
  }
  if (longest < image.height * 0.5) return;
  const top = (x: number) => {
    for (let y = 0; y < image.height - 2; y++) {
      if (dark(x, y) && dark(x, y + 1) && dark(x, y + 2)) return y;
    }
    return image.height;
  };
  const peak = top(stem),
    arm = top(stem - Math.round(pitch * 0.22));
  if (peak > image.height * 0.3 || arm > image.height * 0.35) return;
  return { stem, longest, drop: (arm - peak) / pitch };
}
export function readsDigitAndLetter(image: Raster, pitch: number) {
  if (
    pitch < 16 ||
    image.width < 2 * pitch ||
    image.height < 1.3 * pitch ||
    image.height > 3 * pitch
  )
    return false;
  const a = strokeHead(image, image.width - pitch, pitch),
    b = strokeHead(image, image.width, pitch);
  return (
    !!a &&
    !!b &&
    Math.abs((b.stem - a.stem) / pitch - 1) < 0.15 &&
    Math.abs(a.longest / b.longest - 1) < 0.25 &&
    a.drop >= 0.1 &&
    a.drop < 0.4 &&
    Math.abs(b.drop) < 0.08
  );
}

export function printedRaster(data: ReceiptPixels): Raster | undefined {
  const { width, height, buffer, pixelFormat } = data;
  if (
    !['RGBA', 'BGRA', 'RGBX', 'BGRX'].includes(pixelFormat) ||
    buffer.byteLength !== width * height * 4
  )
    return;
  const bytes = new Uint8Array(buffer);
  return { width, height, pixel: (x, y) => bytes[(y * width + x) * 4 + 1] };
}

export function planPrintedRows(
  items: readonly { name: string; needsReview: boolean }[],
  anchors: readonly (Box | undefined)[],
) {
  const pitch = columnPitch(
    items.map((i) => i.name),
    anchors,
  );
  const rows = items.flatMap((item, i) => {
    const box = anchors[i];
    return box ? [{ name: item.name, box, review: item.needsReview }] : [];
  });
  const targets = rows.filter(
    ({ name, box, review }) =>
      review &&
      pitch &&
      ((/\s11$/u.test(name) && Math.abs(box.width / pitch - name.length) < 1) ||
        (/^\p{Lu}\p{Lu}\p{Ll}/u.test(name) && box.width / pitch > name.length + 1.5)),
  );
  return { pitch, rows, targets: targets.slice(0, 4) };
}

// Only consider a repeated printed abbreviation when its full length fits.
// Every cell, including punctuation, must match the ink in this very row.
export async function readPrintedRows(
  plan: ReturnType<typeof planPrintedRows>,
  read: (box: Box) => Promise<Raster | undefined>,
) {
  const result = new Map<Box, string>();
  const { pitch, rows, targets } = plan;
  if (!pitch) return result;
  for (const { box, name } of targets) {
    const image = await read(box);
    if (!image) continue;
    if (/\s11$/u.test(name)) {
      if (readsDigitAndLetter(image, image.width / name.length))
        result.set(box, name.slice(0, -1) + 'l');
      continue;
    }
    let support = 0;
    const patterns = rows.flatMap((row) => {
      const prefix = row.name.match(/^\p{Lu}{2,5}\./u)?.[0];
      if (
        !prefix?.startsWith(name[0]) ||
        row.box === box ||
        Math.abs(row.box.y - box.y) < Math.min(row.box.height, box.height) / 2
      )
        return [];
      const length = name.length - 1 + prefix.length;
      return Math.abs(box.width / pitch - length) < 0.5 ? [{ row, prefix, length }] : [];
    });
    if (patterns.length < 2 || new Set(patterns.map((p) => p.prefix)).size !== 1) continue;
    for (const { row, prefix, length } of patterns.slice(0, 6)) {
      const sample = await read(row.box);
      if (sample && matchesPrint(image, length, sample, row.name.length, prefix.length)) {
        if (++support === 2) break;
      }
    }
    if (support >= 2) result.set(box, patterns[0].prefix + name.slice(1));
  }
  return result;
}
