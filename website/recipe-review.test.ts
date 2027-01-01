import type { Draft } from './recipe-drafts';
import {
  catalogContent,
  type Publication,
  publicationChange,
  publicationRequest,
  unpublished,
} from './recipe-publication';
import {
  afterEdit,
  initialReview,
  type Review,
  reviewIssues,
  reviewRequest,
  transition,
} from './recipe-review';
import worker from './worker';

const owner = 'a183458a-f4e9-4edd-86ac-88c48173d86c';
const cook = 'e7d4257e-2929-46ae-bcb5-c1aba724cd6f';
const admin = '7246c1f3-5457-4e8d-aac7-d2d3e2608e66';
const recipeId = '8936d851-3fb2-40eb-bee7-5e1b06ae4b68';
const image = recipeId + '.jpeg';
const reviewerEmail = 'pruefung@example.invalid';
const platformAdminEmail = 'plattform-admin@example.invalid';
const assignment = { action: 'requestCooking', reviewerEmail };
const cooking = {
  action: 'passCooking',
  confirmed: true,
  note: 'Die Menge passt.',
  photo: null,
  minutes: 12,
  portions: 2,
};
const approval = {
  action: 'passLanguage',
  confirmed: true,
  note: 'Bezeichnungen und Mengen passen.',
};

function recipe(): Draft {
  return {
    base: {
      title: 'Bananen-Porridge',
      titleEn: 'Banana porridge',
      source: 'Rezeptkatalog',
      license: 'Interne Prüfung',
      defaultServings: 2,
      prepTimeMinutes: null,
      cookTimeMinutes: 10,
    },
    components: [
      {
        key: 'oats',
        name: 'Porridge',
        nameEn: 'Porridge',
        items: [
          {
            key: 'flakes',
            ingredientName: 'Haferflocken',
            ingredientNameEn: 'Rolled oats',
            productId: '3552bd53-8e7d-59a2-9f35-97600b9e858d',
            quantity: 100,
            unit: 'g',
            optional: false,
            note: '',
            noteEn: '',
          },
          {
            key: 'milk',
            ingredientName: 'Vollmilch',
            ingredientNameEn: 'Whole milk',
            productId: '822dcf16-0c0a-5e06-b473-e15521ae62ad',
            quantity: 400,
            unit: 'ml',
            grams: 412,
            optional: false,
            note: '',
            noteEn: '',
          },
        ],
      },
    ],
    steps: [
      {
        key: 'boil',
        timerMinutes: 5,
        segments: [
          { type: 'text', de: 'In der Milch aufkochen.', en: 'Bring to a boil in the milk.' },
          { type: 'ingredient', itemKey: 'flakes', quantity: 100 },
          { type: 'ingredient', itemKey: 'milk', quantity: null },
        ],
      },
    ],
    images: [
      {
        key: image,
        stepKey: null,
        source: 'Rezeptkatalog',
        license: 'Interne Prüfung',
        alt: 'Porridge',
        altEn: 'Porridge',
      },
    ],
  };
}

