import { z } from 'zod';
import { lasagnaProducts } from '../tools/batch-import/lasagna-products';
import {
  applyPilotEditorialCorrections,
  loadPilotRecipes,
} from '../tools/batch-import/pilot-recipes';
import {
  CatalogProblem,
  catalogIdentity,
  details,
  fromCatalog,
  importedDraft,
  parseFile,
} from './recipe-catalog';
import { fileType, ImageProblem, photoCredits, readImportImage } from './recipe-image-import';
import {
  importOpenFoodFactsProduct,
  RecipeProductsError,
  searchOpenFoodFacts,
  searchRecipeCatalog,
} from './recipe-products';
import {
  catalogContent,
  currentUserSelfApproved,
  publicationChange,
  publicationRequest,
  publicationState,
  unpublished,
} from './recipe-publication';
import {
  afterEdit,
  canDecide,
  displayReview,
  photoKey as imageKey,
  initialReview,
  type Review,
  reviewRequest,
  reviewState,
  transition,
} from './recipe-review';

const key = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const text = z.string().max(2000);
const amount = z.number().positive().max(99999999.99).multipleOf(0.01).nullable();
const minutes = z.int().positive().max(10080).nullable();
const item = z.strictObject({
  key,
  ingredientName: text,
  ingredientNameEn: text,
  productId: z.uuid().nullable(),
  quantity: amount,
  grams: amount.optional(),
  unit: z.enum(['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion']),
  optional: z.boolean(),
  note: text,
  noteEn: text,
});
const segment = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('text'), de: text, en: text }),
  z.strictObject({
    type: z.literal('ingredient'),
    itemKey: key,
    quantity: amount,
    referenceOnly: z.literal(true).optional(),
  }),
]);
export const draft = z
  .strictObject({
    base: z.strictObject({
      title: z.string().max(200),
      titleEn: z.string().max(200),
      instructions: text.optional(),
      instructionsEn: text.optional(),
      defaultServings: z.int().positive().max(10000),
      prepTimeMinutes: minutes,
      cookTimeMinutes: minutes,
      source: text,
      license: text,
    }),
    components: z
      .array(
        z.strictObject({
          key,
          name: text,
          nameEn: text,
          servingGrams: amount.optional(),
          items: z.array(item).max(200),
        }),
      )
      .max(50),
    steps: z
      .array(z.strictObject({ key, timerMinutes: minutes, segments: z.array(segment).max(500) }))
      .max(200),
    images: z
      .array(
        z.strictObject({
          key: imageKey,
          stepKey: key.nullable(),
          source: text,
          license: text,
          alt: text,
          altEn: text,
          ...photoCredits,
        }),
      )
      .max(100),
  })
  .refine((value) => {
    const items = value.components.flatMap((group) => group.items);
    const itemKeys = new Set(items.map((i) => i.key));
    const stepKeys = new Set(value.steps.map((s) => s.key));
    return (
      itemKeys.size === items.length &&
      stepKeys.size === value.steps.length &&
      new Set(value.components.map((c) => c.key)).size === value.components.length &&
      new Set(value.images.map((i) => i.key)).size === value.images.length &&
      value.images.every((img) => img.stepKey === null || stepKeys.has(img.stepKey)) &&
      value.steps.every((s) =>
        s.segments.every((part) => part.type === 'text' || itemKeys.has(part.itemKey)),
      )
    );
  });
export type Draft = z.infer<typeof draft>;
const catalog = z.strictObject({
  externalId: z.string(),
  slug: z.string(),
  importVersion: z.int().positive().optional(),
});
const create = z.strictObject({ draft });
const update = z.strictObject({ draft, expectedVersion: z.int().positive().max(2147483646) });
const row = z
  .object({
    recipe_id: z.uuid(),
    version: z.int(),
    owner_id: z.uuid(),
    reviewer_id: z.uuid().nullable(),
    author_id: z.uuid(),
    document: draft.safeExtend({
      catalog: catalog.optional(),
      review: reviewState.optional(),
      publication: publicationState.optional(),
      event: z.string().optional(),
      sourceVersion: z.int().positive().optional(),
    }),
    created_at: z.string(),
  })
  .transform(({ document, ...record }) => {
    const { review, publication, event, sourceVersion, catalog, ...fields } = document;
    return {
      ...record,
      catalog,
      publication: publication ?? unpublished,
      event: event ?? review?.event ?? 'edit',
      sourceVersion,
      document: fields,
      review: review ?? initialReview(record.owner_id, record.author_id),
    };
  });
type Row = z.infer<typeof row>;
type Access = {
  imageHosts?: string;
  url: string;
  secretKey: string;
  userId: string;
  email: string | null;
  role: 'editor' | 'reviewer' | 'admin';
  platformAdmin: boolean;
  findReviewer: (email: string) => Promise<string | null>;
  recheckPublisher: () => Promise<Response | null>;
  recheckPlatformAdmin: () => Promise<Response | null>;
};

