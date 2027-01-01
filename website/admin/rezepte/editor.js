(() => {
  const auth = window.ScrappyAdminAuth;
  const domain = window.ScrappyRecipeDomain;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const units = [
    ['g', 'g'],
    ['kg', 'kg'],
    ['ml', 'ml'],
    ['l', 'l'],
    ['piece', 'Stück'],
    ['package', 'Packung'],
    ['portion', 'Portion'],
  ];
  const el = (id) => document.getElementById(id);
  const ui = {
    listPanel: el('recipe-list-panel'),
    list: el('recipe-list'),
    listStatus: el('recipe-list-status'),
    empty: el('recipe-empty'),
    search: el('recipe-search'),
    newButton: el('recipe-new-button'),

    editorPanel: el('recipe-editor-panel'),
    back: el('recipe-back-button'),
    save: el('recipe-save-button'),
    saveState: el('recipe-save-state'),
    meta: el('recipe-editor-meta'),
    title: el('recipe-editor-title'),
    notice: el('recipe-editor-notice'),
    components: el('recipe-components'),
    steps: el('recipe-steps'),
    images: el('recipe-images'),
    upload: el('recipe-cover-upload'),
    preview: el('recipe-preview'),
    validation: el('recipe-validation'),
    conflict: el('recipe-conflict-dialog'),
    conflictVersion: el('recipe-conflict-version'),
    conflictLoad: el('recipe-conflict-load'),
    conflictOverwrite: el('recipe-conflict-overwrite'),
    base: {
      title: el('recipe-title'),
      titleEn: el('recipe-title-en'),
      instructions: el('recipe-instructions'),
      instructionsEn: el('recipe-instructions-en'),
      servings: el('recipe-servings'),
      prep: el('recipe-prep-time'),
      cook: el('recipe-cook-time'),
      source: el('recipe-source'),
      license: el('recipe-license'),
    },
    addComponent: el('recipe-add-component'),
    addStep: el('recipe-add-step'),
  };

  let session = null;
  let sessionGeneration = 0;
  let editorEpoch = 0;
  const gallery = window.ScrappyGallery({
    auth,
    el,
    node,
    action,
    ui,
    accessLost,
    openRecipe,
    openCatalog,
  });
  let recipeId = null;
  let version = null;
  let draft = null;
  let reviewState = null;
  let publicationState = null;
  let revision = 0;
  let savedRevision = 0;
  let saveTimer = null;
  let savePromise = null;
  let uploading = false;
  let conflictCurrent = null;
  let previewLanguage = 'de';
  const productCache = new Map();
  const imageUrls = new Map();
  const expandedIngredients = new Set();

  function node(tag, className = '', text = '') {
    const value = document.createElement(tag);
    if (className) value.className = className;
    if (text !== '') value.textContent = text;
    return value;
  }

  function action(label, onClick, className = 'button-quiet') {
    const value = node('button', className, label);
    value.type = 'button';
    value.addEventListener('click', onClick);
    return value;
  }

  function field(labelText, value, options = {}) {
    const label = node('label', options.className ?? 'editor-field');
    const caption = node('span', '', labelText);
    const input = node(options.multiline ? 'textarea' : 'input');
    if (!options.multiline && options.type) input.type = options.type;
    if (options.step) input.step = options.step;
    if (options.min !== undefined) input.min = String(options.min);
    if (options.autocomplete) input.autocomplete = options.autocomplete;
    input.value = value ?? '';
    if (options.placeholder) input.placeholder = options.placeholder;
    label.append(caption, input);
    return { label, input };
  }

  function isCurrent(generation = sessionGeneration, epoch = editorEpoch) {
    return (
      generation === auth.getGeneration() &&
      generation === sessionGeneration &&
      epoch === editorEpoch
    );
  }

  function accessLost(generation) {
    if (generation !== auth.getGeneration() && !auth.readSession()) {
      window.dispatchEvent(new CustomEvent('scrappy-admin-session-lost'));
      return true;
    }
    return false;
  }

  function showNotice(message = '', kind = 'info') {
    ui.notice.textContent = message;
    ui.notice.dataset.kind = kind;
    ui.notice.hidden = !message;
  }

  function showSaveState(message) {
    ui.saveState.textContent = message;
  }

  function hasEditRole() {
    return session?.recipeRole === 'admin' || session?.recipeRole === 'editor';
  }

  function isEditable() {
    return hasEditRole() && publicationState?.status !== 'archived';
  }

  function clearImageUrls() {
    for (const url of imageUrls.values()) URL.revokeObjectURL(url);
    imageUrls.clear();
    expandedIngredients.clear();
    el('editor-cover').hidden = true;
    el('editor-cover').removeAttribute('src');
  }

  function clear() {
    editorEpoch += 1;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = null;
    session = null;
    sessionGeneration = auth.getGeneration();
    gallery.clear();
    recipeId = null;
    version = null;
    draft = null;
    reviewState = null;
    publicationState = null;
    ui.editorPanel.inert = false;
    ui.editorPanel.removeAttribute('aria-busy');
    revision = 0;
    savedRevision = 0;
    savePromise = null;
    uploading = false;
    conflictCurrent = null;
    clearImageUrls();
    window.ScrappyRecipeProducts?.clear();
    window.ScrappyRecipeReviews?.clear();
    window.ScrappyRecipePublication?.clear();
    ui.list.replaceChildren();
    ui.listStatus.textContent = '';
    ui.empty.hidden = true;
    ui.components.replaceChildren();
    ui.steps.replaceChildren();
    ui.images.replaceChildren();
    ui.preview.replaceChildren();
    ui.validation.replaceChildren();
    ui.upload.value = '';
    ui.search.value = '';
    for (const input of Object.values(ui.base)) input.value = '';
    ui.meta.textContent = '';
    ui.title.textContent = 'Neues Rezept';
    el('editor-summary').textContent = '';
    ui.save.disabled = true;
    ui.newButton.disabled = false;

    if (ui.conflict.open) ui.conflict.close();
    ui.editorPanel.hidden = true;
    ui.listPanel.hidden = false;
    showNotice('');
    showSaveState('');
  }

  function loadList() {
    return gallery.load(session?.recipeRole === 'admin');
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.valueOf())
      ? ''
      : new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  async function backToList() {
    if (window.ScrappyRecipeReviews?.confirmLeave && !window.ScrappyRecipeReviews.confirmLeave())
      return;
    if (uploading) {
      showNotice('Warte, bis das Bild übertragen wurde.', 'error');
      return;
    }
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    while (draft && revision !== savedRevision) {
      const saved = await (savePromise ?? saveDraft());
      if (!saved || revision !== savedRevision) return;
    }
    ui.editorPanel.hidden = true;
    ui.listPanel.hidden = false;
    window.ScrappyRecipeReviews?.clear();
    ui.search.focus();
    await loadList();
  }

  async function open(value) {
    const nextGeneration = auth.getGeneration();
    if (
      session &&
      session.userId === value.userId &&
      session.recipeRole === value.recipeRole &&
      sessionGeneration === nextGeneration
    ) {
      const platformChanged = session.platformRole !== value.platformRole;
      session = value;
      if (platformChanged) window.ScrappyRecipeReviews?.render(getReviewContext());
      ui.newButton.hidden = !hasEditRole();
      await loadList();
      return;
    }
    if (session && !confirmLeave()) return;
    clear();
    session = value;
    sessionGeneration = auth.getGeneration();
    const epoch = editorEpoch;
    ui.newButton.hidden = !hasEditRole();
    ui.addComponent.disabled = !isEditable();
    ui.addStep.disabled = !isEditable();
    ui.upload.disabled = !isEditable();
    ui.listPanel.hidden = false;
    await loadList();
    if (!isCurrent(sessionGeneration, epoch)) return;
    ui.list.focus?.();
  }

  async function openRecipe(id) {
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    ui.listStatus.textContent = 'Rezept wird geöffnet …';
    try {
      const result = await auth.authenticatedGet(`/api/admin/recipes/${encodeURIComponent(id)}`);
      if (!isCurrent(generation, epoch)) return;
      await setRecipe(result, generation, epoch);
    } catch {
      if (accessLost(generation)) return;
      if (isCurrent(generation, epoch))
        ui.listStatus.textContent = 'Das Rezept konnte nicht geöffnet werden.';
    }
  }

  async function openCatalog(row) {
    if (session?.recipeRole !== 'admin') return;
    if (
      !window.confirm(
        row.publicationStatus === 'archived'
          ? 'Archivfassung zur Ansicht in die Redaktion übernehmen? Sie bleibt archiviert.'
          : 'Als Entwurf öffnen? Die veröffentlichte Fassung bleibt unverändert.',
      )
    )
      return;
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    ui.listPanel.inert = true;
    ui.listStatus.textContent = 'Katalogfassung und Bilder prüfen …';
    try {
      const result = await auth.authenticatedPost(
        '/api/admin/recipes/catalog/' + encodeURIComponent(row.id),
        {},
      );
      if (!isCurrent(generation, epoch)) return;
      await setRecipe(result, generation, epoch);
      ui.listStatus.textContent = '';
    } catch (error) {
      if (accessLost(generation) || !isCurrent(generation, epoch)) return;
      ui.listStatus.textContent =
        error.payload?.message ??
        (error.status === 409
          ? 'Der Katalogstand hat sich geändert. Prüfe die Vorlage.'
          : 'Übernahme fehlgeschlagen. Prüfe den Katalogeintrag und die Bilder.');
    } finally {
      if (generation === auth.getGeneration()) ui.listPanel.inert = false;
    }
  }

  async function createRecipe() {
    if (!hasEditRole()) return;
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    ui.newButton.disabled = true;
    ui.listStatus.textContent = 'Entwurf wird angelegt …';
    try {
      const result = await auth.authenticatedPost('/api/admin/recipes', {
        draft: domain.createDraft(),
      });
      if (!isCurrent(generation, epoch)) return;
      await setRecipe(result, generation, epoch);
      ui.listStatus.textContent = '';
    } catch {
      if (accessLost(generation)) return;
      if (isCurrent(generation, epoch))
        ui.listStatus.textContent = 'Der Entwurf konnte nicht angelegt werden.';
    } finally {
      if (generation === auth.getGeneration() && sessionGeneration === generation)
        ui.newButton.disabled = !hasEditRole();
    }
  }

  async function setRecipe(result, generation = sessionGeneration, epoch = editorEpoch) {
    if (!isCurrent(generation, epoch)) return;
    if (
      !result ||
      typeof result.id !== 'string' ||
      !result.draft ||
      !Number.isInteger(result.version)
    ) {
      showNotice('Der Server hat eine unvollständige Rezeptfassung geliefert.', 'error');
      return;
    }
    window.ScrappyRecipeProducts?.clear();
    editorEpoch += 1;
    epoch = editorEpoch;
    clearImageUrls();
    recipeId = result.id;
    version = result.version;
    draft = structuredClone(result.draft);
    reviewState = result.review
      ? structuredClone(result.review)
      : {
          stage: 'draft',
          canDecide: false,
          canManage: false,
          assignee: null,
          cooking: null,
          language: null,
          feedback: null,
          issues: [],
        };
    publicationState = result.publication
      ? structuredClone(result.publication)
      : { status: 'unpublished', publishedVersion: null, languages: [] };
    revision += 1;
    savedRevision = revision;
    conflictCurrent = null;
    ui.listPanel.hidden = true;
    ui.editorPanel.hidden = false;
    updateEditorMeta();
    ui.title.textContent = draft.base.title || 'Neues Rezept';
    ui.save.disabled = !isEditable();
    ui.upload.disabled = !isEditable();
    ui.addComponent.disabled = !isEditable();
    ui.addStep.disabled = !isEditable();
    showSaveState(`Gespeichert · ${formatDate(result.updatedAt)}`);
    showNotice('');
    writeBaseFields();

    renderAll();
    window.ScrappyRecipeReviews?.render(getReviewContext());
    window.ScrappyRecipePublication?.render(getReviewContext());
    await Promise.all([hydrateProducts(generation, epoch), loadImagePreviews(generation, epoch)]);
  }

  function writeBaseFields() {
    ui.base.title.value = draft.base.title;
    ui.base.titleEn.value = draft.base.titleEn;
    ui.base.instructions.value = draft.base.instructions ?? '';
    ui.base.instructionsEn.value = draft.base.instructionsEn ?? '';
    ui.base.servings.value = draft.base.defaultServings;
    ui.base.prep.value = draft.base.prepTimeMinutes ?? '';
    ui.base.cook.value = draft.base.cookTimeMinutes ?? '';
    ui.base.source.value = draft.base.source;
    ui.base.license.value = draft.base.license;
    for (const input of Object.values(ui.base)) input.disabled = !isEditable();
  }

  function renderAll() {
    renderComponents();
    renderSteps();
    renderImages();
    renderPreview();
    renderValidation();
  }

  function componentForItem(itemKey) {
    return (
      draft.components.find((component) => component.items.some((item) => item.key === itemKey)) ??
      null
    );
  }

  function itemDisplayName(itemKey) {
    const component = componentForItem(itemKey);
    const item = domain.findItem(draft, itemKey);
    if (!item) return `Fehlende Zutat (${itemKey})`;
    const componentIndex = draft.components.indexOf(component);
    const group = component.name || component.nameEn || `Gruppe ${componentIndex + 1}`;
    return `${item.ingredientName || 'Unbenannte Zutat'} · ${group}`;
  }

  function updateComponentItemLabels(component) {
    for (const item of component.items) {
      ui.steps
        .querySelectorAll(`.step-reference[data-item-key="${CSS.escape(item.key)}"] span`)
        .forEach((label) => {
          label.textContent = itemDisplayName(item.key);
        });
      ui.steps.querySelectorAll('select').forEach((select) => {
        const option = select.querySelector(`option[value="${CSS.escape(item.key)}"]`);
        if (option) option.textContent = itemDisplayName(item.key);
      });
    }
  }

  function changed({ rerender = false } = {}) {
    if (!draft || !isEditable()) return;
    revision += 1;
    showSaveState('Ungespeichert');
    ui.title.textContent = draft.base.title || 'Neues Rezept';
    if (rerender) {
      renderComponents();
      renderSteps();
      renderImages();
    }
    renderPreview();
    renderValidation();
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = null;
      void saveDraft();
    }, 850);
  }

  function readNumber(input, integer = false) {
    const raw = input.value.trim();
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && (!integer || Number.isInteger(parsed)) ? parsed : null;
  }

  function bindBaseFields() {
    for (const field of ['instructions', 'instructionsEn']) {
      ui.base[field].addEventListener('input', () => {
        if (!draft) return;
        draft.base[field] = ui.base[field].value;
        changed();
      });
    }
    ui.base.title.addEventListener('input', () => {
      if (!draft) return;
      draft.base.title = ui.base.title.value;
      changed();
    });
    ui.base.titleEn.addEventListener('input', () => {
      if (!draft) return;
      draft.base.titleEn = ui.base.titleEn.value;
      changed();
    });
    ui.base.servings.addEventListener('input', () => {
      if (!draft) return;
      draft.base.defaultServings = readNumber(ui.base.servings, true) ?? 0;
      changed();
    });
    ui.base.prep.addEventListener('input', () => {
      if (!draft) return;
      draft.base.prepTimeMinutes = readNumber(ui.base.prep, true);
      changed();
    });
    ui.base.cook.addEventListener('input', () => {
      if (!draft) return;
      draft.base.cookTimeMinutes = readNumber(ui.base.cook, true);
      changed();
    });
    ui.base.source.addEventListener('input', () => {
      if (!draft) return;
      draft.base.source = ui.base.source.value;
      changed();
    });
    ui.base.license.addEventListener('input', () => {
      if (!draft) return;
      draft.base.license = ui.base.license.value;
      changed();
    });
  }

  function renderComponents() {
    if (!draft) return;
    ui.components.replaceChildren(
      ...draft.components.map((component, componentIndex) => {
        const card = node('section', 'component-card');
        const heading = node('header', 'component-heading');
        const names = node('div', 'component-name-fields');
        const de = field('Gruppe · Deutsch', component.name, { className: 'component-name' });
        const en = field('Group · English', component.nameEn, { className: 'component-name' });
        de.input.disabled = en.input.disabled = !isEditable();
        de.input.addEventListener('input', () => {
          component.name = de.input.value;
          updateComponentItemLabels(component);
          changed();
        });
        en.input.addEventListener('input', () => {
          component.nameEn = en.input.value;
          updateComponentItemLabels(component);
          changed();
        });
        names.append(de.label, en.label);
        const actions = node('div', 'component-actions');
        actions.append(
          action('↑', () => moveComponent(componentIndex, -1), 'button-quiet'),
          action('↓', () => moveComponent(componentIndex, 1), 'button-quiet'),
          action('Zutat hinzufügen', () => addItem(component.key), 'button-quiet'),
          action('Gruppe entfernen', () => removeComponent(component.key), 'button-quiet'),
        );
        for (const button of actions.querySelectorAll('button')) button.disabled = !isEditable();
        heading.append(names, actions);
        const list = node('div', 'ingredient-list');
        list.append(
          ...component.items.map((item, index) => renderIngredient(component, item, index)),
        );
        card.append(heading, list);
        return card;
      }),
    );
  }

  function renderIngredient(component, item, index) {
    const card = node('article', 'ingredient-card');
    card.dataset.itemKey = item.key;
    const details = node('div', 'ingredient-details');
    const toggle = action(
      '',
      () => {
        details.hidden = !details.hidden;
        if (details.hidden) expandedIngredients.delete(item.key);
        else expandedIngredients.add(item.key);
        toggle.setAttribute('aria-expanded', String(!details.hidden));
      },
      'ingredient-toggle',
    );
    details.hidden = Boolean(item.ingredientName) && !expandedIngredients.has(item.key);
    toggle.setAttribute('aria-expanded', String(!details.hidden));
    const label = node('strong', '', item.ingredientName || 'Neue Zutat');
    const linkedSteps = domain.stepKeysForItem(draft, item.key);
    toggle.append(
      label,
      node(
        'small',
        '',
        linkedSteps.length
          ? 'Schritt ' +
              draft.steps
                .flatMap((step, i) => (linkedSteps.includes(step.key) ? [i + 1] : []))
                .join(', ')
          : 'Schritte zuordnen',
      ),
    );
    const top = node('header', 'ingredient-link-heading');
    top.append(node('strong', '', item.ingredientName || 'Neue Zutat'));
    const order = node('div', 'item-actions');
    order.append(
      action('↑', () => moveItem(component.key, index, -1)),
      action('↓', () => moveItem(component.key, index, 1)),
      action('Zutat entfernen', () => removeItem(item.key)),
    );
    for (const button of order.querySelectorAll('button')) button.disabled = !isEditable();
    top.append(order);
    const grid = node('div', 'ingredient-form-grid');
    const de = field('Zutat · Deutsch', item.ingredientName);
    const en = field('Ingredient · English', item.ingredientNameEn);
    const quantity = field('Menge', item.quantity, { type: 'number', min: 0, step: '0.01' });
    const unitLabel = node('label', 'editor-field');
    unitLabel.append(node('span', '', 'Einheit'));
    const unit = node('select');
    for (const [value, label] of units) {
      const option = node('option', '', label);
      option.value = value;
      unit.append(option);
    }
    unit.value = item.unit;
    unitLabel.append(unit);
    const grams = field('Gesamtgewicht · g · optional', item.grams, {
      type: 'number',
      min: 0.01,
      max: 999999.99,
      step: '0.01',
    });
    grams.input.placeholder = 'Zum Beispiel 125';
    const gramsHint = node('p', 'ingredient-weight-note', 'Für g und kg aus der Menge berechnet.');
    function updateGramsControl() {
      const derived = item.unit === 'g' || item.unit === 'kg';
      grams.label.hidden = derived;
      gramsHint.hidden = !derived;
      grams.input.disabled = !isEditable() || derived;
    }
    updateGramsControl();
    const optionalWrap = node('label', 'optional-field');
    const optional = node('input');
    optional.type = 'checkbox';
    optional.checked = item.optional;
    optional.disabled = !isEditable();
    optionalWrap.append(optional, node('span', '', 'Optional'));
    const note = field('Hinweis · Deutsch', item.note, {
      className: 'editor-field ingredient-wide',
    });
    const noteEn = field('Note · English', item.noteEn, {
      className: 'editor-field ingredient-wide',
    });
    for (const input of [de.input, en.input, quantity.input, unit, note.input, noteEn.input])
      input.disabled = !isEditable();
    de.input.addEventListener('input', () => {
      item.ingredientName = de.input.value;
      label.textContent = item.ingredientName || 'Neue Zutat';
      top.querySelector('strong').textContent = item.ingredientName || 'Neue Zutat';
      ui.steps
        .querySelectorAll(`.step-reference[data-item-key="${CSS.escape(item.key)}"] span`)
        .forEach((label) => {
          label.textContent = itemDisplayName(item.key);
        });
      ui.steps.querySelectorAll('select').forEach((select) => {
        const option = select.querySelector(`option[value="${CSS.escape(item.key)}"]`);
        if (option) option.textContent = itemDisplayName(item.key);
      });
      changed();
    });
    en.input.addEventListener('input', () => {
      item.ingredientNameEn = en.input.value;
      changed();
    });
    quantity.input.addEventListener('input', () => {
      item.quantity = readNumber(quantity.input);
      item.grams = null;
      grams.input.value = '';
      changed();
      updateIngredientSummary(item);
    });
    unit.addEventListener('change', () => {
      item.unit = unit.value;
      item.grams = null;
      grams.input.value = '';
      updateGramsControl();
      changed();
    });
    grams.input.addEventListener('input', () => {
      item.grams = readNumber(grams.input);
      changed();
    });
    optional.addEventListener('change', () => {
      item.optional = optional.checked;
      changed();
    });
    note.input.addEventListener('input', () => {
      item.note = note.input.value;
      changed();
    });
    noteEn.input.addEventListener('input', () => {
      item.noteEn = noteEn.input.value;
      changed();
    });
    grid.append(
      de.label,
      en.label,

      grams.label,
      gramsHint,
      optionalWrap,
      note.label,
      noteEn.label,
    );

    const product = node('div', 'product-link');

    const current = node('div', 'product-current');
    current.dataset.productFor = item.key;
    current.append(node('span', '', productName(item.productId)));
    if (item.productId) {
      const unlink = action('Verknüpfung lösen', () => updateProductLink(item.key, null));
      unlink.title = 'Verknüpfung lösen';
      unlink.setAttribute('aria-label', 'Verknüpfung lösen');
      unlink.disabled = !isEditable();
      current.append(unlink);
    }
    const search = action('Produkt suchen', () => openProductPicker(item), 'product-picker-open');
    search.disabled = !hasEditRole();
    product.append(current, search);

    const links = node('div', 'ingredient-steps');
    links.append(node('span', 'ingredient-steps-title', 'In Schritten verwenden'));
    for (const step of draft.steps) {
      const linked = domain.stepKeysForItem(draft, item.key).includes(step.key);
      const toggle = action(
        `Schritt ${draft.steps.indexOf(step) + 1}`,
        () => toggleIngredientStep(item.key, step.key),
        'step-link-toggle',
      );
      toggle.setAttribute('aria-pressed', String(linked));
      toggle.disabled = !isEditable();
      links.append(toggle);
    }
    const remaining = node('div', 'ingredient-remaining');
    remaining.dataset.remainingFor = item.key;
    const summary = node('div', 'ingredient-summary');
    summary.append(toggle, quantity.label, unitLabel, product);
    details.append(top, grid, links, remaining);
    card.append(summary, details);
    setIngredientSummary(item, remaining);
    return card;
  }

  function productName(id) {
    if (!id) return 'Kein Produkt verknüpft';
    const product = productCache.get(id);
    if (!product) return 'Produkt wird geladen …';
    return product.brand ? `${product.name} · ${product.brand}` : product.name;
  }

  async function hydrateProducts(generation, epoch) {
    const ids = [
      ...new Set(
        draft.components.flatMap((component) =>
          component.items.map((item) => item.productId).filter(Boolean),
        ),
      ),
    ];
    const missing = ids.filter((id) => !productCache.has(id));
    await Promise.all(
      missing.map(async (id) => {
        try {
          const product = await auth.authenticatedGet(
            `/api/admin/recipes/products/${encodeURIComponent(id)}`,
          );
          if (
            isCurrent(generation, epoch) &&
            product?.id === id &&
            typeof product.name === 'string'
          )
            productCache.set(id, product);
        } catch {
          accessLost(generation);
        }
      }),
    );
    if (isCurrent(generation, epoch)) renderComponents();
  }

  function updateProductLink(itemKey, productId) {
    try {
      draft = domain.setProductLink(draft, itemKey, productId);
      changed({ rerender: true });
    } catch {
      showNotice('Die Produktverknüpfung konnte nicht geändert werden.', 'error');
    }
  }

  function openProductPicker(item, query = item.ingredientName) {
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    const picker = window.ScrappyRecipeProducts;
    if (!isCurrent(generation, epoch) || !hasEditRole()) return;
    if (!picker) {
      showNotice('Die Produktsuche konnte nicht geladen werden. Lade die Seite neu.', 'error');
      return;
    }
    const archived = publicationState?.status === 'archived';
    const canRestore =
      archived && window.ScrappyPublicationDomain.canPerform('unarchive', getReviewContext());
    ui.components.querySelector('.ingredient-selected')?.classList.remove('ingredient-selected');
    ui.components
      .querySelector(`.ingredient-card[data-item-key="${CSS.escape(item.key)}"]`)
      ?.classList.add('ingredient-selected');
    picker.open({
      auth,
      container: ui.preview,
      title: item.ingredientName || 'Zutat',
      query,
      archived,
      onUnarchive: canRestore
        ? async (term) => {
            if (!isCurrent(generation, epoch)) return;
            const id = recipeId;
            const restored = await window.ScrappyRecipePublication.unarchive();
            if (!restored || recipeId !== id || !isCurrent(generation) || !isEditable()) return;
            const current = domain.findItem(draft, item.key);
            if (current) openProductPicker(current, term);
          }
        : null,
      isCurrent: () => isCurrent(generation, epoch) && Boolean(domain.findItem(draft, item.key)),
      isEditable,
      onAccessLost: () => accessLost(generation),
      onClose: () => {
        ui.components
          .querySelector('.ingredient-selected')
          ?.classList.remove('ingredient-selected');
        renderPreview();
      },
      onSelect: (product) => {
        if (!isCurrent(generation, epoch) || !isEditable() || !domain.findItem(draft, item.key))
          return;
        if (typeof product?.id !== 'string' || typeof product.name !== 'string') {
          showNotice('Das Produkt konnte nicht verknüpft werden.', 'error');
          return;
        }
        productCache.set(product.id, product);
        updateProductLink(item.key, product.id);
      },
    });
  }

  function updateIngredientSummary(item) {
    const target = ui.components.querySelector(`[data-remaining-for="${CSS.escape(item.key)}"]`);
    if (!target) return;
    setIngredientSummary(item, target);
  }

  function setIngredientSummary(item, target) {
    const remaining = domain.remainingQuantity(draft, item.key);
    if (remaining === null) {
      target.textContent = 'Mengen aus Schritten werden hier zusammengezählt.';
      target.dataset.kind = 'info';
    } else {
      target.textContent = `Noch nicht zugeordnet: ${remaining} ${item.unit}`;
      target.dataset.kind = remaining < 0 ? 'error' : 'info';
    }
  }

  function renderSteps() {
    if (!draft) return;
    ui.steps.replaceChildren(
      ...draft.steps.map((step, index) => {
        const card = node('section', 'step-card');
        const heading = node('header', 'step-heading');
        const left = node('div', 'step-heading-title');
        left.append(node('h4', '', `Schritt ${index + 1}`));
        const tools = node('div', 'step-tools');
        const timer = node('input');
        timer.type = 'number';
        timer.min = '1';
        timer.step = '1';
        timer.inputMode = 'numeric';
        timer.placeholder = 'Minuten';
        timer.setAttribute('aria-label', `Zeit für Schritt ${index + 1}`);
        timer.value = step.timerMinutes ?? '';
        timer.disabled = !isEditable();
        timer.addEventListener('input', () => {
          step.timerMinutes = readNumber(timer, true);
          changed();
        });
        const actions = node('div', 'step-actions');
        actions.append(
          action('↑', () => moveStep(index, -1)),
          action('↓', () => moveStep(index, 1)),
          action('Text', () => addTextSegment(step.key)),
          action('Schritt entfernen', () => removeStep(step.key)),
        );
        for (const button of actions.querySelectorAll('button')) button.disabled = !isEditable();
        tools.append(timer, actions);
        heading.append(left, tools);
        const segments = node('div', 'step-segments');
        for (const [segmentIndex, segment] of step.segments.entries()) {
          segments.append(renderSegment(step, segment, segmentIndex));
        }
        const addIngredient = node('div', 'step-add-ingredient');
        const select = node('select');
        select.setAttribute('aria-label', `Zutat für Schritt ${index + 1}`);
        const empty = node('option', '', 'Zutat auswählen');
        empty.value = '';
        select.append(empty);
        for (const component of draft.components) {
          for (const item of component.items) {
            const option = node('option', '', itemDisplayName(item.key));
            option.value = item.key;
            select.append(option);
          }
        }
        select.disabled = !isEditable();
        const add = action('Zutat einsetzen', () => {
          if (!select.value) return;
          draft = domain.linkIngredient(draft, step.key, select.value);
          changed({ rerender: true });
        });
        add.disabled = !isEditable();
        addIngredient.append(select, add);
        card.append(heading, segments, addIngredient);
        return card;
      }),
    );
  }

  function renderSegment(step, segment, index) {
    const card = node('div', segment.type === 'text' ? 'step-text-segment' : 'step-reference');
    if (segment.type === 'text') {
      const de = field('Anleitung · Deutsch', segment.de, {
        multiline: true,
        className: 'editor-field',
      });
      const en = field('Instructions · English', segment.en, {
        multiline: true,
        className: 'editor-field',
      });
      de.input.className = 'step-textarea';
      en.input.className = 'step-textarea';
      for (const [language, input] of [
        ['de', de.input],
        ['en', en.input],
      ]) {
        input.dataset.stepKey = step.key;
        input.dataset.segmentIndex = String(index);
        input.dataset.language = language;
      }
      for (const input of [de.input, en.input]) input.disabled = !isEditable();
      const deHost = node('div', 'ingredient-mention-host');
      const enHost = node('div', 'ingredient-mention-host');
      const dePopup = node('div', 'ingredient-mention-popup');
      const enPopup = node('div', 'ingredient-mention-popup');
      for (const popup of [dePopup, enPopup]) {
        popup.hidden = true;
        popup.setAttribute('role', 'listbox');
      }
      deHost.append(de.label, dePopup);
      enHost.append(en.label, enPopup);
      bindIngredientMention(step, segment, index, 'de', de.input, dePopup);
      bindIngredientMention(step, segment, index, 'en', en.input, enPopup);
      const tools = segmentTools(step, index);
      card.append(deHost, enHost, tools);
      return card;
    }
    const item = domain.findItem(draft, segment.itemKey);
    const label = node('span', '', itemDisplayName(segment.itemKey));
    card.dataset.itemKey = segment.itemKey;
    const amount = node('input');
    amount.type = 'number';
    amount.min = '0';
    amount.step = '0.01';
    amount.placeholder = 'Menge';
    amount.setAttribute('aria-label', `Menge für ${item?.ingredientName ?? 'fehlende Zutat'}`);
    amount.value = segment.quantity ?? '';
    amount.disabled = !isEditable();
    amount.addEventListener('input', () => {
      segment.quantity = readNumber(amount);
      changed();
      if (item) updateIngredientSummary(item);
    });
    card.append(label, amount, segmentTools(step, index));
    return card;
  }

  function bindIngredientMention(step, segment, segmentIndex, language, input, popup) {
    function update() {
      if (!isEditable()) return;
      const caret = input.selectionStart ?? input.value.length;
      const marker = input.value.lastIndexOf('@', Math.max(0, caret - 1));
      if (marker < 0) {
        popup.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        return;
      }
      const { search: query, quantity } = domain.parseIngredientMention(
        input.value.slice(marker + 1, caret),
      );
      if (/\s/.test(query)) {
        popup.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        return;
      }
      const matches = draft.components
        .flatMap((component) =>
          component.items.map((item) => ({
            item,
            label: `${itemDisplayName(item.key)}${quantity === null ? '' : ` · ${quantity.toLocaleString('de-DE')} ${item.unit}`}`,
            search:
              `${item.ingredientName} ${item.ingredientNameEn} ${component.name} ${component.nameEn}`.toLocaleLowerCase(),
          })),
        )
        .filter((candidate) => candidate.search.includes(query.toLocaleLowerCase()));
      popup.replaceChildren(
        ...matches.map((candidate) => {
          const option = action(
            candidate.label,
            () => {
              const currentText = input.value;
              const before = currentText.slice(0, marker);
              const after = currentText.slice(caret);
              segment[language] = before;
              const afterSegment = { type: 'text', de: '', en: '' };
              afterSegment[language] = after;
              step.segments.splice(segmentIndex + 1, 0, {
                type: 'ingredient',
                itemKey: candidate.item.key,
                quantity,
              });
              step.segments.splice(segmentIndex + 2, 0, afterSegment);
              changed({ rerender: true });
              const focusIndex = segmentIndex + 2;
              const replacement = ui.steps.querySelector(
                `[data-step-key="${CSS.escape(step.key)}"][data-segment-index="${focusIndex}"][data-language="${language}"]`,
              );
              replacement?.focus();
              replacement?.setSelectionRange(0, 0);
            },
            'ingredient-mention-option',
          );
          option.setAttribute('role', 'option');
          return option;
        }),
      );
      if (!matches.length)
        popup.append(node('span', 'ingredient-mention-empty', 'Keine passende Zutat.'));
      popup.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    }

    popup.addEventListener('mousedown', (event) => event.preventDefault());
    popup.parentElement.addEventListener('focusout', (event) => {
      if (popup.parentElement.contains(event.relatedTarget)) return;
      popup.hidden = true;
      input.setAttribute('aria-expanded', 'false');
    });
    input.addEventListener('input', () => {
      segment[language] = input.value;
      changed();
      update();
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !popup.hidden) {
        event.preventDefault();
        popup.hidden = true;
        input.setAttribute('aria-expanded', 'false');
      } else if (event.key === 'ArrowDown' && !popup.hidden) {
        event.preventDefault();
        popup.querySelector('button')?.focus();
      } else if (event.key === 'Enter' && !popup.hidden) {
        const options = popup.querySelectorAll('button');
        if (options.length === 1) {
          event.preventDefault();
          options[0].click();
        }
      }
    });
  }

  function segmentTools(step, index) {
    const tools = node('div', 'segment-actions');
    const up = action('↑', () => moveSegment(step.key, index, -1));
    const down = action('↓', () => moveSegment(step.key, index, 1));
    const remove = action('Entfernen', () => removeSegment(step.key, index));
    up.disabled = down.disabled = remove.disabled = !isEditable();
    tools.append(up, down, remove);
    return tools;
  }

  function renderImages() {
    if (!draft) return;
    ui.images.replaceChildren(
      ...draft.images.map((image) => {
        const card = node('article', 'recipe-image-card');
        card.dataset.imageKey = image.key;
        const preview = node('img', 'recipe-image-preview');
        preview.alt = image.alt || '';
        const url = imageUrls.get(image.key);
        if (url) preview.src = url;
        const details = node('div', 'image-details');
        const source = field('Bildquelle', image.source);
        const license = field('Bildlizenz', image.license);
        const alt = field('Bildbeschreibung · Deutsch', image.alt, { multiline: true });
        const altEn = field('Image description · English', image.altEn, { multiline: true });
        for (const item of [source, license, alt, altEn]) {
          item.input.disabled = !isEditable();
          item.input.addEventListener('input', () => {
            image.source = source.input.value;
            image.license = license.input.value;
            image.alt = alt.input.value;
            image.altEn = altEn.input.value;
            preview.alt = image.alt;
            changed();
          });
          details.append(item.label);
        }
        const credits = node('details', 'image-wide photo-credits');
        credits.open = image.rightsConfirmed === false;
        credits.append(node('summary', '', 'Quelle, Urheber und Nutzungsrechte'));
        const fields = node('div', 'image-details');
        const confirm = node('input');
        function resetRights() {
          if (image.rightsConfirmed !== undefined) {
            confirm.checked = false;
            image.rightsConfirmed = false;
          }
        }
        for (const input of [source.input, license.input])
          input.addEventListener('input', resetRights, true);
        for (const [key, label] of Object.entries({
          sourceUrl: 'Originaladresse',
          sourcePageUrl: 'Quellseite',
          author: 'Urheber',
          licenseUrl: 'Lizenzlink',
          attributionText: 'Text für die Namensnennung',
        })) {
          const control = field(label, image[key] ?? '', { multiline: key === 'attributionText' });
          control.input.disabled = !isEditable();
          control.input.addEventListener('input', () => {
            image[key] = control.input.value;
            resetRights();
            changed();
          });
          fields.append(control.label);
        }
        for (const [key, label] of [
          ['attributionRequired', 'Namensnennung erforderlich'],
          ['rightsConfirmed', 'Nutzungsrechte geprüft und bestätigt'],
        ]) {
          if (key === 'rightsConfirmed' && image.rightsConfirmed === undefined) continue;
          const control = node('label', 'image-wide credit-choice');
          const input = key === 'rightsConfirmed' ? confirm : node('input');
          input.type = 'checkbox';
          input.checked = !!image[key];
          input.disabled = !isEditable();
          input.addEventListener('change', () => {
            image[key] = input.checked;
            if (key !== 'rightsConfirmed') resetRights();
            changed();
          });
          control.append(input, node('span', '', label));
          fields.append(control);
        }
        credits.append(fields);
        details.append(credits);
        const stepLabel = node('label', 'editor-field');
        stepLabel.append(node('span', '', 'Zu Schritt'));
        const step = node('select');
        const none = node('option', '', 'Titelbild');
        none.value = '';
        step.append(none);
        draft.steps.forEach((item, index) => {
          const option = node('option', '', `Schritt ${index + 1}`);
          option.value = item.key;
          step.append(option);
        });
        step.value = image.stepKey ?? '';
        step.disabled = !isEditable();
        step.addEventListener('change', () => {
          image.stepKey = step.value || null;
          changed();
        });
        stepLabel.append(step);
        details.append(stepLabel);
        const remove = action('Bild aus Entwurf entfernen', () => {
          draft.images = draft.images.filter((candidate) => candidate.key !== image.key);
          imageUrls.delete(image.key);
          if (url) URL.revokeObjectURL(url);
          changed({ rerender: true });
        });
        remove.disabled = !isEditable();
        card.append(preview, details, remove);
        return card;
      }),
    );
  }

  async function loadImagePreviews(generation, epoch) {
    const images = [...draft.images];
    await Promise.all(
      images.map(async (image) => {
        if (imageUrls.has(image.key)) return;
        try {
          const response = await auth.authenticatedResponse(
            `/api/admin/recipes/${encodeURIComponent(recipeId)}/images/${encodeURIComponent(image.key)}`,
          );
          const blob = await response.blob();
          if (
            !isCurrent(generation, epoch) ||
            !draft.images.some((current) => current.key === image.key)
          )
            return;
          const url = URL.createObjectURL(blob);
          imageUrls.set(image.key, url);
          const card = ui.images.querySelector(`[data-image-key="${CSS.escape(image.key)}"]`);
          const preview = card?.querySelector('img');
          if (preview) preview.src = url;
          renderPreview();
        } catch {
          accessLost(generation);
        }
      }),
    );
  }

  async function uploadImage(file) {
    if (!file || !draft || !isEditable()) return;
    if (!recipeId) {
      showNotice('Speichere zuerst den Rezeptentwurf.', 'error');
      return;
    }
    if (!IMAGE_TYPES.has(file.type) || file.size > MAX_IMAGE_BYTES) {
      showNotice('Nutze JPEG, PNG oder WebP mit höchstens 5 MiB.', 'error');
      ui.upload.value = '';
      return;
    }
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    ui.upload.disabled = true;
    uploading = true;
    showNotice('Bild wird übertragen …');
    try {
      const response = await auth.authenticatedResponse(
        `/api/admin/recipes/${encodeURIComponent(recipeId)}/images`,
        {
          method: 'POST',
          headers: { 'Content-Type': file.type },
          body: file,
        },
      );
      const result = await response.json();
      if (!isCurrent(generation, epoch)) return;
      if (typeof result?.key !== 'string' || !result.key) throw new Error('invalid_image_response');
      draft.images.push({
        key: result.key,
        stepKey: null,
        source: '',
        license: draft.base.license,
        alt: '',
        altEn: '',
      });
      changed({ rerender: true });
      showNotice('Bild hochgeladen. Ergänze Quelle und Bildbeschreibung.');
      const url = URL.createObjectURL(file);
      imageUrls.set(result.key, url);
      renderImages();
      renderPreview();
      void saveDraft();
    } catch {
      if (accessLost(generation)) return;
      if (isCurrent(generation, epoch))
        showNotice('Das Bild konnte nicht hochgeladen werden.', 'error');
    } finally {
      if (isCurrent(generation, epoch)) {
        uploading = false;
        ui.upload.disabled = !isEditable();
      }
      ui.upload.value = '';
    }
  }

  function formatIngredient(item, quantity, english) {
    const name =
      (english ? item.ingredientNameEn : item.ingredientName) ||
      item.ingredientName ||
      item.ingredientNameEn;
    if (quantity === null) return name;
    const singular = quantity === 1;
    const labels = english
      ? {
          piece: singular ? 'piece' : 'pieces',
          package: singular ? 'pack' : 'packs',
          portion: singular ? 'portion' : 'portions',
        }
      : {
          piece: 'Stück',
          package: singular ? 'Packung' : 'Packungen',
          portion: singular ? 'Portion' : 'Portionen',
        };
    const number = quantity.toLocaleString(english ? 'en' : 'de');
    return [number, labels[item.unit] ?? item.unit, name].join(' ');
  }

  function renderPreview() {
    if (!draft) return;
    const cover = el('editor-cover');
    const source = imageUrls.get(draft.images.find((image) => !image.stepKey)?.key);
    cover.hidden = !source;
    if (source && cover.src !== source) cover.src = source;
    const count = draft.components.reduce((sum, c) => sum + c.items.length, 0);
    el('editor-summary').textContent = [
      draft.base.cookTimeMinutes ? draft.base.cookTimeMinutes + ' Min.' : null,
      count + (count === 1 ? ' Zutat' : ' Zutaten'),
      draft.steps.length + (draft.steps.length === 1 ? ' Schritt' : ' Schritte'),
    ]
      .filter(Boolean)
      .join(' · ');
    if (window.ScrappyRecipeProducts?.isOpen()) return;
    const english = previewLanguage === 'en';
    ui.preview.replaceChildren();
    const title = node(
      'h2',
      '',
      (english ? draft.base.titleEn : draft.base.title) ||
        (english ? 'Untitled recipe' : 'Rezept ohne Titel'),
    );
    const { defaultServings: servings, prepTimeMinutes, cookTimeMinutes } = draft.base;
    const minutes = (prepTimeMinutes ?? 0) + (cookTimeMinutes ?? 0);
    const servingLabel = english
      ? servings === 1
        ? 'serving'
        : 'servings'
      : servings === 1
        ? 'Portion'
        : 'Portionen';
    const meta = node(
      'p',
      'preview-meta',
      `${servings} ${servingLabel}${minutes ? ' · ' + minutes + ' min' : ''}`,
    );
    for (const image of draft.images.filter((candidate) => candidate.stepKey === null)) {
      const url = imageUrls.get(image.key);
      if (url) {
        const preview = node('img', 'recipe-preview-image');
        preview.src = url;
        preview.alt = english ? image.altEn : image.alt;
        ui.preview.append(preview);
      }
    }
    ui.preview.append(title, meta);
    const instructions = english ? draft.base.instructionsEn : draft.base.instructions;
    if (instructions) ui.preview.append(node('p', '', instructions));
    const ingredientsTitle = node('h3', '', english ? 'Ingredients' : 'Zutaten');
    ui.preview.append(ingredientsTitle);
    for (const component of draft.components) {
      if (component.name || component.nameEn)
        ui.preview.append(
          node(
            'h4',
            '',
            (english ? component.nameEn : component.name) || component.name || component.nameEn,
          ),
        );
      const list = node('ul');
      for (const item of component.items) {
        const note = english ? item.noteEn : item.note;
        const text = formatIngredient(item, item.quantity, english);
        list.append(
          node('li', '', text + (item.optional ? ' (optional)' : '') + (note ? ', ' + note : '')),
        );
      }
      ui.preview.append(list);
    }
    ui.preview.append(node('h3', '', english ? 'Method' : 'Zubereitung'));
    draft.steps.forEach((step, index) => {
      const section = node('section', 'preview-step');
      section.append(node('h4', '', `${index + 1}.`));
      for (const image of draft.images.filter((candidate) => candidate.stepKey === step.key)) {
        const url = imageUrls.get(image.key);
        if (!url) continue;
        const preview = node('img', 'recipe-preview-image');
        preview.src = url;
        preview.alt = english ? image.altEn : image.alt;
        section.append(preview);
      }
      for (const segment of step.segments) {
        if (segment.type === 'text') {
          const text = english ? segment.en : segment.de;
          if (text) section.append(node('p', '', text));
        } else {
          const item = domain.findItem(draft, segment.itemKey);
          if (item)
            section.append(
              node('p', 'preview-reference', formatIngredient(item, segment.quantity, english)),
            );
        }
      }
      ui.preview.append(section);
    });
    document.querySelectorAll('[data-preview-language]').forEach((button) => {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.previewLanguage === previewLanguage),
      );
    });
  }

  const issueText = {
    required: 'Pflichtfeld fehlt.',
    positive_integer_required: 'Gib eine ganze Zahl größer als null ein.',
    duplicate_or_missing_key: 'Eine Kennung fehlt oder kommt mehrfach vor.',
    missing_product_link: 'Dieses Produkt ist noch nicht verknüpft.',
    positive_quantity_required: 'Die Menge muss größer als null sein.',
    invalid_total_weight:
      'Das Gesamtgewicht muss höchstens 999999,99 g und auf zwei Dezimalstellen genau sein.',
    unsupported_unit: 'Diese Einheit wird nicht unterstützt.',
    ingredient_not_found: 'Ein Schritt verweist auf eine fehlende Zutat.',
    missing_step_link: 'Diese Zutat kommt in keinem Schritt vor.',
    step_quantity_exceeded: 'Die zugeordnete Menge ist größer als die Zutatenmenge.',
    step_not_found: 'Ein Bild verweist auf einen fehlenden Schritt.',
  };

  function renderValidation() {
    if (!draft) return;
    const issues = domain.validateDraft(draft).map((issue) => {
      const componentMatch = issue.path.match(/^components\.(\d+)\.items\.(\d+)/);
      const itemKeyMatch = issue.path.match(/^items\.([^.]+)\./);
      const component = componentMatch ? draft.components[Number(componentMatch[1])] : null;
      const item = componentMatch
        ? component?.items[Number(componentMatch[2])]
        : itemKeyMatch
          ? domain.findItem(draft, itemKeyMatch[1])
          : null;
      const itemComponent = component ?? (item ? componentForItem(item.key) : null);
      const group =
        itemComponent?.name ||
        itemComponent?.nameEn ||
        (itemComponent ? `Gruppe ${draft.components.indexOf(itemComponent) + 1}` : '');
      const context = item?.ingredientName
        ? `${item.ingredientName}${group ? ` · ${group}` : ''}: `
        : '';
      return node(
        'p',
        'validation-item',
        `${context}${issueText[issue.code] ?? 'Bitte prüfe diesen Eintrag.'}`,
      );
    });
    for (const [index, image] of draft.images.entries()) {
      if (!image.source.trim())
        issues.push(node('p', 'validation-item', `Bild ${index + 1}: Quelle fehlt.`));
      if (!image.license.trim())
        issues.push(node('p', 'validation-item', `Bild ${index + 1}: Lizenz fehlt.`));
      if (image.rightsConfirmed === false)
        issues.push(
          node('p', 'validation-item', `Bild ${index + 1} · Nutzungsrechte noch nicht bestätigt.`),
        );
      if (image.attributionRequired && !image.attributionText?.trim())
        issues.push(node('p', 'validation-item', `Bild ${index + 1} · Namensnennung fehlt.`));
    }
    ui.validation.replaceChildren(...issues);
  }

  function saveDraft(options = {}) {
    if (savePromise) {
      return savePromise;
    }
    const operation = performSave(options);
    savePromise = operation;
    const clearPromise = () => {
      if (savePromise === operation) savePromise = null;
    };
    void operation.then(clearPromise, clearPromise);
    return operation;
  }

  async function performSave({ expectedVersion = version } = {}) {
    if (!draft || !recipeId || !isEditable()) return false;
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const generation = sessionGeneration;
    const epoch = editorEpoch;
    const sentRevision = revision;
    const snapshot = structuredClone(draft);
    showSaveState('Speichert …');
    ui.save.disabled = true;
    try {
      const result = await auth.authenticatedPut(
        `/api/admin/recipes/${encodeURIComponent(recipeId)}`,
        {
          expectedVersion,
          draft: snapshot,
        },
      );
      if (!isCurrent(generation, epoch)) return false;
      if (
        typeof result?.id !== 'string' ||
        result.id !== recipeId ||
        !Number.isInteger(result.version)
      ) {
        throw new Error('invalid_save_response');
      }
      version = result.version;
      if (result.review) reviewState = structuredClone(result.review);
      if (result.publication) publicationState = structuredClone(result.publication);
      savedRevision = sentRevision;
      updateEditorMeta();
      showSaveState(
        revision === sentRevision
          ? `Gespeichert · ${formatDate(result.updatedAt)}`
          : 'Ungespeichert',
      );
      if (ui.notice.dataset.kind === 'error') showNotice('');

      window.ScrappyRecipeReviews?.render(getReviewContext());
      window.ScrappyRecipePublication?.render(getReviewContext());
      return true;
    } catch (error) {
      if (accessLost(generation)) return false;
      if (!isCurrent(generation, epoch)) return false;
      if (error instanceof auth.ApiError && error.status === 409 && error.payload?.current) {
        conflictCurrent = error.payload.current;
        ui.conflictVersion.textContent = `Serverfassung ${conflictCurrent.version}`;
        ui.conflict.showModal();
        showSaveState('Versionskonflikt');
      } else {
        showNotice(
          'Der Entwurf konnte nicht gespeichert werden. Deine Eingaben bleiben offen.',
          'error',
        );
        showSaveState('Speichern fehlgeschlagen');
      }
      return false;
    } finally {
      if (isCurrent(generation, epoch)) {
        ui.save.disabled = !isEditable();
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = null;
        if (revision > sentRevision && !ui.conflict.open) {
          saveTimer = setTimeout(() => {
            saveTimer = null;
            void saveDraft();
          }, 120);
        }
      }
    }
  }

  function updateEditorMeta() {
    const status = publicationState?.status ?? 'unpublished';
    const labels = {
      unpublished: 'Entwurf',
      published: 'Veröffentlicht',
      withdrawn: 'Zurückgezogen',
      archived: 'Archiviert',
    };
    const liveVersion = publicationState?.publishedVersion;
    if (status === 'published' && Number.isInteger(liveVersion) && liveVersion !== version) {
      ui.meta.textContent = `Live-Fassung ${liveVersion} · Entwurf ${version}`;
      return;
    }
    ui.meta.textContent = `${labels[status] ?? 'Entwurf'} · Fassung ${version}`;
  }

  function loadConflictVersion() {
    if (!conflictCurrent?.draft) return;
    const current = conflictCurrent;
    conflictCurrent = null;
    ui.conflict.close();
    void setRecipe(current, sessionGeneration, editorEpoch);
    showNotice('Die Serverfassung ist geladen.');
  }

  function overwriteConflict() {
    if (!conflictCurrent) return;
    const current = conflictCurrent;
    conflictCurrent = null;
    ui.conflict.close();
    void saveDraft({ expectedVersion: current.version });
  }

  function move(values, index, delta) {
    const next = index + delta;
    if (next < 0 || next >= values.length) return values;
    const keys = values.map((value) => value.key);
    [keys[index], keys[next]] = [keys[next], keys[index]];
    return domain.reorderByKeys(values, keys);
  }

  function moveComponent(index, delta) {
    draft.components = move(draft.components, index, delta);
    changed({ rerender: true });
  }

  function moveItem(componentKey, index, delta) {
    const component = draft.components.find((value) => value.key === componentKey);
    component.items = move(component.items, index, delta);
    changed({ rerender: true });
  }

  function moveStep(index, delta) {
    draft.steps = move(draft.steps, index, delta);
    changed({ rerender: true });
  }

  function moveSegment(stepKey, index, delta) {
    const step = draft.steps.find((value) => value.key === stepKey);
    const next = index + delta;
    if (next < 0 || next >= step.segments.length) return;
    [step.segments[index], step.segments[next]] = [step.segments[next], step.segments[index]];
    changed({ rerender: true });
  }

  function addItem(componentKey) {
    const component = draft.components.find((value) => value.key === componentKey);
    component.items.push({
      key: crypto.randomUUID(),
      ingredientName: '',
      ingredientNameEn: '',
      productId: null,
      quantity: null,
      grams: null,
      unit: 'g',
      optional: false,
      note: '',
      noteEn: '',
    });
    changed({ rerender: true });
  }

  function removeItem(itemKey) {
    const references = domain.referencesToItem(draft, itemKey);
    const location = componentForItem(itemKey);
    if (!location) return;
    const componentIndex = draft.components.indexOf(location);
    const item = location.items.find((candidate) => candidate.key === itemKey);
    const groupName = location.name || location.nameEn || `Gruppe ${componentIndex + 1}`;
    const affectedSteps = references.map((reference) => {
      const stepNumber = draft.steps.findIndex((step) => step.key === reference.stepKey) + 1;
      return `Schritt ${stepNumber}`;
    });
    const detail = affectedSteps.length ? ` Verknüpft in ${affectedSteps.join(', ')}.` : '';
    if (
      references.length &&
      !window.confirm(
        `${item.ingredientName || 'Zutat'} aus „${groupName}“ entfernen?${detail} Verknüpfungen werden aus dem Entwurf entfernt.`,
      )
    )
      return;
    draft = domain.removeIngredientReferences(draft, itemKey);
    changed({ rerender: true });
  }

  function removeComponent(componentKey) {
    const component = draft.components.find((value) => value.key === componentKey);
    if (
      component.items.length &&
      !window.confirm(
        `Gruppe „${component.name || component.nameEn || 'Ohne Namen'}“ mit ${component.items.length} Zutaten entfernen?`,
      )
    )
      return;
    for (const item of component.items) draft = domain.removeIngredientReferences(draft, item.key);
    draft.components = draft.components.filter((value) => value.key !== componentKey);
    changed({ rerender: true });
  }

  function toggleIngredientStep(itemKey, stepKey) {
    const step = draft.steps.find((value) => value.key === stepKey);
    const matching = step.segments.some(
      (segment) => segment.type === 'ingredient' && segment.itemKey === itemKey,
    );
    if (matching)
      step.segments = step.segments.filter(
        (segment) => segment.type !== 'ingredient' || segment.itemKey !== itemKey,
      );
    else draft = domain.linkIngredient(draft, stepKey, itemKey);
    changed({ rerender: true });
  }

  function addTextSegment(stepKey) {
    const step = draft.steps.find((value) => value.key === stepKey);
    step.segments.push({ type: 'text', de: '', en: '' });
    changed({ rerender: true });
  }

  function removeSegment(stepKey, index) {
    const step = draft.steps.find((value) => value.key === stepKey);
    step.segments.splice(index, 1);
    changed({ rerender: true });
  }

  function removeStep(stepKey) {
    draft.steps = draft.steps.filter((step) => step.key !== stepKey);
    draft.images = draft.images.map((image) =>
      image.stepKey === stepKey ? { ...image, stepKey: null } : image,
    );
    changed({ rerender: true });
  }

  function addComponent() {
    draft.components.push({ key: crypto.randomUUID(), name: '', nameEn: '', items: [] });
    changed({ rerender: true });
  }

  function addStep() {
    draft.steps.push({
      key: crypto.randomUUID(),
      timerMinutes: null,
      segments: [{ type: 'text', de: '', en: '' }],
    });
    changed({ rerender: true });
  }

  function getReviewContext() {
    if (
      !session ||
      !draft ||
      !reviewState ||
      !publicationState ||
      !recipeId ||
      !Number.isInteger(version)
    )
      return null;
    const review = structuredClone(reviewState);
    if (publicationState.status === 'archived') {
      review.canManage = false;
      review.canDecide = false;
    }
    return {
      id: recipeId,
      version,
      draft: structuredClone(draft),
      review,
      publication: structuredClone(publicationState),
      role: session.recipeRole,
      platformAdmin: session.platformRole === 'supa-admin',
      token: { id: recipeId, generation: sessionGeneration, epoch: editorEpoch },
    };
  }

  function setPublicationBusy(value) {
    ui.editorPanel.inert = value;
    ui.editorPanel.setAttribute('aria-busy', String(value));
  }

  function isReviewContextCurrent(token) {
    return Boolean(
      token &&
        token.id === recipeId &&
        token.generation === sessionGeneration &&
        isCurrent(token.generation, token.epoch),
    );
  }

  async function saveBeforeReview() {
    const token = { id: recipeId, generation: sessionGeneration, epoch: editorEpoch };
    if (!draft || !recipeId) return false;
    if (uploading) {
      showNotice('Warte, bis das Bild übertragen wurde.', 'error');
      return false;
    }
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    if (revision === savedRevision && !savePromise) return true;
    const saved = await (savePromise ?? saveDraft());
    return saved && revision === savedRevision && isReviewContextCurrent(token);
  }

  function canPerformReviewAction(actionName, current = getReviewContext()) {
    if (!current) return false;
    const { review, role } = current;
    if (actionName === 'requestCooking') return review.canManage && review.stage === 'draft';
    if (actionName === 'requestLanguage') return review.canManage && review.stage === 'translation';
    if (actionName === 'cancel')
      return review.canManage && ['cooking', 'language'].includes(review.stage);
    if (actionName === 'passCooking' || actionName === 'return') {
      return (
        review.canDecide &&
        ['cooking', 'language'].includes(review.stage) &&
        (actionName !== 'passCooking' || review.stage === 'cooking')
      );
    }
    if (actionName === 'passLanguage') return review.canDecide && review.stage === 'language';
    if (actionName === 'reopenCooking') {
      return (
        role === 'admin' &&
        review.canManage &&
        Boolean(review.cooking) &&
        !['cooking', 'language'].includes(review.stage)
      );
    }
    if (actionName === 'reopenLanguage') {
      return (
        role === 'admin' &&
        review.canManage &&
        Boolean(review.language) &&
        !['cooking', 'language'].includes(review.stage)
      );
    }
    return false;
  }

  async function applyReviewDetail(result, token) {
    if (!isReviewContextCurrent(token) || result?.id !== token.id) return false;
    await setRecipe(result, token.generation, token.epoch);
    return recipeId === token.id && Boolean(reviewState);
  }

  async function applyPublicationDetail(result, token) {
    if (!isReviewContextCurrent(token) || result?.id !== token.id) return false;
    await setRecipe(result, token.generation, token.epoch);
    return recipeId === token.id && Boolean(publicationState);
  }

  async function returnAfterReview(token) {
    if (!isReviewContextCurrent(token)) return false;
    const currentSession = session;
    clear();
    session = currentSession;
    sessionGeneration = token.generation;
    ui.listStatus.textContent = 'Rezeptliste wird aktualisiert …';
    await loadList();
    return token.generation === auth.getGeneration() && sessionGeneration === token.generation;
  }

  function confirmLeave() {
    const unsavedRecipe = Boolean(
      draft && (revision !== savedRevision || savePromise || saveTimer),
    );
    const unsavedReview = Boolean(window.ScrappyRecipeReviews?.hasUnsaved?.());
    if (!unsavedRecipe && !unsavedReview) return true;
    return window.confirm('Es gibt ungesendete Rezept- oder Prüfeingaben. Verwerfen?');
  }

  ui.newButton.addEventListener('click', createRecipe);

  ui.back.addEventListener('click', backToList);
  ui.save.addEventListener('click', () => void saveDraft());
  ui.addComponent.addEventListener('click', addComponent);
  ui.addStep.addEventListener('click', addStep);
  ui.upload.addEventListener('change', () => void uploadImage(ui.upload.files?.[0]));
  ui.conflictLoad.addEventListener('click', loadConflictVersion);
  ui.conflictOverwrite.addEventListener('click', overwriteConflict);
  window.addEventListener('beforeunload', (event) => {
    if (
      draft &&
      isEditable() &&
      (revision !== savedRevision || savePromise || saveTimer || uploading)
    ) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
  for (const button of document.querySelectorAll('[data-preview-language]')) {
    button.addEventListener('click', () => {
      previewLanguage = button.dataset.previewLanguage;
      renderPreview();
    });
  }
  bindBaseFields();

  window.ScrappyRecipeEditor = {
    applyReviewDetail,
    applyPublicationDetail,
    clear,
    confirmLeave,
    getReviewContext,
    isReviewContextCurrent,
    isPublicationContextCurrent: isReviewContextCurrent,
    setPublicationBusy,
    canPerformReviewAction,
    open,
    returnAfterReview,
    saveBeforeReview,
  };
})();
