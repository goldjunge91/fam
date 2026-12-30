import type {
  EnhancedReceiptPixels,
  ReceiptPixels,
  ReceiptSectionEnhancer,
} from '../src/features/ocr/processing/receipt-contrast';

export type ReceiptContrastCandidate =
  | 'adaptive-radius'
  | 'adaptive-threshold'
  | 'noise-reduction'
  | 'small-stroke-protection';

export type ReceiptSectionInputDigest = {
  index: number;
  inputSha256: string;
  width: number;
  height: number;
};

export function sectionInputsMatchAcrossVariants(
  reference: readonly ReceiptSectionInputDigest[],
  candidate: readonly ReceiptSectionInputDigest[],
): boolean {
  return reference.length === candidate.length && reference.every((expected, index) => {
    const actual = candidate[index];
    return actual?.index === expected.index && actual.inputSha256 === expected.inputSha256 &&
      actual.width === expected.width && actual.height === expected.height;
  });
}

type Layout = { stride: number; red: number; green: number; blue: number };

function layout(format: string): Layout | null {
  switch (format) {
    case 'RGBA':
    case 'RGBX':
    case 'RGB':
      return { stride: format === 'RGB' ? 3 : 4, red: 0, green: 1, blue: 2 };
    case 'BGRA':
    case 'BGRX':
    case 'BGR':
      return { stride: format === 'BGR' ? 3 : 4, red: 2, green: 1, blue: 0 };
    case 'ARGB':
    case 'XRGB':
      return { stride: 4, red: 1, green: 2, blue: 3 };
    case 'ABGR':
    case 'XBGR':
      return { stride: 4, red: 3, green: 2, blue: 1 };
    default:
      return null;
  }
}

function enhanceCandidate(
  pixels: ReceiptPixels,
  variant: ReceiptContrastCandidate,
): EnhancedReceiptPixels | null {
  const { width, height } = pixels;
  const channels = layout(pixels.pixelFormat);
  if (
    !channels ||
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    pixels.buffer.byteLength !== width * height * channels.stride
  ) {
    return null;
  }

  const total = width * height;
  const source = new Uint8Array(pixels.buffer);
  const gray = new Uint8Array(total);
  const integralWidth = width + 1;
  const integralLength = integralWidth * (height + 1);
  const adaptive = variant === 'adaptive-radius' || variant === 'adaptive-threshold';
  const integral = adaptive ? new Float64Array(integralLength) : new Uint32Array(integralLength);
  const squares =
    adaptive ? new Float64Array(integralLength) : null;
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    let rowSquares = 0;
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const offset = index * channels.stride;
      const value = Math.round(
        ((source[offset + channels.red] ?? 0) * 77 +
          (source[offset + channels.green] ?? 0) * 150 +
          (source[offset + channels.blue] ?? 0) * 29) /
          256,
      );
      gray[index] = value;
      rowSum += value;
      if (squares) rowSquares += value * value;
      integral[(y + 1) * integralWidth + x + 1] =
        (integral[y * integralWidth + x + 1] ?? 0) + rowSum;
      if (squares) {
        squares[(y + 1) * integralWidth + x + 1] =
          (squares[y * integralWidth + x + 1] ?? 0) + rowSquares;
      }
    }
  }

  const stats = (x: number, y: number, radius: number) => {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    const left = Math.max(0, x - radius);
    const right = Math.min(width, x + radius + 1);
    const area = (bottom - top) * (right - left);
    const sum =
      (integral[bottom * integralWidth + right] ?? 0) -
      (integral[top * integralWidth + right] ?? 0) -
      (integral[bottom * integralWidth + left] ?? 0) +
      (integral[top * integralWidth + left] ?? 0);
    const mean = sum / area;
    if (!squares) return { mean, deviation: 0 };
    const squareSum =
      (squares[bottom * integralWidth + right] ?? 0) -
      (squares[top * integralWidth + right] ?? 0) -
      (squares[bottom * integralWidth + left] ?? 0) +
      (squares[top * integralWidth + left] ?? 0);
    return {
      mean,
      deviation: Math.sqrt(Math.max(0, squareSum / area - mean * mean)),
    };
  };

  const outputPixels = new Uint8Array(total);
  const means = variant === 'small-stroke-protection' ? new Float32Array(total) : null;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const base = stats(x, y, 15);
      const radius = variant === 'adaptive-radius' ? (base.deviation >= 18 ? 9 : 21) : 15;
      const local = radius === 15 ? base : stats(x, y, radius);
      const offset =
        variant === 'adaptive-threshold'
          ? Math.max(4, Math.min(20, 4 + local.deviation * 0.5))
          : 12;
      if (means) means[index] = local.mean;
      outputPixels[index] = (gray[index] ?? 0) > local.mean - offset ? 255 : 0;
    }
  }

  if (variant === 'noise-reduction' || variant === 'small-stroke-protection') {
    const original = new Uint8Array(outputPixels);
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        const index = y * width + x;
        let darkNeighbors = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if ((dx !== 0 || dy !== 0) && original[(y + dy) * width + x + dx] === 0) {
              darkNeighbors += 1;
            }
          }
        }
        if (variant === 'noise-reduction' && original[index] === 0 && darkNeighbors === 0) {
          outputPixels[index] = 255;
        }
        if (
          variant === 'small-stroke-protection' &&
          original[index] === 255 &&
          darkNeighbors > 0 &&
          (gray[index] ?? 0) <= (means?.[index] ?? 0) - 5
        ) {
          outputPixels[index] = 0;
        }
      }
    }
  }

  const result = new ArrayBuffer(total * 4);
  const output = new Uint8Array(result);
  for (let index = 0; index < total; index += 1) {
    const value = outputPixels[index] ?? 255;
    const offset = index * 4;
    output[offset] = value;
    output[offset + 1] = value;
    output[offset + 2] = value;
    output[offset + 3] = 255;
  }
  return { buffer: result, width, height, pixelFormat: 'RGBA' };
}

// Select one local experiment. This module lives under ignored .tmp and is never bundled by the app.
export function createReceiptContrastCandidate(variant: ReceiptContrastCandidate): ReceiptSectionEnhancer {
  return (pixels) => enhanceCandidate(pixels, variant);
}
