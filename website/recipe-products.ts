import { z } from 'zod';
import {
  isLikelyBarcode,
  parseQuantityAndUnit,
  toSearchTokens,
} from '../src/features/product-search/product-parsing';
import { rankProductSearchResults } from '../src/features/product-search/search-ranking';
import type { CatalogProduct } from '../src/features/product-search/types';

const PAGE_SIZE = 20;
const LOCAL_LIMIT = 50;
const USER_AGENT = 'FamApp/1.0 (contact@fam.app)';
const SEARCH_FIELDS = [
  'code',
  'product_name',
  'product_name_de',
  'generic_name',
  'generic_name_de',
  'brands',
  'quantity',
  'image_front_small_url',
  'image_front_url',
  'nutriments',
  'nutriscore_grade',
  'ingredients_text',
  'ingredients_text_de',
  'allergens_tags',
  'nova_group',
  'nutrient_levels',
  'categories_tags',
  'last_modified_t',
].join(',');

export type RecipeProductAccess = {
  url: string;
  secretKey: string;
};

export type RecipeProductHit = {
  id: string | null;
  barcode: string;
  name: string;
  brand: string | null;
  source: 'catalog' | 'open-food-facts';
  quantity?: number;
  unit?: string;
  caloriesPer100g?: number;
};

export class RecipeProductsError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'RecipeProductsError';
  }
}

const productRow = z.object({
  id: z.uuid(),
  barcode: z.string().nullable(),
  name: z.string().trim().min(1).max(200),
  brand: z.string().nullable(),
  source: z.enum(['off', 'manual']),
});

type ProductRow = z.infer<typeof productRow>;

function catalogHit(row: ProductRow): RecipeProductHit {
  return {
    id: row.id,
    barcode: row.barcode ?? '',
    name: row.name,
    brand: cleanBrand(row.brand),
    source: 'catalog',
  };
}

function service(access: RecipeProductAccess, path: string, options: RequestInit = {}) {
  return fetch(new URL(path, access.url), {
    ...options,
    cache: 'no-store',
    headers: { apikey: access.secretKey, ...options.headers },
  });
}

function safeLikeToken(value: string) {
  return value.replace(/[\\%_*]/g, '\\$&');
}

async function catalogRows(access: RecipeProductAccess, query: string) {
  const params = new URLSearchParams({
    select: 'id,barcode,name,brand,source',
    moderation_hidden_at: 'is.null',
    limit: String(LOCAL_LIMIT),
    order: 'name.asc,id.asc',
  });
  if (isLikelyBarcode(query)) {
    params.set('barcode', 'eq.' + query.trim());
  } else {
    const tokens = toSearchTokens(query);
    if (tokens.length === 0) return [];
    const alternatives = tokens.flatMap((token) => {
      const escaped = safeLikeToken(token);
      return [`name.ilike.*${escaped}*`, `brand.ilike.*${escaped}*`];
    });
    params.set('or', '(' + alternatives.join(',') + ')');
  }

  const response = await service(access, '/rest/v1/products?' + params);
  if (!response.ok)
    throw new RecipeProductsError(
      502,
      'product_catalog_unavailable',
      'Der Produktkatalog ist nicht erreichbar.',
    );
  const rows = z.array(productRow).safeParse(await response.json().catch(() => null));
  if (!rows.success)
    throw new RecipeProductsError(
      502,
      'product_catalog_unavailable',
      'Der Produktkatalog hat ungültige Daten geliefert.',
    );
  return rows.data;
}

export async function searchRecipeCatalog(
  access: RecipeProductAccess,
  rawQuery: string,
): Promise<{ products: RecipeProductHit[] }> {
  const query = rawQuery.trim();
  if (query.length < 2 || query.length > 100)
    throw new RecipeProductsError(400, 'invalid_query', 'Gib mindestens zwei Zeichen ein.');
  const rows = await catalogRows(access, query);
  if (isLikelyBarcode(query)) return { products: rows.slice(0, PAGE_SIZE).map(catalogHit) };
  const byId = new Map(rows.map((row) => [row.id, row]));
  const candidates: CatalogProduct[] = rows.map((row) => ({
    productId: row.id,
    barcode: row.barcode ?? '',
    name: row.name,
    brand: row.brand ?? undefined,
    categoryTags: [],
  }));
  const ranked = rankProductSearchResults(candidates, query).slice(0, PAGE_SIZE);
  return {
    products: ranked.flatMap((item) =>
      item.productId && byId.has(item.productId) ? [catalogHit(byId.get(item.productId)!)] : [],
    ),
  };
}

