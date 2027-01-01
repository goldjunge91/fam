import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createElement, type ReactNode } from 'react';
import { i18n } from '@/i18n';
import { getDatabase } from '@/lib/db/local-client';
import type { SerializedSqlDatabase } from '@/lib/db/serialize';
import { applyLocalSchema, createTestDatabase } from '../../../../test/node-sqlite-adapter';
import { lasagnaProducts } from '../../../../tools/batch-import/lasagna-products';
import {
  applyPilotEditorialCorrections,
  loadPilotRecipes,
} from '../../../../tools/batch-import/pilot-recipes';
import { catalogContent } from '../../../../website/recipe-publication';
import { flattenRecipeItems } from '../domain/ingredient-mentions';
import { useRecipeDetail } from '../hooks/use-recipes';
import { readCatalogSnapshot } from './catalog-translation';
import { type CatalogRecipe, useCopyCatalogRecipeMutation } from './use-recipe-catalog';

jest.mock('@/lib/analytics', () => ({ trackAnalyticsEvent: jest.fn() }));
jest.mock('expo-crypto', () => ({ randomUUID: jest.requireActual('node:crypto').randomUUID }));
jest.mock('@/lib/db/local-client', () => ({ getDatabase: jest.fn() }));
jest.mock('@/features/auth/session-provider', () => ({
  useSession: () => ({ session: { user: { id: 'buyer' } } }),
}));
jest.mock('@/features/household/active-household-provider', () => ({
  useActiveHousehold: () => ({ activeHouseholdId: 'household' }),
}));
const mockCopy = jest
  .fn()
  .mockResolvedValue({ data: { path: 'household/cover.jpg' }, error: null });
const mockAddProduct = jest.fn();
jest.mock('@/features/inventory/use-product-mutations', () => ({
  useAddProductMutation: () => ({ mutateAsync: mockAddProduct }),
}));
jest.mock('@/lib/backend/supabase/remote-client', () => ({
  getSupabase: () => ({ storage: { from: () => ({ copy: mockCopy }) } }),
}));

const porridge = loadPilotRecipes()[0];
const recipe: CatalogRecipe = {
  id: '831b1480-c091-497e-8ee8-ab2a363e0320',
  external_id: porridge.externalId,
  slug: porridge.slug,
  title: porridge.draft.base.title,
  cook_time_minutes: 10,
  instructions: null,
  difficulty: 'easy',
  dish_types: ['breakfast'],
  dietary_tags: ['vegetarian'],
  hashtags: [],
  default_servings: 1,
  status: 'published',
  sort_order: 40,
  source_url: null,
  cover_image_path: null,
  source_version: 7,
};
const content = catalogContent(
  {
    ...porridge.draft,
    images: [
      {
        key: '831b1480-c091-497e-8ee8-ab2a363e0320.jpeg',
        stepKey: null,
        source: 'Scrappy',
        license: 'Interne Prüfung',
        alt: 'Bananen-Porridge',
        altEn: 'Banana porridge',
      },
    ],
  },
  'en',
);

function setupCatalogCopy() {
  const db = createTestDatabase();
  const previousLanguage = i18n.language;
  const wasOnline = onlineManager.isOnline();
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  function wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  }

  return { wrapper, client, db, previousLanguage, wasOnline };
}

