(() => {
  let picker = null;
  let requestSequence = 0;

  function make(tag, className = '', text = '') {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(label, className, onClick) {
    const element = make('button', className, label);
    element.type = 'button';
    element.addEventListener('click', onClick);
    return element;
  }

  function active(context, sequence) {
    return picker === context && requestSequence === sequence && context.isCurrent();
  }

  function canEdit(context) {
    return picker === context && context.isCurrent() && context.isEditable();
  }

  function accessWasLost(context, error) {
    const status = Number(error?.status);
    if (status !== 401 && status !== 403) return false;
    context.onAccessLost?.();
    return true;
  }

  function failureMessage(error, fallback) {
    if (typeof error?.payload?.message === 'string') return error.payload.message;
    if (typeof error?.message === 'string') return error.message;
    return fallback;
  }

  function restore(context, notify) {
    if (picker !== context) return;
    if (context.timer) clearTimeout(context.timer);
    picker = null;
    requestSequence += 1;
    context.container.replaceChildren();
    context.title.textContent = context.previousTitle;
    context.header.className = context.previousHeaderClass;
    context.closeButton.remove();
    context.language.hidden = context.previousLanguageHidden;
    if (notify) context.onClose?.();
  }

  function mergeProducts(context) {
    const products = [];
    const seenBarcodes = new Set();
    const seenIds = new Set();
    for (const product of [...context.localProducts, ...context.offProducts]) {
      if (!product || typeof product.name !== 'string') continue;
      const barcode = typeof product.barcode === 'string' ? product.barcode.trim() : '';
      const id = typeof product.id === 'string' ? product.id : '';
      if (barcode && seenBarcodes.has(barcode)) continue;
      if (id && seenIds.has(id)) continue;
      if (barcode) seenBarcodes.add(barcode);
      if (id) seenIds.add(id);
      products.push(product);
    }
    return products;
  }

  function resultDetail(product) {
    const details = [];
    if (product.brand) details.push(product.brand);
    if (Number.isFinite(product.quantity) && typeof product.unit === 'string') {
      const units = {
        g: 'g',
        kg: 'kg',
        ml: 'ml',
        l: 'l',
        piece: 'Stück',
        pack: 'Packung',
        package: 'Packung',
        portion: 'Portion',
      };
      details.push(
        `${product.quantity.toLocaleString('de-DE')} ${units[product.unit] ?? product.unit}`,
      );
    }
    details.push(product.source === 'open-food-facts' ? 'Open Food Facts' : 'Scrappy');
    return details.join(' · ');
  }

  function renderResults(context) {
    const products = mergeProducts(context);
    context.results.replaceChildren();
    if (!products.length) {
      context.results.append(make('p', 'recipe-product-empty', 'Keine Produkte gefunden.'));
      return;
    }

    for (const product of products) {
      const row = make('div', 'recipe-product-result');
      const text = make('div', 'recipe-product-result-copy');
      text.append(
        make('strong', 'recipe-product-result-name', product.name),
        make('span', 'recipe-product-result-detail', resultDetail(product)),
      );
      const link = button(
        'Verknüpfen',
        'recipe-product-link',
        () => void selectProduct(context, product, link),
      );
      link.disabled = !canEdit(context) || (!product.id && !product.barcode);
      row.append(text);
      if (canEdit(context)) row.append(link);
      context.results.append(row);
    }
  }

  async function selectProduct(context, product, link) {
    if (!canEdit(context)) return;
    if (product.id) {
      context.onSelect(product);
      restore(context, true);
      return;
    }
    if (!product.barcode || typeof context.auth.authenticatedPost !== 'function') return;

    const sequence = requestSequence;
    link.disabled = true;
    context.status.textContent = 'Produkt wird übernommen …';
    try {
      const imported = await context.auth.authenticatedPost('/api/admin/recipes/products/import', {
        barcode: product.barcode,
      });
      if (!active(context, sequence) || !canEdit(context)) return;
      if (typeof imported?.id !== 'string' || typeof imported?.name !== 'string')
        throw new Error('Das Produkt wurde unvollständig übernommen.');
      context.onSelect(imported);
      restore(context, true);
    } catch (error) {
      if (accessWasLost(context, error)) return;
      if (!active(context, sequence)) return;
      context.status.textContent = failureMessage(
        error,
        'Das Produkt konnte nicht übernommen werden.',
      );
      link.disabled = false;
    }
  }

  async function searchCatalog(context, query) {
    const sequence = ++requestSequence;
    context.localQuery = query.trim();
    context.localProducts = [];
    context.offProducts = [];
    context.offSearched = false;
    if (query.trim().length < 2) {
      context.status.textContent = 'Gib mindestens zwei Zeichen ein.';
      renderResults(context);
      return;
    }

    context.status.textContent = 'Produktkatalog wird durchsucht …';
    renderResults(context);
    try {
      const data = await context.auth.authenticatedGet(
        `/api/admin/recipes/products?q=${encodeURIComponent(query.trim())}`,
      );
      if (!active(context, sequence)) return;
      context.localProducts = Array.isArray(data?.products)
        ? data.products
            .filter((product) => product && typeof product.name === 'string')
            .map((product) => ({ ...product, source: 'catalog' }))
        : [];
      context.status.textContent = context.localProducts.length
        ? 'Open Food Facts wird nur auf Anfrage durchsucht.'
        : 'Keine lokalen Treffer. Open Food Facts kann separat durchsucht werden.';
      renderResults(context);
    } catch (error) {
      if (accessWasLost(context, error)) return;
      if (!active(context, sequence)) return;
      context.status.textContent = 'Der Produktkatalog konnte nicht geladen werden.';
      renderResults(context);
    }
  }

  async function searchOff(context) {
    if (picker !== context || !context.isCurrent()) return;
    if (context.timer) clearTimeout(context.timer);
    context.timer = null;
    const query = context.input.value.trim();
    if (query.length < 2) {
      context.status.textContent = 'Gib mindestens zwei Zeichen ein.';
      context.input.focus();
      return;
    }

    if (context.localQuery !== query) context.localPromise = searchCatalog(context, query);
    if (context.localPromise) await context.localPromise;
    if (picker !== context || !context.isCurrent() || context.input.value.trim() !== query) return;

    const sequence = ++requestSequence;
    context.offProducts = [];
    context.offSearched = false;
    context.status.textContent = 'Open Food Facts wird durchsucht …';
    renderResults(context);
    try {
      const data = await context.auth.authenticatedGet(
        `/api/admin/recipes/products/off?q=${encodeURIComponent(query)}`,
      );
      if (!active(context, sequence)) return;
      context.offProducts = Array.isArray(data?.products)
        ? data.products
            .filter((product) => product && typeof product.name === 'string')
            .map((product) => ({ ...product, source: 'open-food-facts' }))
        : [];
      context.offSearched = true;
      context.status.textContent = context.offProducts.length
        ? 'Open Food Facts wurde einbezogen.'
        : 'Keine Treffer bei Open Food Facts.';
      renderResults(context);
    } catch (error) {
      if (accessWasLost(context, error)) return;
      if (!active(context, sequence)) return;
      context.status.textContent = 'Open Food Facts ist gerade nicht erreichbar.';
      renderResults(context);
    }
  }

  function scheduleCatalogSearch(context) {
    if (context.timer) clearTimeout(context.timer);
    requestSequence += 1;
    context.localQuery = null;
    context.localPromise = null;
    context.localProducts = [];
    context.offProducts = [];
    context.offSearched = false;
    context.results.replaceChildren();
    context.status.textContent = 'Produktkatalog wird durchsucht …';
    context.timer = setTimeout(() => {
      context.timer = null;
      context.localPromise = searchCatalog(context, context.input.value);
    }, 220);
  }

  function open(options) {
    if (picker) restore(picker, false);
    const title = document.getElementById('recipe-preview-title');
    const language = document.querySelector('.preview-language');
    if (!title || !language || !options?.container) return false;

    const context = {
      ...options,
      title,
      header: title.parentElement,
      language,
      previousTitle: title.textContent,
      previousHeaderClass: title.parentElement.className,
      previousLanguageHidden: language.hidden,
      localProducts: [],
      offProducts: [],
      offSearched: false,
      localQuery: null,
      localPromise: null,
      timer: null,
    };
    const panel = make('section', 'recipe-product-picker');
    context.closeButton = button('×', 'recipe-product-close', () => restore(context, true));
    context.closeButton.setAttribute('aria-label', 'Schließen');
    context.header.classList.add('recipe-product-preview-header');
    context.header.append(context.closeButton);

    title.textContent = `${options.title} verknüpfen`;
    const form = make('div', 'recipe-product-search');
    const label = make('label', '', 'Produkt suchen');
    context.input = make('input', 'recipe-product-query');
    context.input.type = 'search';
    context.input.value = options.query ?? '';
    context.input.autocomplete = 'off';
    context.input.setAttribute('aria-label', 'Produkt suchen');
    label.append(context.input);
    context.offButton = button(
      'Open Food Facts durchsuchen',
      'recipe-product-off-search',
      () => void searchOff(context),
    );
    form.append(label, context.offButton);

    context.status = make(
      'p',
      'recipe-product-status',
      'Open Food Facts wird nur auf Anfrage durchsucht.',
    );
    context.status.setAttribute('role', 'status');
    context.results = make('div', 'recipe-product-results');
    context.results.setAttribute('aria-live', 'polite');
    if (context.archived) {
      const archive = make('div', 'recipe-product-archive');
      archive.append(
        make(
          'p',
          '',
          context.onUnarchive
            ? 'Archiviert. Zum Verknüpfen musst du das Rezept entarchivieren. Es bleibt unveröffentlicht.'
            : 'Archiviert. Die Rezeptadministration muss das Rezept vor dem Verknüpfen entarchivieren.',
        ),
      );
      if (context.onUnarchive) {
        archive.append(
          button('Entarchivieren', 'button-quiet recipe-product-unarchive', () => {
            if (picker === context && context.isCurrent())
              void context.onUnarchive(context.input.value);
          }),
        );
      }
      panel.append(archive);
    }
    panel.append(form, context.status, context.results);
    context.container.replaceChildren(panel);
    context.title.textContent = `${options.title} verknüpfen`;
    context.language.hidden = true;
    picker = context;

    context.input.addEventListener('input', () => scheduleCatalogSearch(context));
    context.input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        void searchOff(context);
      }
    });
    context.input.focus();
    scheduleCatalogSearch(context);
    return true;
  }

  window.ScrappyRecipeProducts = {
    open,
    close() {
      if (picker) restore(picker, true);
    },
    clear() {
      if (picker) restore(picker, false);
    },
    isOpen() {
      return picker !== null;
    },
  };

  document.addEventListener('click', (event) => {
    if (picker && event.target?.closest?.('.editor-tabs button')) restore(picker, true);
  });
})();