function result(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      Vary: 'Authorization',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
const badRequest = () => result({ error: 'invalid_draft' }, 400);
const missing = () => result({ error: 'not_found' }, 404);
const denied = () => result({ error: 'recipe_access_required' }, 403);
function present(r: Row, access: Access) {
  const review = displayReview(r.review, r.reviewer_id, access, r.document);
  if (r.publication.status === 'archived') review.canManage = false;
  return {
    id: r.recipe_id,
    version: r.version,
    draft: r.document,
    updatedAt: r.created_at,
    publication: r.publication,
    review,
  };
}

async function service(access: Access, path: string, options: RequestInit = {}) {
  return fetch(new URL(path, access.url), {
    ...options,
    cache: 'no-store',
    headers: { apikey: access.secretKey, ...options.headers },
  });
}

async function readRows(access: Access, table: string, params: Record<string, string>) {
  const response = await service(access, '/rest/v1/' + table + '?' + new URLSearchParams(params));
  if (!response.ok) throw new Error('read_failed');
  return response.json();
}

function scope(access: Access): Record<string, string> {
  if (access.role === 'admin') return {};
  return { [access.role === 'editor' ? 'owner_id' : 'reviewer_id']: 'eq.' + access.userId };
}
async function current(access: Access, id: string) {
  const rows = await readRows(access, 'recipe_editor_drafts', {
    ...scope(access),
    recipe_id: 'eq.' + id,
  });
  return z.array(row).max(1).parse(rows)[0] ?? null;
}

function page(url: URL) {
  const offset = url.searchParams.get('offset') ?? '0';
  if (!/^\d{1,7}$/.test(offset)) throw new CatalogProblem('Ungültige Seite.');
  return { limit: '500', offset };
}
async function catalogList(access: Access, url: URL) {
  const archived = url.searchParams.get('archived') === '1';
  const records = z
    .array(
      catalogIdentity.extend({
        title: z.string(),
        cook_time_minutes: z.number().nullable(),
        catalog_recipe_images: z.array(z.object({ storage_path: z.string().nullable() })),
      }),
    )
    .parse(
      await readRows(access, 'catalog_recipes', {
        ...page(url),
        select:
          'id,external_id,slug,title,status,cook_time_minutes,catalog_recipe_images(storage_path)',
        status: archived ? 'eq.archived' : 'neq.archived',
        order: 'id.asc',
      }),
    );
  let archiveCount: number | undefined;
  if (!archived && !url.searchParams.has('offset')) {
    const count = await service(access, '/rest/v1/catalog_recipes?select=id&status=eq.archived', {
      method: 'HEAD',
      headers: { Prefer: 'count=exact' },
    });
    const total = count.headers.get('content-range')?.split('/')[1];
    if (count.ok && total && /^\d+$/.test(total)) archiveCount = Number(total);
  }
  return result({
    archiveCount,
    imageHosts:
      !archived && !url.searchParams.has('offset')
        ? (access.imageHosts ?? '')
            .toLowerCase()
            .split(',')
            .map((name) => name.trim())
            .filter(Boolean)
        : undefined,
    recipes: records.map((r) => ({
      id: r.id,
      externalId: r.external_id,
      title: r.title,
      publicationStatus: r.status === 'draft' ? 'unpublished' : r.status,
      cookTimeMinutes: r.cook_time_minutes,
      hasCover: r.catalog_recipe_images.some((p) => p.storage_path),
    })),
  });
}
async function storedImage(access: Access, path: string, externalId: string, cover: boolean) {
  const segments = path.split('/');
  if (segments.some((s) => !s || s === '.' || s === '..'))
    throw new CatalogProblem('Ungültiger Bildpfad.');
  let image = await service(
    access,
    '/storage/v1/object/recipe-catalog/' + segments.map(encodeURIComponent).join('/'),
  );
  if (
    !image.ok &&
    cover &&
    externalId.startsWith('template:') &&
    z.uuid().safeParse(externalId.slice(9)).success
  )
    image = await service(
      access,
      '/storage/v1/object/recipe-covers/templates/' + externalId.slice(9) + '.jpg',
    );
  return image;
}
async function catalogCover(access: Access, id: string) {
  const [record] = z
    .array(
      z.object({
        external_id: z.string(),
        catalog_recipe_images: z.array(z.object({ storage_path: z.string().nullable() })),
      }),
    )
    .parse(
      await readRows(access, 'catalog_recipes', {
        id: 'eq.' + id,
        select: 'external_id,catalog_recipe_images(storage_path)',
        'catalog_recipe_images.order': 'position.asc',
        'catalog_recipe_images.storage_path': 'not.is.null',
        'catalog_recipe_images.limit': '1',
      }),
    );
  const path = record?.catalog_recipe_images[0]?.storage_path;
  if (!path) return missing();
  const response = await storedImage(access, path, record.external_id, true);
  if (!response.ok) return missing();
  return new Response(response.body, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      Vary: 'Authorization',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
async function catalogDocument(
  access: Access,
  recipe: Parameters<typeof importedDraft>[0],
  english?: Parameters<typeof importedDraft>[1],
) {
  const ids = [
    ...new Set(
      recipe.components.flatMap((g) => g.items.flatMap((i) => (i.productId ? [i.productId] : []))),
    ),
  ];
  const names = new Map<string, string>();
  for (let i = 0; i < ids.length; i += 100) {
    const rows = z.array(z.object({ id: z.uuid(), name: z.string() })).parse(
      await readRows(access, 'products', {
        select: 'id,name',
        moderation_hidden_at: 'is.null',
        id: 'in.(' + ids.slice(i, i + 100).join(',') + ')',
      }),
    );
    for (const row of rows) names.set(row.id, row.name);
  }
  return draft.parse(importedDraft(recipe, english, names));
}
type Identity = z.infer<typeof catalogIdentity>;
async function adopt(
  access: Access,
  record: Identity,
  doc: Draft,
  restore: boolean,
  withImages = false,
) {
  const { id, external_id: externalId, slug, status } = record;
  const refused = await access.recheckPublisher();
  if (refused) return refused;
  const publication: Row['publication'] =
    status === 'published'
      ? { status, publishedVersion: null, languages: ['de'] }
      : status === 'archived'
        ? { ...unpublished, status }
        : unpublished;
  const review = initialReview(access.userId, access.userId);
  const saved = await appendVersion(
    access,
    null,
    id,
    draft.parse(doc),
    review,
    null,
    undefined,
    {
      externalId,
      slug,
      importVersion: withImages ? (restore && status === 'archived' ? 2 : 1) : undefined,
    },
    publication,
  );
  if (!saved.ok || status !== 'archived' || !restore) return saved;
  const latest = await current(access, id);
  if (!latest || latest.version !== 1) return result({ error: 'version_conflict' }, 409);
  return appendVersion(access, latest, id, latest.document, latest.review, null, {
    event: 'unarchive',
    publication: unpublished,
    sourceVersion: 1,
  });
}
async function openCatalog(access: Access, id: string) {
  const existing = await current(access, id);
  if (existing) return result(present(existing, access));
  const [record] = z.array(details).parse(
    await readRows(access, 'catalog_recipes', {
      id: 'eq.' + id,
      select:
        '*,catalog_recipe_components(*),catalog_recipe_component_items(*),catalog_recipe_steps(*),catalog_recipe_step_ingredients(*),catalog_recipe_images(*),catalog_recipe_step_images(*)',
    }),
  );
  if (!record) return missing();
  const pilot = loadPilotRecipes().find((p) => p.externalId === record.external_id);
  if (pilot && record.status === 'published') return startPilot(access, pilot.slug);
  const { recipe, photos } = fromCatalog(record);
  const doc = await catalogDocument(access, recipe);
  doc.base.source = record.source_url ?? '';
  if (photos.length > 100) throw new CatalogProblem('Mehr als 100 Bilder.');
  for (const asset of photos) {
    const image = await storedImage(
      access,
      asset.storage_path,
      record.external_id,
      asset.stepKey === null,
    );
    if (!image.ok || Number(image.headers.get('Content-Length')) > 5242880)
      return result({ error: 'image_missing' }, 422);
    const bytes = await image.arrayBuffer();
    const type = fileType(new Uint8Array(bytes));
    if (!type || bytes.byteLength > 5242880) return result({ error: 'invalid_image' }, 422);
    const key = crypto.randomUUID() + '.' + type;
    const copy = await service(access, imagePath(id, key), {
      method: 'POST',
      headers: { 'Content-Type': 'image/' + type },
      body: bytes,
    });
    if (!copy.ok) throw new Error('upload_failed');
    doc.images.push({
      key,
      stepKey: asset.stepKey,
      alt: asset.alt_text ?? '',
      altEn: '',
      source: [asset.source_name, asset.attribution_text].filter(Boolean).join(' · '),
      license: asset.license ?? '',
    });
  }
  return adopt(access, record, doc, false);
}
async function importFile(access: Access, request: Request) {
  if (Number(request.headers.get('Content-Length')) > 512000) return badRequest();
  const body = await request.text();
  if (body.length > 512000) return badRequest();
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return badRequest();
  }
  const { recipe, english, restore, withImages } = parseFile(input);
  const [found] = z
    .array(catalogIdentity)
    .max(1)
    .parse(
      await readRows(access, 'catalog_recipes', {
        external_id: 'eq.' + recipe.externalId,
        select: 'id,slug,external_id,status',
      }),
    );
  const previous = found && found.status !== 'published' ? await current(access, found.id) : null;
  if (
    previous &&
    withImages &&
    previous.catalog?.importVersion === previous.version &&
    previous.publication.status === 'unpublished' &&
    previous.catalog.externalId === recipe.externalId
  ) {
    const expected = await catalogDocument(access, recipe, english);
    if (JSON.stringify(expected) !== JSON.stringify(previous.document))
      throw new CatalogProblem(
        'Die Rezeptdaten haben sich geändert. Öffne den vorhandenen Entwurf.',
      );
    return result(present(previous, access));
  }
  if (found?.status === 'published' || previous)
    return result(
      { error: 'already_imported', message: 'Bereits vorhanden. Öffne das Rezept in der Galerie.' },
      409,
    );
  if (found?.status === 'archived' && !restore)
    throw new CatalogProblem('Bestätige die Rücknahme aus dem Archiv.');
  const doc = await catalogDocument(access, recipe, english);
  if (found) return adopt(access, found, doc, restore, withImages);
  const refused = await access.recheckPublisher();
  if (refused) return refused;
  // Die eindeutige externe Kennung verhindert doppelte Entwürfe bei parallelen Importen.
  const insert = await service(
    access,
    '/rest/v1/catalog_recipes?select=id,slug,external_id,status',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({
        external_id: recipe.externalId,
        slug: recipe.slug,
        title: recipe.title,
        default_servings: recipe.defaultServings,
        status: 'draft',
      }),
    },
  );
  if (insert.status === 409)
    return result(
      { error: 'already_imported', message: 'Kennung oder Kurzname ist schon vergeben.' },
      409,
    );
  if (!insert.ok) throw new Error('import_failed');
  const [reserved] = z
    .array(catalogIdentity)
    .length(1)
    .parse(await insert.json());
  return adopt(access, reserved, doc, false, withImages);
}

async function list(access: Access, url: URL) {
  const rows = await readRows(access, 'recipe_editor_drafts', {
    ...scope(access),
    select:
      'id:recipe_id,importVersion:document->catalog->>importVersion,titleEn:document->base->>titleEn,cookTimeMinutes:document->base->>cookTimeMinutes,cover:document->images->0->>key,coverStep:document->images->0->>stepKey,version,title:document->base->>title,updatedAt:created_at,stage:document->review->>stage,publicationStatus:document->publication->>status,publishedVersion:document->publication->>publishedVersion',
    ...page(url),
    order: 'created_at.desc,recipe_id.asc',
  });
  const recipes = z.array(z.looseObject({ stage: z.string().nullish() })).parse(rows);
  return result({
    ...(access.role === 'admin'
      ? { pilot: loadPilotRecipes().map(({ slug, draft }) => ({ slug, title: draft.base.title })) }
      : {}),
    recipes: recipes.map((item) => ({
      ...item,
      stage: item.stage ?? 'draft',
      publicationStatus: item.publicationStatus ?? 'unpublished',
    })),
  });
}
async function products(access: Access, query: string) {
  return result(await searchRecipeCatalog(access, query));
}
async function pilotLinksMatch(access: Access, id: string, doc: Draft, legacyTemplate: boolean) {
  const read = (table: string, select: string) =>
    readRows(access, table, { select, recipe_id: 'eq.' + id, order: 'position.asc' });
  const [groupRows, itemRows, stepRows, links] = await Promise.all([
    read('catalog_recipe_components', 'id,name,serving_grams'),
    read(
      'catalog_recipe_component_items',
      'id,component_id,product_id,ingredient_name,quantity,unit,grams,optional,note',
    ),
    read('catalog_recipe_steps', 'id,text,timer_minutes'),
    read('catalog_recipe_step_ingredients', 'step_id,item_id'),
  ]);
  const groups = z
    .array(z.object({ id: z.string(), name: z.string(), serving_grams: z.number().nullable() }))
    .parse(groupRows);
  const steps = z
    .array(z.object({ id: z.string(), text: z.string(), timer_minutes: z.number().nullable() }))
    .parse(stepRows);
  if (groups.length !== doc.components.length || steps.length !== doc.steps.length) return false;
  const items = z
    .array(
      z.object({
        id: z.string(),
        component_id: z.string(),
        product_id: z.string().nullable(),
        ingredient_name: z.string().nullable(),
        quantity: z.number().nullable(),
        unit: z.string(),
        grams: z.number(),
        optional: z.boolean(),
        note: z.string().nullable(),
      }),
    )
    .parse(itemRows);
  const keys = new Map<string, string>();
  for (const [index, component] of doc.components.entries()) {
    const group = groups[index];
    const rows = items.filter((item) => item.component_id === group.id);
    if (
      group.name !== component.name ||
      group.serving_grams !== (component.servingGrams ?? null) ||
      rows.length !== component.items.length
    )
      return false;
    for (const [position, item] of component.items.entries()) {
      const row = rows[position];
      if (
        row.product_id !== item.productId ||
        (!item.productId && row.ingredient_name !== item.ingredientName) ||
        row.quantity !== item.quantity ||
        row.unit !== item.unit ||
        row.grams !== item.grams ||
        row.optional !== item.optional ||
        (row.note ?? '') !== item.note
      )
        return false;
      keys.set(row.id, item.key);
    }
  }
  const references = z.array(z.object({ step_id: z.string(), item_id: z.string() })).parse(links);
  return (
    keys.size === items.length &&
    doc.steps.every((step, index) => {
      const row = steps[index];
      const text = step.segments[0];
      const actual = references
        .filter((link) => link.step_id === row.id)
        .map((link) => keys.get(link.item_id));
      const expected = step.segments.flatMap((part) =>
        part.type === 'ingredient' ? [part.itemKey] : [],
      );
      return (
        text.type === 'text' &&
        text.de === row.text &&
        step.timerMinutes === row.timer_minutes &&
        // Die erste Vorlagenversion enthielt noch keine Zuordnungen zu Schritten.
        ((legacyTemplate && references.length === 0) ||
          (actual.length === expected.length && actual.every((key, i) => key === expected[i])))
      );
    })
  );
}

// Ein Barcode kann in einer anderen Umgebung eine andere Produktkennung haben.
// Die Redaktion ergänzt fehlende oder ausgeblendete Produkte vor der Kochprüfung.
async function resolveLasagnaProducts(access: Access, doc: Draft) {
  const products = [...new Set(Object.values(lasagnaProducts))];
  const codes = products.flatMap((p) => (p.barcode ? [p.barcode] : []));
  const ids = products.filter((p) => !p.barcode).map((p) => p.id);
  const rows = z
    .array(z.object({ id: z.uuid(), name: z.string(), barcode: z.string().nullable() }))
    .parse(
      await readRows(access, 'products', {
        select: 'id,name,barcode',
        moderation_hidden_at: 'is.null',
        or: '(barcode.in.(' + codes.join(',') + '),id.in.(' + ids.join(',') + '))',
      }),
    );
  for (const group of doc.components) {
    for (const item of group.items) {
      const target = lasagnaProducts[item.key];
      const product = rows.find((row) =>
        target.barcode
          ? row.barcode === target.barcode
          : row.id === target.id && row.name === target.name && row.barcode === null,
      );
      item.productId = product?.id ?? null;
    }
  }
}

async function startPilot(access: Access, requestedSlug: string) {
  if (access.role !== 'admin') return denied();
  const pilot = loadPilotRecipes().find((entry) => entry.slug === requestedSlug);
  if (!pilot) return missing();
  const { externalId, draft: originalDraft } = pilot;
  const rows = await readRows(access, 'catalog_recipes', {
    select: 'id,slug,title,instructions,default_servings,cook_time_minutes',
    external_id: 'eq.' + externalId,
    status: 'eq.published',
  });
  const [original] = z
    .array(
      z.object({
        id: z.uuid(),
        slug: z.string(),
        title: z.string(),
        instructions: z.string().nullable(),
        default_servings: z.number(),
        cook_time_minutes: z.number().nullable(),
      }),
    )
    .max(1)
    .parse(rows);
  if (!original) return missing();
  const { id, slug } = original;
  const legacyTemplate =
    externalId.startsWith('template:') &&
    slug === pilot.slug + '-' + externalId.slice('template:'.length).split('-')[0];
  if (slug !== pilot.slug && !legacyTemplate) return result({ error: 'catalog_changed' }, 409);
  const existing = await current(access, id);
  if (existing)
    return existing.catalog?.externalId === externalId
      ? result(present(existing, access))
      : badRequest();
  if (
    original.title !== originalDraft.base.title ||
    (original.instructions ?? '') !== (originalDraft.base.instructions ?? '') ||
    original.default_servings !== originalDraft.base.defaultServings ||
    original.cook_time_minutes !== originalDraft.base.cookTimeMinutes ||
    !(await pilotLinksMatch(access, id, originalDraft, legacyTemplate))
  )
    return result({ error: 'catalog_changed' }, 409);

  const { draft: doc, imageAssets } = applyPilotEditorialCorrections(pilot);
  if (pilot.slug === 'mediterrane-gemuese-lasagne-beispiel')
    await resolveLasagnaProducts(access, doc);
  // Der Speicherpfad folgt dem ursprünglichen Schritt, auch nach einer Neuzuordnung.
  for (const asset of imageAssets) {
    const source = pilot.imageAssets.find((image) => image.key === asset.key);
    if (!source) return badRequest();
    const index = originalDraft.steps.findIndex((step) => step.key === source.stepKey);
    if (source.stepKey && index < 0) return badRequest();
    const name = source.stepKey ? 'step-' + (index + 1) + '-1' : 'cover';
    let image = await service(
      access,
      '/storage/v1/object/recipe-catalog/' + slug + '/' + name + '.jpg',
    );
    if (!image.ok && name === 'cover' && externalId.startsWith('template:')) {
      image = await service(
        access,
        '/storage/v1/object/recipe-covers/templates/' + externalId.slice(9) + '.jpg',
      );
    }
    if (!image.ok) return result({ error: 'image_missing' }, 422);
    const bytes = await image.arrayBuffer();
    if (bytes.byteLength > 5242880 || fileType(new Uint8Array(bytes)) !== 'jpeg')
      return result({ error: 'invalid_image' }, 422);
    const key = crypto.randomUUID() + '.jpeg';
    const copy = await service(access, imagePath(id, key), {
      method: 'POST',
      headers: { 'Content-Type': 'image/jpeg' },
      body: bytes,
    });
    if (!copy.ok) throw new Error('upload_failed');
    doc.images.push({
      key,
      stepKey: asset.stepKey,
      alt: asset.alt,
      altEn: asset.altEn,
      source: '',
      license: asset.license ?? '',
    });
  }
  const refused = await access.recheckPublisher();
  if (refused) return refused;
  const review = initialReview(access.userId, access.userId);
  return appendVersion(access, null, id, draft.parse(doc), review, null, undefined, {
    externalId,
    slug,
  });
}

async function save(access: Access, request: Request, existing: Row | null) {
  if (Number(request.headers.get('Content-Length')) > 512000) return badRequest();
  const body = await request.text();
  if (body.length > 512000) return badRequest();
  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return badRequest();
  }
  const parsed = (existing ? update : create).safeParse(input);
  if (!parsed.success) return badRequest();
  if (
    existing &&
    (!('expectedVersion' in parsed.data) || existing.version !== parsed.data.expectedVersion)
  ) {
    return result({ error: 'version_conflict', current: present(existing, access) }, 409);
  }
  const doc = parsed.data.draft;
  if (!existing && doc.images.length) return badRequest();
  const id = existing?.recipe_id ?? crypto.randomUUID();
  const known = new Map(existing?.document.images.map((img) => [img.key, img]));
  for (const img of doc.images) {
    const previous = known.get(img.key);
    if (previous) {
      if (previous.rightsConfirmed !== undefined && img.rightsConfirmed === undefined)
        img.rightsConfirmed = false;
      continue;
    }
    if (existing && existing.catalog?.importVersion === existing.version)
      img.rightsConfirmed = false;
    const check = await service(access, imagePath(id, img.key), { method: 'HEAD' });
    if (!check.ok) return result({ error: 'image_missing' }, 422);
  }
  const review = existing
    ? afterEdit(existing.review, existing.document, doc, access.userId)
    : initialReview(access.userId, access.userId);
  const reviewer = review.assignee ? (existing?.reviewer_id ?? null) : null;
  return appendVersion(access, existing, id, doc, review, reviewer);
}

