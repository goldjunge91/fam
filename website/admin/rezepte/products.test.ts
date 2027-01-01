/** @jest-environment jsdom */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

type Picker = {
  open(options: Record<string, unknown>): boolean;
  close(): void;
  clear(): void;
  isOpen(): boolean;
};

function loadPicker() {
  document.body.innerHTML = `
    <header class="preview-header">
      <h3 id="recipe-preview-title">Vorschau</h3>
      <fieldset class="preview-language"><button>DE</button></fieldset>
    </header>
    <div id="recipe-preview"></div>
    <nav class="editor-tabs"><button>Prüfung</button></nav>
  `;
  const windowContext = { ScrappyRecipeProducts: undefined as Picker | undefined };
  runInNewContext(readFileSync(join(__dirname, 'products.js'), 'utf8'), {
    window: windowContext,
    document,
    setTimeout,
    clearTimeout,
  });
  if (!windowContext.ScrappyRecipeProducts) throw new Error('Product picker missing');
  return windowContext.ScrappyRecipeProducts;
}

function response(products: unknown[]) {
  return { products };
}

async function tick() {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

it('searches local and OFF on Enter, deduplicates by barcode, then imports the selected OFF result', async () => {
  const local = {
    id: 'local-id',
    barcode: '4001234567890',
    name: 'Haferflocken zart',
    brand: 'Scrappy Hausmarke',
  };
  const externalDuplicate = {
    id: null,
    barcode: local.barcode,
    name: 'OFF-Duplikat',
    brand: 'OFF Marke',
    source: 'open-food-facts',
  };
  const external = {
    id: null,
    barcode: '4001234567891',
    name: 'Haferflocken kernig',
    brand: 'Campo Verde',
    source: 'open-food-facts',
    quantity: 500,
    unit: 'g',
  };
  const auth = {
    authenticatedGet: jest.fn(async (path: string) =>
      path.includes('/products/off?') ? response([externalDuplicate, external]) : response([local]),
    ),
    authenticatedPost: jest.fn(async () => ({ ...external, id: 'imported-id' })),
  };
  const picker = loadPicker();
  const onSelect = jest.fn();
  const onClose = jest.fn();
  const container = document.getElementById('recipe-preview');
  if (!container) throw new Error('Preview container missing');
  picker.open({
    auth,
    container,
    title: 'Haferflocken',
    query: 'Haferflocken',
    isEditable: () => true,
    isCurrent: () => true,
    onSelect,
    onClose,
  });

  const input = document.querySelector<HTMLInputElement>('.recipe-product-query');
  if (!input) throw new Error('Product query missing');
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await tick();

  expect(auth.authenticatedGet).toHaveBeenCalledTimes(2);
  expect(auth.authenticatedGet.mock.calls).toEqual([
    ['/api/admin/recipes/products?q=Haferflocken'],
    ['/api/admin/recipes/products/off?q=Haferflocken'],
  ]);
  expect(document.querySelectorAll('.recipe-product-result')).toHaveLength(2);
  expect(document.querySelector('.recipe-product-result-name')?.textContent).toBe(
    'Haferflocken zart',
  );
  expect(document.querySelectorAll('.recipe-product-result-detail')[1]?.textContent).toContain(
    '500 g',
  );

  const links = document.querySelectorAll<HTMLButtonElement>('.recipe-product-link');
  links[1]?.click();
  await tick();

  expect(auth.authenticatedPost).toHaveBeenCalledWith('/api/admin/recipes/products/import', {
    barcode: external.barcode,
  });
  expect(onSelect).toHaveBeenCalledWith({ ...external, id: 'imported-id' });
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(picker.isOpen()).toBe(false);
  expect(document.getElementById('recipe-preview-title')?.textContent).toBe('Vorschau');
  expect(document.querySelector<HTMLFieldSetElement>('.preview-language')?.hidden).toBe(false);
});

it('clears stale results as soon as the query changes and closes on editor-tab navigation', async () => {
  const auth = {
    authenticatedGet: jest.fn(async () =>
      response([{ id: 'product-id', barcode: '1234567890123', name: 'Haferflocken', brand: null }]),
    ),
    authenticatedPost: jest.fn(),
  };
  const picker = loadPicker();
  const container = document.getElementById('recipe-preview');
  if (!container) throw new Error('Preview container missing');
  const onClose = jest.fn();
  picker.open({
    auth,
    container,
    title: 'Haferflocken',
    query: 'Haferflocken',
    isEditable: () => true,
    isCurrent: () => true,
    onSelect: jest.fn(),
    onClose,
  });

  const input = document.querySelector<HTMLInputElement>('.recipe-product-query');
  if (!input) throw new Error('Product query missing');
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await tick();
  expect(document.querySelectorAll('.recipe-product-result')).toHaveLength(1);

  input.value = 'Milch';
  input.dispatchEvent(new Event('input', { bubbles: true }));
  expect(document.querySelectorAll('.recipe-product-result')).toHaveLength(0);
  document.querySelector<HTMLButtonElement>('.editor-tabs button')?.click();

  expect(picker.isOpen()).toBe(false);
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(document.getElementById('recipe-preview-title')?.textContent).toBe('Vorschau');
});
