/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import recipeDomain = require('./recipe-domain.js');

it.each(['admin', 'editor', 'reviewer'])(
  'allows read-only product search in archived recipes for authorized roles (%s)',
  async (role) => {
    document.body.innerHTML = readFileSync(join(__dirname, 'index.html'), 'utf8');
    let key = 0;
    const draft = recipeDomain.createDraft(() => `key-${++key}`);
    draft.base.title = 'Bananen-Porridge';
    draft.components[0].items.push({
      key: 'banane',
      ingredientName: 'Banane',
      ingredientNameEn: 'Banana',
      quantity: 1,
      unit: 'piece',
      productId: null,
      note: '',
      noteEn: '',
      optional: false,
    });
    const detail = {
      id: 'archived-recipe',
      version: 4,
      updatedAt: '2026-12-31T12:00:00.000Z',
      draft,
      review: {
        stage: 'draft',
        canManage: false,
        canDecide: false,
        assignee: null,
        cooking: null,
        language: null,
        feedback: null,
        issues: [],
      },
      publication: { status: 'archived', publishedVersion: null, languages: [] },
    };
    const auth = {
      ApiError: class ApiError extends Error {},
      getGeneration: () => 1,
      authenticatedGet: jest.fn(async (path: string) => {
        if (path.startsWith('/api/admin/recipes/products'))
          return { products: [{ name: 'Banane', id: 'banana' }] };
        if (path.startsWith('/api/admin/recipes/catalog')) return { recipes: [] };
        if (path === '/api/admin/recipes') {
          return {
            recipes: [
              {
                id: detail.id,
                version: detail.version,
                title: detail.draft.base.title,
                updatedAt: detail.updatedAt,
                stage: 'draft',
                publicationStatus: 'archived',
              },
            ],
          };
        }
        if (path === `/api/admin/recipes/${detail.id}`) return detail;
        throw new Error(`Unexpected request ${path}`);
      }),
      authenticatedPost: jest.fn(),
      authenticatedPut: jest.fn(),
    };
    type Editor = { open(session: { userId: string; recipeRole: string }): Promise<void> };
    const windowContext = {
      ScrappyRecipeEditor: undefined as Editor | undefined,
      ScrappyAdminAuth: auth,
      ScrappyRecipeDomain: recipeDomain,
      ScrappyRecipeReviews: { clear: jest.fn(), render: jest.fn(), confirmLeave: () => true },
      ScrappyRecipePublication: { clear: jest.fn(), render: jest.fn() },
      addEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    };
    for (const script of [
      'imports.js',
      'gallery.js',
      'products.js',
      'publication-domain.js',
      'editor.js',
    ])
      runInNewContext(readFileSync(join(__dirname, script), 'utf8'), {
        window: windowContext,
        document,
        CSS: { escape: (key: string) => key },
        structuredClone,
        setTimeout,
        clearTimeout,
        Intl,
      });
    const editor = windowContext.ScrappyRecipeEditor;
    if (!editor) throw new Error('Recipe editor missing');
    await editor.open({ userId: 'admin-id', recipeRole: role });
    document.querySelector<HTMLButtonElement>('[data-status="archived"]')?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    document.querySelector<HTMLButtonElement>('.gallery-card')?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const search = document.querySelector<HTMLButtonElement>('.product-picker-open');
    expect(search?.disabled).toBe(role === 'reviewer');
    search?.click();
    const field = document.querySelector<HTMLInputElement>('.recipe-product-query');
    if (role === 'reviewer') {
      expect(field).toBeNull();
    } else {
      expect(field?.value).toBe('Banane');
      field?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(auth.authenticatedGet).toHaveBeenCalledWith('/api/admin/recipes/products?q=Banane');
      expect(auth.authenticatedGet).toHaveBeenCalledWith(
        '/api/admin/recipes/products/off?q=Banane',
      );
      expect(document.querySelector('.recipe-product-result-name')?.textContent).toBe('Banane');
      expect(document.querySelector('.recipe-product-link')).toBeNull();
      expect(Boolean(document.querySelector('.recipe-product-unarchive'))).toBe(role === 'admin');
      expect(document.querySelector('.recipe-product-archive')?.textContent).toContain(
        'Archiviert',
      );
    }
    expect(auth.authenticatedPost).not.toHaveBeenCalled();
    expect(auth.authenticatedPut).not.toHaveBeenCalled();
    expect(document.getElementById('recipe-save-button')?.hasAttribute('disabled')).toBe(true);
    expect(document.getElementById('recipe-title')?.hasAttribute('disabled')).toBe(true);
    document.getElementById('recipe-back-button')?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));

    const newRecipe = document.getElementById('recipe-new-button');
    expect(newRecipe?.hidden).toBe(role === 'reviewer');
    expect(newRecipe?.hasAttribute('disabled')).toBe(false);
  },
);
