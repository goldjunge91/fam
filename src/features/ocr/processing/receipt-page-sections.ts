import type * as ExpoFileSystem from 'expo-file-system';
import { Platform } from 'react-native';
import { detectPriceColumn, sharesHorizontalColumn } from './domain/layout';
import type { ReceiptOcrLine, ReceiptOcrOptions, ReceiptOcrResult, ReceiptOcrWord } from './native';
import { ReceiptOcrError, recognizeReceiptOcr, validateReceiptOcrUri } from './native';
import {
  enhanceReceiptSection,
  enhanceReceiptSectionPercentile,
  type ReceiptSectionEnhancer,
} from './receipt-contrast';
import type { ColumnPass, ReceiptReadings } from './receipt-name-comparison';
import type { ColumnReadings } from './receipt-name-consensus';
import { type planPrintedRows, printedRaster, readPrintedRows } from './receipt-print';

type NitroImageModule = Pick<typeof import('react-native-nitro-image'), 'Images' | 'loadImage'>;

type ReceiptSection = {
  start: number;
  end: number;
  coreStart: number;
  coreEnd: number;
};

const GERMAN_RECEIPT_OCR_OPTIONS = { languages: ['de-DE'] } as const;
const COMPLETE_AMOUNT = /\d{1,4}[,.]\d{2}(?!\d)/u;
const MULTIPLIED_UNIT_PRICE = /\d{1,4}[,.]\d{2}\s*€\s*[x×]\b/iu;
const PRICE_FRAGMENT = /^[\d.,€\s*+\-x×ABWEUR]+$/iu;
const AGREED_CONFIDENCE = 0.9;
const REVIEW_CONFIDENCE = 0.79;
// ML Kit recommends 16–24 pixels per character. The bridge exposes word boxes.
const MIN_CHARACTER_PX = 16;
const TARGET_CHARACTER_PX = 20;
const MAX_SECTION_UPSCALE = 2;
const MAX_SECTION_LONG_EDGE = 4_096;

export type ReceiptSectionsQaDependencies = {
  variantName: string;
  enhanceSection: ReceiptSectionEnhancer;
  onReadings?: (whole: readonly ReceiptOcrLine[], sections: readonly ReceiptOcrLine[]) => void;
  onSectionResult?: (index: number, result: 'enhanced' | 'unmodified') => void;
};

