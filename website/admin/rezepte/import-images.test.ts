/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { URL as NodeURL } from 'node:url';
import { runInNewContext } from 'node:vm';

type Plan = {
  stepIndex: number | null;
  file?: { name: string; type: string; size: number; webkitRelativePath?: string };
  url?: string;
  name: string;
  error?: string;
  metadata: {
    source: string;
    license: string;
    alt: string;
    altEn: string;
    sourceUrl: string;
    sourcePageUrl: string;
    author: string;
    licenseUrl: string;
    attributionRequired: boolean;
    attributionText: string;
  };
};
type Planner = {
  indexFiles: (files: unknown[]) => unknown;
  plan: (recipe: unknown, english: unknown, index: unknown) => Plan[];
};

function planner() {
  const windowContext: { ScrappyImportImages?: Planner } = {};
  runInNewContext(readFileSync(join(__dirname, 'import-images.js'), 'utf8'), {
    window: windowContext,
    URL: NodeURL,
  });
  if (!windowContext.ScrappyImportImages) throw Error('missing image planner');
  return windowContext.ScrappyImportImages;
}

function localFile(name: string, type = 'image/jpeg', size = 100, webkitRelativePath = name) {
  return { name, type, size, webkitRelativePath };
}

it('ordnet Manifestbilder aus Cover und sortierten Schritten zu und übernimmt deutsche und englische Angaben', () => {
  const media = planner();
  const files = media.indexFiles([
    localFile('cover.jpg', 'image/jpeg', 120, 'assets/cover.jpg'),
    localFile('step-a.png', 'image/png', 130, 'assets/step-a.png'),
    localFile('step-b.webp', 'image/webp', 140, 'assets/step-b.webp'),
    localFile('unused.jpg', 'image/jpeg', 150, 'assets/unused.jpg'),
  ]);
  const recipe = {
    cover: 'main-cover',
    images: [
      {
        id: 'main-cover',
        localPath: 'assets/cover.jpg',
        sourceName: 'Küchenarchiv',
        author: 'Mara Beispiel',
        license: 'CC BY 4.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
        sourceUrl: 'https://bilder.example/cover',
        sourcePageUrl: 'https://quellen.example/cover',
        attributionRequired: true,
        attributionText: 'Foto: Mara Beispiel',
        altText: { de: 'Fertiges Gericht', en: 'Finished dish' },
      },
      { localPath: 'assets/unused.jpg', position: 4, altText: 'Zusatzbild' },
    ],
    steps: [
      { position: 8, images: ['assets/step-b.webp'] },
      { position: 2, images: [{ localPath: 'assets/step-a.png', altTextDe: 'Mehl sieben' }] },
    ],
  };
  const english = {
    cover: 'main-cover-en',
    images: [{ id: 'main-cover-en', position: 0, altText: 'Finished recipe' }],
    steps: [
      { position: 8, images: [{ localPath: 'step-b.webp', altText: 'Bake the dish' }] },
      { position: 2, images: [{ localPath: 'step-a.png', altText: 'Sift flour' }] },
    ],
  };

  const result = media.plan(recipe, english, files);

  expect(result.map(({ stepIndex, name }) => [stepIndex, name])).toEqual([
    [null, 'cover.jpg'],
    [null, 'unused.jpg'],
    [0, 'step-a.png'],
    [1, 'step-b.webp'],
  ]);
  expect(result[0].metadata).toEqual({
    source: 'Küchenarchiv',
    license: 'CC BY 4.0',
    alt: 'Fertiges Gericht',
    altEn: 'Finished recipe',
    sourceUrl: 'https://bilder.example/cover',
    sourcePageUrl: 'https://quellen.example/cover',
    author: 'Mara Beispiel',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attributionRequired: true,
    attributionText: 'Foto: Mara Beispiel',
  });
  expect(result[2].metadata.altEn).toBe('Sift flour');
  expect(result[3].metadata.altEn).toBe('Bake the dish');
});

it('plant Waivy-artige, nicht referenzierte Bilder als Cover und bewahrt die Bildadresse', () => {
  const media = planner();
  const file = localFile('wrap.jpg');
  const result = media.plan(
    {
      cover: null,
      images: [
        {
          localPath: 'wrap.jpg',
          src: 'https://cdn.example/wrap.jpg',
          sourceUrl: 'https://source.example/wrap',
          sourceName: 'Unsplash',
          license: 'Unsplash License',
          altText: 'Wrap mit Kichererbsen',
          position: 0,
        },
      ],
      steps: [],
    },
    undefined,
    media.indexFiles([file]),
  );

  expect(result).toHaveLength(1);
  expect(result[0].stepIndex).toBeNull();
  expect(result[0].file).toBe(file);
  expect(result[0].metadata.sourceUrl).toBe('https://source.example/wrap');
  expect(result[0].metadata.alt).toBe('Wrap mit Kichererbsen');
  expect(result[0].metadata.altEn).toBe('');
});

