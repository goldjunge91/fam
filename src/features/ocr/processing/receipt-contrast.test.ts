import { enhanceReceiptSection, enhanceReceiptSectionPercentile } from './receipt-contrast';

describe('receipt section contrast', () => {
  it.each(['RGBA', 'RGBX', 'RGB', 'BGRA', 'BGRX', 'BGR', 'ARGB', 'XRGB', 'ABGR', 'XBGR'])(
    'enhances supported %s pixels with the legacy local mean',
    (pixelFormat) => {
      const stride = pixelFormat === 'RGB' || pixelFormat === 'BGR' ? 3 : 4;
      const buffer = new ArrayBuffer(2 * stride);
      const source = new Uint8Array(buffer);
      source.fill(30, 0, stride);
      source.fill(230, stride);

      const enhanced = enhanceReceiptSection({ buffer, width: 2, height: 1, pixelFormat });

      expect(enhanced?.pixelFormat).toBe('RGBA');
      expect([...new Uint8Array(enhanced?.buffer ?? new ArrayBuffer(0))]).toEqual([
        0, 0, 0, 255, 255, 255, 255, 255,
      ]);
    },
  );

  it('keeps faint ink readable with the existing percentile method', () => {
    const width = 64;
    const height = 32;
    const buffer = new ArrayBuffer(width * height * 4);
    const source = new Uint8Array(buffer);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const background = x < width / 2 ? 180 : 240;
        const ink = x === 10 || x === 50;
        const softEdge = x === 9 || x === 11 || x === 49 || x === 51;
        const luminance = ink ? background - 60 : softEdge ? background - 30 : background;
        const offset = (y * width + x) * 4;
        source.fill(luminance, offset, offset + 3);
        source[offset + 3] = 255;
      }
    }

    const enhanced = enhanceReceiptSectionPercentile({
      buffer,
      width,
      height,
      pixelFormat: 'BGRA',
    });
    if (!enhanced) throw new Error('Expected supported pixels');
    const result = new Uint8Array(enhanced.buffer);
    const pixel = (x: number) => result[(16 * width + x) * 4];

    expect(enhanced.pixelFormat).toBe('RGBA');
    expect(pixel(10)).toBe(0);
    expect(pixel(9)).toBe(64);
    expect(pixel(50)).toBe(128);
    expect(pixel(20)).toBe(128);
    expect(pixel(40)).toBe(255);
  });

  it('rejects pixel data with mismatched dimensions', () => {
    expect(
      enhanceReceiptSection({
        buffer: new ArrayBuffer(4),
        width: 2,
        height: 2,
        pixelFormat: 'RGBA',
      }),
    ).toBeNull();
  });

  it('rejects an unsupported pixel layout before reading its bytes', () => {
    expect(
      enhanceReceiptSection({
        buffer: new ArrayBuffer(16),
        width: 2,
        height: 2,
        pixelFormat: 'GRAY',
      }),
    ).toBeNull();
  });
});