async function appendVersion(
  access: Access,
  existing: Row | null,
  id: string,
  doc: Draft,
  review: Review,
  reviewer: string | null,
  change?: {
    event: string;
    publication: Row['publication'];
    sourceVersion?: number;
    locales?: Record<string, ReturnType<typeof catalogContent>>;
  },
  binding = existing?.catalog,
  initialPublication?: Row['publication'],
) {
  const entry = {
    recipe_id: id,
    version: (existing?.version ?? 0) + 1,
    owner_id: existing?.owner_id ?? access.userId,
    author_id: access.userId,
    reviewer_id: reviewer,
    document: {
      ...doc,
      catalog: binding,
      review,
      publication:
        change?.publication ??
        existing?.publication ??
        initialPublication ??
        (binding
          ? { status: 'published', publishedVersion: null, languages: ['de'] }
          : unpublished),
      event: change?.event ?? review.event,
      sourceVersion: change?.sourceVersion,
    },
  };
  const commit = change && change.event !== 'restore';
  const response = await service(
    access,
    commit ? '/rest/v1/rpc/apply_recipe_publication' : '/rest/v1/recipe_editor_versions',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(commit ? { p_entry: entry, p_locales: change.locales ?? {} } : entry),
    },
  );
  if (response.status === 409 && binding && !existing)
    return result({ error: 'already_imported' }, 409);
  if (response.status === 409 && existing) {
    const latest = await current(access, id);
    return latest
      ? result({ error: 'version_conflict', current: present(latest, access) }, 409)
      : missing();
  }
  if (!response.ok && commit)
    return result(
      {
        error: 'publication_failed',
        message:
          'Der Katalog konnte die Fassung nicht übernehmen. Der bisherige Stand bleibt erhalten.',
      },
      502,
    );
  if (!response.ok) throw new Error('save_failed');
  const [saved] = z
    .array(row)
    .length(1)
    .parse(await response.json());
  return result(present(saved, access), existing ? 200 : 201);
}

