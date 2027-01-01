/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { URL } from 'node:url';
import { runInNewContext } from 'node:vm';

const recipe = { title: 'Gebratener Reis', externalId: 'waivy:reis', slug: 'gebratener-reis' };
const english = { ...recipe, title: 'Fried rice' };
const existing = { title: 'Linsensuppe', externalId: 'waivy:suppe', slug: 'linsensuppe' };
const file = (recipes: (typeof recipe)[]) => ({
  size: 512,
  name: 'waivy.json',
  text: async () => JSON.stringify({ schemaVersion: 2, recipes }),
});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const el = (id: string) => document.getElementById(id) as HTMLInputElement;

function setup() {
  document.body.innerHTML = readFileSync(join(__dirname, 'index.html'), 'utf8');
  const auth = {
    getGeneration: () => 1,
    authenticatedPost: jest.fn().mockResolvedValue({}),
    authenticatedPut: jest.fn(),
    authenticatedResponse: jest.fn(),
  };
  const windowContext = {
    ScrappyImports: undefined as
      | undefined
      | ((context: unknown) => { open: () => void; clear: () => void }),
  };
  runInNewContext(readFileSync(join(__dirname, 'import-images.js'), 'utf8'), {
    window: windowContext,
    URL,
  });
  runInNewContext(readFileSync(join(__dirname, 'imports.js'), 'utf8'), { window: windowContext });
  const controller = windowContext.ScrappyImports?.({
    auth,
    el,
    node: (name: string, css: string, text = '') => {
      const n = document.createElement(name);
      n.className = css;
      n.textContent = text;
      return n;
    },
    ui: { listPanel: el('recipe-list-panel') },
    paginate: jest.fn(),
    accessLost: () => false,
    number: String,
    acceptsImage: (address: string) => new URL(address).hostname === 'bilder.example.org',
    allRows: async () => [
      { externalId: recipe.externalId, publicationStatus: 'archived' },
      { externalId: existing.externalId, publicationStatus: 'published' },
    ],
  });
  if (!controller) throw Error('missing import view');
  controller.open();
  return { auth, controller };
}
function attach(lang: string, recipes: (typeof recipe)[]) {
  Object.defineProperty(el('file-' + lang), 'files', {
    configurable: true,
    value: [file(recipes)],
  });
}
it('vergleicht lokal und sendet nur bestätigte, ausgewählte Rezeptpaare', async () => {
  const { controller, auth } = setup();
  attach('de', [recipe, existing]);
  attach('en', [english]);
  el('file-read').click();
  await tick();
  expect(el('file-rows').textContent).toContain(english.title);
  expect(el('file-rows').querySelectorAll('input:disabled')).toHaveLength(1);
  el('file-select').click();
  expect(el('file-start').disabled).toBe(true);
  expect(auth.authenticatedPost).not.toHaveBeenCalled();
  el('file-restore').click();
  el('file-start').click();
  await tick();
  expect(auth.authenticatedPost).toHaveBeenCalledTimes(1);
  expect(auth.authenticatedPost).toHaveBeenCalledWith('/api/admin/recipes/import', {
    schemaVersion: 2,
    recipe,
    english,
    restoreArchived: true,
  });
  expect(el('file-start').disabled).toBe(true);
  controller.clear();
  expect(el('file-rows').textContent).toBe('');
  expect(el('file-panel').hidden).toBe(true);
});
it('weist doppelte Kennungen vor dem Import ab', async () => {
  const { auth } = setup();
  attach('de', [recipe, recipe]);
  el('file-read').click();
  await tick();
  expect(el('file-status').textContent).toContain('Doppelte Kennung');
  expect(el('file-preview').hidden).toBe(true);
  expect(auth.authenticatedPost).not.toHaveBeenCalled();
});
it('stoppt die Warteschlange beim Abmelden', async () => {
  const { auth, controller } = setup();
  attach('de', [recipe, { ...existing, externalId: 'waivy:lemon' }]);
  el('file-read').click();
  await tick();
  el('file-select').click();
  el('file-restore').click();
  el('file-start').click();
  controller.clear();
  await tick();
  expect(auth.authenticatedPost).toHaveBeenCalledTimes(1);
  expect(el('file-progress').textContent).toBe('');
});