function record(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringValue(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanBrand(value: string | null) {
  const brand = value
    ?.trim()
    .replace(/^[a-z]{2}:/i, '')
    .trim();
  return brand || null;
}

function numberValue(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value)))
    return Number(value);
  return undefined;
}

function firstNumber(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = numberValue(source[key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

function nutrient(source: Record<string, unknown>, keys: string[], max: number) {
  const value = firstNumber(source, keys);
  return value !== undefined && value >= 0 && value <= max ? value : undefined;
}

function firstName(source: Record<string, unknown>) {
  for (const key of ['product_name_de', 'product_name', 'generic_name_de', 'generic_name']) {
    const value = stringValue(source[key]);
    if (value) return value;
  }
  return '';
}

function firstBrand(source: Record<string, unknown>) {
  const value = source.brands;
  if (Array.isArray(value)) {
    return (
      value
        .map(stringValue)
        .map((brand) => brand.replace(/^[a-z]{2}:/i, '').trim())
        .find(Boolean) ?? ''
    );
  }
  return stringValue(value)
    .split(',')[0]
    .replace(/^[a-z]{2}:/i, '')
    .trim();
}

function offBarcode(source: Record<string, unknown>) {
  return stringValue(source.code) || stringValue(source._id);
}

function offModifiedAt(source: Record<string, unknown>) {
  const seconds = numberValue(source.last_modified_t);
  const milliseconds = seconds === undefined ? NaN : seconds * 1000;
  if (!Number.isFinite(milliseconds) || milliseconds <= 0 || Math.abs(milliseconds) > 8.64e15)
    return null;
  return new Date(milliseconds).toISOString();
}

function mapOffProduct(rawValue: unknown): {
  hit: RecipeProductHit;
  insert: Record<string, unknown> | null;
} | null {
  const raw = record(rawValue);
  if (!raw) return null;
  const name = firstName(raw);
  if (!name || name.length > 200) return null;
  const barcode = offBarcode(raw);
  const brand = firstBrand(raw) || null;
  const rawQuantity = stringValue(raw.quantity);
  const parsedQuantity = parseQuantityAndUnit(rawQuantity || undefined);
  const nutriments = record(raw.nutriments) ?? {};
  const categories = Array.isArray(raw.categories_tags)
    ? raw.categories_tags.filter((tag): tag is string => typeof tag === 'string')
    : [];
  const kcal = nutrient(nutriments, ['energy-kcal_100g'], 900);
  const protein = nutrient(nutriments, ['proteins_100g'], 100);
  const carbs = nutrient(nutriments, ['carbohydrates_100g'], 100);
  const fat = nutrient(nutriments, ['fat_100g'], 100);
  const fiber = nutrient(nutriments, ['fiber_100g'], 100);
  const sugar = nutrient(nutriments, ['sugars_100g'], 100);
  const salt = nutrient(nutriments, ['salt_100g'], 100);
  const hit: RecipeProductHit = {
    id: null,
    barcode,
    name,
    brand,
    source: 'open-food-facts',
    ...(rawQuantity ? { quantity: parsedQuantity.quantity, unit: parsedQuantity.unit } : {}),
    ...(kcal === undefined ? {} : { caloriesPer100g: kcal }),
  };
  return {
    hit,
    insert: isLikelyBarcode(barcode)
      ? {
          barcode,
          name,
          brand,
          kcal_per_100: kcal,
          protein_g_per_100: protein,
          carbs_g_per_100: carbs,
          fat_g_per_100: fat,
          fiber_g_per_100: fiber,
          sugar_g_per_100: sugar,
          salt_g_per_100: salt,
          off_category_tags: categories,
          off_last_modified_at: offModifiedAt(raw),
          source: 'off',
        }
      : null,
  };
}

async function requestOffProduct(barcode: string) {
  const url = new URL(
    'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(barcode) + '.json',
  );
  url.searchParams.set('lc', 'de');
  url.searchParams.set('cc', 'de');
  const response = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok)
    throw new RecipeProductsError(
      502,
      'open_food_facts_unavailable',
      'Open Food Facts ist gerade nicht erreichbar.',
    );
  const payload = record(await response.json().catch(() => null));
  if (!payload || Number(payload.status) !== 1)
    throw new RecipeProductsError(
      404,
      'product_not_found',
      'Für diesen Barcode wurde kein Produkt gefunden.',
    );
  if (!record(payload.product))
    throw new RecipeProductsError(
      404,
      'product_not_found',
      'Für diesen Barcode wurde kein Produkt gefunden.',
    );
  return payload.product;
}

export async function searchOpenFoodFacts(
  rawQuery: string,
): Promise<{ products: RecipeProductHit[] }> {
  const query = rawQuery.trim();
  if (query.length < 2 || query.length > 100)
    throw new RecipeProductsError(400, 'invalid_query', 'Gib mindestens zwei Zeichen ein.');

  if (isLikelyBarcode(query)) {
    const mapped = mapOffProduct(await requestOffProduct(query));
    return { products: mapped ? [mapped.hit] : [] };
  }

  const url = new URL('https://search.openfoodfacts.org/search');
  url.searchParams.set('q', query);
  url.searchParams.set('page_size', String(PAGE_SIZE));
  url.searchParams.set('page', '1');
  url.searchParams.set('langs', 'de,en');
  url.searchParams.set('fields', SEARCH_FIELDS);
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  });
  if (!response.ok)
    throw new RecipeProductsError(
      502,
      'open_food_facts_unavailable',
      'Open Food Facts ist gerade nicht erreichbar.',
    );
  const payload = record(await response.json().catch(() => null));
  if (!payload || !Array.isArray(payload.hits))
    throw new RecipeProductsError(
      502,
      'open_food_facts_unavailable',
      'Open Food Facts hat ungültige Daten geliefert.',
    );

  const seen = new Set<string>();
  const candidates = payload.hits.flatMap((raw) => {
    const mapped = mapOffProduct(raw);
    if (!mapped) return [];
    if (mapped.hit.barcode && seen.has(mapped.hit.barcode)) return [];
    if (mapped.hit.barcode) seen.add(mapped.hit.barcode);
    return [mapped.hit];
  });
  const ranked = rankProductSearchResults(
    candidates.map((hit, index) => ({
      productId: hit.barcode || 'off-result-' + index,
      barcode: hit.barcode,
      name: hit.name,
      brand: hit.brand ?? undefined,
      quantity: hit.quantity,
      unit: hit.unit,
      caloriesPer100g: hit.caloriesPer100g,
      categoryTags: [],
    })),
    query,
  );
  const byKey = new Map(
    candidates.map((hit, index) => [hit.barcode || 'off-result-' + index, hit]),
  );
  return {
    products: ranked.slice(0, PAGE_SIZE).flatMap((hit) => {
      const product = hit.productId ? byKey.get(hit.productId) : undefined;
      return product ? [product] : [];
    }),
  };
}

