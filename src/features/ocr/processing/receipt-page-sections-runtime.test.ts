import { Platform } from 'react-native';
import type { ReceiptOcrLine, ReceiptOcrResult } from './native';
import { enhanceReceiptSectionPercentile } from './receipt-contrast';
import {
  recognizeReceiptPageSections,
  rereadReceiptNames,
  scanNameColumn,
} from './receipt-page-sections';

const mockRecognizeReceiptOcr = jest.fn();
const mockLoadImage = jest.fn();
const mockFileDelete = jest.fn();

jest.mock('./native', () => {
  class MockReceiptOcrError extends Error {
    code: string;

    constructor(code: string) {
      super(code);
      this.code = code;
    }
  }
  return {
    ReceiptOcrError: MockReceiptOcrError,
    recognizeReceiptOcr: (...args: unknown[]) => mockRecognizeReceiptOcr(...args),
    validateReceiptOcrUri: (uri: string) => uri,
  };
});

jest.mock('react-native-nitro-image', () => ({
  Images: { loadFromRawPixelDataAsync: jest.fn() },
  loadImage: (...args: unknown[]) => mockLoadImage(...args),
}));

jest.mock('expo-file-system', () => ({
  File: jest.fn(() => ({ info: () => ({ exists: true }), delete: mockFileDelete })),
}));

const originalPlatform = Platform.OS;

function line(text: string, y = 0.2): ReceiptOcrLine {
  return {
    text,
    confidence: 0.9,
    boundingBox: { x: 0.7, y, width: 0.2, height: 0.04 },
  };
}

function result(lines: ReceiptOcrLine[] = []): ReceiptOcrResult {
  return { imageSize: { width: 400, height: 900 }, lines };
}

function image() {
  const buffer = new ArrayBuffer(400 * 323 * 4);
  const pixels = new Uint8Array(buffer);
  for (let index = 0; index < 400 * 323; index += 1) {
    const luminance = index % 4 === 0 ? 150 : 220;
    pixels.fill(luminance, index * 4, index * 4 + 3);
    pixels[index * 4 + 3] = 255;
  }
  return {
    width: 400,
    height: 900,
    cropAsync: jest.fn(async () => ({
      width: 400,
      height: 323,
      resizeAsync: jest.fn(async () => ({
        saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-section.png'),
      })),
      saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-section.png'),
      toRawPixelDataAsync: jest.fn(async () => ({
        buffer,
        width: 400,
        height: 323,
        pixelFormat: 'RGBA',
      })),
    })),
  };
}