it('übernimmt nur bestätigte Bilder und wiederholt nur fehlgeschlagene Übertragungen', async () => {
  const { auth } = setup();
  const dish = {
    ...recipe,
    externalId: 'garten:salat',
    slug: 'salat',
    title: 'Salat',
    images: [
      {
        sourceUrl: 'https://bilder.example.org/salat.jpg',
        sourceName: 'Garten',
        license: 'CC BY',
        author: 'Lina',
        attributionRequired: true,
        attributionText: 'Lina',
      },
    ],
    steps: [{ position: 3, text: 'Mischen', images: ['https://bilder.example.org/mischen.jpg'] }],
  };
  const saved = { id: 'salat', version: 1, draft: { steps: [{ key: 'step-3' }], images: [] } };
  auth.authenticatedPost
    .mockResolvedValueOnce(saved)
    .mockResolvedValueOnce({ key: 'salat.jpeg' })
    .mockRejectedValueOnce({ status: 422, payload: { message: 'Bild nicht erreichbar' } })
    .mockResolvedValueOnce(saved)
    .mockResolvedValueOnce({ key: 'mischen.jpeg' });
  attach('de', [dish]);
  el('file-read').click();
  await tick();
  expect(el('file-rows').textContent).toContain('Lina');
  expect(auth.authenticatedPost).not.toHaveBeenCalled();
  el('file-select').click();
  el('file-start').click();
  await tick();
  expect(el('file-rows').textContent).toContain('Bild nicht erreichbar');
  expect(auth.authenticatedPut).not.toHaveBeenCalled();
  el('file-start').click();
  await tick();
  expect(
    auth.authenticatedPost.mock.calls.filter(([url]) => url.endsWith('import-image/0')),
  ).toHaveLength(1);
  expect(auth.authenticatedPut).toHaveBeenCalledWith('/api/admin/recipes/salat', {
    expectedVersion: 1,
    draft: {
      steps: saved.draft.steps,
      images: [
        expect.objectContaining({
          key: 'salat.jpeg',
          stepKey: null,
          author: 'Lina',
          source: 'Garten',
          license: 'CC BY',
          attributionRequired: true,
          rightsConfirmed: false,
        }),
        expect.objectContaining({ key: 'mischen.jpeg', stepKey: 'step-3', rightsConfirmed: false }),
      ],
    },
  });
});
it('lässt einen fehlenden Bildpfad lokal und erlaubt den reinen Textimport', async () => {
  const { auth } = setup();
  const dish = { ...recipe, externalId: 'garten:reis', cover: 'ordner/reis.png' };
  attach('de', [dish]);
  el('file-read').click();
  await tick();
  el('file-select').click();
  el('file-start').click();
  await tick();
  expect(auth.authenticatedPost).not.toHaveBeenCalled();
  el('file-with-images').click();
  el('file-start').click();
  await tick();
  expect(auth.authenticatedPost).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(auth.authenticatedPost.mock.calls)).not.toContain('ordner');
});

it('zeigt nicht freigegebene Bildserver vor dem Anlegen des Entwurfs an', async () => {
  const { auth } = setup();
  const dish = {
    ...recipe,
    externalId: 'garten:salat',
    cover: 'https://nicht-freigegeben.example.org/salat.jpg',
  };
  attach('de', [dish]);
  el('file-read').click();
  await tick();
  expect(el('file-rows').textContent).toContain('Bildadresse nicht zugelassen');
  el('file-select').click();
  el('file-start').click();
  await tick();
  expect(auth.authenticatedPost).not.toHaveBeenCalled();
});
it('stoppt während der Übertragung und speichert keine unvollständige Bildliste', async () => {
  const { auth } = setup();
  const dish = {
    ...recipe,
    externalId: 'garten:salat',
    cover: 'https://bilder.example.org/salat.jpg',
  };
  const saved = { id: 'salat', version: 1, draft: { steps: [], images: [] } };
  auth.authenticatedPost
    .mockResolvedValueOnce(saved)
    .mockImplementationOnce(async () => {
      el('file-stop').click();
      return { key: 'salat.jpeg' };
    })
    .mockResolvedValueOnce(saved)
    .mockResolvedValueOnce({ key: 'salat.jpeg' });
  attach('de', [dish]);
  el('file-read').click();
  await tick();
  el('file-select').click();
  el('file-start').click();
  await tick();
  expect(el('file-progress').textContent).toContain('Gestoppt');
  expect(auth.authenticatedPut).not.toHaveBeenCalled();
  el('file-start').click();
  await tick();
  expect(auth.authenticatedPut).toHaveBeenCalledTimes(1);
});