function fixture() {
  const initial = initialReview(owner, owner);
  const chef = { role: 'reviewer', userId: cook, findReviewer: async () => null };
  const editor = { role: 'editor', userId: owner, findReviewer: async () => cook };
  const assigned: Review = {
    ...initial,
    stage: 'cooking',
    assignee: reviewerEmail,
    event: 'requestCooking',
  };
  const translated: Review = {
    ...initial,
    stage: 'translation',
    cooking: { version: 2, by: cook, minutes: 12, portions: 2, note: '', photo: null },
    event: 'passCooking',
  };
  const approved: Review = {
    ...translated,
    stage: 'approved',
    language: { version: 4, by: admin, note: '' },
    event: 'passLanguage',
  };
  return { initial, chef, editor, assigned, translated, approved };
}
describe('independent cooking and language decisions', () => {
  it('lässt pro Schritt bis zu drei Bilder für die Haushaltskopie zu', () => {
    const draft = recipe();
    const addImage = () =>
      draft.images.push({
        ...draft.images[0],
        key: crypto.randomUUID() + '.jpeg',
        stepKey: draft.steps[0].key,
      });
    for (let i = 0; i < 3; i++) addImage();
    expect(reviewIssues(draft, true)).toEqual([]);
    addImage();
    expect(reviewIssues(draft, false)).toEqual(['Schritt 1 darf höchstens drei Bilder enthalten.']);
  });

  it('rejects forged fields, unchecked decisions, invalid observations and empty returns', () => {
    for (const input of [
      { ...cooking, confirmed: false },
      { ...cooking, minutes: 0 },
      { ...cooking, portions: -1 },
      { ...approval, by: admin },
      { ...approval, confirmed: false },
      { action: 'return', note: '   ' },
      { ...assignment, reviewerId: cook },
      { ...cooking, photo: '../cover.jpeg' },
    ]) {
      expect(reviewRequest.safeParse({ ...input, expectedVersion: 3 }).success).toBe(false);
    }
  });

  it('blocks contradictory gram amounts and incomplete translations of the introduction', () => {
    const draft = recipe();
    draft.base.instructions = 'Ein Frühstück mit Haferflocken.';
    draft.components[0].items[0].grams = 30;
    expect(reviewIssues(draft, false)).toEqual([expect.stringContaining('100 g und 30 g')]);
    draft.components[0].items[0].grams = 100;
    expect(reviewIssues(draft, true)).toEqual([expect.stringContaining('Beschreibung')]);
    draft.base.instructionsEn = 'A breakfast with oats.';
    expect(reviewIssues(draft, true)).toEqual([]);
  });

  it('requires source, rights, complete links and actual instructions', () => {
    const draft = recipe();
    draft.images[0].license = '';
    draft.base.source = '';
    draft.components[0].items[0].quantity = 50;
    draft.components[0].items[1].productId = null;
    draft.steps[0].segments.splice(2);
    draft.steps[0].segments.shift();
    const issues = reviewIssues(draft, false).join(' ');
    for (const problem of [
      'Rezepts',
      'Bild 1',
      'Gesamtmenge',
      'Produktzuordnung',
      'fehlt in der Zubereitung',
      'Schritt 1',
    ])
      expect(issues).toContain(problem);
  });

  it('checks the complete translation including optional notes and photo text', () => {
    const draft = recipe();
    draft.components[0].items[1].note = 'Laktosefrei';
    draft.images[0].altEn = '';
    draft.base.titleEn = '';
    draft.steps[0].segments[0] = { type: 'text', de: 'Milch aufkochen.', en: '' };
    expect(reviewIssues(draft, false)).toEqual([]);
    const issues = reviewIssues(draft, true).join(' ');
    for (const problem of ['Titel', 'Hinweis', 'Beschreibung', 'Schritt 1'])
      expect(issues).toContain(problem);
  });

  it('rejects self-approval even for an assigned administrator and after subsequent edits', async () => {
    const { initial, editor, assigned } = fixture();
    const doc = recipe();
    const changed = recipe();
    changed.base.titleEn = 'Porridge with banana';
    const edited = afterEdit(initial, doc, changed, admin);
    const res = await transition(
      edited,
      null,
      changed,
      reviewRequest.parse({ ...assignment, expectedVersion: 4 }),
      { ...editor, findReviewer: async () => admin },
    );
    expect(res).toMatchObject({ message: expect.stringContaining('unabhängige') });
    const result = await transition(
      { ...assigned, contributors: [owner, admin] },
      admin,
      doc,
      reviewRequest.parse({ ...cooking, expectedVersion: 4 }),
      { ...editor, userId: admin, role: 'admin' },
    );
    expect(result).toMatchObject({ forbidden: true });
  });

  it('lets only a platform administrator assign and decide their own review', async () => {
    const { initial } = fixture();
    const selfRequest = reviewRequest.safeParse({
      action: 'requestCooking',
      expectedVersion: 4,
      self: true,
    });
    expect(selfRequest.success).toBe(true);
    expect(
      reviewRequest.safeParse({
        action: 'requestCooking',
        expectedVersion: 4,
        self: true,
        reviewerEmail,
      }),
    ).toMatchObject({ success: false });
    expect(reviewRequest.safeParse({ action: 'requestCooking', expectedVersion: 4 })).toMatchObject(
      {
        success: false,
      },
    );
    if (!selfRequest.success) return;

    const findReviewer = jest.fn(async () => null);
    const access = {
      role: 'admin',
      userId: owner,
      email: 'owner@example.invalid',
      platformAdmin: true,
      findReviewer,
    };
    const assigned = await transition(initial, null, recipe(), selfRequest.data, access);
    expect(assigned).toMatchObject({
      state: { stage: 'cooking', assignee: 'owner@example.invalid' },
      reviewer: owner,
    });
    expect(findReviewer).not.toHaveBeenCalled();
    if (!('state' in assigned)) return;

    expect(
      await transition(
        { ...assigned.state, contributors: [owner] },
        owner,
        recipe(),
        reviewRequest.parse({ ...cooking, expectedVersion: 5 }),
        access,
      ),
    ).toMatchObject({
      state: { stage: 'translation', cooking: { by: owner, selfApproved: true } },
    });
    expect(
      await transition(initial, null, recipe(), selfRequest.data, {
        ...access,
        platformAdmin: false,
      }),
    ).toMatchObject({ forbidden: true });
    const independentAssignment = await transition(initial, null, recipe(), selfRequest.data, {
      ...access,
      userId: admin,
      email: 'admin@example.invalid',
    });
    expect(independentAssignment).toMatchObject({
      state: { stage: 'cooking', assignee: 'admin@example.invalid' },
      reviewer: admin,
    });
    if ('state' in independentAssignment) {
      const afterRoleChange = await transition(
        independentAssignment.state,
        admin,
        recipe(),
        reviewRequest.parse({ ...cooking, expectedVersion: 5 }),
        { ...access, userId: admin, role: 'reviewer', platformAdmin: false },
      );
      expect(afterRoleChange).toMatchObject({
        state: { stage: 'translation', cooking: { by: admin } },
      });
      if ('state' in afterRoleChange)
        expect(afterRoleChange.state.cooking).not.toHaveProperty('selfApproved');
    }
  });

  it('blocks skipping stages, misassigned decisions and reassignment without cancellation', async () => {
    const { initial, assigned, chef, editor } = fixture();
    for (const [state, payload, access] of [
      [initial, { ...assignment, action: 'requestLanguage' }, editor],
      [assigned, approval, chef],
      [assigned, cooking, editor],
      [assigned, assignment, editor],
      [assigned, { action: 'cancel' }, chef],
      [initial, cooking, chef],
    ] as const) {
      const res = await transition(
        state,
        cook,
        recipe(),
        reviewRequest.parse({ ...payload, expectedVersion: 2 }),
        access,
      );
      expect(res).toHaveProperty('message');
    }
    const canceled = await transition(
      assigned,
      cook,
      recipe(),
      { action: 'cancel', expectedVersion: 2 },
      editor,
    );
    expect(canceled).toMatchObject({ state: { stage: 'draft', assignee: null }, reviewer: null });
  });

  it('returns a cooking report including evidence, and keeps cooking when returning a translation', async () => {
    const { assigned, translated, chef } = fixture();
    const note = 'Die Anleitung ist unklar.';
    const result = await transition(
      assigned,
      cook,
      recipe(),
      { action: 'return', expectedVersion: 2, note, photo: image, minutes: 12, portions: 2 },
      chef,
    );
    expect(result).toMatchObject({
      reviewer: null,
      state: {
        stage: 'draft',
        feedback: {
          kind: 'cooking',
          photo: image,
          minutes: 12,
          portions: 2,
          note,
          version: 2,
          by: cook,
        },
      },
    });
    const returned = await transition(
      { ...translated, stage: 'language' },
      cook,
      recipe(),
      { action: 'return', expectedVersion: 4, note },
      chef,
    );
    expect(returned).toMatchObject({
      reviewer: null,
      state: {
        stage: 'translation',
        cooking: translated.cooking,
        feedback: { kind: 'language', note, version: 4 },
      },
    });
    const selfReturned = await transition(
      { ...assigned, contributors: [owner, cook] },
      cook,
      recipe(),
      { action: 'return', expectedVersion: 2, note },
      { ...chef, role: 'admin', platformAdmin: true },
    );
    expect(selfReturned).toMatchObject({ state: { feedback: { by: cook } } });
    if ('state' in selfReturned)
      expect(selfReturned.state.feedback).not.toHaveProperty('selfApproved');
  });

  it('allows only administrators to reopen a completed review with a reason', async () => {
    const { approved, editor } = fixture();
    const reason = 'Die tatsächliche Portionsgröße muss noch einmal geprüft werden.';
    const access = { ...editor, userId: admin, role: 'admin' };
    const reopen = { action: 'reopenCooking', note: reason, expectedVersion: 5 } as const;
    expect(reviewRequest.safeParse({ ...reopen, note: ' ' }).success).toBe(false);
    expect(await transition(approved, null, recipe(), reopen, editor)).toMatchObject({
      forbidden: true,
    });
    expect(await transition(approved, null, recipe(), reopen, access)).toMatchObject({
      state: {
        stage: 'draft',
        language: null,
        cooking: null,
        feedback: { kind: 'cooking', note: reason, by: admin },
      },
    });
    expect(
      await transition(approved, null, recipe(), { ...reopen, action: 'reopenLanguage' }, access),
    ).toMatchObject({
      state: { stage: 'translation', language: null, cooking: approved.cooking },
    });
  });

  it('preserves both decisions on sorting, only cooking on English edits and neither on recipe edits', () => {
    const { approved } = fixture();
    const next = recipe();
    next.components[0].items.reverse();
    expect(afterEdit(approved, recipe(), next, owner)).toMatchObject({
      stage: 'approved',
      language: approved.language,
      cooking: approved.cooking,
    });
    next.images[0].altEn = 'Porridge with banana';
    expect(afterEdit(approved, recipe(), next, owner)).toMatchObject({
      stage: 'translation',
      language: null,
      cooking: approved.cooking,
    });
    next.steps[0].timerMinutes = 12;
    expect(afterEdit(approved, recipe(), next, owner)).toMatchObject({
      stage: 'draft',
      language: null,
      cooking: null,
    });
  });
});