async function checkReferences(access: Access, existing: Row) {
  const ids = [
    ...new Set(
      existing.document.components.flatMap((group) =>
        group.items.map((item) => item.productId).filter((id) => id !== null),
      ),
    ),
  ];
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);
    const products = z.array(z.object({ id: z.uuid() })).parse(
      await readRows(access, 'products', {
        select: 'id',
        id: 'in.(' + batch.join(',') + ')',
        moderation_hidden_at: 'is.null',
      }),
    );
    const visible = new Set(products.map((product) => product.id));
    if (batch.some((id) => !visible.has(id))) {
      return result(
        {
          error: 'product_missing',
          message: 'Mindestens ein verknüpftes Produkt ist nicht mehr verfügbar.',
        },
        422,
      );
    }
  }
  for (const image of existing.document.images) {
    const response = await service(access, imagePath(existing.recipe_id, image.key), {
      method: 'HEAD',
    });
    if (!response.ok)
      return result(
        {
          error: 'image_missing',
          message: 'Ein Rezeptbild fehlt. Prüfe die Bilder vor der Freigabe.',
        },
        422,
      );
  }
  return null;
}

async function reviewAction(access: Access, request: Request, existing: Row) {
  if (Number(request.headers.get('Content-Length')) > 16384) return badRequest();
  const parsed = reviewRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return result(
      { error: 'invalid_review', message: 'Prüfe die Angaben zum Protokoll und zur Entscheidung.' },
      400,
    );
  const input = parsed.data;
  if (input.expectedVersion !== existing.version)
    return result({ error: 'version_conflict', current: present(existing, access) }, 409);
  const next = await transition(
    existing.review,
    existing.reviewer_id,
    existing.document,
    input,
    access,
  );
  if ('message' in next)
    return result(
      { error: 'review_rejected', message: next.message, issues: next.issues },
      next.forbidden ? 403 : 422,
    );
  if ((input.action === 'passCooking' || input.action === 'return') && input.photo) {
    const path = imagePath(
      reviewFolder(existing.recipe_id, existing.version, access.userId),
      input.photo,
    );
    if (!(await service(access, path, { method: 'HEAD' })).ok)
      return result(
        { error: 'image_missing', message: 'Das Ergebnisfoto fehlt. Lade es erneut hoch.' },
        422,
      );
  }
  if (
    input.action === 'requestCooking' ||
    input.action === 'requestLanguage' ||
    input.action === 'passCooking' ||
    input.action === 'passLanguage'
  ) {
    const problem = await checkReferences(access, existing);
    if (problem) return problem;
  }
  const selfReviewAction =
    (input.action === 'requestCooking' || input.action === 'requestLanguage') &&
    input.self === true;
  const selfDecisionAction =
    (input.action === 'passCooking' ||
      input.action === 'passLanguage' ||
      input.action === 'return') &&
    existing.reviewer_id === access.userId &&
    existing.review.contributors.includes(access.userId);
  if (selfReviewAction || selfDecisionAction) {
    const refused = await access.recheckPlatformAdmin();
    if (refused) return refused;
  }
  return appendVersion(
    access,
    existing,
    existing.recipe_id,
    existing.document,
    next.state,
    next.reviewer,
  );
}