// 059. Parses a complete printed decimal amount into integer euro cents.
function completeAmountCents(text: string): number | null {
  const amount = text.match(COMPLETE_AMOUNT)?.[0];
  if (!amount) return null;

  const cents = Math.round(Number(amount.replace(',', '.')) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

// 060. Reads the final complete amount from an OCR line, including optional tax marks.
function lineTotalCents(text: string): number | null {
  const trailingAmount = text.match(
    /(\d{1,4}[,.]\d{2})(?:\s*(?:€|EUR))?(?:\s*\*?(?:A|B|AW|BW))?\s*$/iu,
  )?.[1];
  return trailingAmount ? completeAmountCents(trailingAmount) : null;
}

// 061. Caps line confidence so a corrected whole-image amount remains reviewable.
function markForReview(line: ReceiptOcrLine): ReceiptOcrLine {
  return {
    ...line,
    confidence: Math.min(line.confidence ?? REVIEW_CONFIDENCE, REVIEW_CONFIDENCE),
  };
}

// 055. Defines three overlapping vertical OCR sections and their non-overlap cores.
export function receiptSections(imageHeight: number): readonly ReceiptSection[] {
  const overlap = Math.max(12, Math.round(imageHeight * 0.025));
  return Array.from({ length: 3 }, (_, index) => {
    const coreStart = Math.round((index * imageHeight) / 3);
    const coreEnd = Math.round(((index + 1) * imageHeight) / 3);
    return {
      start: Math.max(0, coreStart - overlap),
      end: Math.min(imageHeight, coreEnd + overlap),
      coreStart,
      coreEnd,
    };
  });
}

// Estimate character pitch and height from letters, excluding prices and isolated marks.
function characterSize(
  words: readonly ReceiptOcrWord[],
  width: number,
  height: number,
  isolated = false,
) {
  const samples = words
    .flatMap((word) => {
      if (!isolated && !/^\p{L}+$/u.test(word.text)) return [];
      if ((word.text.match(/\p{L}/gu)?.length ?? 0) < 3 || /\d[.,]\d/u.test(word.text)) return [];
      const size = Math.min(
        (word.boundingBox.width * width) / [...word.text].length,
        word.boundingBox.height * height,
      );
      return size > 0 && Number.isFinite(size) ? [size] : [];
    })
    .sort((a, b) => a - b);
  return samples[Math.floor(samples.length / 2)] ?? 0;
}

function scaledSize(size: number, width: number, height: number) {
  return Math.min(
    MAX_SECTION_UPSCALE,
    MAX_SECTION_LONG_EDGE / Math.max(width, height),
    size ? TARGET_CHARACTER_PX / size : 1,
  );
}

export function sectionUpscale(
  whole: ReceiptOcrResult | null,
  sectionWidth: number,
  sectionHeight: number,
  section?: ReceiptSection,
): number {
  if (!whole) return 1;
  const { width, height } = whole.imageSize;
  const words = whole.lines.flatMap((line) => line.elements ?? []);
  const local = section
    ? words.filter(({ boundingBox: box }) => {
        const center = (box.y + box.height / 2) * height;
        return center >= section.coreStart && center < section.coreEnd;
      })
    : words;
  const size = characterSize(local, width, height) || characterSize(words, width, height);
  if (!size || size >= MIN_CHARACTER_PX) return 1;
  return Math.max(1, scaledSize(size, sectionWidth, sectionHeight));
}

// 058. Projects section boxes onto the full image and keeps lines owned by that section core.
export function projectSectionLines(
  lines: readonly ReceiptOcrLine[],
  section: ReceiptSection,
  imageHeight: number,
  horizontal?: { x: number; width: number },
): ReceiptOcrLine[] {
  const sectionHeight = section.end - section.start;
  const project = (box: ReceiptOcrLine['boundingBox']) => ({
    ...box,
    x: horizontal ? horizontal.x + horizontal.width * box.x : box.x,
    width: horizontal ? horizontal.width * box.width : box.width,
    y: (section.start + box.y * sectionHeight) / imageHeight,
    height: (box.height * sectionHeight) / imageHeight,
  });
  return lines.flatMap((line) => {
    const center =
      section.start + (line.boundingBox.y + line.boundingBox.height / 2) * sectionHeight;
    if (center < section.coreStart || center >= section.coreEnd) return [];
    return [
      {
        ...line,
        boundingBox: project(line.boundingBox),
        ...(line.elements && {
          elements: line.elements.map((word) => ({
            ...word,
            boundingBox: project(word.boundingBox),
          })),
        }),
      },
    ];
  });
}

// 062. Checks whether two OCR boxes overlap enough on both axes to refer to one printed line.
function overlapping(left: ReceiptOcrLine, right: ReceiptOcrLine): boolean {
  const leftBox = left.boundingBox;
  const rightBox = right.boundingBox;
  const horizontal =
    Math.min(leftBox.x + leftBox.width, rightBox.x + rightBox.width) -
    Math.max(leftBox.x, rightBox.x);
  const vertical =
    Math.min(leftBox.y + leftBox.height, rightBox.y + rightBox.height) -
    Math.max(leftBox.y, rightBox.y);
  return (
    horizontal > Math.min(leftBox.width, rightBox.width) * 0.3 &&
    vertical > Math.min(leftBox.height, rightBox.height) * 0.3
  );
}

// 064. Confirms provider lines with unknown confidence when both OCR passes agree in text and place.
export function confirmByAgreement(
  whole: readonly ReceiptOcrLine[],
  sections: readonly ReceiptOcrLine[],
): ReceiptOcrLine[] {
  return whole.map((line) => {
    if (line.confidence !== null) return line;
    const comparable = line.text.trim();
    const agreed = sections.some(
      (candidate) => overlapping(line, candidate) && candidate.text.trim() === comparable,
    );
    return agreed ? { ...line, confidence: AGREED_CONFIDENCE } : line;
  });
}

// 063. Merges supplementary price fragments while preserving whole-image text and conflicts.
export function mergeReceiptOcrLines(
  whole: readonly ReceiptOcrLine[],
  sections: readonly ReceiptOcrLine[],
): ReceiptOcrLine[] {
  let merged = [...whole];
  const columnOf = (lines: readonly ReceiptOcrLine[]) =>
    detectPriceColumn(lines.map((line) => ({ line, boundingBox: line.boundingBox })));
  const column = columnOf(whole) ?? columnOf(sections);
  for (const candidate of sections) {
    const amount = candidate.text.match(COMPLETE_AMOUNT)?.[0];
    if (!amount) continue;
    const matches = merged.filter((line) => overlapping(line, candidate));
    if (matches.some((line) => line.text.includes(amount))) continue;
    const inColumn = column && sharesHorizontalColumn(column, candidate.boundingBox);
    const replacesFragment = matches.some(
      (line) => PRICE_FRAGMENT.test(line.text) && /\d/u.test(line.text),
    );
    if (!MULTIPLIED_UNIT_PRICE.test(candidate.text)) {
      if (lineTotalCents(candidate.text) === null || !PRICE_FRAGMENT.test(candidate.text)) continue;
      if (!inColumn && !replacesFragment && (column || !matches.length)) continue;
    }
    const candidateAmountCents = completeAmountCents(candidate.text);
    const conflictingWholePrice =
      candidateAmountCents === null
        ? undefined
        : matches.find((line) => {
            const wholeAmountCents = lineTotalCents(line.text);
            return wholeAmountCents !== null && wholeAmountCents !== candidateAmountCents;
          });
    if (conflictingWholePrice) {
      merged = merged.map((line) => (line === conflictingWholePrice ? markForReview(line) : line));
      continue;
    }
    merged = merged.filter(
      (line) =>
        !overlapping(line, candidate) ||
        !(/[\d€]/u.test(line.text) && PRICE_FRAGMENT.test(line.text)),
    );
    // A price seen only in the supplementary pass is useful, but still needs review.
    merged.push({
      ...candidate,
      confidence: Math.min(candidate.confidence ?? REVIEW_CONFIDENCE, REVIEW_CONFIDENCE),
    });
  }
  return merged.sort(
    (left, right) =>
      left.boundingBox.y - right.boundingBox.y || left.boundingBox.x - right.boundingBox.x,
  );
}

// EXIF cannot correct a photo taken sideways without an orientation flag.
async function uprightReceipt(
  image: Awaited<ReturnType<NitroImageModule['loadImage']>>,
  whole: ReceiptOcrResult | null,
  options: ReceiptOcrOptions,
  fileSystem: typeof ExpoFileSystem,
) {
  const hasPrices = (result: ReceiptOcrResult | null) =>
    (result?.lines.filter((line) => lineTotalCents(line.text) !== null).length ?? 0) >= 2;
  if (image.width > image.height && !hasPrices(whole)) {
    for (const degrees of [-90, 90] as const) {
      let temporary: ExpoFileSystem.File | undefined;
      try {
        const rotated = await image.rotateAsync(degrees, false);
        const path = await rotated.saveToTemporaryFileAsync('png');
        const uri = path.startsWith('file://') ? path : `file://${path}`;
        temporary = new fileSystem.File(uri);
        const result = await recognizeReceiptOcr(uri, options);
        if (hasPrices(result)) return { image: rotated, whole: result, rotation: degrees };
      } catch {
        // An optional pass must not discard the original reading.
      } finally {
        if (temporary?.info().exists) temporary.delete();
      }
    }
  }
  return { image, whole, rotation: undefined };
}

// 049. Runs full-image OCR plus three local sections, then merges their observed lines.
export async function recognizeReceiptPageSections(
  uri: string,
  options: ReceiptOcrOptions = {},
  qa?: ReceiptSectionsQaDependencies,
): Promise<ReceiptOcrResult & { readings?: ReceiptReadings }> {
  const localUri = validateReceiptOcrUri(uri);
  const ocrOptions = {
    ...options,
    languages: options.languages ?? GERMAN_RECEIPT_OCR_OPTIONS.languages,
  };
  const isMlKitQa = options.provider === 'google-mlkit' && qa !== undefined;
  let whole: ReceiptOcrResult | null = null;
  try {
    whole = await recognizeReceiptOcr(localUri, ocrOptions);
  } catch (error) {
    if (!(error instanceof ReceiptOcrError && error.code === 'NO_TEXT')) throw error;
  }
  let loadImage: NitroImageModule['loadImage'];
  let Images: NitroImageModule['Images'];
  let fileSystem: typeof ExpoFileSystem;
  let image: Awaited<ReturnType<typeof loadImage>>;
  try {
    ({ Images, loadImage } = require('react-native-nitro-image') as NitroImageModule);
    fileSystem = require('expo-file-system') as typeof ExpoFileSystem;
    image = await loadImage({ filePath: localUri.slice('file://'.length) });
  } catch {
    if (options.provider === 'google-mlkit' && qa) {
      throw new Error(`QA variant ${qa.variantName} could not load native image support`);
    }
    if (whole) return whole;
    return recognizeReceiptOcr(localUri, ocrOptions);
  }
  if (image.height < 3) {
    if (options.provider === 'google-mlkit' && qa) {
      throw new Error(`QA variant ${qa.variantName} received an image too short to section`);
    }
    if (whole) return whole;
    return recognizeReceiptOcr(localUri, ocrOptions);
  }

  const upright = await uprightReceipt(image, whole, ocrOptions, fileSystem);
  image = upright.image;
  whole = upright.whole;
  const lines: ReceiptOcrLine[] = [];
  for (const [sectionIndex, section] of receiptSections(image.height).entries()) {
    let cropUri: string;
    try {
      const crop = await image.cropAsync(0, section.start, image.width, section.end);
      const scale = sectionUpscale(whole, crop.width, crop.height, section);
      const sized =
        scale === 1
          ? crop
          : await crop.resizeAsync(Math.round(crop.width * scale), Math.round(crop.height * scale));
      let ocrImage = sized;
      if (Platform.OS === 'ios') {
        try {
          const enhance =
            options.provider === 'google-mlkit'
              ? (qa?.enhanceSection ?? enhanceReceiptSectionPercentile)
              : enhanceReceiptSectionPercentile;
          const enhanced = await enhance(await sized.toRawPixelDataAsync());
          if (enhanced) {
            ocrImage = await Images.loadFromRawPixelDataAsync(enhanced);
            if (isMlKitQa && qa) qa.onSectionResult?.(sectionIndex, 'enhanced');
          } else if (isMlKitQa && qa) {
            qa.onSectionResult?.(sectionIndex, 'unmodified');
          }
        } catch (error) {
          if (options.provider === 'google-mlkit' && qa) throw error;
          ocrImage = sized;
        }
      }
      const path = await ocrImage.saveToTemporaryFileAsync('png');
      cropUri = path.startsWith('file://') ? path : `file://${path}`;
    } catch (error) {
      if (options.provider === 'google-mlkit' && qa) throw error;
      if (whole) return whole;
      return recognizeReceiptOcr(localUri, ocrOptions);
    }

    try {
      const result = await recognizeReceiptOcr(cropUri, ocrOptions);
      lines.push(...projectSectionLines(result.lines, section, image.height));
    } catch (error) {
      if (!(error instanceof ReceiptOcrError && error.code === 'NO_TEXT')) throw error;
    } finally {
      const file = new fileSystem.File(cropUri);
      if (file.info().exists) file.delete();
    }
  }

  if (isMlKitQa) qa.onReadings?.(whole?.lines ?? [], lines);
  if (whole) {
    // After rotation a skewed line can span the price of its neighbour.
    const scaled: ReceiptOcrResult['lines'][] = [];
    if (upright.rotation && options.provider === 'google-mlkit') {
      for (const scale of [0.65, 0.8]) {
        let temporary: ExpoFileSystem.File | undefined;
        try {
          const smaller = await image.resizeAsync(
            Math.round(image.width * scale),
            Math.round(image.height * scale),
          );
          const path = await smaller.saveToTemporaryFileAsync('png');
          const uri = path.startsWith('file://') ? path : `file://${path}`;
          temporary = new fileSystem.File(uri);
          scaled.push((await recognizeReceiptOcr(uri, ocrOptions)).lines);
        } catch {
          // A failed supplementary reading leaves the original available.
        } finally {
          if (temporary?.info().exists) temporary.delete();
        }
      }
    }
    return {
      ...whole,
      lines: mergeReceiptOcrLines(confirmByAgreement(whole.lines, lines), lines),
      ...(options.provider === 'google-mlkit' && {
        readings: { whole: whole.lines, sections: lines, rotation: upright.rotation, scaled },
      }),
    };
  }
  if (lines.length > 0) {
    return { imageSize: { width: image.width, height: image.height }, lines };
  }
  return recognizeReceiptOcr(localUri, ocrOptions);
}

// The second scale is reserved for ambiguous names on rows already read at character pitch.
// Its output never enters price or quantity parsing.
export async function rereadReceiptNames(
  uri: string,
  boxes: readonly ReceiptOcrLine['boundingBox'][],
  words: readonly ReceiptOcrWord[] = [],
  measureHeight = false,
  column?: ColumnPass,
  rotation?: ReceiptReadings['rotation'],
): Promise<readonly ReceiptOcrLine[]> {
  if (!boxes.length) return [];
  let temporary: ExpoFileSystem.File | undefined;
  try {
    const localUri = validateReceiptOcrUri(uri);
    const { loadImage } = require('react-native-nitro-image') as NitroImageModule;
    const { File } = require('expo-file-system') as typeof ExpoFileSystem;
    const original = await loadImage({ filePath: localUri.slice('file://'.length) });
    const image = rotation ? await original.rotateAsync(rotation, false) : original;
    const heights = boxes.map((box) => box.height * image.height).sort((a, b) => a - b);
    const height = heights[Math.floor(heights.length / 2)];
    if (!height) return [];
    const size = characterSize(words, image.width, image.height, measureHeight);
    const wide = column === 'wide' || column === 'wideContrast';
    const contrast = column === 'contrast' || column === 'wideContrast';
    if (column && (!size || !words.length || (contrast && Platform.OS !== 'ios'))) return [];
    const isolated = !!column || (measureHeight && boxes.length === 1 && words.length > 0);
    const columns = words.map((w) => w.boundingBox);
    const margin = size || height / 2;
    const left = isolated
      ? Math.max(0, Math.round(Math.min(...columns.map((b) => b.x)) * image.width - margin))
      : 0;
    const right = isolated
      ? Math.min(
          image.width,
          // Leave room for a missed size and its separator. Parsing still owns the price.
          Math.round(
            Math.max(...columns.map((b) => b.x + b.width)) * image.width + margin * (wide ? 7 : 1),
          ),
        )
      : image.width;
    const rows = isolated ? columns : boxes;
    const padding = isolated && !column ? height / 5 : height;
    const start = Math.max(
      0,
      Math.floor(Math.min(...rows.map((b) => b.y)) * image.height - padding),
    );
    const end = Math.min(
      image.height,
      Math.ceil(Math.max(...rows.map((b) => b.y + b.height)) * image.height + padding),
    );
    if (right <= left || end <= start) return [];
    const crop = await image.cropAsync(left, start, right, end);
    const heightsPx = words
      .filter((w) => /\p{L}/u.test(w.text))
      .map((w) => w.boundingBox.height * image.height)
      .sort((a, b) => a - b);
    const wordHeight = heightsPx[Math.floor(heightsPx.length / 2)];
    const primary = scaledSize(size, crop.width, crop.height);
    if (measureHeight && (!wordHeight || !size)) return [];
    const scale = column
      ? Math.min(
          MAX_SECTION_UPSCALE,
          MAX_SECTION_LONG_EDGE / Math.max(crop.width, crop.height),
          (wide ? TARGET_CHARACTER_PX : column === 'small' ? MIN_CHARACTER_PX : 24) / size,
        )
      : measureHeight
        ? Math.min(
            MAX_SECTION_UPSCALE,
            MAX_SECTION_LONG_EDGE / Math.max(crop.width, crop.height),
            Math.max(MIN_CHARACTER_PX / size, 24 / wordHeight),
          )
        : primary;
    if (measureHeight && Math.abs(1 - scale / primary) < 0.1) return [];
    // Separate narrow vertical strokes while keeping the original line height scale.
    const scaleX = wide ? Math.min(scale * 1.35, MAX_SECTION_LONG_EDGE / crop.width) : scale;
    const resized =
      scale === 1 && scaleX === 1
        ? crop
        : await crop.resizeAsync(
            Math.max(1, Math.round(crop.width * scaleX)),
            Math.max(1, Math.round(crop.height * scale)),
          );
    let input = resized;
    if ((measureHeight || contrast) && Platform.OS === 'ios') {
      const { Images } = require('react-native-nitro-image') as NitroImageModule;
      const enhanced = await enhanceReceiptSectionPercentile(await resized.toRawPixelDataAsync());
      if (enhanced) input = await Images.loadFromRawPixelDataAsync(enhanced);
      else if (contrast) return [];
    }
    const path = await input.saveToTemporaryFileAsync('png');
    const fileUri = path.startsWith('file://') ? path : `file://${path}`;
    temporary = new File(fileUri);
    const { lines } = await recognizeReceiptOcr(fileUri, {
      ...GERMAN_RECEIPT_OCR_OPTIONS,
      provider: 'google-mlkit',
    });
    return projectSectionLines(
      lines,
      { start, end, coreStart: start, coreEnd: end },
      image.height,
      { x: left / image.width, width: (right - left) / image.width },
    );
  } catch {
    return [];
  } finally {
    if (temporary) {
      try {
        temporary.delete();
      } catch {
        // A purged cache entry is harmless. Retry a transient deletion failure once.
        try {
          if (temporary.exists) temporary.delete();
        } catch {
          /* Preserve the draft. */
        }
      }
    }
  }
}

// Recheck only the item column. The parser never sees these alternative spellings.
export async function scanNameColumn(
  uri: string,
  boxes: readonly ReceiptOcrLine['boundingBox'][],
  options: {
    print?: ReturnType<typeof planPrintedRows>;
    thin: boolean;
    faded: boolean;
    decimal: boolean;
    sizes?: { box: ReceiptOcrLine['boundingBox']; extend: boolean }[];
  },
) {
  const result: ColumnReadings = { ml: [], flat: [], enhanced: [], corrected: [], literal: [] };
  if (Platform.OS !== 'ios' || !boxes.length) return result;
  try {
    const path = validateReceiptOcrUri(uri);
    const { loadImage } = require('react-native-nitro-image') as NitroImageModule;
    const { File } = require('expo-file-system') as typeof ExpoFileSystem;
    const image = await loadImage({ filePath: path.slice('file://'.length) });
    const heights = boxes.map((b) => b.height).sort((a, b) => a - b);
    const pad = heights[Math.floor(boxes.length / 2)] * image.height;
    const left = Math.max(
      0,
      Math.floor(Math.min(...boxes.map((b) => b.x)) * image.width - pad * 0.55),
    );
    const start = Math.max(
      0,
      Math.floor(Math.min(...boxes.map((b) => b.y)) * image.height - pad * 0.5),
    );
    const right = Math.min(
      image.width,
      Math.ceil(Math.max(...boxes.map((b) => b.x + b.width)) * image.width + pad * 0.65),
    );
    const end = Math.min(
      image.height,
      Math.ceil(Math.max(...boxes.map((b) => b.y + b.height)) * image.height + pad * 0.5),
    );
    if (right <= left || end <= start) return result;
    const crop = await image.cropAsync(left, start, right, end);
    for (const [sx, sy, engines, contrast, enabled] of [
      [1, 1, ['literal', 'corrected']],
      [0.7, 0.7, ['literal', 'corrected']],
      [1.33, 1, ['literal', 'corrected']],
      [1.6, 1.25, ['ml']],
      [0.65, 0.42, ['flat'], false, options.thin],
      [1.5, 0.75, ['flat'], false, options.thin],
      [0.9, 0.65, ['flat', 'enhanced'], 'levels', options.thin || options.decimal],
      [1.5, 1, ['flat', 'enhanced'], 'levels', options.thin || options.decimal],
      [0.95, 0.75, ['enhanced'], 'threshold', options.faded],
    ] as const) {
      if (enabled === false) continue;
      let temp: ExpoFileSystem.File | undefined;
      try {
        const width = Math.round(crop.width * sx),
          height = Math.round(crop.height * sy);
        if (Math.max(width, height) > MAX_SECTION_LONG_EDGE) continue;
        let resized = sx === 1 && sy === 1 ? crop : await crop.resizeAsync(width, height);
        if (contrast) {
          const { Images } = require('react-native-nitro-image') as NitroImageModule;
          const pixels = await resized.toRawPixelDataAsync();
          const adjusted =
            contrast === 'levels'
              ? enhanceReceiptSectionPercentile(pixels)
              : enhanceReceiptSection(pixels);
          if (!adjusted) continue;
          resized = await Images.loadFromRawPixelDataAsync(adjusted);
        }
        const saved = await resized.saveToTemporaryFileAsync('png');
        const local = saved.startsWith('file://') ? saved : 'file://' + saved;
        temp = new File(local);
        for (const engine of engines) {
          const { lines } = await recognizeReceiptOcr(local, {
            ...GERMAN_RECEIPT_OCR_OPTIONS,
            provider: engine === 'ml' || engine === 'flat' ? 'google-mlkit' : 'apple-vision',
            usesLanguageCorrection: engine !== 'literal',
          });
          result[engine].push(
            projectSectionLines(
              lines,
              { start, end, coreStart: start, coreEnd: end },
              image.height,
              { x: left / image.width, width: crop.width / image.width },
            ),
          );
        }
      } catch {
        // A missing second provider must not discard the primary reading.
      } finally {
        temp?.delete();
      }
    }
    if (options.print) {
      result.pitch = options.print.pitch;
      result.print = await readPrintedRows(options.print, async (b) => {
        const left = Math.max(0, Math.floor(b.x * image.width)),
          top = Math.max(0, Math.floor(b.y * image.height));
        const right = Math.min(image.width, Math.ceil((b.x + b.width) * image.width)),
          bottom = Math.min(image.height, Math.ceil((b.y + b.height) * image.height));
        if (right <= left || bottom <= top || (right - left) * (bottom - top) > 500000) return;
        const band = await image.cropAsync(left, top, right, bottom);
        return printedRaster(await band.toRawPixelDataAsync());
      });
    }
    result.sizes = new Map();
    for (const { box, extend } of options.sizes ?? []) {
      result.sizes.set(box, await readSizeLine(image, box, extend));
    }
  } catch {
    // Preserve any successful readings when access to the cache fails.
  }
  return result;
}

// Reread a single ambiguous size at word scale. A compact name column may
// include the next price, so the caller still checks both spans.
async function readSizeLine(
  image: Awaited<ReturnType<NitroImageModule['loadImage']>>,
  box: ReceiptOcrLine['boundingBox'],
  extend: boolean,
) {
  const { File } = require('expo-file-system') as typeof ExpoFileSystem;
  const pad = box.height * image.height;
  const left = Math.max(0, Math.floor(box.x * image.width - pad * 0.3));
  const top = Math.max(0, Math.floor(box.y * image.height - pad * 0.25));
  const right = Math.min(
    image.width,
    Math.ceil((box.x + box.width) * image.width + pad * (extend ? 3.5 : 0.4)),
  );
  const bottom = Math.min(
    image.height,
    Math.ceil((box.y + box.height) * image.height + pad * 0.25),
  );
  if (right <= left || bottom <= top) return [];
  const crop = await image.cropAsync(left, top, right, bottom);
  const readings: string[] = [];
  for (const [scale, contrast] of [
    [0.8, false],
    [0.65, false],
    [0.45, false],
    [0.8, true],
    [0.65, true],
    [1.2, true],
  ] as const) {
    let temp: ExpoFileSystem.File | undefined;
    try {
      let resized = await crop.resizeAsync(
        Math.round(crop.width * scale),
        Math.round(crop.height * Math.min(1, scale * 0.8)),
      );
      if (contrast) {
        const { Images } = require('react-native-nitro-image') as NitroImageModule;
        const px = enhanceReceiptSectionPercentile(await resized.toRawPixelDataAsync());
        if (!px) continue;
        resized = await Images.loadFromRawPixelDataAsync(px);
      }
      const path = await resized.saveToTemporaryFileAsync('png');
      const local = path.startsWith('file://') ? path : 'file://' + path;
      temp = new File(local);
      for (const provider of ['google-mlkit', 'apple-vision'] as const) {
        const { lines } = await recognizeReceiptOcr(local, {
          ...GERMAN_RECEIPT_OCR_OPTIONS,
          provider,
        });
        if (lines.length !== 1) continue;
        const text = lines[0].text.trim();
        readings.push(text);
        if (/\d+l$/u.test(text)) return readings;
      }
    } finally {
      temp?.delete();
    }
  }
  return readings;
}
