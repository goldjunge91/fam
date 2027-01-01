((root) => {
  const allergenTerms = {
    celery: ['sellerie', 'celery', 'celeriac'],
    crustaceans: ['krebstiere', 'crustaceans', 'shrimp', 'prawns'],
    egg: ['eier', 'eiern', 'ei', 'eggs', 'egg'],
    fish: ['fisch', 'fish'],
    gluten: [
      'gluten',
      'weizen',
      'wheat',
      'roggen',
      'rye',
      'gerste',
      'barley',
      'hafer',
      'haferflocken',
      'oats',
      'oat flakes',
    ],
    lupin: ['lupine', 'lupin'],
    milk: [
      'milch',
      'vollmilch',
      'milk',
      'laktose',
      'lactose',
      'butter',
      'cheese',
      'käse',
      'cream',
      'sahne',
    ],
    molluscs: ['weichtiere', 'molluscs', 'mollusks'],
    mustard: ['senf', 'mustard'],
    peanuts: ['erdnuss', 'erdnüsse', 'erdnüssen', 'peanut', 'peanuts'],
    sesame: ['sesam', 'sesame'],
    soy: ['soja', 'soy', 'soya'],
    sulphites: ['sulfit', 'sulphite', 'sulfite'],
    tree_nuts: [
      'mandel',
      'almond',
      'haselnuss',
      'hazelnut',
      'walnuss',
      'walnut',
      'cashew',
      'pistazie',
      'pistachio',
    ],
  };

  const unitTerms = [
    ['g', ['g', 'gramm', 'gram', 'grams']],
    ['kg', ['kg', 'kilogramm', 'kilogram', 'kilograms']],
    ['ml', ['ml', 'milliliter', 'millilitre']],
    ['l', ['l', 'liter', 'litre']],
    ['piece', ['stück', 'stücke', 'piece', 'pieces']],
    ['package', ['packung', 'packungen', 'pack', 'packs']],
    ['portion', ['portion', 'portionen', 'portions', 'serving', 'servings']],
    ['teaspoon', ['tl', 'teelöffel', 'tsp', 'teaspoon', 'teaspoons']],
    ['tablespoon', ['el', 'esslöffel', 'tbsp', 'tablespoon', 'tablespoons']],
    ['minute', ['min', 'minute', 'minuten', 'minutes', 'minute(n)']],
    ['celsius', ['°c', 'celsius']],
    ['fahrenheit', ['°f', 'fahrenheit']],
    ['cup', ['cup', 'cups', 'tasse', 'tassen']],
  ];

  function containsTerm(text, term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}])${escaped}(?=$|[^\\p{L}])`, 'iu').test(text);
  }

  function normalizedNumbers(value) {
    return [...String(value ?? '').matchAll(/\b\d+(?:[.,]\d+)?%?/g)].map((match) =>
      match[0].replace(',', '.'),
    );
  }

  function normalizedUnits(value) {
    const text = String(value ?? '').toLocaleLowerCase();
    return unitTerms.flatMap(([unit, terms]) =>
      terms.some((term) => containsTerm(text, term)) ? [unit] : [],
    );
  }

  function allergens(value) {
    const text = String(value ?? '').toLocaleLowerCase();
    return Object.entries(allergenTerms)
      .filter(([, terms]) => terms.some((term) => containsTerm(text, term)))
      .map(([allergen]) => allergen)
      .sort();
  }

  function translationRows(draft) {
    const rows = [
      { key: 'base.title', label: 'Titel', de: draft.base.title, en: draft.base.titleEn },
    ];
    if (draft.base.instructions || draft.base.instructionsEn) {
      rows.push({
        key: 'base.instructions',
        label: 'Beschreibung',
        de: draft.base.instructions ?? '',
        en: draft.base.instructionsEn ?? '',
      });
    }
    draft.components.forEach((component, componentIndex) => {
      rows.push({
        key: `components.${component.key}.name`,
        label: `Gruppe ${componentIndex + 1}`,
        de: component.name,
        en: component.nameEn,
      });
      component.items.forEach((item, itemIndex) => {
        const label = item.ingredientName || `Zutat ${itemIndex + 1}`;
        const group = component.name || component.nameEn || `Gruppe ${componentIndex + 1}`;
        rows.push({
          key: `items.${item.key}.name`,
          label: `${group} · ${label} · Name`,
          de: item.ingredientName,
          en: item.ingredientNameEn,
        });
        rows.push({
          key: `items.${item.key}.note`,
          label: `${group} · ${label} · Hinweis`,
          de: item.note,
          en: item.noteEn,
        });
      });
    });
    draft.steps.forEach((step, stepIndex) => {
      step.segments.forEach((segment, segmentIndex) => {
        if (segment.type === 'text') {
          rows.push({
            key: `steps.${step.key}.segments.${segmentIndex}`,
            label: `Schritt ${stepIndex + 1} · Abschnitt ${segmentIndex + 1}`,
            de: segment.de,
            en: segment.en,
          });
        }
      });
    });
    draft.images.forEach((image, imageIndex) => {
      rows.push({
        key: `images.${image.key}.alt`,
        label: `Bild ${imageIndex + 1} · Bildbeschreibung`,
        de: image.alt,
        en: image.altEn,
      });
    });
    return rows;
  }

  function sharedRows(draft) {
    const rows = [
      { key: 'base.servings', label: 'Portionen', value: draft.base.defaultServings },
      {
        key: 'base.prep',
        label: 'Vorbereitung',
        value: draft.base.prepTimeMinutes,
        unit: 'Minuten',
      },
      { key: 'base.cook', label: 'Kochzeit', value: draft.base.cookTimeMinutes, unit: 'Minuten' },
      { key: 'base.source', label: 'Quelle', value: draft.base.source || 'Fehlt' },
      { key: 'base.license', label: 'Textlizenz', value: draft.base.license || 'Fehlt' },
    ];
    draft.components.forEach((component, componentIndex) => {
      component.items.forEach((item, itemIndex) => {
        const label = item.ingredientName || item.ingredientNameEn || `Zutat ${itemIndex + 1}`;
        rows.push({
          key: `items.${item.key}.amount`,
          label: `${component.name || component.nameEn || `Gruppe ${componentIndex + 1}`} · ${label}`,
          value: item.quantity,
          unit: item.unit,
        });
        const totalGrams =
          item.unit === 'g'
            ? item.quantity
            : item.unit === 'kg'
              ? item.quantity === null
                ? null
                : item.quantity * 1000
              : (item.grams ?? null);
        rows.push({
          key: `items.${item.key}.totalWeight`,
          label: `${component.name || component.nameEn || `Gruppe ${componentIndex + 1}`} · ${label} · Gesamtgewicht`,
          value: totalGrams,
          unit: 'g',
        });
        rows.push({
          key: `items.${item.key}.product`,
          label: `${component.name || component.nameEn || `Gruppe ${componentIndex + 1}`} · ${label} · Produkt`,
          value: item.productId ? 'Verknüpft' : 'Nicht verknüpft',
        });
        rows.push({
          key: `items.${item.key}.optional`,
          label: `${label} · Optional`,
          value: item.optional ? 'Ja' : 'Nein',
        });
      });
    });
    draft.steps.forEach((step, index) => {
      if (step.timerMinutes !== null)
        rows.push({
          key: `steps.${step.key}.timer`,
          label: `Schritt ${index + 1} · Zeit`,
          value: step.timerMinutes,
          unit: 'Minuten',
        });
      step.segments.forEach((segment, segmentIndex) => {
        if (segment.type !== 'ingredient') return;
        const component = draft.components.find((candidate) =>
          candidate.items.some((item) => item.key === segment.itemKey),
        );
        const item = component?.items.find((candidate) => candidate.key === segment.itemKey);
        if (!item) return;
        rows.push({
          key: `steps.${step.key}.segments.${segmentIndex}.quantity`,
          label: `Schritt ${index + 1} · ${component.name || component.nameEn || 'Zutatengruppe'} · ${item.ingredientName || item.ingredientNameEn}`,
          value: segment.quantity,
          unit: item.unit,
        });
      });
    });
    draft.images.forEach((image, index) => {
      rows.push({
        key: `images.${image.key}.source`,
        label: `Bild ${index + 1} · Quelle`,
        value: image.source || 'Fehlt',
      });
      rows.push({
        key: `images.${image.key}.license`,
        label: `Bild ${index + 1} · Lizenz`,
        value: image.license || 'Fehlt',
      });
    });
    return rows;
  }

  function compareText(de, en) {
    const issues = [];
    const hasGerman = Boolean(String(de ?? '').trim());
    const hasEnglish = Boolean(String(en ?? '').trim());
    if (hasGerman && !hasEnglish) issues.push('missing_translation');
    if (!hasGerman && hasEnglish) issues.push('missing_original');
    if (JSON.stringify(normalizedNumbers(de)) !== JSON.stringify(normalizedNumbers(en)))
      issues.push('number_difference');
    if (JSON.stringify(normalizedUnits(de)) !== JSON.stringify(normalizedUnits(en)))
      issues.push('unit_difference');
    if (JSON.stringify(allergens(de)) !== JSON.stringify(allergens(en)))
      issues.push('allergen_difference');
    return issues;
  }

  root.ScrappyReviewDomain = {
    allergens,
    compareText,
    normalizedNumbers,
    normalizedUnits,
    sharedRows,
    translationRows,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ScrappyReviewDomain;
})(typeof window === 'undefined' ? globalThis : window);
