((root) => {
  const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
  const string = (value) => (typeof value === 'string' ? value.trim() : '');
  const pathKey = (value) =>
    string(value)
      .replace(/\\/g, '/')
      .replace(/^(?:\.\/)+/, '')
      .replace(/^\/+/, '');
  const basename = (value) => pathKey(value).split('/').filter(Boolean).at(-1) || '';
  const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const maxBytes = 5 * 1024 * 1024;
  const uniquePush = (map, key, file) => {
    if (!key) return;
    const values = map.get(key) || [];
    if (!values.includes(file)) values.push(file);
    map.set(key, values);
  };

  function indexFiles(files) {
    const index = {
      exact: new Map(),
      folded: new Map(),
      basenames: new Map(),
      foldedBasenames: new Map(),
    };
    for (const file of Array.from(files || [])) {
      if (!file || typeof file !== 'object') continue;
      const names = [file.webkitRelativePath, file.name].map(pathKey).filter(Boolean);
      for (const name of names) {
        uniquePush(index.exact, name, file);
        uniquePush(index.folded, name.toLocaleLowerCase(), file);
        const base = basename(name);
        uniquePush(index.basenames, base, file);
        uniquePush(index.foldedBasenames, base.toLocaleLowerCase(), file);
      }
    }
    return index;
  }

  function fileMatch(index, reference) {
    if (!index || !reference) return { status: 'missing' };
    const key = pathKey(reference);
    if (!key) return { status: 'missing' };
    const base = basename(key);
    const matches =
      index.exact?.get(key) ||
      index.folded?.get(key.toLocaleLowerCase()) ||
      index.basenames?.get(base) ||
      index.foldedBasenames?.get(base.toLocaleLowerCase()) ||
      [];
    if (matches.length > 1) return { status: 'ambiguous' };
    if (matches.length === 1) return { status: 'found', file: matches[0] };
    return { status: 'missing' };
  }

  function referenceValues(image) {
    if (typeof image === 'string') return [image];
    if (!record(image)) return [];
    return [
      image.localPath,
      image.storagePath,
      image.sourceUrl,
      image.src,
      image.url,
      image.path,
      image.reference,
      image.ref,
      image.id,
      image.key,
      image.fileName,
      image.filename,
      image.name,
    ]
      .map(string)
      .filter(Boolean);
  }

  function manifestIndex(images) {
    const aliases = new Map();
    for (const image of images) {
      for (const alias of referenceValues(image)) {
        const exact = alias.trim();
        const values = aliases.get(exact) || [];
        if (!values.includes(image)) values.push(image);
        aliases.set(exact, values);
      }
    }
    return aliases;
  }

  function manifestFor(value, aliases) {
    for (const alias of referenceValues(value)) {
      const matches = aliases.get(alias);
      if (matches?.length > 1) return { ambiguous: true };
      if (matches?.length === 1) return { image: matches[0] };
    }
    return {};
  }

  function translated(value, language) {
    if (!record(value)) return '';
    return string(value[language]) || string(value[language === 'de' ? 'de-DE' : 'en-US']);
  }

  function altText(image, language) {
    if (!record(image)) return '';
    if (language === 'en')
      return (
        string(image.altTextEn) ||
        string(image.altEn) ||
        translated(image.altText, 'en') ||
        translated(image.alt, 'en')
      );
    return (
      string(image.altTextDe) ||
      string(image.altDe) ||
      string(image.altText) ||
      string(image.alt) ||
      translated(image.altText, 'de') ||
      translated(image.alt, 'de')
    );
  }

  function safeMetadataUrl(value, allowHttp = false) {
    if (!value) return '';
    const url = secureUrl(value, allowHttp);
    if (!url) return '';
    for (const key of url.searchParams.keys())
      if (
        /(?:token|secret|password|signature|credential|api[-_]?key|^key$|^sig$|^auth$)/i.test(key)
      )
        return '';
    return url.href;
  }

  function metadata(image, englishImage, rawUrl) {
    const sourceName = string(image.sourceName) || string(image.source);
    const author = string(image.author);
    return {
      source: sourceName || author,
      license: string(image.license),
      alt: altText(image, 'de'),
      altEn: altText(englishImage, 'en') || altText(englishImage, 'de') || altText(image, 'en'),
      sourceUrl: safeMetadataUrl(string(image.sourceUrl) || rawUrl, true),
      sourcePageUrl: safeMetadataUrl(string(image.sourcePageUrl), true),
      author,
      licenseUrl: safeMetadataUrl(string(image.licenseUrl), true),
      attributionRequired: image.attributionRequired === true,
      attributionText: string(image.attributionText),
    };
  }

  function secureUrl(value, allowHttp = false) {
    try {
      const url = new URL(value);
      return (url.protocol === 'https:' || (allowHttp && url.protocol === 'http:')) &&
        !url.username &&
        !url.password
        ? url
        : null;
    } catch {
      return null;
    }
  }

  function safeDisplayName(value) {
    try {
      return basename(new URL(value).pathname) || 'Ungültige Bildadresse';
    } catch {
      return 'Ungültige Bildadresse';
    }
  }

  function orderedSteps(recipe) {
    return (Array.isArray(recipe?.steps) ? recipe.steps : [])
      .map((step, originalIndex) => ({
        step: record(step) ? step : {},
        originalIndex,
        position: Number.isFinite(step?.position) ? step.position : originalIndex,
      }))
      .sort((a, b) => a.position - b.position || a.originalIndex - b.originalIndex);
  }

  function stepTarget(image, steps) {
    if (image.stepIndex != null)
      return Number.isInteger(image.stepIndex) && steps[image.stepIndex] ? image.stepIndex : -1;
    const position = image.stepPosition ?? image.positionInRecipe;
    const key = image.stepKey ?? image.targetStep;
    if (position == null && !key) return null;
    return steps.findIndex((entry) =>
      position != null
        ? entry.position === position
        : entry.step.key === key || 'step-' + entry.position === key,
    );
  }

  function plan(recipe, english, index) {
    if (!record(recipe)) return [];
    const manifestImages = Array.isArray(recipe.images) ? recipe.images.filter(record) : [];
    const aliases = manifestIndex(manifestImages);
    const sortedSteps = orderedSteps(recipe);
    const englishSteps = orderedSteps(english);
    const englishByPosition = new Map(englishSteps.map((entry) => [entry.position, entry.step]));
    const consumed = new Set();
    const placements = [];

    const add = (value, stepIndex, englishValue) => {
      if (value === undefined || value === null || value === '') return;
      placements.push({ value, stepIndex, englishValue, order: placements.length });
    };

    add(recipe.cover, null, english?.cover);
    sortedSteps.forEach(({ step }, stepIndex) => {
      const values = Array.isArray(step.images) ? step.images : [];
      const other = englishByPosition.get(step.position);
      const englishImages = Array.isArray(other?.images) ? other.images : [];
      for (const [imageIndex, value] of values.entries())
        add(value, stepIndex, englishImages[imageIndex]);
    });

    const englishAliases = manifestIndex(
      Array.isArray(english?.images) ? english.images.filter(record) : [],
    );
    const explicitResults = placements.map((placement) => {
      const manifest = manifestFor(placement.value, aliases);
      if (manifest.image) consumed.add(manifest.image);
      const direct = record(placement.value) ? placement.value : {};
      const image = manifest.ambiguous ? direct : { ...(manifest.image || {}), ...direct };
      const englishManifest = manifestFor(
        placement.englishValue ?? placement.value,
        englishAliases,
      );
      const englishImage = record(placement.englishValue)
        ? placement.englishValue
        : englishManifest.image || {};
      return resolve(
        image,
        placement.value,
        englishImage,
        placement.stepIndex,
        index,
        manifest.ambiguous,
        placement.order,
      );
    });

    const usedSignatures = new Set(
      explicitResults.map((item) => item.stepIndex + '|' + item.signature),
    );
    const fallbackCovers = manifestImages
      .map((image, imageIndex) => ({
        image,
        imageIndex,
        stepIndex: stepTarget(image, sortedSteps),
      }))
      .filter(({ image }) => !consumed.has(image));
    const englishImages = Array.isArray(english?.images) ? english.images.filter(record) : [];
    for (const { image, imageIndex, stepIndex } of fallbackCovers) {
      const englishImage =
        manifestFor(image, englishAliases).image ??
        (englishImages.find((candidate, i) =>
          Number.isFinite(candidate.position) && Number.isFinite(image.position)
            ? candidate.position === image.position
            : i === imageIndex,
        ) ||
          {});
      const position = Number.isFinite(image.position) ? image.position : imageIndex;
      const result = resolve(
        image,
        image,
        englishImage,
        stepIndex,
        index,
        false,
        placements.length + position,
      );
      if (stepIndex === -1) result.error = 'Der angegebene Kochschritt fehlt.';
      const signature = stepIndex + '|' + result.signature;
      if (result.signature && usedSignatures.has(signature)) continue;
      if (result.signature) usedSignatures.add(signature);
      explicitResults.push(result);
    }

    explicitResults.sort((a, b) => {
      if (a.stepIndex === null && b.stepIndex !== null) return -1;
      if (a.stepIndex !== null && b.stepIndex === null) return 1;
      return a.stepIndex === null
        ? a.order - b.order
        : a.stepIndex - b.stepIndex || a.order - b.order;
    });
    return explicitResults.map(({ stepIndex, file, url, name, error, metadata: details }) => ({
      stepIndex,
      ...(file ? { file } : {}),
      ...(url ? { url } : {}),
      name,
      ...(error ? { error } : {}),
      metadata: details,
    }));
  }

  function resolve(image, original, englishImage, stepIndex, index, ambiguousManifest, order) {
    const raw = typeof original === 'string' ? original.trim() : '';
    const remoteReference = /^[a-z][a-z0-9+.-]*:/i.test(raw);
    const remote =
      string(image.src) ||
      string(image.url) ||
      string(image.sourceUrl) ||
      (remoteReference ? raw : '');
    const refs = [string(image.localPath), string(image.storagePath)].filter(Boolean);
    if (!refs.length && raw && !remoteReference) refs.push(raw);
    const matches = refs.map((ref) => fileMatch(index, ref));
    const files = new Set(matches.flatMap((match) => (match.file ? [match.file] : [])));
    let file;
    let url;
    let error = '';
    let signature = '';
    let name = string(image.fileName) || string(image.filename) || basename(refs[0]);
    if (ambiguousManifest) {
      error = 'Der Bildverweis passt zu mehreren Bildern.';
    } else if (
      files.size > 1 ||
      (!files.size && matches.some((match) => match.status === 'ambiguous'))
    ) {
      error = 'Die lokale Bilddatei ist mehrdeutig. Wähle einen eindeutigen Dateipfad.';
    } else if (files.size) {
      file = files.values().next().value;
      name = file.name;
      signature = 'file:' + (file.webkitRelativePath || file.name);
    } else if (remote) {
      url = safeMetadataUrl(remote);
      name ||= safeDisplayName(remote);
      if (url) signature = 'url:' + url;
      else error = 'Das Bild benötigt eine gültige HTTPS-Adresse ohne Zugangsdaten.';
    } else {
      error = 'Die lokale Bilddatei fehlt in der Dateiauswahl.';
    }

    if (file && !error) {
      if (!imageTypes.has(string(file.type).toLowerCase()))
        error = 'Nutze JPEG, PNG oder WebP mit höchstens 5 MiB.';
      else if (!Number.isFinite(file.size) || file.size <= 0 || file.size > maxBytes)
        error = 'Nutze eine nicht leere Bilddatei bis 5 MiB.';
    }

    if (!name) name = 'Bild';
    return {
      stepIndex,
      file,
      url,
      name,
      error,
      metadata: metadata(image, englishImage, remote),
      order,
      signature,
    };
  }

  root.ScrappyImportImages = { indexFiles, plan };
})(window);