const config = {
  ASSETS: { fetch: jest.fn() },
  SUPABASE_URL: 'https://project.example.invalid',
  SUPABASE_PUBLISHABLE_KEY: 'test-public',
  SUPABASE_SECRET_KEY: 'test-private',
};
const request = (data: unknown, path = '/review') =>
  worker.fetch(
    new Request('https://scrappy.tozzi-test.de/api/admin/recipes/' + recipeId + path, {
      method: path ? 'POST' : 'PUT',
      headers: { Authorization: 'Bearer staff-session', 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }),
    config,
  );
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
function session(
  role: string,
  id: string,
  state: Review,
  options: { platformAdmin?: boolean; email?: string } = {},
) {
  const email = options.email ?? id + '@example.invalid';
  const current = {
    recipe_id: recipeId,
    version: 7,
    owner_id: owner,
    author_id: owner,
    reviewer_id: state.assignee ? (state.assignee === email ? id : cook) : null,
    document: { ...recipe(), review: state },
    created_at: '2026-12-31T12:00:00Z',
  };
  const fetch = jest
    .spyOn(global, 'fetch')
    .mockResolvedValueOnce(
      json({
        id,
        email,
        app_metadata: {
          recipe_role: role,
          ...(options.platformAdmin ? { platform_role: 'supa-admin' } : {}),
        },
      }),
    )
    .mockResolvedValueOnce(json([current]));
  return { fetch, current };
}
afterEach(() => jest.restoreAllMocks());
const visibleProducts = () =>
  json(recipe().components[0].items.map((item) => ({ id: item.productId })));

describe('catalog publication', () => {
  it('keeps approvals when an older editor omitted the optional weight', () => {
    const before = recipe();
    const after = recipe();
    after.components[0].items[0].grams = null;
    expect(afterEdit(fixture().approved, before, after, owner).stage).toBe('approved');
    after.components[0].items[1].grams = 415;
    expect(afterEdit(fixture().approved, before, after, owner).stage).toBe('draft');
  });
  const send = { action: 'publish', expectedVersion: 7, languages: ['de', 'en'] } as const;
  const live: Publication = { status: 'published', languages: ['de', 'en'], publishedVersion: 5 };
  function change(
    input: unknown,
    review = fixture().approved,
    publication = unpublished,
    document = recipe(),
    access = { userId: '', platformAdmin: false },
  ) {
    return publicationChange(
      { review, publication, document },
      publicationRequest.parse(input),
      access,
    );
  }
  it('accepts only explicit selections with a German original', () => {
    for (const languages of [[], ['en'], ['de', 'de'], ['de', 'fr'], undefined]) {
      expect(publicationRequest.safeParse({ ...send, languages }).success).toBe(false);
    }
    expect(publicationRequest.safeParse({ ...send, document: recipe() }).success).toBe(false);
    expect(change(send, fixture().initial)).toHaveProperty('message');
    expect(change(send, fixture().translated)).toHaveProperty('message');
    expect(change({ ...send, languages: ['de'] }, fixture().translated)).toMatchObject({
      state: { languages: ['de'], publishedVersion: 7 },
    });
    expect(change(send)).toMatchObject({ state: { languages: ['de', 'en'], status: 'published' } });
  });
  it('lets only the current platform administrator publish their own review', () => {
    const selfCooking: Review = {
      ...fixture().approved,
      contributors: [owner, admin],
      cooking: { ...fixture().approved.cooking!, by: admin, selfApproved: true },
    };
    expect(
      change(send, selfCooking, unpublished, recipe(), { userId: admin, platformAdmin: true }),
    ).toMatchObject({
      state: { status: 'published', languages: ['de', 'en'] },
    });
    expect(
      change(send, selfCooking, unpublished, recipe(), { userId: admin, platformAdmin: false }),
    ).toMatchObject({
      message: expect.stringContaining('aktuelle Plattformrolle'),
    });
    expect(
      change(send, selfCooking, unpublished, recipe(), { userId: cook, platformAdmin: false }),
    ).toMatchObject({ state: { status: 'published' } });
    const selfLanguage: Review = {
      ...fixture().approved,
      contributors: [owner, admin],
      language: { ...fixture().approved.language!, by: admin, selfApproved: true },
    };
    expect(
      change(send, selfLanguage, unpublished, recipe(), { userId: admin, platformAdmin: true }),
    ).toMatchObject({
      state: { languages: ['de', 'en'] },
    });
    expect(
      change(send, selfLanguage, unpublished, recipe(), { userId: admin, platformAdmin: false }),
    ).toHaveProperty('message');
    expect(
      change({ ...send, languages: ['de'] }, selfLanguage, unpublished, recipe(), {
        userId: admin,
        platformAdmin: false,
      }),
    ).toMatchObject({ state: { languages: ['de'] } });
  });
  it('preserves the published version when withdrawing only English or restoring a draft', () => {
    const action = (action: string) => ({ action, expectedVersion: 7 });
    expect(change(action('withdrawEnglish'), fixture().assigned, live)).toEqual({
      state: { ...live, languages: ['de'] },
    });
    expect(change(action('withdraw'), fixture().assigned, live)).toMatchObject({
      state: { status: 'withdrawn', publishedVersion: null },
    });
    expect(change(action('archive'), fixture().assigned, live)).toHaveProperty('message');
    expect(change({ ...action('restore'), sourceVersion: 4 }, fixture().approved, live)).toEqual({
      state: live,
    });
    expect(change({ ...action('restore'), sourceVersion: 7 })).toHaveProperty('message');
    const archived: Publication = { ...unpublished, status: 'archived' };
    expect(change(send, fixture().approved, archived)).toHaveProperty('message');
    expect(change(action('unarchive'), fixture().approved, archived)).toEqual({
      state: unpublished,
    });
  });
  it('requires an explicit weight for volumes and uses mass units without guessing', () => {
    const doc = recipe();
    const [oats, milk] = doc.components[0].items;
    oats.unit = 'kg';
    oats.quantity = 1.25;
    expect(catalogContent(doc, 'de').components[0].items.map((i) => i.grams)).toEqual([1250, 412]);
    oats.unit = 'g';
    oats.quantity = 100;
    delete milk.grams;
    expect(change(send, fixture().approved, unpublished, doc)).toMatchObject({
      message: expect.stringContaining('Vollmilch'),
    });
  });
  it('projects only selected texts, stable keys, partial quantities and step images', () => {
    const doc = recipe();
    doc.images[0].stepKey = 'boil';
    const de = catalogContent(doc, 'de');
    const en = catalogContent(doc, 'en');
    expect(de.steps[0].text).toContain('100 g Haferflocken');
    expect(en.steps[0].text).toContain('100 g Rolled oats');
    expect(en.components[0].items[1].productId).toBe(de.components[0].items[1].productId);
    expect(en.images[0].stepKey).toBe(de.steps[0].key);
    expect(en.steps[0].segments[1]).toEqual(de.steps[0].segments[1]);
    expect(JSON.stringify(de)).not.toContain('Whole milk');
    expect(JSON.stringify(en)).not.toContain('Vollmilch');
  });
  it('keeps reference lines and singular units from the reviewed preview', () => {
    const doc = recipe();
    doc.components[0].items[0].unit = 'package';
    doc.steps[0].segments[1] = { type: 'ingredient', itemKey: 'flakes', quantity: 1 };
    expect(catalogContent(doc, 'de').steps[0].text).toBe(
      'In der Milch aufkochen.\n1 Packung Haferflocken\nVollmilch',
    );
    expect(catalogContent(doc, 'en').steps[0].text).toBe(
      'Bring to a boil in the milk.\n1 pack Rolled oats\nWhole milk',
    );
  });
  it.each(['editor', 'reviewer'])(
    'blocks publication by %s before catalog writes',
    async (role) => {
      const { fetch } = session(role, owner, fixture().approved);
      expect((await request(send, '/publication')).status).toBe(403);
      expect(fetch.mock.calls.every(([, options]) => options?.method !== 'POST')).toBe(true);
    },
  );
  it('refuses stale publication without staging images', async () => {
    const { fetch } = session('admin', admin, fixture().approved);
    expect((await request({ ...send, expectedVersion: 6 }, '/publication')).status).toBe(409);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('stops before the transaction when catalog image storage fails', async () => {
    const { fetch } = session('admin', admin, fixture().approved);
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response())
      .mockResolvedValueOnce(json({}, 404))
      .mockResolvedValueOnce(new Response(new Uint8Array([255, 216, 255])))
      .mockResolvedValueOnce(json({}, 503))
      .mockResolvedValueOnce(json({}, 404));
    const res = await request(send, '/publication');
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ error: 'image_transfer_failed' });
    expect(fetch.mock.calls.some(([url]) => String(url).includes('/rpc/'))).toBe(false);
  });
  it.each([401, 403])(
    'blocks publication when access changes during image transfer (%i)',
    async (status) => {
      const { fetch } = session('admin', admin, fixture().approved);
      fetch
        .mockResolvedValueOnce(visibleProducts())
        .mockResolvedValueOnce(new Response())
        .mockResolvedValueOnce(new Response())
        .mockResolvedValueOnce(
          status === 401
            ? json({}, 401)
            : json({ id: admin, app_metadata: { recipe_role: 'editor' } }),
        );
      const res = await request(send, '/publication');
      expect(res.status).toBe(status);
      expect(fetch.mock.calls.some(([url]) => String(url).includes('/rpc/'))).toBe(false);
    },
  );
  it('publishes a self-approved recipe only while that same user has the platform role', async () => {
    const selfApproved: Review = {
      ...fixture().approved,
      contributors: [owner, admin],
      cooking: { ...fixture().approved.cooking!, by: admin, selfApproved: true },
      language: { ...fixture().approved.language!, by: admin, selfApproved: true },
    };
    const { fetch, current } = session('disabled', admin, selfApproved, {
      platformAdmin: true,
      email: platformAdminEmail,
    });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(
        json({
          id: admin,
          email: platformAdminEmail,
          app_metadata: { recipe_role: 'disabled', platform_role: 'supa-admin' },
        }),
      )
      .mockImplementationOnce(async (url, options) => {
        expect(String(url)).toContain('/rpc/apply_recipe_publication');
        const { p_entry } = JSON.parse(String(options?.body));
        return json([{ ...current, ...p_entry, created_at: '2026-12-31T12:00:00Z' }]);
      });
    const result = await request(send, '/publication');
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      publication: { status: 'published', languages: ['de', 'en'] },
    });
  });
  it('blocks self-publication after demotion while preserving the saved approval', async () => {
    const selfApproved: Review = {
      ...fixture().approved,
      contributors: [owner, admin],
      cooking: { ...fixture().approved.cooking!, by: admin, selfApproved: true },
    };
    const { fetch } = session('admin', admin, selfApproved, { email: platformAdminEmail });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(new Response(null));
    const result = await request({ ...send, languages: ['de'] }, '/publication');
    expect(result.status).toBe(422);
    expect(await result.json()).toMatchObject({ error: 'publication_rejected' });
    expect(fetch.mock.calls.some(([url]) => String(url).includes('/rpc/'))).toBe(false);
  });
  it('writes one atomic transaction with a private audit record and separate catalog texts', async () => {
    const { fetch, current } = session('admin', admin, fixture().approved);
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response())
      .mockResolvedValueOnce(new Response())
      .mockResolvedValueOnce(json({ id: admin, app_metadata: { recipe_role: 'admin' } }))
      .mockImplementationOnce(async (url, options) => {
        expect(String(url)).toContain('/rpc/apply_recipe_publication');
        const { p_entry, p_locales } = JSON.parse(String(options?.body));
        expect(p_entry).toMatchObject({
          version: 8,
          author_id: admin,
          document: { event: 'publish', publication: { publishedVersion: 7 } },
        });
        expect(p_locales.de).not.toHaveProperty('review');
        expect(p_locales.en.title).toBe('Banana porridge');
        return json([{ ...current, ...p_entry }]);
      });
    const res = await request(send, '/publication');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      publication: { status: 'published', languages: ['de', 'en'] },
    });
    expect(fetch).toHaveBeenCalledTimes(7);
  });
});