async function historicalVersion(access: Access, id: string, version: number) {
  const rows = await readRows(access, 'recipe_editor_versions', {
    ...scope(access),
    recipe_id: 'eq.' + id,
    version: 'eq.' + version,
  });
  return z.array(row).max(1).parse(rows)[0];
}

async function history(access: Access, id: string, before: string | null) {
  if (before !== null && !/^[1-9]\d{0,9}$/.test(before)) return badRequest();
  const values = await readRows(access, 'recipe_editor_versions', {
    ...scope(access),
    recipe_id: 'eq.' + id,
    order: 'version.desc',
    limit: '51',
    ...(before ? { version: 'lt.' + before } : {}),
    select:
      'version,createdAt:created_at,authorId:author_id,title:document->base->>title,action:document->>event,reviewAction:document->review->>event,sourceVersion:document->sourceVersion',
  });
  const rows = z
    .array(
      z.object({
        version: z.int(),
        createdAt: z.string(),
        authorId: z.uuid(),
        title: z.string(),
        action: z.string().nullish(),
        reviewAction: z.string().nullish(),
        sourceVersion: z.int().nullish(),
      }),
    )
    .parse(values);
  const versions = rows.slice(0, 50).map(({ reviewAction, ...entry }) => ({
    ...entry,
    action: entry.action ?? reviewAction ?? 'edit',
  }));
  return result({ versions, nextBefore: rows.length > 50 ? versions[49].version : null });
}

