import { lasagnaProducts } from '../tools/batch-import/lasagna-products';
import { loadPilotRecipes } from '../tools/batch-import/pilot-recipes';
import worker from './worker';

import domain = require('./admin/rezepte/recipe-domain.js');

const env = {
  ASSETS: { fetch: jest.fn() },
  SUPABASE_URL: 'https://project.example.invalid',
  SUPABASE_PUBLISHABLE_KEY: 'publishable-test-key',
  SUPABASE_SECRET_KEY: 'secret-test-key',
};
const owner = '084cfabb-2d46-4728-a711-d600d349d78c';
const id = 'c13b34b8-0be8-48df-a7cb-b045d03dd462';
const base = 'https://scrappy.tozzi-test.de/api/admin/recipes';
const auth = { Authorization: 'Bearer staff-session' };
function sample() {
  let key = 0;
  const draft = domain.createDraft(() => String(++key));
  draft.base.title = 'Zucchinipfanne';
  draft.components[0].name = 'Gemüse';
  draft.components[0].items.push({
    key: 'zucchini',
    ingredientName: 'Zucchini',
    ingredientNameEn: 'Courgette',
    productId: null,
    quantity: 400,
    unit: 'g',
    optional: false,
    note: '',
    noteEn: '',
  });
  return domain.linkIngredient(draft, '2', 'zucchini', 200);
}
function stored(version = 1) {
  return {
    recipe_id: id,
    version,
    owner_id: owner,
    author_id: owner,
    reviewer_id: null,
    document: sample(),
    created_at: '2026-12-31T12:00:00Z',
  };
}
const response = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
function asStaff(role: string | null = 'editor') {
  return jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(response({ id: owner, app_metadata: { recipe_role: role } }));
}
function request(path = '', method = 'GET', body?: unknown) {
  return worker.fetch(
    new Request(base + path, { method, headers: auth, body: JSON.stringify(body) }),
    env,
  );
}
afterEach(() => jest.restoreAllMocks());

