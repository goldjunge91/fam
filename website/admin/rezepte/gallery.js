window.ScrappyGallery = ({ auth, el, node, action, ui, accessLost, openRecipe, openCatalog }) => {
  const tabs = el('gallery-tabs'),
    language = el('gallery-language'),
    pages = el('gallery-pages'),
    count = el('gallery-count'),
    upload = el('recipe-import');
  const labels = {
    all: 'Alle Rezepte',
    published: 'Veröffentlicht',
    draft: 'Entwürfe',
    review: 'In Prüfung',
    archived: 'Archiv',
  };
  let filter = 'all',
    page = 0,
    epoch = 0,
    archiveCount,
    imageHosts = new Set(),
    rows = [],
    archive = null,
    admin = false;
  const urls = new Set();
  const api = '/api/admin/recipes';
  const number = (n) => n.toLocaleString('de-DE');
  function paginate(container, index, size, total, change) {
    const start = index * size;
    const prev = action('‹', () => change(index - 1)),
      next = action('›', () => change(index + 1));
    prev.setAttribute('aria-label', 'Vorherige Seite');
    next.setAttribute('aria-label', 'Nächste Seite');
    prev.disabled = index === 0;
    next.disabled = start + size >= total;
    container.replaceChildren(
      node(
        'span',
        '',
        number(start + 1) +
          ' bis ' +
          number(Math.min(total, start + size)) +
          ' von ' +
          number(total),
      ),
      prev,
      next,
    );
    container.hidden = !total;
  }
  const importView = window.ScrappyImports({
    auth,
    el,
    node,
    ui,
    paginate,
    accessLost,
    number,
    load,
    allRows,
    acceptsImage: (address) => {
      const url = new URL(address);
      return url.protocol === 'https:' && !url.port && imageHosts.has(url.hostname);
    },
  });
  function release() {
    for (const url of urls) URL.revokeObjectURL(url);
    urls.clear();
  }
  function clear() {
    epoch++;
    release();
    importView.clear();
    admin = false;
    archive = null;
    archiveCount = undefined;
    imageHosts.clear();
    rows = [];
    page = 0;
    filter = 'all';
    language.value = '';
    tabs.replaceChildren();
    pages.replaceChildren();
    count.textContent = '';
    upload.hidden = true;
    ui.listPanel.inert = false;
  }
  async function collect(path, token) {
    const data = [];
    for (;;) {
      const {
        recipes,
        archiveCount: total,
        imageHosts: hosts,
      } = await auth.authenticatedGet(
        path + (data.length ? (path.includes('?') ? '&' : '?') + 'offset=' + data.length : ''),
      );
      if (token !== epoch) return [];
      if (total !== undefined) archiveCount = total;
      if (hosts) imageHosts = new Set(hosts);
      data.push(...recipes);
      if (recipes.length < 500) return data;
    }
  }
  function merge(records) {
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const r of records) byId.set(r.id, { ...r, ...byId.get(r.id) });
    rows = [...byId.values()];
  }
  async function allRows() {
    if (admin && !archive) {
      const token = epoch;
      archive = collect(api + '/catalog?archived=1', token)
        .then((items) => {
          if (epoch === token) merge(items);
        })
        .catch((error) => {
          if (token === epoch) archive = null;
          throw error;
        });
    }
    await archive;
    return rows;
  }
  async function load(isAdmin) {
    admin = isAdmin;
    const token = ++epoch,
      generation = auth.getGeneration();
    archive = null;
    upload.hidden = true;
    ui.list.setAttribute('aria-busy', 'true');
    ui.listStatus.textContent = 'Rezepte werden geladen …';
    try {
      const [drafts, catalog] = await Promise.all([
        collect(api, token),
        admin ? collect(api + '/catalog', token) : [],
      ]);
      if (token !== epoch) return;
      rows = drafts;
      merge(catalog);
      upload.hidden = !admin;
      await render();
    } catch {
      if (token !== epoch || accessLost(generation)) return;
      ui.listStatus.textContent =
        'Die Rezeptliste konnte nicht geladen werden. Prüfe den Zugang erneut.';
    } finally {
      if (token === epoch) ui.list.setAttribute('aria-busy', 'false');
    }
  }
  async function cover(r, wrap) {
    const path =
      r.cover && !r.coverStep
        ? api + '/' + encodeURIComponent(r.id) + '/images/' + encodeURIComponent(r.cover)
        : r.hasCover
          ? api + '/catalog/' + encodeURIComponent(r.id) + '/cover'
          : null;
    if (!path) return;
    const generation = auth.getGeneration();
    try {
      const response = await auth.authenticatedResponse(path);
      const data = await response.blob();
      if (!wrap.isConnected || generation !== auth.getGeneration()) return;
      const img = node('img');
      img.alt = '';
      img.src = URL.createObjectURL(data);
      urls.add(img.src);
      wrap.prepend(img);
    } catch {
      accessLost(generation);
    }
  }
  function state(r) {
    if (r.publicationStatus === 'archived') return 'archived';
    if (['language', 'cooking'].includes(r.stage)) return 'review';
    if (r.publicationStatus === 'published') return 'published';
    return 'draft';
  }
  function card(r) {
    const row = node('li');
    const button = action(
      '',
      () => (r.version ? openRecipe(r.id) : openCatalog(r)),
      'gallery-card',
    );
    const picture = node('span', 'gallery-picture');
    picture.append(node('span', 'gallery-placeholder', 'Kein Titelbild'));
    if (r.cookTimeMinutes)
      picture.append(node('span', 'gallery-time', r.cookTimeMinutes + ' Min.'));
    void cover(r, picture);
    const status = state(r);
    const meta = node('span', 'gallery-meta');
    const tag = {
      published: 'Veröffentlicht',
      review: r.stage === 'cooking' ? 'Kochprüfung' : 'Sprachprüfung',
      archived: 'Archiviert',
      draft:
        r.publicationStatus === 'withdrawn'
          ? 'Zurückgezogen'
          : r.stage === 'approved'
            ? 'Freigegeben'
            : r.stage === 'translation'
              ? 'Übersetzung'
              : 'Entwurf',
    }[status];
    meta.append(
      node('span', 'gallery-' + status, tag),
      node('small', '', r.titleEn ? 'DE · EN' : 'DE · EN fehlt'),
    );
    button.append(picture, node('strong', '', r.title || 'Unbenannter Entwurf'), meta);
    row.append(button);
    return row;
  }
  async function render() {
    const token = epoch;
    if (filter === 'archived') {
      const generation = auth.getGeneration();
      ui.listStatus.textContent = 'Archiv wird geladen …';
      try {
        await allRows();
      } catch {
        if (token === epoch && !accessLost(generation))
          ui.listStatus.textContent = 'Archiv nicht verfügbar. Klicke erneut auf Archiv.';
        return;
      }
      if (token !== epoch || filter !== 'archived') return;
    }
    ui.listStatus.textContent = '';
    const matches = (r, f) =>
      f === 'all'
        ? state(r) !== 'archived'
        : f === 'published'
          ? r.publicationStatus === 'published'
          : state(r) === f;
    tabs.replaceChildren(
      ...Object.entries(labels).map(([key, title]) => {
        const total = rows.filter((r) => matches(r, key)).length;
        const button = action(
          title,
          () => {
            filter = key;
            reset();
          },
          'gallery-tab',
        );
        button.append(
          node(
            'span',
            '',
            number(key === 'archived' && !archive ? Math.max(total, archiveCount ?? 0) : total),
          ),
        );
        button.dataset.status = key;
        button.setAttribute('aria-pressed', String(key === filter));
        return button;
      }),
    );
    const query = ui.search.value.trim().toLocaleLowerCase();
    const found = rows.filter(
      (r) =>
        matches(r, filter) &&
        (!language.value || Boolean(r.titleEn) === (language.value === 'both')) &&
        [r.title, r.titleEn, r.externalId].some((value) =>
          value?.toLocaleLowerCase().includes(query),
        ),
    );
    count.textContent = number(found.length) + ' Treffer';
    page = Math.min(page, Math.max(0, Math.ceil(found.length / 8) - 1));
    release();
    ui.list.replaceChildren(...found.slice(page * 8, page * 8 + 8).map(card));
    ui.empty.hidden = found.length > 0;
    paginate(pages, page, 8, found.length, (i) => {
      page = i;
      void render();
      ui.search.focus();
    });
  }
  function reset() {
    page = 0;
    void render();
  }
  language.addEventListener('change', reset);
  ui.search.addEventListener('input', reset);
  upload.addEventListener('click', () => {
    if (admin) importView.open();
  });
  return { clear, load };
};
