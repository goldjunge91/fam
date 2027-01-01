((root) => {
  const publishableStages = new Set(['translation', 'approved']);
  const openStages = new Set(['cooking', 'language']);

  function allowedLanguages(review) {
    if (!review) return [];
    const languages = [];
    if (publishableStages.has(review.stage)) languages.push('de');
    if (review.stage === 'approved' && review.language) languages.push('en');
    return languages;
  }

  function canPerform(action, context) {
    if (context?.role !== 'admin') return false;
    const { publication, review } = context;
    if (!publication || !review) return false;
    const hasOpenReview = openStages.has(review.stage);
    if (action === 'withdraw' || action === 'withdrawEnglish') {
      return (
        publication.status === 'published' &&
        (action !== 'withdrawEnglish' || publication.languages?.includes('en'))
      );
    }
    if (hasOpenReview) return false;
    if (action === 'publish') {
      return (
        publication.status !== 'archived' &&
        allowedLanguages(review).length > 0 &&
        missingWeights(context.draft).length === 0
      );
    }
    if (action === 'archive') return publication.status !== 'archived';
    if (action === 'unarchive') return publication.status === 'archived';
    if (action === 'restore') return publication.status !== 'archived';
    return false;
  }

  function text(value) {
    if (value === null || value === undefined || value === '') return 'Nicht erfasst';
    if (typeof value === 'boolean') return value ? 'Ja' : 'Nein';
    return String(value);
  }

  function setValue(rows, key, label, value) {
    rows.set(key, { key, label, value: text(value), identity: JSON.stringify(value) });
  }

  function setReference(rows, key, label, value, identity) {
    rows.set(key, { key, label, value: text(value), identity: JSON.stringify(identity) });
  }

  function totalGrams(item) {
    if (item.unit === 'g') return item.quantity ?? null;
    if (item.unit === 'kg') return item.quantity === null ? null : item.quantity * 1000;
    return item.grams ?? null;
  }

  function missingWeights(draft) {
    if (!draft?.components) return [];
    return draft.components.flatMap((component, componentIndex) =>
      component.items.flatMap((item, itemIndex) => {
        const grams = totalGrams(item);
        if (typeof grams === 'number' && Number.isFinite(grams) && grams > 0) return [];
        const group = component.name || component.nameEn || `Gruppe ${componentIndex + 1}`;
        const name = item.ingredientName || item.ingredientNameEn || `Zutat ${itemIndex + 1}`;
        return [{ key: item.key, label: `${group} · Zutat ${itemIndex + 1} · ${name}` }];
      }),
    );
  }

  function flattenDraft(draft) {
    const rows = new Map();
    const baseFields = [
      ['title', 'Titel · Deutsch', draft.base.title],
      ['titleEn', 'Titel · Englisch', draft.base.titleEn],
      ['instructions', 'Beschreibung · Deutsch', draft.base.instructions],
      ['instructionsEn', 'Beschreibung · Englisch', draft.base.instructionsEn],
      ['defaultServings', 'Portionen', draft.base.defaultServings],
      ['prepTimeMinutes', 'Vorbereitungszeit', draft.base.prepTimeMinutes],
      ['cookTimeMinutes', 'Kochzeit', draft.base.cookTimeMinutes],
      ['source', 'Quelle', draft.base.source],
      ['license', 'Rechte', draft.base.license],
    ];
    for (const [key, label, value] of baseFields) setValue(rows, `base.${key}`, label, value);

    setValue(
      rows,
      'components.order',
      'Reihenfolge der Gruppen',
      draft.components
        .map((component) => component.name || component.nameEn || 'Unbenannte Gruppe')
        .join(' → '),
    );
    draft.components.forEach((component, componentIndex) => {
      const group = component.name || component.nameEn || `Gruppe ${componentIndex + 1}`;
      const path = `components.${component.key}`;
      setValue(rows, `${path}.position`, `${group} · Position`, componentIndex + 1);
      setValue(rows, `${path}.name`, `${group} · Name`, component.name);
      setValue(rows, `${path}.nameEn`, `${group} · Englisch`, component.nameEn);
      setValue(rows, `${path}.servingGrams`, `${group} · Gewicht in Gramm`, component.servingGrams);
      setValue(
        rows,
        `${path}.items.order`,
        `${group} · Zutatenreihenfolge`,
        component.items
          .map((item) => item.ingredientName || item.ingredientNameEn || 'Unbenannte Zutat')
          .join(' → '),
      );
      component.items.forEach((item, itemIndex) => {
        const name = item.ingredientName || item.ingredientNameEn || `Zutat ${itemIndex + 1}`;
        const itemPath = `items.${item.key}`;
        const label = `${group} · ${name}`;
        setReference(
          rows,
          `${itemPath}.group`,
          `${label} · Gruppe`,
          `Gruppe ${componentIndex + 1} · ${group}`,
          component.key,
        );
        setValue(rows, `${itemPath}.position`, `${label} · Position`, itemIndex + 1);
        setValue(rows, `${itemPath}.ingredientName`, `${label} · Name`, item.ingredientName);
        setValue(
          rows,
          `${itemPath}.ingredientNameEn`,
          `${label} · Englisch`,
          item.ingredientNameEn,
        );
        setValue(rows, `${itemPath}.quantity`, `${label} · Menge`, item.quantity);
        setValue(rows, `${itemPath}.unit`, `${label} · Einheit`, item.unit);
        setValue(rows, `${itemPath}.grams`, `${label} · Gesamtgewicht in g`, totalGrams(item));
        setValue(rows, `${itemPath}.optional`, `${label} · Optional`, item.optional);
        setValue(rows, `${itemPath}.note`, `${label} · Hinweis`, item.note);
        setValue(rows, `${itemPath}.noteEn`, `${label} · Hinweis Englisch`, item.noteEn);
        setValue(rows, `${itemPath}.productId`, `${label} · Produkt`, item.productId);
      });
    });

    setValue(
      rows,
      'steps.order',
      'Reihenfolge der Schritte',
      draft.steps.map((_, index) => `Schritt ${index + 1}`).join(' → '),
    );
    draft.steps.forEach((step, stepIndex) => {
      const path = `steps.${step.key}`;
      setValue(rows, `${path}.position`, `Schritt ${stepIndex + 1} · Position`, stepIndex + 1);
      setValue(
        rows,
        `${path}.timerMinutes`,
        `Schritt ${stepIndex + 1} · Zeit in Minuten`,
        step.timerMinutes,
      );
      step.segments.forEach((segment, segmentIndex) => {
        const segmentPath = `${path}.segments.${segmentIndex}`;
        if (segment.type === 'text') {
          setValue(
            rows,
            `${segmentPath}.de`,
            `Schritt ${stepIndex + 1} · Text Deutsch`,
            segment.de,
          );
          setValue(
            rows,
            `${segmentPath}.en`,
            `Schritt ${stepIndex + 1} · Text Englisch`,
            segment.en,
          );
          return;
        }
        const target = draft.components
          .flatMap((component, componentIndex) =>
            component.items.map((item, itemIndex) => ({
              component,
              componentIndex,
              item,
              itemIndex,
            })),
          )
          .find((candidate) => candidate.item.key === segment.itemKey);
        const item = target?.item;
        const itemName = item?.ingredientName || item?.ingredientNameEn || 'Fehlende Zutat';
        const group =
          target?.component.name ||
          target?.component.nameEn ||
          `Gruppe ${(target?.componentIndex ?? 0) + 1}`;
        const itemLabel = `Gruppe ${(target?.componentIndex ?? 0) + 1} · ${group} · Zeile ${(target?.itemIndex ?? 0) + 1} · ${itemName}`;
        setReference(
          rows,
          `${segmentPath}.itemKey`,
          `Schritt ${stepIndex + 1} · Zutat`,
          itemLabel,
          segment.itemKey,
        );
        setValue(
          rows,
          `${segmentPath}.quantity`,
          `Schritt ${stepIndex + 1} · Teilmenge für ${itemLabel}`,
          segment.quantity === null
            ? 'Ohne Mengenangabe'
            : `${segment.quantity} ${item?.unit ?? ''}`,
        );
      });
    });

    setValue(
      rows,
      'images.order',
      'Reihenfolge der Bilder',
      draft.images
        .map((image, index) => image.alt || image.altEn || `Bild ${index + 1}`)
        .join(' → '),
    );
    draft.images.forEach((image, imageIndex) => {
      const label = image.alt || image.altEn || `Bild ${imageIndex + 1}`;
      const path = `images.${image.key}`;
      setValue(rows, `${path}.position`, `${label} · Position`, imageIndex + 1);
      setValue(rows, `${path}.stepKey`, `${label} · Zuordnung`, image.stepKey ?? 'Titelbild');
      setValue(rows, `${path}.source`, `${label} · Quelle`, image.source);
      setValue(rows, `${path}.license`, `${label} · Rechte`, image.license);
      for (const [field, title] of Object.entries({
        sourceUrl: 'Originaladresse',
        sourcePageUrl: 'Quellseite',
        author: 'Urheber',
        licenseUrl: 'Lizenzlink',
        attributionRequired: 'Namensnennung erforderlich',
        attributionText: 'Namensnennung',
        rightsConfirmed: 'Nutzungsrechte bestätigt',
      })) {
        if (image[field] !== undefined)
          setValue(rows, path + '.' + field, label + ' · ' + title, image[field]);
      }
      setValue(rows, `${path}.alt`, `${label} · Deutsch`, image.alt);
      setValue(rows, `${path}.altEn`, `${label} · Englisch`, image.altEn);
    });
    return rows;
  }

  function compareDrafts(beforeDraft, afterDraft) {
    const before = flattenDraft(beforeDraft);
    const after = flattenDraft(afterDraft);
    const keys = new Set([...before.keys(), ...after.keys()]);
    const differences = [];
    for (const key of keys) {
      const left = before.get(key);
      const right = after.get(key);
      if (left?.identity === right?.identity) continue;
      differences.push({
        key,
        label: right?.label ?? left.label,
        before: left?.value ?? 'Nicht vorhanden',
        after: right?.value ?? 'Nicht vorhanden',
      });
    }
    return differences;
  }

  function isLiveEnglishPublished(publication) {
    return publication?.status === 'published' && publication.languages?.includes('en') === true;
  }

  const api = {
    allowedLanguages,
    canPerform,
    compareDrafts,
    isLiveEnglishPublished,
    missingWeights,
  };
  root.ScrappyPublicationDomain = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