describe('receipt OCR section runtime', () => {
  it('reads an isolated size and cleans up the file on a failing provider', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const box = line('Milch').boundingBox;
    const options = { thin: false, decimal: false, faded: false, sizes: [{ box, extend: true }] };
    mockLoadImage.mockResolvedValue(image());
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Milch 0,5l')]));
    expect(
      (await scanNameColumn('file:///cache/receipt.jpg', [box], options)).sizes?.get(box),
    ).toEqual(['Milch 0,5l']);
    expect(mockFileDelete).toHaveBeenCalledTimes(5);
    mockFileDelete.mockClear();
    mockRecognizeReceiptOcr.mockRejectedValue(new Error('unavailable'));
    expect((await scanNameColumn('file:///cache/receipt.jpg', [box], options)).literal).toEqual([]);
    expect(mockFileDelete).toHaveBeenCalledTimes(5);
    mockRecognizeReceiptOcr.mockReset();
  });
  it('keeps literal and language-corrected observations separate and removes all column copies', async () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
    const options = { thin: false, decimal: false, faded: false };
    mockLoadImage.mockResolvedValue(image());
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen')]));
    const scans = await scanNameColumn(
      'file:///cache/receipt.jpg',
      [line('Birnen').boundingBox],
      options,
    );
    expect(scans.literal[0][0].text).toBe('Birnen');
    expect(scans.corrected[0][0].text).toBe('Birnen');
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ usesLanguageCorrection: false }),
    );
    expect(mockFileDelete).toHaveBeenCalledTimes(4);
  });
  beforeEach(() => {
    mockRecognizeReceiptOcr.mockReset();
    mockLoadImage.mockReset().mockResolvedValue(image());
    mockFileDelete.mockReset();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
  });

  afterAll(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatform });
  });

  it('bounds the optional ML Kit pass, projects its boxes and removes the private file', async () => {
    const box = line('Birnen', 0.4).boundingBox;
    mockRecognizeReceiptOcr
      .mockResolvedValueOnce(result([line('Birnen', 0.5)]))
      .mockRejectedValueOnce(new Error('no reading'));
    const retry = await rereadReceiptNames('file:///receipt.jpg', [box]);
    expect(retry[0].boundingBox.y).toBeCloseTo(0.42, 2);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledWith(
      'file:///cache/receipt-section.png',
      expect.objectContaining({ provider: 'google-mlkit' }),
    );
    expect(await rereadReceiptNames('file:///receipt.jpg', [box])).toEqual([]);
    expect(mockFileDelete).toHaveBeenCalledTimes(2);
    expect(await rereadReceiptNames('file:///receipt.jpg', [])).toEqual([]);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(2);
  });

  it('limits the extra column reading to name bounds and avoids duplicate contrast votes', async () => {
    const photo = image();
    mockLoadImage.mockResolvedValue(photo);
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen', 0.5)]));
    const box = { x: 0.1, y: 0.4, width: 0.3, height: 0.06 };
    const words = [{ text: 'Birnen', boundingBox: box }];
    await rereadReceiptNames('file:///receipt.jpg', [box], words, false, 'large');
    expect(photo.cropAsync).toHaveBeenCalledWith(20, 306, 180, 468);
    expect(
      await rereadReceiptNames('file:///receipt.jpg', [box], words, false, 'contrast'),
    ).toEqual([]);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(1);
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
  });

  it('widens narrow characters and preserves the projection of the extended right edge', async () => {
    const photo = image();
    const crop = await photo.cropAsync();
    photo.cropAsync.mockResolvedValue(crop);
    mockLoadImage.mockResolvedValue(photo);
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen', 0.5)]));
    const box = { x: 0.1, y: 0.4, width: 0.3, height: 0.06 };
    const words = [{ text: 'Birnen', boundingBox: box }];
    const lines = await rereadReceiptNames('file:///receipt.jpg', [box], words, false, 'wide');
    expect(photo.cropAsync).toHaveBeenCalledWith(20, 306, 300, 468);
    expect(crop.resizeAsync).toHaveBeenCalledWith(540, 323);
    expect(lines[0].boundingBox.x).toBeCloseTo(0.54);
    expect(lines[0].boundingBox.width).toBeCloseTo(0.14);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ provider: 'google-mlkit' }),
    );
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
  });

  it('keeps the original reading available when the optional image cleanup fails', async () => {
    mockFileDelete.mockImplementationOnce(() => {
      throw new Error('already removed');
    });
    mockRecognizeReceiptOcr.mockResolvedValueOnce(result([line('Birnen', 0.5)]));
    await expect(
      rereadReceiptNames('file:///receipt.jpg', [line('Birnen', 0.4).boundingBox]),
    ).resolves.toHaveLength(1);
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
  });

  it('uses the measured word height only when it provides a distinct scale', async () => {
    const box = line('Birnen', 0.4).boundingBox;
    const words = [{ text: 'Birnen', boundingBox: { ...box, width: 0.3, height: 0.06 } }];
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen', 0.5)]));
    await rereadReceiptNames('file:///receipt.jpg', [box], words, true);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(1);
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
    const same = [{ text: 'Birnen', boundingBox: { ...box, width: 0.3, height: 24 / 900 } }];
    expect(await rereadReceiptNames('file:///receipt.jpg', [box], same, true)).toEqual([]);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(1);
  });

  it('keeps narrow characters at least 16 pixels wide during the height pass', async () => {
    const box = line('Birnen', 0.4).boundingBox;
    const words = [{ text: 'Birnen', boundingBox: { ...box, width: 0.6, height: 0.1 } }];
    const original = image();
    const crop = await original.cropAsync();
    original.cropAsync.mockResolvedValue(crop);
    mockLoadImage.mockResolvedValue(original);
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen', 0.5)]));
    await rereadReceiptNames('file:///receipt.jpg', [box], words, true);
    expect(crop.resizeAsync).toHaveBeenCalledWith(160, 129);
  });

  it('uses the contrast pass for uncertain names on iOS and cleans up its output', async () => {
    const { Images } = jest.requireMock<{ Images: { loadFromRawPixelDataAsync: jest.Mock } }>(
      'react-native-nitro-image',
    );
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    Images.loadFromRawPixelDataAsync.mockReset().mockResolvedValue({
      saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-enhanced.png'),
    });
    const box = line('Birnen', 0.4).boundingBox;
    const words = [{ text: 'Birnen', boundingBox: { ...box, width: 0.24 } }];
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Birnen', 0.5)]));
    await rereadReceiptNames('file:///receipt.jpg', [box], words, true);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledWith(
      'file:///cache/receipt-enhanced.png',
      expect.objectContaining({ provider: 'google-mlkit' }),
    );
    expect(mockFileDelete).toHaveBeenCalledTimes(1);
  });

  it('isolates a single uncertain name and projects the word back to its original column', async () => {
    const original = image();
    mockLoadImage.mockResolvedValue(original);
    const box = { x: 0.1, y: 0.4, width: 0.45, height: 0.06 };
    const words = [{ text: 'Birnen', boundingBox: box }];
    const local = { ...box, x: 0.25, width: 0.5 };
    mockRecognizeReceiptOcr.mockResolvedValue(
      result([
        {
          ...line('Birnen'),
          boundingBox: local,
          elements: [{ text: 'Birnen', boundingBox: local }],
        },
      ]),
    );
    const [item] = await rereadReceiptNames('file:///receipt.jpg', [box], words, true);
    expect(original.cropAsync).toHaveBeenCalledWith(10, 349, 250, 425);
    expect(item.boundingBox.x).toBeCloseTo((10 + 0.25 * 240) / 400);
    expect(item.elements?.[0].boundingBox.width).toBeCloseTo((0.5 * 240) / 400);
  });

  it('combines whole-image OCR with lines recognized from all three sections', async () => {
    mockRecognizeReceiptOcr
      .mockResolvedValueOnce(result([line('Kassenzettel')]))
      .mockResolvedValueOnce(result([line('1,29', 0.2)]))
      .mockResolvedValueOnce(result([line('2,49', 0.5)]))
      .mockResolvedValueOnce(result([line('12,99', 0.5)]));

    const recognized = await recognizeReceiptPageSections('file:///receipt.jpg');

    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(4);
    expect(recognized.lines.map(({ text }) => text)).toEqual(
      expect.arrayContaining(['Kassenzettel', '1,29', '2,49', '12,99']),
    );
    expect(mockFileDelete).toHaveBeenCalledTimes(3);
  });

  it('enhances sections only for the iOS Google ML Kit provider', async () => {
    const images = jest.requireMock('react-native-nitro-image') as {
      Images: { loadFromRawPixelDataAsync: jest.Mock };
    };
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    images.Images.loadFromRawPixelDataAsync.mockReset().mockResolvedValue({
      saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-enhanced.png'),
    });
    const qaEnhancer = jest.fn(async () => ({
      buffer: new ArrayBuffer(4),
      width: 1,
      height: 1,
      pixelFormat: 'RGBA' as const,
    }));
    const qaSectionResults = jest.fn();
    const onReadings = jest.fn();
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));

    await recognizeReceiptPageSections(
      'file:///receipt.jpg',
      { provider: 'google-mlkit' },
      {
        variantName: 'qa-probe',
        enhanceSection: qaEnhancer,
        onSectionResult: qaSectionResults,
        onReadings,
      },
    );

    expect(images.Images.loadFromRawPixelDataAsync).toHaveBeenCalledTimes(3);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(4);
    expect(onReadings).toHaveBeenCalledTimes(1);
    expect(onReadings).toHaveBeenCalledWith(
      [line('Bon')],
      expect.arrayContaining([expect.objectContaining({ text: 'Bon' })]),
    );
    expect(onReadings.mock.calls[0][1]).toHaveLength(3);
    onReadings.mockClear();
    expect(qaEnhancer).toHaveBeenCalledTimes(3);
    expect(qaSectionResults).toHaveBeenCalledTimes(3);
    expect(qaSectionResults).toHaveBeenNthCalledWith(1, 0, 'enhanced');

    images.Images.loadFromRawPixelDataAsync.mockClear();
    qaEnhancer.mockClear();
    qaSectionResults.mockClear();
    mockRecognizeReceiptOcr.mockClear().mockResolvedValue(result([line('Bon')]));
    await recognizeReceiptPageSections(
      'file:///receipt.jpg',
      { provider: 'apple-vision' },
      {
        variantName: 'qa-probe',
        enhanceSection: qaEnhancer,
        onSectionResult: qaSectionResults,
        onReadings,
      },
    );
    expect(images.Images.loadFromRawPixelDataAsync).toHaveBeenCalledTimes(3);
    expect(onReadings).not.toHaveBeenCalled();
    expect(qaEnhancer).not.toHaveBeenCalled();
    expect(qaSectionResults).not.toHaveBeenCalled();
  });

  it('uses the percentile enhancer by default for iOS Google ML Kit', async () => {
    const images = jest.requireMock('react-native-nitro-image') as {
      Images: { loadFromRawPixelDataAsync: jest.Mock };
    };
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    images.Images.loadFromRawPixelDataAsync.mockReset().mockResolvedValue({
      saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-enhanced.png'),
    });
    const pixels = {
      buffer: new Uint8Array([
        180, 180, 180, 255, 210, 210, 210, 255, 190, 190, 190, 255, 225, 225, 225, 255,
      ]).buffer,
      width: 2,
      height: 2,
      pixelFormat: 'RGBA' as const,
    };
    const expected = await enhanceReceiptSectionPercentile(pixels);
    mockLoadImage.mockResolvedValue({
      width: 400,
      height: 900,
      cropAsync: jest.fn(async () => ({
        width: pixels.width,
        height: pixels.height,
        toRawPixelDataAsync: jest.fn(async () => pixels),
        saveToTemporaryFileAsync: jest.fn(async () => '/cache/receipt-section.png'),
      })),
    });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));

    await recognizeReceiptPageSections('file:///receipt.jpg', { provider: 'google-mlkit' });

    expect(images.Images.loadFromRawPixelDataAsync).toHaveBeenCalledTimes(3);
    const actual = images.Images.loadFromRawPixelDataAsync.mock.calls[0]?.[0] as
      | {
          buffer: ArrayBuffer;
        }
      | undefined;
    expect(actual).toBeDefined();
    expect([...new Uint8Array(actual?.buffer ?? new ArrayBuffer(0))]).toEqual([
      ...new Uint8Array(expected?.buffer ?? new ArrayBuffer(0)),
    ]);
  });

  it('fails the QA run on an injected enhancer error instead of returning whole-image OCR', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));
    const qaEnhancer = jest.fn(() => {
      throw new Error('injected candidate failure');
    });

    await expect(
      recognizeReceiptPageSections(
        'file:///receipt.jpg',
        { provider: 'google-mlkit' },
        { variantName: 'qa-broken', enhanceSection: qaEnhancer },
      ),
    ).rejects.toThrow('injected candidate failure');
  });

  it('marks a null QA enhancement as unmodified rather than silently counting it as enhanced', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));
    const onSectionResult = jest.fn();

    await recognizeReceiptPageSections(
      'file:///receipt.jpg',
      { provider: 'google-mlkit' },
      {
        variantName: 'qa-null',
        enhanceSection: () => null,
        onSectionResult,
      },
    );

    expect(onSectionResult).toHaveBeenCalledTimes(3);
    expect(onSectionResult).toHaveBeenNthCalledWith(1, 0, 'unmodified');
  });

  it('marks missing native image support as an incomplete QA run', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));
    mockLoadImage.mockRejectedValue(new Error('Native image module missing'));

    await expect(
      recognizeReceiptPageSections(
        'file:///receipt.jpg',
        { provider: 'google-mlkit' },
        {
          variantName: 'qa-probe',
          enhanceSection: () => null,
        },
      ),
    ).rejects.toThrow('could not load native image support');
  });

  it('marks a too-short image as an incomplete QA run', async () => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));
    mockLoadImage.mockResolvedValue({ width: 400, height: 2 });

    await expect(
      recognizeReceiptPageSections(
        'file:///receipt.jpg',
        { provider: 'google-mlkit' },
        {
          variantName: 'qa-probe',
          enhanceSection: () => null,
        },
      ),
    ).rejects.toThrow('too short to section');
  });

  it.each([-90, 90] as const)(
    'uses the readable quarter turn %i and cleans up attempts',
    async (angle) => {
      const upright = {
        ...image(),
        resizeAsync: jest.fn(async () => ({
          saveToTemporaryFileAsync: async () => '/cache/scaled.png',
        })),
        saveToTemporaryFileAsync: jest.fn(async () => '/cache/turned.png'),
      };
      const rotateAsync = jest.fn(async () => upright);
      mockLoadImage.mockResolvedValue({ ...image(), width: 900, height: 400, rotateAsync });
      const good = result([line('Birnen 1,59'), line('Summe 1,59', 0.6)]);
      mockRecognizeReceiptOcr.mockResolvedValueOnce(result([line('EUR')]));
      if (angle === 90) mockRecognizeReceiptOcr.mockRejectedValueOnce(new Error('no reading'));
      mockRecognizeReceiptOcr.mockResolvedValueOnce(good).mockResolvedValue(result());
      const read = await recognizeReceiptPageSections('file:///receipt.jpg', {
        provider: 'google-mlkit',
      });
      expect(read.lines).toEqual(good.lines);
      expect(read.readings?.rotation).toBe(angle);
      expect(rotateAsync).toHaveBeenLastCalledWith(angle, false);
      expect(upright.cropAsync).toHaveBeenCalledTimes(3);
      expect(upright.resizeAsync).toHaveBeenCalledTimes(2);
      expect(read.readings?.scaled).toHaveLength(2);
      expect(mockFileDelete).toHaveBeenCalledTimes(angle === 90 ? 7 : 6);
    },
  );

  it('keeps already readable landscape images and skips the rotation cost', async () => {
    const rotateAsync = jest.fn();
    mockLoadImage.mockResolvedValue({ ...image(), width: 900, height: 400, rotateAsync });
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Brot 2,19'), line('Summe 2,19', 0.6)]));
    await recognizeReceiptPageSections('file:///receipt.jpg');
    expect(rotateAsync).not.toHaveBeenCalled();
  });

  it('leaves Android section processing unchanged', async () => {
    const images = jest.requireMock('react-native-nitro-image') as {
      Images: { loadFromRawPixelDataAsync: jest.Mock };
    };
    images.Images.loadFromRawPixelDataAsync.mockReset();
    mockRecognizeReceiptOcr.mockResolvedValue(result([line('Bon')]));

    await recognizeReceiptPageSections('file:///receipt.jpg', { provider: 'google-mlkit' });

    expect(images.Images.loadFromRawPixelDataAsync).not.toHaveBeenCalled();
  });

  it('uses section results when the whole-image recognizer finds no text', async () => {
    const noText = new (
      jest.requireMock('./native').ReceiptOcrError as new (
        code: string,
      ) => Error
    )('NO_TEXT');
    mockRecognizeReceiptOcr
      .mockRejectedValueOnce(noText)
      .mockResolvedValueOnce(result([line('Milch')]))
      .mockResolvedValueOnce(result())
      .mockResolvedValueOnce(result());

    const recognized = await recognizeReceiptPageSections('file:///receipt.jpg');

    expect(recognized.imageSize).toEqual({ width: 400, height: 900 });
    expect(recognized.lines.map(({ text }) => text)).toEqual(['Milch']);
    expect(mockFileDelete).toHaveBeenCalledTimes(3);
  });

  it('falls back to the whole-image result when loading a section image fails', async () => {
    const whole = result([line('Vollständiger Bon')]);
    mockRecognizeReceiptOcr.mockResolvedValueOnce(whole);
    mockLoadImage.mockRejectedValueOnce(new Error('Image module unavailable'));

    await expect(recognizeReceiptPageSections('file:///receipt.jpg')).resolves.toBe(whole);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(1);
  });

  it('retries whole-image OCR when loading fails before any whole-image result exists', async () => {
    const noText = new (
      jest.requireMock('./native').ReceiptOcrError as new (
        code: string,
      ) => Error
    )('NO_TEXT');
    const fallback = result([line('Wiederholt')]);
    mockRecognizeReceiptOcr.mockRejectedValueOnce(noText).mockResolvedValueOnce(fallback);
    mockLoadImage.mockRejectedValueOnce(new Error('Image module unavailable'));

    await expect(recognizeReceiptPageSections('file:///receipt.jpg')).resolves.toBe(fallback);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(2);
  });

  it('skips unusable short images and keeps the complete first pass', async () => {
    const whole = result([line('Bon')]);
    mockRecognizeReceiptOcr.mockResolvedValueOnce(whole);
    mockLoadImage.mockResolvedValueOnce({ width: 400, height: 2 });

    await expect(recognizeReceiptPageSections('file:///receipt.jpg')).resolves.toBe(whole);
    expect(mockRecognizeReceiptOcr).toHaveBeenCalledTimes(1);
  });
});
