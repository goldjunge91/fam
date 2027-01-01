/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import publicationDomain = require('./publication-domain.js');
import recipeDomain = require('./recipe-domain.js');

function makeContext(status: 'published' | 'archived') {
  let key = 0;
  const draft = recipeDomain.createDraft(() => `key-${++key}`);
  draft.base.title = 'Bananen-Porridge';
  draft.base.titleEn = 'Banana porridge';
  draft.components[0].name = 'Brei';
  draft.components[0].items.push({
    key: 'banana',
    ingredientName: 'Banane',
    ingredientNameEn: 'Banana',
    productId: 'banana-product',
    quantity: 1,
    grams: 120,
    unit: 'piece',
    optional: false,
    note: '',
    noteEn: '',
  });
  return {
    id: 'recipe-1',
    version: 9,
    role: 'admin' as const,
    token: { id: 'recipe-1', generation: 1, epoch: 1 },
    draft,
    review: { stage: 'approved' as const, cooking: { version: 8 }, language: { version: 9 } },
    publication: {
      status,
      publishedVersion: status === 'published' ? 8 : null,
      languages: status === 'published' ? ['de', 'en'] : [],
    },
  };
}

function mount(context: ReturnType<typeof makeContext>, postResult?: () => unknown) {
  document.body.innerHTML = readFileSync(join(__dirname, 'index.html'), 'utf8');
  const confirm = jest.fn((_message: string) => true);
  const get = jest.fn(async () => ({ versions: [], nextBefore: null }));
  const post = jest.fn(async (_url: string, _body: unknown) => postResult?.() ?? context);
  const editor = {
    getReviewContext: () => context,
    isPublicationContextCurrent: () => true,
    saveBeforeReview: jest.fn(async () => true),
    setPublicationBusy: jest.fn(),
    applyPublicationDetail: jest.fn(async (result: typeof context) => {
      Object.assign(context, result);
      return true;
    }),
    returnAfterReview: jest.fn(async () => true),
  };
  const auth = {
    ApiError: class ApiError extends Error {
      status = 0;
      payload = null;
    },
    getGeneration: () => 1,
    readSession: () => ({ accessToken: 'token' }),
    authenticatedGet: get,
    authenticatedPost: post,
  };
  const scope: {
    ScrappyAdminAuth: typeof auth;
    ScrappyRecipeEditor: typeof editor;
    ScrappyPublicationDomain: typeof publicationDomain;
    ScrappyRecipeReviews: {
      hasUnsaved: () => boolean;
      confirmLeave: () => boolean;
      clear: jest.Mock;
    };
    confirm: typeof confirm;
    ScrappyRecipePublication?: { render(value: typeof context): void };
  } = {
    ScrappyAdminAuth: auth,
    ScrappyRecipeEditor: editor,
    ScrappyPublicationDomain: publicationDomain,
    ScrappyRecipeReviews: { hasUnsaved: () => false, confirmLeave: () => true, clear: jest.fn() },
    confirm,
  };
  runInNewContext(readFileSync(join(__dirname, 'publications.js'), 'utf8'), {
    window: scope,
    document,
    CustomEvent,
    Intl,
  });
  scope.ScrappyRecipePublication?.render(context);
  return { context, confirm, editor, post, scope };
}

async function settle() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

it('unchecks English when German is removed from the explicit publication selection', async () => {
  const { context } = mount(makeContext('published'));
  await settle();
  const choices = document.querySelectorAll<HTMLInputElement>('.publication-language-choice input');
  const german = choices[0];
  const english = choices[1];
  if (!german || !english) throw new Error('Language choices missing');
  german.click();
  english.click();
  expect(english.checked).toBe(true);
  german.click();
  expect(german.checked).toBe(false);
  expect(english.checked).toBe(false);
  expect(context.publication.languages).toEqual(['de', 'en']);
});

it('confirms the saved version and English withdrawal before publishing German only', async () => {
  const current = makeContext('published');
  const { confirm, post } = mount(current, () => ({
    ...current,
    publication: { status: 'published', publishedVersion: 9, languages: ['de'] },
  }));
  await settle();
  const german = document.querySelector<HTMLInputElement>(
    '.publication-language-choice input[value="de"]',
  );
  german?.click();
  document.querySelector<HTMLButtonElement>('.publication-action-section .button-primary')?.click();
  await settle();

  expect(confirm).toHaveBeenCalledTimes(1);
  expect(confirm.mock.calls[0]?.[0]).toContain('Fassung 9');
  expect(confirm.mock.calls[0]?.[0]).toContain('englische Live-Fassung wird dabei zurückgezogen');
  expect(post).toHaveBeenCalledWith('/api/admin/recipes/recipe-1/publication', {
    expectedVersion: 9,
    action: 'publish',
    languages: ['de'],
  });
});

it('posts unarchive once after one confirmation while the read-only editor stays inert', async () => {
  const current = makeContext('archived');
  const { confirm, editor, post } = mount(current, () => ({
    ...current,
    publication: { status: 'unpublished', publishedVersion: null, languages: [] },
  }));
  await settle();
  document.querySelector<HTMLButtonElement>('.publication-action-section .button-primary')?.click();
  await settle();

  expect(confirm).toHaveBeenCalledTimes(1);
  expect(editor.setPublicationBusy.mock.calls[0]).toEqual([true]);
  expect(editor.saveBeforeReview).toHaveBeenCalledTimes(1);
  expect(post).toHaveBeenCalledTimes(1);
  expect(post.mock.calls[0]?.[1]).toEqual({ expectedVersion: 9, action: 'unarchive' });
  expect(editor.setPublicationBusy.mock.calls.at(-1)).toEqual([false]);
});
