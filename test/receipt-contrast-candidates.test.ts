import {
  createReceiptContrastCandidate,
  sectionInputsMatchAcrossVariants,
} from '../harness/receipt-contrast-candidates';
import { enhanceReceiptSection } from '../src/features/ocr/processing/receipt-contrast';

describe('isolated receipt contrast QA candidates', () => {
  it('matches different sections by index across variants, including geometry', () => {
    const first = [
      { index: 0, inputSha256: 'a'.repeat(64), width: 900, height: 700 },
      { index: 1, inputSha256: 'c'.repeat(64), width: 900, height: 900 },
      { index: 2, inputSha256: 'e'.repeat(64), width: 900, height: 650 },
    ];
    const sameInputs = first.map((section) => ({ ...section }));

    expect(new Set(first.map(({ inputSha256 }) => inputSha256)).size).toBe(3);
    expect(sectionInputsMatchAcrossVariants(first, sameInputs)).toBe(true);
    expect(sectionInputsMatchAcrossVariants(first, sameInputs.map((section, index) =>
      index === 1 ? { ...section, inputSha256: '9'.repeat(64) } : section,
    ))).toBe(false);
    expect(sectionInputsMatchAcrossVariants(first, sameInputs.map((section, index) =>
      index === 2 ? { ...section, width: section.width + 1 } : section,
    ))).toBe(false);
  });

  it('tests adaptive radius and threshold separately on a mixed paper pattern', async () => {
    const width = 80;
    const height = 64;
    const buffer = new ArrayBuffer(width * height * 4);
    const source = new Uint8Array(buffer);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const paper = x < width / 2 ? 185 : 235;
        const texture = x % 4 === 0 && y % 4 === 0 ? 45 : 0;
        const stroke = y === 32 && x >= 18 && x <= 60 ? 42 : 0;
        const luminance = Math.max(0, paper - texture - stroke);
        const offset = (y * width + x) * 4;
        source.fill(luminance, offset, offset + 3);
        source[offset + 3] = 255;
      }
    }
    const pixels = { buffer, width, height, pixelFormat: 'RGBA' };
    const legacy = await enhanceReceiptSection(pixels);
    const adaptiveRadius = await createReceiptContrastCandidate('adaptive-radius')(pixels);
    const adaptiveThreshold = await createReceiptContrastCandidate('adaptive-threshold')(pixels);
    if (!legacy || !adaptiveRadius || !adaptiveThreshold) throw new Error('Expected supported pixels');

    expect([...new Uint8Array(adaptiveRadius.buffer)]).not.toEqual([...new Uint8Array(legacy.buffer)]);
    expect([...new Uint8Array(adaptiveThreshold.buffer)]).not.toEqual([...new Uint8Array(legacy.buffer)]);
  });

  it('removes an isolated noise pixel without removing a connected stroke', async () => {
    const width = 64;
    const height = 64;
    const buffer = new ArrayBuffer(width * height * 4);
    const source = new Uint8Array(buffer);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const luminance = x === 20 && y === 20 ? 100 : x >= 30 && x <= 32 && y === 40 ? 150 : 220;
        const offset = (y * width + x) * 4;
        source.fill(luminance, offset, offset + 3);
        source[offset + 3] = 255;
      }
    }
    const pixels = { buffer, width, height, pixelFormat: 'RGBA' };
    const legacy = await enhanceReceiptSection(pixels);
    const reduced = await createReceiptContrastCandidate('noise-reduction')(pixels);
    if (!legacy || !reduced) throw new Error('Expected supported pixels');
    const at = (data: ArrayBuffer, x: number, y: number) => new Uint8Array(data)[(y * width + x) * 4];

    expect(at(legacy.buffer, 20, 20)).toBe(0);
    expect(at(reduced.buffer, 20, 20)).toBe(255);
    expect(at(reduced.buffer, 30, 40)).toBe(0);
  });

  it('protects the faint edge of a connected small stroke in its own QA candidate', async () => {
    const width = 64;
    const height = 64;
    const buffer = new ArrayBuffer(width * height * 4);
    const source = new Uint8Array(buffer);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const luminance =
          x >= 30 && x <= 31 && y === 40 ? 150 : x === 32 && y === 40 ? 210 : 220;
        const offset = (y * width + x) * 4;
        source.fill(luminance, offset, offset + 3);
        source[offset + 3] = 255;
      }
    }
    const pixels = { buffer, width, height, pixelFormat: 'RGBA' };
    const legacy = await enhanceReceiptSection(pixels);
    const protectedStroke = await createReceiptContrastCandidate('small-stroke-protection')(pixels);
    if (!legacy || !protectedStroke) throw new Error('Expected supported pixels');
    const at = (data: ArrayBuffer, x: number, y: number) => new Uint8Array(data)[(y * width + x) * 4];

    expect(at(legacy.buffer, 32, 40)).toBe(255);
    expect(at(protectedStroke.buffer, 32, 40)).toBe(0);
  });
});
