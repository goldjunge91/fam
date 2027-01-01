import { details, fromCatalog, importedDraft, parseFile } from './recipe-catalog';
import { draft, recipeDraftRequest } from './recipe-drafts';

const recipe = {
  externalId: 'waivy:reis',
  slug: 'fried-rice',
  title: 'Gebratener Reis',
  status: 'published',
  components: [
    {
      key: 'pfanne',
      name: 'Pfanne',
      items: [
        { key: 'reis', ingredientName: 'Reis', grams: 250 },
        { key: 'öl', ingredientName: 'Olivenöl', quantity: 10, unit: 'ml', grams: 9 },
      ],
    },
  ],
  steps: [{ position: 1, text: 'Reis braten.', ingredientKeys: ['reis', 'öl'] }],
  images: [{ storagePath: '../fremd', sourceUrl: 'https://example.invalid/bild.jpg' }],
};
const english = {
  ...recipe,
  title: 'Fried rice',
  components: [
    {
      key: 'pfanne',
      name: 'Pan',
      items: [
        { key: 'öl', ingredientName: 'Olive oil', grams: 9 },
        { key: 'reis', ingredientName: 'Rice', grams: 250 },
      ],
    },
  ],
  steps: [{ position: 1, text: 'Fry the rice.' }],
};
const data = { schemaVersion: 2, recipe, english };
const id = 'c13b34b8-0be8-48df-a7cb-b045d03dd462';
const userId = '084cfabb-2d46-4728-a711-d600d349d78c';
const record = { id, external_id: recipe.externalId, slug: recipe.slug, status: 'archived' };
const access = {
  userId,
  role: 'admin' as const,
  email: null,
  platformAdmin: false,
  url: 'https://database.example.invalid',
  secretKey: 'unused',
  recheckPublisher: async () => null,
  recheckPlatformAdmin: async () => null,
  findReviewer: async () => null,
};
const send = (body: unknown, actor: Parameters<typeof recipeDraftRequest>[1] = access) =>
  recipeDraftRequest(
    new Request('https://localhost/api/admin/recipes/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
    actor,
  );
afterEach(() => jest.restoreAllMocks());

it('ordnet englische Zutaten nach Kennung zu und übernimmt keine Dateipfade', () => {
  const parsed = parseFile(data);
  const doc = draft.parse(importedDraft(parsed.recipe, parsed.english, new Map()));
  expect(doc.components[0].items[0]).toMatchObject({
    ingredientNameEn: 'Rice',
    quantity: 250,
    grams: 250,
  });
  expect(doc.components[0].items[1]).toMatchObject({ quantity: 10, grams: 9, unit: 'ml' });
  expect(doc.steps[0].segments).toEqual([
    { type: 'text', de: 'Reis braten.', en: 'Fry the rice.' },
    ...doc.components[0].items.map((item) => ({
      type: 'ingredient',
      itemKey: item.key,
      quantity: null,
      referenceOnly: true,
    })),
  ]);
  expect(doc.images).toEqual([]);
});
it('bewahrt Kochschritt und Bildbezug aus dem Katalog', () => {
  const group = crypto.randomUUID(),
    item = crypto.randomUUID(),
    step = crypto.randomUUID();
  const mapped = fromCatalog(
    details.parse({
      ...record,
      title: recipe.title,
      instructions: null,
      source_url: null,
      default_servings: 2,
      prep_time_minutes: null,
      cook_time_minutes: 10,
      catalog_recipe_components: [{ id: group, name: 'Pfanne', position: 0, serving_grams: null }],
      catalog_recipe_component_items: [
        {
          id: item,
          component_id: group,
          position: 0,
          product_id: null,
          sub_component_id: null,
          ingredient_name: 'Reis',
          quantity: 100,
          grams: 100,
          unit: 'g',
          optional: false,
          note: null,
        },
      ],
      catalog_recipe_steps: [{ id: step, position: 3, text: 'Reis braten.', timer_minutes: 5 }],
      catalog_recipe_step_ingredients: [{ item_id: item, step_id: step, position: 0 }],
      catalog_recipe_images: [{ storage_path: null, position: 0, alt_text: null }],
      catalog_recipe_step_images: [
        { step_id: step, storage_path: 'reis/step.jpg', position: 0, alt_text: 'Reis' },
      ],
    }),
  );
  const doc = importedDraft(mapped.recipe, undefined, new Map());
  expect(mapped.photos).toEqual([expect.objectContaining({ stepKey: doc.steps[0].key })]);
  expect(doc.steps[0].segments[1]).toMatchObject({ itemKey: doc.components[0].items[0].key });
});
it.each([
  { ...english, externalId: 'waivy:anders' },
  { ...english, steps: [] },
  { ...english, components: [] },
])('weist abweichende Übersetzungen ab', (en) => {
  const parsed = parseFile({ ...data, english: en });
  expect(() => importedDraft(parsed.recipe, parsed.english, new Map())).toThrow('passen nicht');
});
it('verhindert fremde und doppelte Zuordnungen', () => {
  const parsed = parseFile({
    ...data,
    recipe: { ...recipe, steps: [{ position: 0, text: 'Braten', ingredientKeys: ['milch'] }] },
  });
  expect(() => importedDraft(parsed.recipe, undefined, new Map())).toThrow('Zutatenverknüpfung');
  expect(() => parseFile({ ...data, recipe: { ...recipe, externalId: 'editor:' + id } })).toThrow(
    'Kennung',
  );
});
it('verlangt Administration vor jedem Katalogzugriff', async () => {
  const fetch = jest.spyOn(global, 'fetch');
  for (const role of ['editor', 'reviewer'] as const) {
    const actor = { ...access, role };
    expect((await send(data, actor)).status).toBe(403);
    for (const path of ['/catalog', '/catalog/' + id + '/cover']) {
      expect(
        (await recipeDraftRequest(new Request('https://localhost/api/admin/recipes' + path), actor))
          .status,
      ).toBe(403);
    }
  }
  expect(fetch).not.toHaveBeenCalled();
});
it('fordert die Archivbestätigung und prüft die Rolle vor dem Schreiben erneut', async () => {
  const calls = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(Response.json([record]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([record]))
    .mockResolvedValueOnce(Response.json([]));
  expect((await send(data)).status).toBe(422);
  expect(
    (
      await send(
        { ...data, restoreArchived: true },
        { ...access, recheckPublisher: async () => new Response(null, { status: 403 }) },
      )
    ).status,
  ).toBe(403);
  expect(calls.mock.calls.every(([, init]) => !init?.method)).toBe(true);
});
it('verhindert das Überschreiben veröffentlichter Rezepte oder vorhandener Entwürfe', async () => {
  const calls = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(Response.json([{ ...record, status: 'published' }]))
    .mockResolvedValueOnce(Response.json([record]))
    .mockResolvedValueOnce(
      Response.json([
        {
          recipe_id: id,
          author_id: userId,
          owner_id: userId,
          version: 1,
          reviewer_id: null,
          created_at: '2027-01-01',
          document: importedDraft(parseFile(data).recipe, undefined, new Map()),
        },
      ]),
    );
  expect((await send(data)).status).toBe(409);
  expect((await send({ ...data, restoreArchived: true })).status).toBe(409);
  expect(calls).toHaveBeenCalledTimes(3);
});
it('reserviert neue Kennungen als Entwurf, unabhängig vom Status in der Datei', async () => {
  const calls = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([{ ...record, status: 'draft' }]))
    .mockImplementationOnce(async (_, init) =>
      Response.json([{ ...JSON.parse(String(init?.body)), created_at: '2027-01-01' }]),
    );
  const response = await send(data);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    id,
    publication: { status: 'unpublished' },
    version: 1,
  });
  expect(JSON.parse(String(calls.mock.calls[1][1]?.body))).toMatchObject({
    status: 'draft',
    external_id: recipe.externalId,
  });
  expect(calls).toHaveBeenCalledTimes(3);
});

