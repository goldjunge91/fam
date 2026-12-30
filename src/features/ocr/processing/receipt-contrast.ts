export type ReceiptPixels = {
  buffer: ArrayBuffer;
  width: number;
  height: number;
  pixelFormat: string;
};
export type EnhancedReceiptPixels = Omit<ReceiptPixels, 'pixelFormat'> & { pixelFormat: 'RGBA' };

export type ReceiptSectionEnhancer = (
  pixels: ReceiptPixels,
) => EnhancedReceiptPixels | null | Promise<EnhancedReceiptPixels | null>;

type ChannelLayout = { stride: number; red: number; green: number; blue: number };

// 056. Describes RGB byte offsets and stride for each supported pixel format.
function channelLayout(format: string): ChannelLayout | null {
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

// 066. Checks and maps the supported pixel layout before processing bytes.
function validLayout(pixels: ReceiptPixels): ChannelLayout | null {
  const channels = channelLayout(pixels.pixelFormat);
  if (
    !channels ||
    !Number.isSafeInteger(pixels.width) ||
    !Number.isSafeInteger(pixels.height) ||
    pixels.width <= 0 ||
    pixels.height <= 0 ||
    pixels.buffer.byteLength !== pixels.width * pixels.height * channels.stride
  ) {
    return null;
  }
  return channels;
}

// 057. Applies the pixel-exact legacy local mean threshold and returns opaque RGBA pixels.
export function enhanceReceiptSection(pixels: ReceiptPixels): EnhancedReceiptPixels | null {
  const { width, height } = pixels;
  const channels = validLayout(pixels);
  if (!channels) return null;

  const source = new Uint8Array(pixels.buffer);
  const gray = new Uint8Array(width * height);
  const integralWidth = width + 1;
  const integral = new Uint32Array(integralWidth * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const offset = index * channels.stride;
      const luminance = Math.round(
        ((source[offset + channels.red] ?? 0) * 77 +
          (source[offset + channels.green] ?? 0) * 150 +
          (source[offset + channels.blue] ?? 0) * 29) /
          256,
      );
      gray[index] = luminance;
      rowSum += luminance;
      integral[(y + 1) * integralWidth + x + 1] =
        (integral[y * integralWidth + x + 1] ?? 0) + rowSum;
    }
  }

  const result = new ArrayBuffer(width * height * 4);
  const output = new Uint8Array(result);
  const radius = 15;
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height, y + radius + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width, x + radius + 1);
      const sum =
        (integral[bottom * integralWidth + right] ?? 0) -
        (integral[top * integralWidth + right] ?? 0) -
        (integral[bottom * integralWidth + left] ?? 0) +
        (integral[top * integralWidth + left] ?? 0);
      const mean = sum / ((right - left) * (bottom - top));
      const value = (gray[y * width + x] ?? 0) > mean - 12 ? 255 : 0;
      const offset = (y * width + x) * 4;
      output[offset] = value;
      output[offset + 1] = value;
      output[offset + 2] = value;
      output[offset + 3] = 255;
    }
  }
  return { buffer: result, width, height, pixelFormat: 'RGBA' };
}

// 068. Finds a grayscale value at the requested cumulative pixel rank.
function percentile(histogram: Uint32Array, rank: number): number {
  let seen = 0;
  for (let value = 0; value < 256; value += 1) {
    seen += histogram[value] ?? 0;
    if (seen > rank) return value;
  }
  return 255;
}

// 069. Stretches the useful grayscale range for the existing non-ML-Kit iOS path.
function enhancePercentileWithLayout(
  pixels: ReceiptPixels,
  channels: ChannelLayout,
): EnhancedReceiptPixels | null {
  const { width, height } = pixels;
  const source = new Uint8Array(pixels.buffer);
  const total = width * height;
  const gray = new Uint8Array(total);
  const histogram = new Uint32Array(256);
  for (let index = 0; index < total; index += 1) {
    const offset = index * channels.stride;
    const luminance =
      ((source[offset + channels.red] ?? 0) * 77 +
        (source[offset + channels.green] ?? 0) * 150 +
        (source[offset + channels.blue] ?? 0) * 29) >>
      8;
    gray[index] = luminance;
    histogram[luminance] = (histogram[luminance] ?? 0) + 1;
  }

  const low = percentile(histogram, total * 0.01);
  const high = percentile(histogram, total * 0.99);
  if (high - low < 16) return null;

  const lut = new Uint8Array(256);
  for (let value = 0; value < 256; value += 1) {
    lut[value] = Math.min(255, Math.max(0, Math.round(((value - low) * 255) / (high - low))));
  }

  const result = new ArrayBuffer(total * 4);
  const output = new Uint8Array(result);
  for (let index = 0; index < total; index += 1) {
    const value = lut[gray[index] ?? 0] ?? 255;
    const offset = index * 4;
    output[offset] = value;
    output[offset + 1] = value;
    output[offset + 2] = value;
    output[offset + 3] = 255;
  }
  return { buffer: result, width, height, pixelFormat: 'RGBA' };
}

// 070. Keeps the existing percentile enhancement available on non-ML-Kit iOS scans.
export function enhanceReceiptSectionPercentile(
  pixels: ReceiptPixels,
): EnhancedReceiptPixels | null {
  const channels = validLayout(pixels);
  return channels ? enhancePercentileWithLayout(pixels, channels) : null;
}