it('ordnet nicht referenzierte Manifestbilder nach ihrer Position statt nach Dateireihenfolge', () => {
  const media = planner();
  const files = media.indexFiles([localFile('first.jpg'), localFile('second.jpg')]);
  const result = media.plan(
    {
      cover: null,
      images: [
        { localPath: 'second.jpg', position: 1 },
        { localPath: 'first.jpg', position: 0 },
      ],
      steps: [],
    },
    undefined,
    files,
  );

  expect(result.map((image) => image.name)).toEqual(['first.jpg', 'second.jpg']);
});

it('meldet mehrdeutige und fehlende lokale Dateien und nutzt HTTPS nur als fehlende-Datei-Fallback', () => {
  const media = planner();
  const result = media.plan(
    {
      cover: null,
      steps: [
        {
          position: 0,
          images: [
            'same.jpg',
            { localPath: 'missing.jpg', sourceUrl: 'https://images.example/fallback.jpg' },
            { storagePath: 'not-selected.jpg' },
          ],
        },
      ],
    },
    undefined,
    media.indexFiles([
      localFile('same.jpg', 'image/jpeg', 100, 'one/same.jpg'),
      localFile('same.jpg', 'image/jpeg', 100, 'two/same.jpg'),
    ]),
  );

  expect(result[0].error).toContain('mehrdeutig');
  expect(result[0].file).toBeUndefined();
  expect(result[1].url).toBe('https://images.example/fallback.jpg');
  expect(result[1].error).toBeUndefined();
  expect(result[2].error).toContain('fehlt');
  expect(result[2].url).toBeUndefined();
});

it('weist ungültige HTTPS-Adressen und lokale Typen oder Größen ab und filtert geheime URL-Parameter', () => {
  const media = planner();
  const oversized = localFile('large.png', 'image/png', 5 * 1024 * 1024 + 1);
  const unsafe = media.plan(
    {
      cover: 'https://images.example/photo.jpg?api_key=private',
      images: [
        {
          src: 'https://images.example/photo.jpg',
          sourceUrl: 'https://source.example/photo?token=private',
          sourcePageUrl: 'https://source.example/page?signature=private',
          licenseUrl: 'https://source.example/license?key=private',
        },
      ],
      steps: [{ position: 0, images: ['http://images.example/insecure.jpg'] }],
    },
    undefined,
    media.indexFiles([oversized, localFile('bad.svg', 'image/svg+xml', 200)]),
  );
  const local = media.plan(
    { cover: 'large.png', steps: [{ position: 0, images: ['bad.svg'] }] },
    undefined,
    media.indexFiles([oversized, localFile('bad.svg', 'image/svg+xml', 200)]),
  );

  expect(unsafe[0].error).toContain('HTTPS');
  expect(unsafe[0].name).toBe('photo.jpg');
  expect(unsafe[0].metadata.sourceUrl).toBe('');
  expect(unsafe[1].metadata.sourcePageUrl).toBe('');
  expect(unsafe[1].metadata.licenseUrl).toBe('');
  expect(unsafe[2].error).toContain('HTTPS');
  expect(local[0].error).toContain('5 MiB');
  expect(local[1].error).toContain('JPEG, PNG oder WebP');
});

it('lässt bildfreie Importe leer', () => {
  const media = planner();
  expect(
    media.plan(
      { cover: null, images: [], steps: [{ position: 0, images: [] }] },
      undefined,
      media.indexFiles([]),
    ),
  ).toEqual([]);
});

it('bewahrt denselben Verweis in mehreren Schritten und meldet verwaiste Schrittbilder', () => {
  const media = planner();
  const result = media.plan(
    {
      steps: [{ position: 1 }, { position: 2 }],
      images: [
        { localPath: 'öl.png', stepPosition: 1, sourcePageUrl: 'http://bilder.example/quelle' },
        { localPath: 'öl.png', stepPosition: 2 },
        { localPath: 'salz.png', stepPosition: 9 },
      ],
    },
    undefined,
    media.indexFiles([localFile('öl.png', 'image/png'), localFile('salz.png', 'image/png')]),
  );
  expect(result.filter((p) => !p.error).map((p) => p.stepIndex)).toEqual([0, 1]);
  expect(result.find((p) => p.stepIndex === 0)?.metadata.sourcePageUrl).toBe(
    'http://bilder.example/quelle',
  );
  expect(result.find((p) => p.error)?.error).toContain('Kochschritt fehlt');
});