async function stageCatalogImages(access: Access, existing: Row) {
  for (const image of existing.document.images) {
    const path = '/storage/v1/object/recipe-catalog/editor/' + existing.recipe_id + '/' + image.key;
    // Unveränderliche Pfade erlauben Wiederholungen nach einem unterbrochenen Upload.
    if ((await service(access, path, { method: 'HEAD' })).ok) continue;
    const source = await service(access, imagePath(existing.recipe_id, image.key));
    if (!source.ok) return false;
    const bytes = await source.arrayBuffer();
    const type = fileType(new Uint8Array(bytes));
    if (!type || !image.key.endsWith('.' + type)) return false;
    const upload = await service(access, path, {
      method: 'POST',
      headers: { 'Content-Type': 'image/' + type },
      body: bytes,
    });
    if (!upload.ok && !(await service(access, path, { method: 'HEAD' })).ok) return false;
  }
  return true;
}

async function publish(access: Access, request: Request, existing: Row) {
  if (access.role !== 'admin') return denied();
  if (Number(request.headers.get('Content-Length')) > 4096) return badRequest();
  const parsed = publicationRequest.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return result(
      { error: 'invalid_publication', message: 'Prüfe die Aktion und die ausgewählten Sprachen.' },
      400,
    );
  const input = parsed.data;
  if (input.expectedVersion !== existing.version)
    return result({ error: 'version_conflict', current: present(existing, access) }, 409);
  const next = publicationChange(existing, input, {
    userId: access.userId,
    platformAdmin: access.platformAdmin,
  });
  if ('message' in next)
    return result({ error: 'publication_rejected', message: next.message }, 422);
  const change = { event: input.action, publication: next.state };
  if (input.action === 'restore' || input.action === 'unarchive') {
    const source =
      input.action === 'restore'
        ? await historicalVersion(access, existing.recipe_id, input.sourceVersion)
        : existing;
    if (!source) return missing();
    const review = initialReview(existing.owner_id, access.userId);
    review.contributors = [...new Set([...review.contributors, ...source.review.contributors])];
    return appendVersion(access, existing, existing.recipe_id, source.document, review, null, {
      ...change,
      sourceVersion: source.version,
    });
  }
  const locales: Record<string, ReturnType<typeof catalogContent>> = {};
  if (input.action === 'publish') {
    for (const language of input.languages) {
      const content = catalogContent(existing.document, language);
      if (content.steps.some((step) => step.text.length > 2000))
        return result(
          {
            error: 'step_too_long',
            message:
              'Kürze die Kochschritte auf jeweils höchstens 2000 Zeichen einschließlich Zutaten.',
          },
          422,
        );
      locales[language] = content;
    }
    const problem = await checkReferences(access, existing);
    if (problem) return problem;
    if (!(await stageCatalogImages(access, existing)))
      return result(
        {
          error: 'image_transfer_failed',
          message: 'Die Bildübertragung ist fehlgeschlagen. Der Katalog bleibt unverändert.',
        },
        502,
      );
    const selfReviewed = currentUserSelfApproved(
      existing.review,
      input.languages.length === 2,
      access.userId,
    );
    const refused = selfReviewed
      ? await access.recheckPlatformAdmin()
      : await access.recheckPublisher();
    if (refused) return refused;
  }
  return appendVersion(
    access,
    existing,
    existing.recipe_id,
    existing.document,
    existing.review,
    existing.reviewer_id,
    { ...change, locales },
  );
}