describe('bestehende Pilotrezepte', () => {
  const pilot = '/pilot/bananen-porridge';
  const original = {
    id,
    slug: 'bananen-porridge',
    title: 'Bananen-Porridge',
    instructions: null,
    default_servings: 1,
    cook_time_minutes: 10,
  };
  it('beschränkt die Übernahme auf die Administration und die fünf Vorlagen', async () => {
    const editor = asStaff();
    expect((await request(pilot, 'POST', {})).status).toBe(403);
    expect(editor).toHaveBeenCalledTimes(1);
    asStaff('admin');
    expect((await request('/pilot/zucchinipfanne', 'POST', {})).status).toBe(404);
  });

  it('weist einen geänderten Katalogstand vor dem ersten Schreibzugriff ab', async () => {
    const calls = asStaff('admin')
      .mockResolvedValueOnce(response([original]))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response([]));
    const result = await request(pilot, 'POST', {});
    expect(result.status).toBe(409);
    expect(await result.json()).toMatchObject({ error: 'catalog_changed' });
    expect(
      calls.mock.calls.every(([, options]) => !options?.method || options.method === 'GET'),
    ).toBe(true);
  });

  function catalogSource(
    source: ReturnType<typeof loadPilotRecipes>[number],
    slug: string,
    withLinks: boolean,
  ) {
    const { base, components, steps } = source.draft;
    return asStaff('admin')
      .mockResolvedValueOnce(
        response([
          {
            id,
            slug,
            title: base.title,
            instructions: base.instructions ?? null,
            default_servings: base.defaultServings,
            cook_time_minutes: base.cookTimeMinutes,
          },
        ]),
      )
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(
        response(
          components.map((c) => ({
            id: c.key,
            name: c.name,
            serving_grams: c.servingGrams ?? null,
          })),
        ),
      )
      .mockResolvedValueOnce(
        response(
          components.flatMap((c) =>
            c.items.map((i) => ({
              id: i.key,
              component_id: c.key,
              ingredient_name: i.ingredientName,
              product_id: i.productId,
              quantity: i.quantity,
              unit: i.unit,
              grams: i.grams,
              optional: i.optional,
              note: i.note,
            })),
          ),
        ),
      )
      .mockResolvedValueOnce(
        response(
          steps.map((s) => ({
            id: s.key,
            text: s.segments[0].type === 'text' ? s.segments[0].de : '',
            timer_minutes: s.timerMinutes,
          })),
        ),
      )
      .mockResolvedValueOnce(
        response(
          withLinks
            ? steps.flatMap((s) =>
                s.segments.flatMap((part) =>
                  part.type === 'ingredient' ? [{ step_id: s.key, item_id: part.itemKey }] : [],
                ),
              )
            : [],
        ),
      );
  }

  it.each([
    ['bananen-porridge-318a277c', 201],
    ['bananen-porridge-318a277d', 409],
    ['bananen-porridge', 409],
  ] as const)('prüft Vorlagen ohne Schrittzuordnung unter %s', async (slug, status) => {
    const source = loadPilotRecipes().find((p) => p.slug === original.slug);
    if (!source) throw new Error('Bananen-Porridge fehlt');
    const calls = catalogSource(source, slug, false)
      .mockResolvedValueOnce(new Response(new Uint8Array([255, 216, 255, 1])))
      .mockResolvedValueOnce(response({}))
      .mockResolvedValueOnce(response({ id: owner, app_metadata: { recipe_role: 'admin' } }))
      .mockImplementationOnce(async (_, opts) =>
        response([{ ...JSON.parse(String(opts?.body)), created_at: stored().created_at }], 201),
      );
    const result = await request(pilot, 'POST', {});
    expect(result.status).toBe(status);
    const query = new URL(String(calls.mock.calls[1][0])).searchParams;
    expect(query.get('external_id')).toBe('eq.' + source.externalId);
    expect(query.has('slug')).toBe(false);
    if (status === 201) {
      expect(
        calls.mock.calls.some(([url]) =>
          String(url).endsWith('/recipe-catalog/' + slug + '/cover.jpg'),
        ),
      ).toBe(true);
      const saved = JSON.parse(String(calls.mock.calls.at(-1)?.[1]?.body));
      expect(saved.document.catalog.slug).toBe(slug);
      expect(saved.document.steps).toEqual(source.draft.steps);
    } else {
      expect(
        calls.mock.calls.every(([, options]) => !options?.method || options.method === 'GET'),
      ).toBe(true);
    }
  });

  it('prüft die Lasagne vor der Korrektur und übernimmt nur verfügbare Produkte und Originalbilder', async () => {
    const source = loadPilotRecipes().find(
      (p) => p.slug === 'mediterrane-gemuese-lasagne-beispiel',
    );
    if (!source) throw new Error('Lasagne fehlt');
    const { components, steps } = source.draft;
    const calls = catalogSource(source, source.slug, true).mockResolvedValueOnce(
      response([
        { ...lasagnaProducts['olive-oil'], id: owner },
        lasagnaProducts.onion,
        { ...lasagnaProducts.garlic, name: 'Lauch' },
      ]),
    );
    const sourcePositions = [0, 3, 5, 6, 7, 9, 11, 12];
    for (const index of sourcePositions) {
      calls
        .mockResolvedValueOnce(new Response(new Uint8Array([255, 216, 255, index])))
        .mockResolvedValueOnce(response({}));
    }
    calls
      .mockResolvedValueOnce(
        response({
          id: owner,
          app_metadata: { recipe_role: 'admin' },
        }),
      )
      .mockImplementationOnce(async (_, opts) =>
        response([{ ...JSON.parse(String(opts?.body)), created_at: stored().created_at }], 201),
      );
    const result = await request('/pilot/' + source.slug, 'POST', {});
    expect(result.status).toBe(201);
    const body = await result.json();
    const items = body.draft.components.flatMap((c: (typeof components)[number]) => c.items);
    expect(items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: 'olive-oil', quantity: 30, productId: owner }),
        expect.objectContaining({ key: 'vegetable-oil', quantity: 20, productId: owner }),
        expect.objectContaining({ key: 'onion', productId: lasagnaProducts.onion.id }),
        expect.objectContaining({ key: 'garlic', productId: null }),
        expect.objectContaining({ key: 'tomatoes', productId: null }),
      ]),
    );
    expect(body.draft.images).toHaveLength(8);
    expect(body.draft.images[1]).toMatchObject({ stepKey: steps[5].key, license: '', source: '' });
    const downloads = calls.mock.calls.filter(([url]) =>
      String(url).includes('/object/recipe-catalog/'),
    );
    expect(downloads.map(([url]) => String(url).split('/').at(-1))).toEqual([
      'cover.jpg',
      ...sourcePositions.slice(1).map((position) => 'step-' + position + '-1.jpg'),
    ]);
    const query = calls.mock.calls.find(([url]) => String(url).includes('/products?'));
    expect(String(query?.[0])).toContain('moderation_hidden_at=is.null');
  });

  it('öffnet bei Wiederholung den bearbeiteten Entwurf ohne neuen Katalogeintrag', async () => {
    const previous = stored(7);
    const catalog = {
      externalId: 'template:318a277c-4061-5ee9-8939-63839491ab4f',
      slug: 'bananen-porridge',
    };
    const calls = asStaff('admin')
      .mockResolvedValueOnce(response([original]))
      .mockResolvedValueOnce(
        response([{ ...previous, document: { ...previous.document, catalog } }]),
      );
    const result = await request(pilot, 'POST', {});
    expect(result.status).toBe(200);
    const body = await result.json();
    expect(body).toMatchObject({ id, version: 7, draft: previous.document });
    expect(body.draft).not.toHaveProperty('catalog');
    expect(calls).toHaveBeenCalledTimes(3);
  });
});

