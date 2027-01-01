((root) => {
  const units = new Set(['g', 'kg', 'ml', 'l', 'piece', 'package', 'portion']);

  function randomKey() {
    return crypto.randomUUID();
  }

  function createDraft(key = randomKey) {
    return {
      base: {
        title: '',
        titleEn: '',
        defaultServings: 2,
        prepTimeMinutes: null,
        cookTimeMinutes: null,
        source: '',
        license: '',
      },
      components: [{ key: key(), name: '', nameEn: '', items: [] }],
      steps: [{ key: key(), timerMinutes: null, segments: [{ type: 'text', de: '', en: '' }] }],
      images: [],
    };
  }

  function parseIngredientMention(value) {
    const text = String(value ?? '').trim();
    const quantityMatch = text.match(/(\d+(?:[.,]\d+)?)\s*$/);
    if (!quantityMatch) return { search: text, quantity: null };
    const quantity = Number(quantityMatch[1].replace(',', '.'));
    return {
      search: text.slice(0, quantityMatch.index).trim(),
      quantity: Number.isFinite(quantity) ? quantity : null,
    };
  }

  function findItem(draft, itemKey) {
    for (const component of draft.components) {
      const item = component.items.find((candidate) => candidate.key === itemKey);
      if (item) return item;
    }
    return null;
  }

  function linkIngredient(draft, stepKey, itemKey, quantity = null) {
    if (!findItem(draft, itemKey)) throw new Error('Zutat nicht gefunden.');
    let foundStep = false;
    const steps = draft.steps.map((step) => {
      if (step.key !== stepKey) return step;
      foundStep = true;
      return {
        ...step,
        segments: [...step.segments, { type: 'ingredient', itemKey, quantity }],
      };
    });
    if (!foundStep) throw new Error('Kochschritt nicht gefunden.');
    return { ...draft, steps };
  }

  function setProductLink(draft, itemKey, productId) {
    let found = false;
    const components = draft.components.map((component) => ({
      ...component,
      items: component.items.map((item) => {
        if (item.key !== itemKey) return item;
        found = true;
        return { ...item, productId };
      }),
    }));
    if (!found) throw new Error('Zutat nicht gefunden.');
    return { ...draft, components };
  }

  function stepKeysForItem(draft, itemKey) {
    return draft.steps
      .filter((step) =>
        step.segments.some(
          (segment) => segment.type === 'ingredient' && segment.itemKey === itemKey,
        ),
      )
      .map((step) => step.key);
  }

  function usedQuantity(draft, itemKey) {
    const hundredths = draft.steps.reduce(
      (total, step) =>
        total +
        step.segments.reduce((stepTotal, segment) => {
          if (
            segment.type !== 'ingredient' ||
            segment.itemKey !== itemKey ||
            segment.quantity === null
          ) {
            return stepTotal;
          }
          return stepTotal + Math.round((segment.quantity + Number.EPSILON) * 100);
        }, 0),
      0,
    );
    return hundredths / 100;
  }

  function remainingQuantity(draft, itemKey) {
    const item = findItem(draft, itemKey);
    if (!item || item.quantity === null) return null;
    return (
      (Math.round((item.quantity + Number.EPSILON) * 100) -
        Math.round((usedQuantity(draft, itemKey) + Number.EPSILON) * 100)) /
      100
    );
  }

  function referencesToItem(draft, itemKey) {
    return draft.steps.flatMap((step) => {
      const count = step.segments.filter(
        (segment) => segment.type === 'ingredient' && segment.itemKey === itemKey,
      ).length;
      return count ? [{ stepKey: step.key, count }] : [];
    });
  }

  function removeIngredientReferences(draft, itemKey) {
    const steps = draft.steps.map((step) => ({
      ...step,
      segments: step.segments.filter(
        (segment) => segment.type !== 'ingredient' || segment.itemKey !== itemKey,
      ),
    }));
    const components = draft.components.map((component) => ({
      ...component,
      items: component.items.filter((item) => item.key !== itemKey),
    }));
    return { ...draft, components, steps };
  }

  function reorderByKeys(values, orderedKeys) {
    const byKey = new Map(values.map((value) => [value.key, value]));
    if (
      byKey.size !== values.length ||
      orderedKeys.length !== values.length ||
      new Set(orderedKeys).size !== orderedKeys.length ||
      orderedKeys.some((key) => !byKey.has(key))
    ) {
      throw new Error('Die neue Reihenfolge passt nicht zu den Einträgen.');
    }
    return orderedKeys.map((key) => byKey.get(key));
  }

  function validateDraft(draft) {
    const issues = [];
    const add = (path, code) => issues.push({ path, code });
    const allItemKeys = new Set();
    const allStepKeys = new Set();

    if (!draft.base.title.trim()) add('base.title', 'required');
    if (!Number.isInteger(draft.base.defaultServings) || draft.base.defaultServings < 1) {
      add('base.defaultServings', 'positive_integer_required');
    }

    draft.components.forEach((component, componentIndex) => {
      if (!component.key || allItemKeys.has(`component:${component.key}`)) {
        add(`components.${componentIndex}.key`, 'duplicate_or_missing_key');
      }
      allItemKeys.add(`component:${component.key}`);
      if (!component.name.trim()) add(`components.${componentIndex}.name`, 'required');
      component.items.forEach((item, itemIndex) => {
        const path = `components.${componentIndex}.items.${itemIndex}`;
        if (!item.key || allItemKeys.has(item.key)) add(`${path}.key`, 'duplicate_or_missing_key');
        allItemKeys.add(item.key);
        const hasText =
          typeof item.ingredientName === 'string' && item.ingredientName.trim().length > 0;
        if (!hasText) add(`${path}.ingredientName`, 'required');
        if (item.productId === null) add(`${path}.productId`, 'missing_product_link');
        if (item.quantity !== null && (!Number.isFinite(item.quantity) || item.quantity <= 0)) {
          add(`${path}.quantity`, 'positive_quantity_required');
        }
        if (
          item.grams !== undefined &&
          item.grams !== null &&
          (!Number.isFinite(item.grams) ||
            item.grams <= 0 ||
            item.grams > 999999.99 ||
            Number(item.grams.toFixed(2)) !== item.grams)
        ) {
          add(`${path}.grams`, 'invalid_total_weight');
        }
        if (!units.has(item.unit)) add(`${path}.unit`, 'unsupported_unit');
        if (!stepKeysForItem(draft, item.key).length)
          add(`items.${item.key}.stepKey`, 'missing_step_link');
      });
    });

    draft.steps.forEach((step, stepIndex) => {
      if (!step.key || allStepKeys.has(step.key))
        add(`steps.${stepIndex}.key`, 'duplicate_or_missing_key');
      allStepKeys.add(step.key);
      if (
        step.timerMinutes !== null &&
        (!Number.isInteger(step.timerMinutes) || step.timerMinutes < 1)
      ) {
        add(`steps.${stepIndex}.timerMinutes`, 'positive_integer_required');
      }
      step.segments.forEach((segment, segmentIndex) => {
        const path = `steps.${stepIndex}.segments.${segmentIndex}`;
        if (segment.type === 'ingredient') {
          if (!findItem(draft, segment.itemKey)) add(`${path}.itemKey`, 'ingredient_not_found');
          if (
            segment.quantity !== null &&
            (!Number.isFinite(segment.quantity) || segment.quantity <= 0)
          ) {
            add(`${path}.quantity`, 'positive_quantity_required');
          }
        } else if (segment.type !== 'text') {
          add(`${path}.type`, 'unsupported_segment');
        }
      });
    });

    for (const component of draft.components) {
      for (const item of component.items) {
        if (
          item.quantity !== null &&
          Math.round((usedQuantity(draft, item.key) + Number.EPSILON) * 100) >
            Math.round((item.quantity + Number.EPSILON) * 100)
        ) {
          add(`items.${item.key}.quantity`, 'step_quantity_exceeded');
        }
      }
    }

    for (const [imageIndex, image] of draft.images.entries()) {
      if (image.stepKey !== null && !allStepKeys.has(image.stepKey)) {
        add(`images.${imageIndex}.stepKey`, 'step_not_found');
      }
    }
    return issues;
  }

  const api = {
    createDraft,
    findItem,
    linkIngredient,
    parseIngredientMention,
    referencesToItem,
    removeIngredientReferences,
    remainingQuantity,
    reorderByKeys,
    setProductLink,
    stepKeysForItem,
    usedQuantity,
    validateDraft,
  };

  root.ScrappyRecipeDomain = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