function reviewFolder(id: string, version: number, reviewer: string) {
  return id + '/reviews/' + version + '/' + reviewer;
}

function imagePath(id: string, file: string) {
  return '/storage/v1/object/recipe-editor/' + id + '/' + file;
}
async function importImage(
  access: Access,
  request: Request,
  latest: Row,
  slot: string | undefined,
) {
  if (access.role !== 'admin') return denied();
  if (!slot || !/^(?:0|[1-9]\d?)$/.test(slot)) return badRequest();
  if (
    latest.catalog?.importVersion !== latest.version ||
    latest.publication.status !== 'unpublished'
  )
    return result(
      {
        error: 'version_conflict',
        message: 'Der Entwurf hat sich geändert. Öffne ihn in der Galerie.',
      },
      409,
    );
  try {
    const { key, bytes, type } = await readImportImage(
      request,
      access.imageHosts ?? '',
      Number(slot),
    );
    const refused = await access.recheckPublisher();
    if (refused) return refused;
    const path = imagePath(latest.recipe_id, key);
    const saved = await service(access, path, {
      method: 'POST',
      headers: { 'Content-Type': 'image/' + type },
      body: bytes,
    });
    if (
      !saved.ok &&
      !([400, 409].includes(saved.status) && (await service(access, path, { method: 'HEAD' })).ok)
    )
      throw new ImageProblem('Bild konnte nicht gespeichert werden.');
    return result({ key }, 201);
  } catch (error) {
    if (error instanceof ImageProblem)
      return result({ error: 'invalid_image', message: error.message }, 422);
    throw error;
  }
}
async function upload(access: Access, request: Request, id: string) {
  const length = Number(request.headers.get('content-length'));
  if (!Number.isSafeInteger(length) || length <= 0 || length > 5242880)
    return result({ error: 'invalid_size' }, 413);
  const bytes = await request.arrayBuffer();
  const type = fileType(new Uint8Array(bytes));
  if (
    bytes.byteLength !== length ||
    !type ||
    request.headers.get('content-type') !== 'image/' + type
  )
    return result({ error: 'invalid_image' }, 415);
  const file = crypto.randomUUID() + '.' + type;
  const response = await service(access, imagePath(id, file), {
    method: 'POST',
    headers: { 'Content-Type': 'image/' + type },
    body: bytes,
  });
  if (!response.ok) throw new Error('upload_failed');
  return result({ key: file }, 201);
}
async function photo(access: Access, id: string, file: string) {
  if (!imageKey.safeParse(file).success) return missing();
  const response = await service(access, imagePath(id, file));
  if (!response.ok) return missing();
  return new Response(response.body, {
    headers: {
      'Content-Type': 'image/' + file.split('.')[1],
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
      Vary: 'Authorization',
    },
  });
}