it('setzt nur einen unveränderten privaten Bildimport fort', async () => {
  const doc = importedDraft(parseFile(data).recipe, parseFile(data).english, new Map());
  const pending = {
    recipe_id: id,
    author_id: userId,
    owner_id: userId,
    version: 1,
    reviewer_id: null,
    created_at: '2027-01-01',
    document: {
      ...doc,
      catalog: { externalId: recipe.externalId, slug: recipe.slug, importVersion: 1 },
    },
  };
  const calls = jest.spyOn(global, 'fetch');
  for (const version of [1, 2]) {
    calls
      .mockResolvedValueOnce(Response.json([{ ...record, status: 'draft' }]))
      .mockResolvedValueOnce(Response.json([{ ...pending, version }]));
    const response = await send({ ...data, withImages: true });
    expect(response.status).toBe(version === 1 ? 200 : 409);
  }
  expect(calls.mock.calls.every(([, options]) => !options?.method)).toBe(true);
});
it('beschränkt den Bildimport auf die Administration', async () => {
  const calls = jest.spyOn(global, 'fetch');
  for (const role of ['editor', 'reviewer'] as const) {
    const response = await recipeDraftRequest(
      new Request('https://localhost/api/admin/recipes/' + id + '/import-image/0', {
        method: 'POST',
      }),
      { ...access, role },
    );
    expect(response.status).toBe(403);
  }
  expect(calls).not.toHaveBeenCalled();
});
