import { normalizeShoppingName } from './normalize-shopping-name';
import {
  DEFAULT_BY_ZONE,
  NAME_DESCRIPTOR_RULES,
  OFF_DESCRIPTOR_RULES,
  type ProductDescriptor,
} from './placement-rules';
import {
  normalizePlacementZoneId,
  PLACEMENT_CLASSIFIER_VERSION,
  type PlacementZoneId,
  resolvePlacementZone,
} from './placement-taxonomy';
import { classifyCategory, explainCategory } from './shopping-category-classifier';
import type {
  CategoryClassifierInput,
  PlacementClassification,
  PlacementClassificationInput,
  PlacementTrace,
} from './types';

function descriptorFromOffTags(categoryTags: readonly string[]): ProductDescriptor | null {
  for (const rule of OFF_DESCRIPTOR_RULES) {
    const matchedTag = rule.tags.find((tag) => categoryTags.includes(tag));
    if (matchedTag) return { ...rule, evidence: { ...rule.evidence, value: matchedTag } };
  }
  return null;
}

function descriptorFromName(name: string, matchedRule?: string): ProductDescriptor | null {
  const tokens = normalizeShoppingName(name);
  // Nur erkannte Wortpaare ergänzen. Präfixe dürfen keine exakten Treffer erzeugen.
  if (matchedRule?.includes(' ')) tokens.push(matchedRule);
  const isFrozen = tokens.some(
    (token) =>
      token === 'tk' ||
      token === 'tiefgekühlt' ||
      token === 'tiefgefroren' ||
      token === 'gefroren' ||
      token === 'eiscreme' ||
      token === 'speiseeis' ||
      token.startsWith('tiefkühl') ||
      token.startsWith('tiefgefrier') ||
      token.startsWith('tiefgefroren'),
  );

  // 1. Zuerst exakte Treffer (z.B. 'olivenöl' schlägt 'oliven' Präfix)
  for (const rule of NAME_DESCRIPTOR_RULES) {
    const matchedValue = rule.values.find((value) => tokens.includes(value));
    if (matchedValue) {
      return {
        ...rule,
        form: isFrozen ? 'frozen' : rule.form,
        evidence: { ...rule.evidence, value: matchedValue },
      };
    }
  }

  // 2. Danach Präfix-Treffer für zusammengesetzte Wörter
  for (const rule of NAME_DESCRIPTOR_RULES) {
    const matchedValue = rule.values.find((value) =>
      tokens.some((token) => value.length > 2 && token.startsWith(value)),
    );
    if (matchedValue) {
      return {
        ...rule,
        form: isFrozen ? 'frozen' : rule.form,
        evidence: { ...rule.evidence, value: matchedValue },
      };
    }
  }

  if (isFrozen) {
    return {
      family: 'other_food',
      form: 'frozen',
      evidence: { kind: 'name_rule', value: 'frozen' },
    };
  }

  return null;
}

function confidenceFor(
  source: PlacementTrace['resolutionSource'],
  categoryTrace: PlacementTrace['categoryTrace'],
): number {
  const winner = categoryTrace.winner;
  const weight = categoryTrace.candidates.find(
    (candidate) =>
      candidate.categoryId === winner.categoryId &&
      candidate.kind === (winner.source === 'off_taxonomy' ? 'off_tag' : 'name_rule'),
  )?.weight;
  if (source === 'off_taxonomy')
    return weight === undefined ? 0.9 : Math.min(0.99, 0.7 + weight / 350);
  if (source === 'name_fallback')
    return weight === undefined ? 0.72 : Math.min(0.92, 0.58 + weight / 300);
  return 0.35;
}

function classifyPlacementInternal(input: PlacementClassificationInput): PlacementClassification {
  const categoryTrace = explainCategory(input);
  const legacyCategoryId = categoryTrace.winner.categoryId;
  const explicitDescriptor =
    input.productFamilyId && input.productFormId
      ? {
          family: input.productFamilyId,
          form: input.productFormId,
          evidence: { kind: 'legacy_mapping', value: 'explicit product descriptor' } as const,
        }
      : null;
  const descriptor =
    explicitDescriptor ??
    descriptorFromOffTags(input.categoryTags ?? []) ??
    descriptorFromName(input.name, categoryTrace.winner.evidence?.value);
  const fallbackZone = normalizePlacementZoneId(legacyCategoryId);
  const fallbackDescriptor = DEFAULT_BY_ZONE[fallbackZone];
  const chosen = descriptor ?? {
    ...fallbackDescriptor,
    evidence: {
      kind: legacyCategoryId ? 'legacy_mapping' : 'default',
      value: legacyCategoryId ?? 'other',
    },
  };
  const placementZoneId = resolvePlacementZone(chosen.family, chosen.form);
  const resolutionSource =
    categoryTrace.winner.source === 'off_taxonomy'
      ? 'off_taxonomy'
      : categoryTrace.winner.source === 'name_fallback'
        ? 'name_fallback'
        : 'legacy_mapping';
  const confidence = confidenceFor(resolutionSource, categoryTrace);
  const trace: PlacementTrace = {
    classifierVersion: PLACEMENT_CLASSIFIER_VERSION,
    input: categoryTrace.input,
    categoryTrace,
    legacyCategoryId,
    resolutionSource,
    productFamilyId: chosen.family,
    productFormId: chosen.form,
    placementZoneId,
    confidence,
    evidence: chosen.evidence,
  };

  return {
    productFamilyId: chosen.family,
    productFormId: chosen.form,
    placementZoneId,
    classifierVersion: PLACEMENT_CLASSIFIER_VERSION,
    confidence,
    trace,
  };
}

/** Liefert immer eine gültige V2-Zone und die dazugehörige Familie/Form. */
export function classifyPlacement(input: PlacementClassificationInput): PlacementClassification {
  return classifyPlacementInternal(input);
}

/** Expliziter Alias für Aufrufer, die den Trace als primäres Ergebnis benötigen. */
export function explainPlacement(input: PlacementClassificationInput): PlacementTrace {
  return classifyPlacementInternal(input).trace;
}

/** V2-Adapter für bestehende Aufrufer, die bisher nur eine Zone benötigen. */
export function classifyPlacementZone(input: CategoryClassifierInput): PlacementZoneId {
  return classifyPlacement(input).placementZoneId;
}

/** Re-export der alten, zone-basierten Pipeline für Debugger und Migrationen. */
export { classifyCategory, explainCategory };