describe('recipe review API', () => {
  it('assigns a self review only from the verified platform-admin session', async () => {
    const ownReview = { ...fixture().initial, contributors: [owner, admin] };
    const { fetch } = session('disabled', admin, ownReview, {
      platformAdmin: true,
      email: platformAdminEmail,
    });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(
        json({
          id: admin,
          email: platformAdminEmail,
          app_metadata: { recipe_role: 'disabled', platform_role: 'supa-admin' },
        }),
      )
      .mockImplementationOnce(async (_, init) =>
        json([{ ...JSON.parse(String(init?.body)), created_at: '2026-12-31T12:00:00Z' }], 201),
      );
    const result = await request({ action: 'requestCooking', expectedVersion: 7, self: true });
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      review: {
        stage: 'cooking',
        assignee: platformAdminEmail,
        canDecide: true,
      },
    });
    expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
      reviewer_id: admin,
      document: { review: { stage: 'cooking', assignee: platformAdminEmail } },
    });
  });

  it('requires the current platform role again before a self decision is saved', async () => {
    const ownAssignment: Review = {
      ...fixture().assigned,
      assignee: platformAdminEmail,
      contributors: [owner, admin],
    };
    const { fetch } = session('admin', admin, ownAssignment, {
      platformAdmin: true,
      email: platformAdminEmail,
    });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(
        json({ id: admin, email: platformAdminEmail, app_metadata: { recipe_role: 'admin' } }),
      );
    const result = await request({ ...cooking, expectedVersion: 7 });
    expect(result.status).toBe(403);
    expect(await result.json()).toEqual({ error: 'platform_admin_required' });
    expect(fetch.mock.calls.every(([, options]) => options?.method !== 'POST')).toBe(true);
  });

  it('records an explicit self-approval after the current platform role check', async () => {
    const ownAssignment: Review = {
      ...fixture().assigned,
      assignee: platformAdminEmail,
      contributors: [owner, admin],
    };
    const { fetch, current } = session('disabled', admin, ownAssignment, {
      platformAdmin: true,
      email: platformAdminEmail,
    });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(
        json({
          id: admin,
          email: platformAdminEmail,
          app_metadata: { recipe_role: 'disabled', platform_role: 'supa-admin' },
        }),
      )
      .mockImplementationOnce(async (_, init) =>
        json(
          [{ ...current, ...JSON.parse(String(init?.body)), created_at: '2026-12-31T12:00:00Z' }],
          201,
        ),
      );
    const result = await request({ ...cooking, expectedVersion: 7 });
    expect(result.status).toBe(200);
    expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
      document: {
        review: { stage: 'translation', cooking: { by: admin, selfApproved: true } },
      },
    });
  });

  it('checks role revocation before a pending decision reaches the database', async () => {
    const { fetch } = session('disabled', cook, fixture().assigned);
    expect((await request({ ...cooking, expectedVersion: 7 })).status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('binds the language decision to the current text while retaining the cooking report', async () => {
    const { translated } = fixture();
    const { fetch } = session('reviewer', cook, {
      ...translated,
      stage: 'language',
      assignee: reviewerEmail,
    });
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockImplementationOnce(async (_, init) =>
        json([{ ...JSON.parse(String(init?.body)), created_at: '2026-12-31T12:00:00Z' }], 201),
      );
    const result = await request({ ...approval, expectedVersion: 7 });
    expect(result.status).toBe(200);
    expect(await result.json()).toMatchObject({
      version: 8,
      review: {
        stage: 'approved',
        assignee: null,
        language: { version: 7 },
        cooking: { version: 2 },
      },
    });
    expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
      reviewer_id: null,
      author_id: cook,
      document: { review: { language: { version: 7, by: cook }, cooking: translated.cooking } },
    });
  });

  it('does not disclose the winner when a simultaneous edit has removed the assignment', async () => {
    const { fetch } = session('reviewer', cook, fixture().assigned);
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockResolvedValueOnce(json({}, 409))
      .mockResolvedValueOnce(json([]));
    const result = await request({ ...cooking, expectedVersion: 7 });
    expect(result.status).toBe(404);
    expect(await result.json()).toEqual({ error: 'not_found' });
    const query = new URL(String(fetch.mock.calls.at(-1)?.[0])).searchParams;
    expect(query.get('reviewer_id')).toBe('eq.' + cook);
  });

  it('looks up only a current reviewer role and never returns auth metadata', async () => {
    const { fetch } = session('editor', owner, fixture().initial);
    fetch
      .mockResolvedValueOnce(
        json({
          users: [{ id: cook, email: reviewerEmail, app_metadata: { recipe_role: 'reviewer' } }],
        }),
      )
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockImplementationOnce(async (_, init) =>
        json([{ ...JSON.parse(String(init?.body)), created_at: '2026-12-31T12:00:00Z' }], 201),
      );
    const res = await request({ ...assignment, expectedVersion: 7 });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({
      version: 8,
      review: { stage: 'cooking', canManage: true, canDecide: false, assignee: reviewerEmail },
    });
    expect(data.draft).not.toHaveProperty('review');
    expect(data.review).not.toHaveProperty('contributors');
    expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
      reviewer_id: cook,
      author_id: owner,
    });
  });
  it.each(['disabled', 'editor', null])(
    'rejects an address without an active review role (%s)',
    async (role) => {
      const { fetch } = session('editor', owner, fixture().initial);
      fetch.mockResolvedValueOnce(
        json({ users: [{ id: cook, email: reviewerEmail, app_metadata: { recipe_role: role } }] }),
      );
      expect((await request({ ...assignment, expectedVersion: 7 })).status).toBe(422);
      expect(fetch).toHaveBeenCalledTimes(3);
    },
  );
  it('saves a decision as a new immutable version, bound to the reviewed version', async () => {
    const { fetch } = session('reviewer', cook, fixture().assigned);
    fetch
      .mockResolvedValueOnce(visibleProducts())
      .mockResolvedValueOnce(new Response(null))
      .mockImplementationOnce(async (_, init) =>
        json([{ ...JSON.parse(String(init?.body)), created_at: '2026-12-31T12:00:00Z' }], 201),
      );
    const res = await request({ ...cooking, expectedVersion: 7 });
    expect(res.status).toBe(200);
    expect(JSON.parse(String(fetch.mock.calls.at(-1)?.[1]?.body))).toMatchObject({
      author_id: cook,
      reviewer_id: null,
      version: 8,
      document: {
        review: { stage: 'translation', cooking: { by: cook, version: 7, minutes: 12 } },
      },
    });
    expect(await res.json()).toMatchObject({
      review: { stage: 'translation', canDecide: false, cooking: { version: 7 } },
    });
  });
  it('rejects a stale decision without writing', async () => {
    const { fetch } = session('reviewer', cook, fixture().assigned);
    const res = await request({ ...cooking, expectedVersion: 6 });
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      current: { version: 7, review: { stage: 'cooking' } },
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('does not trust workflow data inside editable fields', async () => {
    const { fetch } = session('admin', admin, fixture().initial);
    const res = await request(
      { draft: { ...recipe(), review: fixture().approved }, expectedVersion: 7 },
      '',
    );
    expect(res.status).toBe(400);
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it('requires the private photo of the current reviewer and version', async () => {
    const { fetch } = session('reviewer', cook, fixture().assigned);
    fetch.mockResolvedValueOnce(json({}, 404));
    const res = await request({ ...cooking, photo: image, expectedVersion: 7 });
    expect(res.status).toBe(422);
    expect(new URL(String(fetch.mock.calls[2][0])).pathname).toContain(
      '/' + recipeId + '/reviews/7/' + cook + '/' + image,
    );
    expect(fetch.mock.calls[2][1]?.method).toEqual('HEAD');
  });
  it('blocks approval when a linked product has disappeared', async () => {
    const { fetch } = session('reviewer', cook, fixture().assigned);
    fetch.mockResolvedValueOnce(json([]));
    const res = await request({ ...cooking, expectedVersion: 7 });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: 'product_missing' });
    expect(fetch).toHaveBeenCalledTimes(3);
  });
  it('blocks language approval when a private image is missing', async () => {
    const { fetch } = session('reviewer', cook, {
      ...fixture().translated,
      stage: 'language',
      assignee: reviewerEmail,
    });
    fetch.mockResolvedValueOnce(visibleProducts()).mockResolvedValueOnce(json({}, 404));
    const res = await request({ ...approval, expectedVersion: 7 });
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ error: 'image_missing' });
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});