describe('editor history and archive', () => {
  it('does not disclose history to an assigned reviewer', async () => {
    const fetch = asStaff('reviewer').mockResolvedValueOnce(
      response([{ ...stored(7), reviewer_id: owner }]),
    );
    const res = await request('/' + id + '/history');
    expect(res.status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('paginates the current owner’s versions and omits internal documents', async () => {
    const rows = Array.from({ length: 51 }, (_, index) => ({
      version: 60 - index,
      createdAt: stored().created_at,
      authorId: owner,
      title: 'Zucchinipfanne',
      reviewAction: 'passCooking',
      document: { secret: 'private' },
    }));
    const fetch = asStaff()
      .mockResolvedValueOnce(response([stored(61)]))
      .mockResolvedValueOnce(response(rows));
    const res = await request('/' + id + '/history?before=61');
    const page = await res.json();
    expect(page.nextBefore).toBe(11);
    expect(page.versions).toHaveLength(50);
    expect(page.versions[0]).toMatchObject({ action: 'passCooking', version: 60 });
    expect(page.versions[0]).not.toHaveProperty('document');
    const query = new URL(String(fetch.mock.calls[2][0])).searchParams;
    expect(query.get('owner_id')).toBe('eq.' + owner);
    expect(query.get('version')).toBe('lt.61');
    expect(query.get('recipe_id')).toBe('eq.' + id);
  });
  it('restores a historical draft as a new version while retaining the live catalog pointer', async () => {
    const publication = { status: 'published', languages: ['de'], publishedVersion: 4 };
    const latest = stored(7);
    const old = stored(2);
    old.document.base.title = 'Zucchinipfanne mit Reis';
    asStaff('admin')
      .mockResolvedValueOnce(
        response([{ ...latest, document: { ...latest.document, publication } }]),
      )
      .mockResolvedValueOnce(response([old]))
      .mockImplementationOnce(async (url, init) => {
        expect(String(url)).toMatch(/\/recipe_editor_versions$/);
        const entry = JSON.parse(String(init?.body));
        expect(entry.document).toMatchObject({
          publication,
          event: 'restore',
          sourceVersion: 2,
          review: { stage: 'draft', language: null, cooking: null },
        });
        return response([{ ...entry, created_at: latest.created_at }]);
      });
    const res = await request('/' + id + '/publication', 'POST', {
      action: 'restore',
      sourceVersion: 2,
      expectedVersion: 7,
    });
    expect(await res.json()).toMatchObject({
      version: 8,
      publication,
      draft: { base: { title: old.document.base.title } },
    });
  });
  it.each([
    ['', 'PUT'],
    ['/images', 'POST'],
    ['/review', 'POST'],
  ])('denies edits to an archived recipe through %s', async (path, method) => {
    const current = stored(5);
    const fetch = asStaff('admin').mockResolvedValueOnce(
      response([
        {
          ...current,
          document: {
            ...current.document,
            publication: { status: 'archived', publishedVersion: null, languages: [] },
          },
        },
      ]),
    );
    const res = await request('/' + id + path, method, {});
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: 'archived' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});

describe('private recipe drafts', () => {
  it('resolves assigned product labels without returning account fields', async () => {
    const product = { id, name: 'Zarte Haferflocken', brand: null };
    const fetch = asStaff().mockResolvedValueOnce(response([product]));
    const res = await request('/products/' + id);
    expect(await res.json()).toEqual(product);
    const query = new URL(String(fetch.mock.calls[1][0])).searchParams;
    expect(query.get('select')).toEqual('id,name,brand');
    expect(query.get('id')).toEqual('eq.' + id);
    expect(query.get('moderation_hidden_at')).toEqual('is.null');
  });
  it('gives platform admins the complete recipe list without separate recipe access', async () => {
    const calls = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(response({ id: owner, app_metadata: { platform_role: 'supa-admin' } }))
      .mockResolvedValueOnce(response([]));
    const list = await request();
    expect(list.status).toBe(200);
    expect((await list.json()).pilot).toHaveLength(5);
    const query = new URL(String(calls.mock.calls[1][0])).searchParams;
    expect(query.has('owner_id')).toBe(false);
    expect(query.has('reviewer_id')).toBe(false);
  });
  it('rejects forged platform access before touching products, drafts or images', async () => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        response({ id: owner, app_metadata: {}, user_metadata: { platform_role: 'supa-admin' } }),
      );
    for (const route of [
      '',
      '/products?q=Milch',
      '/' + id,
      '/' + id + '/images/' + id + '.png',
      '/staff',
    ]) {
      expect((await request(route)).status).toBe(403);
      expect((await worker.fetch(new Request(base + route), env)).status).toBe(401);
    }
    expect(fetch).toHaveBeenCalledTimes(5);
  });
  it.each(['editor', 'reviewer', 'admin'])('scopes the list to the current %s', async (role) => {
    const fetch = asStaff(role).mockResolvedValueOnce(response([]));
    const list = await request();
    expect(list.status).toBe(200);
    expect(list.headers.get('Cache-Control')).toContain('no-store');
    const params = new URL(String(fetch.mock.calls[1][0])).searchParams;
    expect(params.get('owner_id')).toBe(role === 'editor' ? 'eq.' + owner : null);
    expect(params.get('reviewer_id')).toBe(role === 'reviewer' ? 'eq.' + owner : null);
  });
  it('does not access storage outside an assigned recipe', async () => {
    const fetch = asStaff('reviewer').mockResolvedValueOnce(response([]));
    expect((await request('/' + id + '/images/' + id + '.png')).status).toBe(404);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('only serves a reviewer the current photo and checks access again after revocation', async () => {
    const assigned = stored();
    const key = id + '.jpeg';
    assigned.document.images.push({
      key,
      stepKey: null,
      source: 'Eigene Aufnahme',
      license: '',
      alt: 'Zucchinipfanne',
      altEn: '',
    });
    const fetch = asStaff('reviewer')
      .mockResolvedValueOnce(response([{ ...assigned, reviewer_id: owner }]))
      .mockResolvedValueOnce(new Response('photo'))
      .mockResolvedValueOnce(response({ id: owner, app_metadata: { recipe_role: 'reviewer' } }))
      .mockResolvedValueOnce(response([{ ...assigned, reviewer_id: owner }]))
      .mockResolvedValueOnce(response({ id: owner, app_metadata: { recipe_role: 'disabled' } }));
    const path = '/' + id + '/images/';
    const photo = await request(path + key);
    expect(await photo.text()).toBe('photo');
    expect(photo.headers.get('Cache-Control')).toContain('no-store');
    expect(photo.headers.get('Content-Type')).toBe('image/jpeg');
    expect(new URL(String(fetch.mock.calls[2][0])).pathname).toBe(
      '/storage/v1/object/recipe-editor/' + id + '/' + key,
    );
    expect((await request(path + owner + '.jpeg')).status).toBe(404);
    expect((await request(path + key)).status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(6);
  });
  it('rejects writes from reviewers', async () => {
    const fetch = asStaff('reviewer');
    expect((await request('', 'POST', { draft: sample() })).status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('creates an owned draft and retains stable ingredient references', async () => {
    const fetch = asStaff().mockResolvedValueOnce(response([stored()], 201));
    const created = await request('', 'POST', { draft: sample() });
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({ version: 1, draft: sample() });
    expect(JSON.parse(String(fetch.mock.calls[1][1]?.body))).toMatchObject({
      author_id: owner,
      owner_id: owner,
      version: 1,
      document: sample(),
      reviewer_id: null,
    });
  });
  it('rejects dangling and duplicate keys and client-supplied approvals', async () => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () =>
        response({ id: owner, app_metadata: { recipe_role: 'editor' } }),
      );
    const missing = sample();
    missing.components[0].items = [];
    const duplicate = sample();
    duplicate.components.push(duplicate.components[0]);
    for (const draft of [missing, duplicate, { ...sample(), status: 'published' }]) {
      expect((await request('', 'POST', { draft })).status).toBe(400);
    }
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it('returns the saved version without writing if the editor is behind', async () => {
    const fetch = asStaff().mockResolvedValueOnce(response([stored(3)]));
    const conflict = await request('/' + id, 'PUT', { draft: sample(), expectedVersion: 2 });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ current: { version: 3, draft: sample() } });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('returns the winning draft after concurrent inserts at the same version', async () => {
    const fetch = asStaff()
      .mockResolvedValueOnce(response([stored()]))
      .mockResolvedValueOnce(response({}, 409))
      .mockResolvedValueOnce(response([stored(2)]));
    const conflict = await request('/' + id, 'PUT', { draft: sample(), expectedVersion: 1 });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ current: { version: 2 } });
    expect(fetch.mock.calls[2][1]?.method).toBe('POST');
  });
  it('does not attach a missing image or accept a false image type', async () => {
    const draft = sample();
    draft.images.push({
      key: id + '.png',
      stepKey: null,
      source: '',
      license: '',
      alt: '',
      altEn: '',
    });
    const fetch = asStaff()
      .mockResolvedValueOnce(response([stored()]))
      .mockResolvedValueOnce(response({}, 404));
    expect((await request('/' + id, 'PUT', { draft, expectedVersion: 1 })).status).toBe(422);
    expect(fetch.mock.calls[2][1]?.method).toBe('HEAD');
    fetch
      .mockResolvedValueOnce(response({ id: owner, app_metadata: { recipe_role: 'editor' } }))
      .mockResolvedValueOnce(response([stored()]));
    const upload = await worker.fetch(
      new Request(base + '/' + id + '/images', {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'image/png', 'Content-Length': '5' },
        body: 'hello',
      }),
      env,
    );
    expect(upload.status).toBe(415);
    expect(fetch).toHaveBeenCalledTimes(5);
  });
});