async function existingProduct(access: RecipeProductAccess, barcode: string) {
  const params = new URLSearchParams({
    select: 'id,barcode,name,brand,source',
    barcode: 'eq.' + barcode,
    moderation_hidden_at: 'is.null',
    limit: '1',
  });
  const response = await service(access, '/rest/v1/products?' + params);
  if (!response.ok)
    throw new RecipeProductsError(
      502,
      'product_catalog_unavailable',
      'Der Produktkatalog ist nicht erreichbar.',
    );
  const rows = z.array(productRow).safeParse(await response.json().catch(() => null));
  if (!rows.success)
    throw new RecipeProductsError(
      502,
      'product_catalog_unavailable',
      'Der Produktkatalog hat ungültige Daten geliefert.',
    );
  return rows.data[0] ?? null;
}

export async function importOpenFoodFactsProduct(
  access: RecipeProductAccess,
  rawBarcode: unknown,
): Promise<RecipeProductHit> {
  const barcode = typeof rawBarcode === 'string' ? rawBarcode.trim() : '';
  if (!isLikelyBarcode(barcode))
    throw new RecipeProductsError(
      400,
      'invalid_barcode',
      'Das Produkt braucht einen gültigen Barcode.',
    );
  const existing = await existingProduct(access, barcode);
  if (existing) return catalogHit(existing);

  const mapped = mapOffProduct(await requestOffProduct(barcode));
  if (!mapped?.insert || mapped.hit.barcode !== barcode)
    throw new RecipeProductsError(
      422,
      'invalid_product_data',
      'Das Produkt kann nicht sicher übernommen werden.',
    );
  const body = mapped.insert;
  const url = new URL('/rest/v1/products', access.url);
  url.searchParams.set('on_conflict', 'barcode');
  const response = await service(access, url.pathname + url.search, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=representation',
    },
    body: JSON.stringify(body),
  });
  if (!response.ok && response.status !== 409)
    throw new RecipeProductsError(
      502,
      'product_import_failed',
      'Das Produkt konnte nicht übernommen werden.',
    );
  if (response.ok) {
    const inserted = z.array(productRow).safeParse(await response.json().catch(() => null));
    if (inserted.success && inserted.data[0]) return catalogHit(inserted.data[0]);
  }

  const raced = await existingProduct(access, barcode);
  if (raced) return catalogHit(raced);
  throw new RecipeProductsError(
    502,
    'product_import_failed',
    'Das Produkt konnte nicht übernommen werden.',
  );
}