it('sperrt ungeklärte Bildrechte und bewahrt die öffentlichen Bildnachweise', () => {
  const doc = recipe();
  const credits = {
    author: 'Lina',
    sourceUrl: 'https://bilder.example.org/porridge.jpg',
    sourcePageUrl: 'https://bilder.example.org/rezept',
    licenseUrl: 'https://bilder.example.org/lizenz',
    attributionRequired: true,
  };
  Object.assign(doc.images[0], credits, { rightsConfirmed: false });
  expect(reviewIssues(doc, true)).toEqual([
    expect.stringContaining('Nutzungsrechte'),
    expect.stringContaining('Namensnennung'),
  ]);
  const publish = () =>
    publicationChange(
      { publication: unpublished, review: fixture().approved, document: doc },
      { action: 'publish', expectedVersion: 5, languages: ['de', 'en'] },
    );
  expect(publish()).toHaveProperty('message');
  doc.images[0].rightsConfirmed = true;
  expect(publish()).toHaveProperty('message');
  doc.images[0].attributionText = 'Foto von Lina';
  expect(publish()).toHaveProperty('state');
  for (const locale of ['de', 'en'] as const) {
    const photo = catalogContent(doc, locale).images[0];
    expect(photo).toMatchObject({ ...credits, attributionText: 'Foto von Lina' });
    expect(photo).not.toHaveProperty('rightsConfirmed');
  }
});