export async function recipeDraftRequest(request: Request, access: Access): Promise<Response> {
  const url = new URL(request.url);
  const parts = url.pathname.slice('/api/admin/recipes'.length).split('/').slice(1);
  const [id, resource, file] = parts;
  const method = request.method;
  const reviewPost =
    method === 'POST' &&
    parts.length === 2 &&
    (resource === 'review' || resource === 'review-image');
  if (access.role === 'reviewer' && method !== 'GET' && !reviewPost) return denied();
  try {
    if (parts.length === 0) {
      if (method === 'GET') return await list(access, url);
      if (method === 'POST') return await save(access, request, null);
      return missing();
    }
    if (id === 'catalog' || id === 'import') {
      if (access.role !== 'admin') return denied();
      try {
        if (id === 'import')
          return method === 'POST' && parts.length === 1
            ? await importFile(access, request)
            : missing();
        if (method === 'GET' && parts.length === 1) return await catalogList(access, url);
        if (!z.uuid().safeParse(resource).success) return missing();
        if (method === 'GET' && parts.length === 3 && file === 'cover')
          return await catalogCover(access, resource);
        if (method === 'POST' && parts.length === 2) return await openCatalog(access, resource);
        return missing();
      } catch (error) {
        if (error instanceof CatalogProblem || error instanceof z.ZodError)
          return result(
            {
              error: 'invalid_recipe',
              message:
                error instanceof CatalogProblem
                  ? error.message
                  : 'Prüfe das Rezeptformat und die Feldlängen.',
            },
            422,
          );
        throw error;
      }
    }
    if (id === 'pilot' && method === 'POST' && parts.length === 2)
      return await startPilot(access, resource);
    if (id === 'products') {
      if (method === 'GET' && parts.length === 1) {
        if (access.role === 'reviewer') return denied();
        return await products(access, url.searchParams.get('q') ?? '');
      }
      if (method === 'GET' && parts.length === 2 && resource === 'off') {
        if (access.role === 'reviewer') return denied();
        return result(await searchOpenFoodFacts(url.searchParams.get('q') ?? ''));
      }
      if (method === 'POST' && parts.length === 2 && resource === 'import') {
        const payload = z
          .object({ barcode: z.string().max(14) })
          .safeParse(await request.json().catch(() => null));
        if (!payload.success) return result({ error: 'invalid_barcode' }, 400);
        return result(await importOpenFoodFactsProduct(access, payload.data.barcode), 201);
      }
      if (method !== 'GET') return missing();
      if (parts.length !== 2 || !z.uuid().safeParse(resource).success) return missing();
      const rows = await readRows(access, 'products', {
        select: 'id,name,brand',
        moderation_hidden_at: 'is.null',
        id: 'eq.' + resource,
      });
      return Array.isArray(rows) && rows[0] ? result(rows[0]) : missing();
    }
    if (!z.uuid().safeParse(id).success) return missing();
    if (resource === 'import-image' && access.role !== 'admin') return denied();
    const latest = await current(access, id);
    if (!latest) return missing();
    if (resource === 'history' && method === 'GET') {
      if (access.role === 'reviewer') return denied();
      if (parts.length === 2) return await history(access, id, url.searchParams.get('before'));
      if (
        parts.length !== 3 ||
        !file ||
        !/^[1-9]\d{0,9}$/.test(file) ||
        Number(file) > latest.version
      )
        return missing();
      const previous = await historicalVersion(access, id, Number(file));
      return previous ? result({ version: previous.version, draft: previous.document }) : missing();
    }
    if (resource === 'publication' && method === 'POST' && parts.length === 2)
      return await publish(access, request, latest);
    if (latest.publication.status === 'archived' && method !== 'GET')
      return result({ error: 'archived', message: 'Das Rezept ist archiviert.' }, 422);
    if (parts.length === 1) {
      if (method === 'GET') return result(present(latest, access));
      if (method === 'PUT') return await save(access, request, latest);
    }
    if (reviewPost && resource === 'review') return await reviewAction(access, request, latest);
    if (resource === 'review-image') {
      if (reviewPost) {
        if (
          latest.review.stage !== 'cooking' ||
          !canDecide(latest.review, latest.reviewer_id, access)
        )
          return denied();
        if (access.platformAdmin && latest.review.contributors.includes(access.userId)) {
          const refused = await access.recheckPlatformAdmin();
          if (refused) return refused;
        }
        return await upload(access, request, reviewFolder(id, latest.version, access.userId));
      }
      const report = [latest.review.cooking, latest.review.feedback].find((r) => r?.photo === file);
      if (method === 'GET' && parts.length === 3 && report?.photo) {
        return await photo(access, reviewFolder(id, report.version, report.by), file);
      }
      return missing();
    }
    if (resource === 'import-image' && method === 'POST' && parts.length === 3)
      return await importImage(access, request, latest, file);
    if (resource === 'images') {
      if (method === 'POST' && parts.length === 2) return await upload(access, request, id);
      if (method === 'GET' && parts.length === 3) {
        if (access.role === 'reviewer' && !latest.document.images.some((img) => img.key === file))
          return missing();
        return await photo(access, id, file);
      }
    }
    return missing();
  } catch (error) {
    if (error instanceof RecipeProductsError)
      return result({ error: error.code, message: error.message }, error.status);
    return result({ error: 'recipe_service_unavailable' }, 502);
  }
}
