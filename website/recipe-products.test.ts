import {
  importOpenFoodFactsProduct,
  searchOpenFoodFacts,
  searchRecipeCatalog,
} from './recipe-products';

const access = {
  url: 'https://project.example.invalid',
  secretKey: 'secret-test-key',
};
const row = {
  id: '84cbbb35-e99c-49cc-a234-7be6d4b0d1ee',
  barcode: '3017620422003',
  name: 'Nutella',
  brand: 'Ferrero',
  source: 'off',
};
const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

afterEach(() => jest.restoreAllMocks());

describe('recipe product search', () => {
  it('returns exact barcode matches without applying text ranking', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValueOnce(jsonResponse([row]));

    const result = await searchRecipeCatalog(access, row.barcode);

    expect(result.products).toEqual([
      {
        id: row.id,
        barcode: row.barcode,
        name: row.name,
        brand: row.brand,
        source: 'catalog',
      },
    ]);
    expect(new URL(String(fetch.mock.calls[0][0])).searchParams.get('barcode')).toBe(
      'eq.' + row.barcode,
    );
  });

  it('uses the App OFF search endpoint and deduplicates results by barcode', async () => {
    const fetch = jest.spyOn(global, 'fetch').mockResolvedValueOnce(
      jsonResponse({
        hits: [
          {
            code: '4001234567890',
            product_name_de: 'Haferflocken zart',
            brands: 'xx:Campo Verde',
            quantity: '500 g',
            nutriments: { 'energy-kcal_100g': 372, 'energy-kcal_value': 18 },
          },
          {
            code: '4001234567890',
            product_name_de: 'Duplikat',
            brands: 'Marke',
          },
          { code: '4001234567891', product_name: 'Haferflocken kernig' },
        ],
      }),
    );

    const result = await searchOpenFoodFacts('Haferflocken');

    expect(result.products).toHaveLength(2);
    expect(result.products[0]).toMatchObject({
      barcode: '4001234567890',
      name: 'Haferflocken zart',
      brand: 'Campo Verde',
      quantity: 500,
      unit: 'g',
      caloriesPer100g: 372,
    });
    expect(result.products[1]).toMatchObject({
      barcode: '4001234567891',
      name: 'Haferflocken kernig',
    });
    const url = new URL(String(fetch.mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe('https://search.openfoodfacts.org/search');
    expect(url.searchParams.get('langs')).toBe('de,en');
    expect(fetch.mock.calls[0][1]?.headers).toMatchObject({
      'User-Agent': 'FamApp/1.0 (contact@fam.app)',
    });
  });

  it('imports verified OFF data once and does not trust per-serving nutrient values', async () => {
    const fetch = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(
        jsonResponse({
          status: 1,
          product: {
            code: row.barcode,
            product_name_de: 'Nutella',
            brands: 'Ferrero',
            nutriments: {
              'energy-kcal_100g': 539,
              'energy-kcal_value': 54,
              proteins_100g: 6.3,
              fiber_100g: 0.2,
            },
            categories_tags: ['en:spreads'],
            last_modified_t: 1700000000,
          },
        }),
      )
      .mockResolvedValueOnce(jsonResponse([{ ...row, name: 'Nutella' }], 201));

    const result = await importOpenFoodFactsProduct(access, row.barcode);

    expect(result).toMatchObject({ id: row.id, barcode: row.barcode, name: 'Nutella' });
    const body = JSON.parse(String(fetch.mock.calls[2][1]?.body));
    expect(body).toMatchObject({
      barcode: row.barcode,
      name: 'Nutella',
      source: 'off',
      kcal_per_100: 539,
      protein_g_per_100: 6.3,
      fiber_g_per_100: 0.2,
      off_category_tags: ['en:spreads'],
    });
    expect(body).not.toHaveProperty('created_by');
    expect(body.kcal_per_100).not.toBe(54);
    expect(fetch.mock.calls[2][1]?.headers).toMatchObject({
      Prefer: 'resolution=ignore-duplicates,return=representation',
    });
  });
});
