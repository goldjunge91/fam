window.ScrappyImports = ({
  auth,
  el,
  node,
  ui,
  paginate,
  accessLost,
  number,
  load,
  allRows,
  acceptsImage,
}) => {
  const get = (name) => el('file-' + name);
  const panel = get('panel'),
    drop = get('drop'),
    preview = get('preview'),
    withImages = get('with-images'),
    status = get('status'),
    search = get('search'),
    selected = get('selected'),
    consent = get('consent'),
    restore = get('restore'),
    start = get('start'),
    progress = get('progress'),
    stop = get('stop'),
    read = get('read'),
    back = get('back');
  let token = 0,
    page = 0,
    entries = [],
    visible = [],
    found = [],
    schemaVersion,
    running = false,
    cancel = false;
  const imported = new Set();
  function reset() {
    token++;
    entries = [];
    visible = [];
    found = [];
    page = 0;
    running = false;
    cancel = false;
    withImages.checked = true;
    withImages.disabled = false;
    for (const id of ['de', 'en', 'search', 'images', 'folder']) get(id).value = '';
    for (const id of ['status', 'progress', 'counts', 'names', 'selected', 'rows', 'pages'])
      get(id).replaceChildren();
    restore.checked = false;
    restore.disabled = false;
    preview.hidden = true;
    drop.hidden = false;
    read.disabled = false;
    stop.hidden = true;
    back.disabled = false;
    get('reset').disabled = false;
  }
  function clear() {
    reset();
    imported.clear();
    panel.hidden = true;
  }
  function open() {
    reset();
    ui.listPanel.hidden = true;
    panel.hidden = false;
    get('title').focus();
  }
  function summary() {
    const chosen = entries.filter((e) => e.checked);
    consent.hidden = !chosen.some((e) => e.archived);
    if (consent.hidden) restore.checked = false;
    selected.textContent = number(chosen.length) + ' ausgewählt';
    withImages.disabled = running;
    start.disabled = running || !chosen.length || (!consent.hidden && !restore.checked);
    const all = get('all');
    const eligible = found.filter((e) => !e.locked);
    all.hidden = eligible.length <= 40;
    all.disabled = running;
    all.textContent = eligible.every((e) => e.checked)
      ? 'Alle Treffer abwählen'
      : 'Alle ' + number(eligible.length) + ' Treffer auswählen';
    const select = get('select');
    const selectable = visible.filter((e) => !e.locked);
    select.disabled = running || !selectable.length;
    select.textContent =
      selectable.every((e) => e.checked) && selectable.length
        ? 'Auswahl aufheben'
        : 'Sichtbare auswählen';
  }
  function imageSummary(entry) {
    const details = node('details', 'file-images');
    const issues = entry.images.filter((image) => image.error || image.failure).length;
    const count = entry.images.length;
    const text =
      count +
      (count === 1 ? ' Bild' : ' Bilder') +
      (issues ? ' · ' + issues + ' fehlerhaft' : ' · ' + count + ' zugeordnet') +
      ' · Rechte prüfen';
    details.append(node('summary', '', text));
    details.open = entry.expanded ?? !!issues;
    details.addEventListener('toggle', () => {
      entry.expanded = details.open;
    });
    for (const image of entry.images) {
      const problem = image.error || image.failure;
      const title = image.stepIndex === null ? 'Titelbild' : 'Schritt ' + (image.stepIndex + 1);
      const line = node('p', problem ? 'file-error' : '');
      const info = image.metadata;
      const status = node(
        'strong',
        '',
        problem || image.status || (image.file ? 'Lokale Datei' : 'HTTPS'),
      );
      image.statusNode = status;
      line.append(node('span', '', title + ' · ' + image.name + ' · '), status);
      if (info)
        line.append(
          node(
            'small',
            '',
            [
              info.source || 'Quelle fehlt',
              info.author,
              info.license || 'Lizenz fehlt',
              info.attributionText || (info.attributionRequired ? 'Namensnennung fehlt' : ''),
              info.sourceUrl,
              info.sourcePageUrl !== info.sourceUrl ? info.sourcePageUrl : '',
              info.licenseUrl,
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        );
      details.append(line);
    }
    return details;
  }
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    found = entries.filter((e) =>
      [e.recipe.title, e.recipe.externalId, e.english?.title].some((v) =>
        v?.toLocaleLowerCase().includes(query),
      ),
    );
    visible = found.slice(page * 40, page * 40 + 40);
    get('rows').replaceChildren(
      ...visible.flatMap((entry) => {
        const row = node('label', 'file-row'),
          check = node('input'),
          titles = node('span');
        check.type = 'checkbox';
        check.checked = entry.checked;
        check.disabled = running || entry.locked;
        check.addEventListener('change', () => {
          if (entry.archived) restore.checked = false;
          entry.checked = check.checked;
          summary();
        });
        titles.append(
          node('strong', '', entry.recipe.title),
          node('small', '', entry.english?.title ?? entry.recipe.externalId),
        );
        row.append(
          check,
          titles,
          node('span', entry.error ? 'file-error' : '', entry.error || entry.label),
        );
        return withImages.checked && entry.images.length ? [row, imageSummary(entry)] : [row];
      }),
    );
    if (!visible.length) get('rows').append(node('p', '', 'Keine Treffer.'));
    paginate(get('pages'), page, 40, found.length, (i) => {
      page = i;
      render();
      search.focus();
    });
    summary();
  }
  async function parse(file) {
    if (!file.size || file.size > 100000000)
      throw Error('Die Datei ist leer oder größer als 100 MB.');
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      throw Error('Ungültige JSON-Datei.');
    }
    if (
      ![1, 2].includes(data?.schemaVersion) ||
      !Array.isArray(data.recipes) ||
      !data.recipes.length
    )
      throw Error('Erwartet wird eine Rezeptdatei mit schemaVersion 1 oder 2 und recipes.');
    const ids = new Map(),
      slugs = new Set();
    for (const r of data.recipes) {
      if (
        typeof r?.externalId !== 'string' ||
        !r.externalId.trim() ||
        typeof r.title !== 'string' ||
        !r.title.trim() ||
        typeof r.slug !== 'string'
      )
        throw Error('Ein Rezept hat keine gültige Kennung, keinen Kurznamen oder keinen Titel.');
      if (ids.has(r.externalId) || slugs.has(r.slug))
        throw Error('Doppelte Kennung oder doppelter Kurzname bei „' + r.title + '“.');
      ids.set(r.externalId, r);
      slugs.add(r.slug);
    }
    return { version: data.schemaVersion, ids };
  }
  async function compare(files) {
    if (running || read.disabled) return;
    if (!files[0] || files.length > 2) {
      status.textContent = 'Wähle die deutsche Datei und optional die englische Datei.';
      return;
    }
    const current = ++token,
      generation = auth.getGeneration();
    read.disabled = true;
    status.textContent = 'Dateien prüfen und mit dem Katalog abgleichen …';
    try {
      const [de, en, records] = await Promise.all([
        parse(files[0]),
        files[1] ? parse(files[1]) : null,
        allRows(),
      ]);
      if (token !== current || generation !== auth.getGeneration()) return;
      if (en && (en.version !== de.version || [...en.ids.keys()].some((id) => !de.ids.has(id))))
        throw Error('Die englische Datei enthält andere Kennungen oder eine andere Formatversion.');
      schemaVersion = de.version;
      const byId = new Map(records.map((r) => [r.externalId, r]));
      const media = window.ScrappyImportImages;
      const fileIndex = media.indexFiles([...get('images').files, ...get('folder').files]);
      entries = [...de.ids.values()].map((recipe) => {
        const r = byId.get(recipe.externalId);
        const pending =
          r?.version &&
          Number(r.importVersion) === r.version &&
          r.publicationStatus === 'unpublished';
        const english = en?.ids.get(recipe.externalId);
        const images = media.plan(recipe, english, fileIndex);
        for (const image of images) {
          if (image.url && !image.error && !acceptsImage(image.url))
            image.error = 'Bildadresse nicht zugelassen. Wähle die Datei lokal aus.';
        }
        const locked =
          imported.has(recipe.externalId) ||
          Boolean((r?.version && !pending) || r?.publicationStatus === 'published');
        const archived = r?.publicationStatus === 'archived';
        return {
          recipe,
          english,
          images,
          pending,
          locked,
          archived,
          checked: false,
          label: locked
            ? 'Bereits vorhanden'
            : pending
              ? 'Bildimport fortsetzen'
              : archived
                ? 'Archiviert'
                : 'Neu',
        };
      });
      get('names').textContent =
        files
          .filter(Boolean)
          .map((f) => f.name)
          .join(' · ') +
        ' · JSON v' +
        schemaVersion;
      get('counts').replaceChildren(
        ...[
          [entries.length, 'Rezepte'],
          [entries.reduce((n, entry) => n + entry.images.length, 0), 'Bilder'],
          [
            entries.filter((entry) => entry.images.some((image) => image.error)).length,
            'Mit Bildfehlern',
          ],
          [en?.ids.size ?? 0, 'Titelpaare'],
          [entries.filter((e) => e.archived).length, 'Im Archiv'],
          [entries.filter((e) => e.locked).length, 'Vorhanden'],
        ].map(([n, label]) => {
          const item = node('span');
          item.append(node('strong', '', number(n)), label);
          return item;
        }),
      );
      status.textContent = '';
      drop.hidden = true;
      preview.hidden = false;
      render();
    } catch (error) {
      if (current === token && !accessLost(generation))
        status.textContent =
          error.status !== undefined
            ? 'Katalog nicht verfügbar. Versuche es erneut.'
            : error.message;
    } finally {
      if (current === token) read.disabled = false;
    }
  }
  // Nur der lokale Abgleich benötigt Dateinamen und Ordnerpfade.
  function withoutImages(recipe) {
    if (!recipe) return recipe;
    const { cover, images, ...data } = recipe;
    if (Array.isArray(data.steps))
      data.steps = data.steps.map((step) => {
        if (!step || typeof step !== 'object') return step;
        const { images, ...rest } = step;
        return rest;
      });
    return data;
  }

  async function transfer(entry, current, generation, position) {
    const active = () => current === token && generation === auth.getGeneration() && !cancel;
    const images = withImages.checked ? entry.images : [];
    if (images.length > 100) throw Error('Ein Rezept darf höchstens 100 Bilder enthalten.');
    if (images.some((image) => image.error))
      throw Error('Prüfe die Bilder oder deaktiviere die Bildübernahme.');
    if (entry.pending && !images.length)
      throw Error('Der Entwurf ist bereits vorhanden. Öffne ihn in der Galerie.');
    const saved = await auth.authenticatedPost('/api/admin/recipes/import', {
      schemaVersion,
      recipe: withoutImages(entry.recipe),
      english: withoutImages(entry.english),
      restoreArchived: entry.archived && restore.checked,
      ...(images.length ? { withImages: true } : {}),
    });
    if (!images.length) return true;
    entry.pending = true;
    entry.archived = false;
    entry.label = 'Bildimport fortsetzen';
    const base = '/api/admin/recipes/' + encodeURIComponent(saved.id);
    const attached = [];
    for (const [slot, image] of images.entries()) {
      if (!active()) return false;
      progress.textContent = position + ' · Bild ' + (slot + 1) + ' von ' + images.length;
      const status = (text) => {
        image.status = text;
        if (image.statusNode) image.statusNode.textContent = text;
      };
      image.failure = '';
      try {
        status('Übertrage …');
        const path = base + '/import-image/' + slot;
        const result =
          image.upload?.id === saved.id
            ? image.upload
            : image.file
              ? await (
                  await auth.authenticatedResponse(path, {
                    method: 'POST',
                    headers: { 'Content-Type': image.file.type },
                    body: image.file,
                  })
                ).json()
              : await auth.authenticatedPost(path, { url: image.url });
        if (!active()) {
          status('Angehalten');
          return false;
        }
        if (!result?.key) throw Error('Bildschlüssel fehlt.');
        image.upload = { id: saved.id, key: result.key };
        const step = image.stepIndex === null ? null : saved.draft.steps[image.stepIndex];
        if (image.stepIndex !== null && !step) throw Error('Kochschritt fehlt.');
        attached.push({
          ...image.metadata,
          key: result.key,
          stepKey: step?.key ?? null,
          rightsConfirmed: false,
        });
        status('Übertragen');
      } catch (error) {
        image.failure =
          error.payload?.message ||
          (error.status === undefined ? error.message : 'Übertragung fehlgeschlagen.');
        status(image.failure);
        entry.expanded = true;
        throw error;
      }
    }
    if (!active()) return false;
    await auth.authenticatedPut(base, {
      expectedVersion: saved.version,
      draft: { ...saved.draft, images: attached },
    });
    return true;
  }
  async function submit() {
    if (running || start.disabled) return;
    const chosen = entries.filter((e) => e.checked && !e.locked);
    const confirmed = restore.checked;
    if (!chosen.length || (!confirmed && chosen.some((e) => e.archived))) return;
    const current = token,
      generation = auth.getGeneration();
    running = true;
    cancel = false;
    back.disabled = true;
    restore.disabled = true;
    get('reset').disabled = true;
    stop.hidden = false;
    let done = 0,
      failed = 0;
    render();
    for (const entry of chosen) {
      if (cancel || current !== token || generation !== auth.getGeneration()) break;
      progress.textContent =
        done + failed + 1 + ' von ' + chosen.length + ' · ' + entry.recipe.title;
      try {
        entry.error = '';
        if (!(await transfer(entry, current, generation, progress.textContent))) break;
        if (current !== token) return;
        imported.add(entry.recipe.externalId);
        entry.error = '';
        entry.label = 'Entwurf angelegt';
        entry.locked = true;
        entry.checked = false;
        done++;
      } catch (error) {
        if (current !== token || accessLost(generation)) return;
        entry.error =
          error.payload?.message ??
          (error.status === undefined
            ? error.message
            : 'Import fehlgeschlagen. Prüfe das Rezept und versuche es erneut.');
        failed++;
        if (error.status === 0 || error.status >= 500 || [401, 403, 429].includes(error.status))
          cancel = true;
      }
    }
    if (current !== token) return;
    progress.textContent =
      (cancel ? 'Gestoppt. ' : '') +
      done +
      (done === 1 ? ' Entwurf angelegt · ' : ' Entwürfe angelegt · ') +
      failed +
      ' Fehler · Keine Veröffentlichung.';
    running = false;
    restore.disabled = false;
    back.disabled = false;
    get('reset').disabled = false;
    stop.hidden = true;
    render();
  }
  drop.addEventListener('dragover', (event) => event.preventDefault());
  drop.addEventListener('drop', (event) => {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    if (files.length === 2 && /\.de[.-]/i.test(files[1].name)) files.reverse();
    void compare(files);
  });
  back.addEventListener('click', () => {
    if (!running) {
      clear();
      ui.listPanel.hidden = false;
      void load(true);
      ui.search.focus();
    }
  });
  read.addEventListener('click', () => void compare([get('de').files[0], get('en').files[0]]));
  get('reset').addEventListener('click', reset);
  search.addEventListener('input', () => {
    page = 0;
    render();
  });
  get('all').addEventListener('click', () => {
    const next = found.some((e) => !e.locked && !e.checked);
    for (const entry of found) if (!entry.locked) entry.checked = next;
    restore.checked = false;
    render();
  });
  get('select').addEventListener('click', () => {
    restore.checked = false;
    const next = visible.some((e) => !e.locked && !e.checked);
    for (const e of visible) if (!e.locked) e.checked = next;
    render();
  });
  withImages.addEventListener('change', render);
  restore.addEventListener('change', summary);
  start.addEventListener('click', () => void submit());
  stop.addEventListener('click', () => {
    cancel = true;
  });
  return { clear, open };
};