it('behält beim Sprachwechsel die englische Haushaltskopie mit Produkt- und Schrittzuordnungen in SQLite', async () => {
  const { wrapper, client, db, previousLanguage, wasOnline } = setupCatalogCopy();
  try {
    await applyLocalSchema(db);
    await i18n.changeLanguage('en');
    jest.mocked(getDatabase).mockResolvedValue(db as unknown as SerializedSqlDatabase);
    const snapshot = readCatalogSnapshot(recipe, content);
    const { result } = await renderHook(() => useCopyCatalogRecipeMutation(), { wrapper });
    const saved = await act(async () =>
      result.current.mutateAsync({
        ...snapshot,
        productsById: new Map(),
        nutrition: { grams: 0, kcal: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
      }),
    );
    expect(mockAddProduct).not.toHaveBeenCalled();
    expect(mockCopy).toHaveBeenCalledTimes(1);
    client.clear();
    onlineManager.setOnline(false);
    await i18n.changeLanguage('de');
    mockCopy.mockRejectedValue(new Error('offline'));
    const local = await renderHook(() => useRecipeDetail(saved.id), { wrapper });
    await waitFor(() => expect(local.result.current.isSuccess).toBe(true));
    const data = local.result.current.data;
    expect(data?.recipe.title).toBe('Banana Porridge');
    expect(data?.components[0].name).toBe('Ingredients');
    expect(data?.steps.map((s) => s.text)).toEqual(content.steps.map((s) => s.text));
    const oats = data?.items.find((i) => i.product_id === snapshot.items[0].product_id);
    expect(oats).toMatchObject({
      sourceText: snapshot.items[0].sourceText,
      quantity: 50,
      unit: 'g',
    });
    expect(data?.steps[0].ingredientIds).toContain(oats?.id);
    const productId = snapshot.items[0].product_id;
    if (!productId) throw new Error('Das Produkt für die Haferflocken fehlt.');
    expect(
      flattenRecipeItems(data?.items ?? [], new Map([[productId, { name: 'Haferflocken' }]])).find(
        (i) => i.itemId === oats?.id,
      )?.name,
    ).toBe(snapshot.items[0].sourceText);
    expect(mockCopy).toHaveBeenCalledTimes(1);
  } finally {
    onlineManager.setOnline(wasOnline);
    await i18n.changeLanguage(previousLanguage);
    client.clear();
    db.close();
  }
});

it('kopiert die Lasagne mit beiden Ölmengen und den sieben passenden Schrittbildern', async () => {
  const { wrapper, client, db } = setupCatalogCopy();
  try {
    await applyLocalSchema(db);
    jest.mocked(getDatabase).mockResolvedValue(db as unknown as SerializedSqlDatabase);
    mockCopy.mockClear().mockResolvedValue({ data: { path: 'household/image.jpg' }, error: null });
    const pilot = loadPilotRecipes().find((p) => p.slug === 'mediterrane-gemuese-lasagne-beispiel');
    if (!pilot) throw new Error('Lasagne fehlt');
    const { draft, imageAssets } = applyPilotEditorialCorrections(pilot);
    const doc = catalogContent(
      {
        ...draft,
        images: imageAssets.map((a, i) => ({
          key: `831b1480-c091-497e-8ee8-ab2a363e03${String(i).padStart(2, '0')}.jpeg`,
          stepKey: a.stepKey,
          alt: a.alt,
          altEn: a.altEn,
          source: 'Scrappy',
          license: 'Interne Prüfung',
        })),
      },
      'de',
    );
    const snapshot = readCatalogSnapshot(
      {
        ...recipe,
        external_id: pilot.externalId,
        slug: pilot.slug,
        default_servings: draft.base.defaultServings,
      },
      doc,
    );
    const { result } = await renderHook(() => useCopyCatalogRecipeMutation(), { wrapper });
    const saved = await act(async () =>
      result.current.mutateAsync({
        ...snapshot,
        productsById: new Map(),
        nutrition: { grams: 0, kcal: 0, carbs_g: 0, protein_g: 0, fat_g: 0 },
      }),
    );
    client.clear();
    const local = await renderHook(() => useRecipeDetail(saved.id), { wrapper });
    await waitFor(() => expect(local.result.current.isSuccess).toBe(true));
    const data = local.result.current.data;
    expect(data?.steps.map((s) => s.images?.length || Number(Boolean(s.image_path)))).toEqual([
      0, 0, 0, 0, 0, 1, 1, 2, 0, 0, 1, 2,
    ]);
    expect(data?.steps[11].images?.map((i) => i.position)).toEqual([0, 1]);
    for (const step of data?.steps ?? []) {
      for (const image of step.images ?? []) {
        expect(image.storage_path).toBe(`household/${step.id}/${image.id}.jpg`);
      }
    }
    expect(mockCopy).toHaveBeenCalledTimes(8);
    expect(new Set(mockCopy.mock.calls.map(([, path]) => path)).size).toBe(8);
    expect(data?.items).toHaveLength(15);
    const oils = data?.items.filter((i) => i.product_id === lasagnaProducts['olive-oil'].id);
    expect(oils?.map((i) => i.grams).sort()).toEqual([20, 30]);
    expect(data?.steps[2].ingredientIds).toContain(oils?.find((i) => i.grams === 20)?.id);
    expect(data?.steps[5].ingredientIds).toContain(oils?.find((i) => i.grams === 30)?.id);
    expect(mockAddProduct).not.toHaveBeenCalled();
  } finally {
    client.clear();
    db.close();
  }
});

it('bewahrt Schritttexte ohne doppelte Zutaten und lehnt unvollständige Textsätze ab', () => {
  const step = porridge.draft.steps[0].segments[0];
  expect(content.steps[0].text).toBe(step.type === 'text' ? step.en : undefined);
  expect(() => readCatalogSnapshot(recipe, { ...content, steps: [] })).toThrow();
});
