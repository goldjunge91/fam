import { classifyPlacement, explainPlacement } from './placement-classifier';
import { fixtureInput, PLACEMENT_CLASSIFIER_FIXTURES } from './placement-classifier-fixtures';
import {
  normalizePlacementOrder,
  normalizePlacementZoneId,
  normalizePlacementZoneIdNullable,
  PLACEMENT_CLASSIFIER_VERSION,
  PLACEMENT_TAXONOMY_VERSION,
  PLACEMENT_ZONE_DEFINITIONS,
} from './placement-taxonomy';

describe('placement-taxonomy-v2', () => {
  it('enthält exakt die 27 verbindlichen Zonen in Rangfolge', () => {
    expect(PLACEMENT_TAXONOMY_VERSION).toBe('placement-taxonomy-v2');
    expect(PLACEMENT_ZONE_DEFINITIONS).toHaveLength(27);
    expect(PLACEMENT_ZONE_DEFINITIONS.map((zone) => zone.rank)).toEqual(
      Array.from({ length: 27 }, (_, index) => (index + 1) * 10),
    );
    expect(PLACEMENT_ZONE_DEFINITIONS.at(-1)?.id).toBe('other');
  });

  it.each([
    ['Apples', 'fresh_produce'],
    ['1 kg Red Apple', 'fresh_produce'],
    ['Organic apples', 'fresh_produce'],
    ['Bread', 'bakery'],
    ['Whole-wheat bread', 'bakery'],
    ['Milk', 'chilled_dairy_eggs'],
    ['Fresh milk 1 L', 'chilled_dairy_eggs'],
    ['Oat milk', 'ambient_milk_drinks'],
    ['Apple juice', 'cold_drinks'],
    ['Milk chocolate', 'sweets'],
  ])('classifies the English product name %s', (name, zone) => {
    const result = classifyPlacement({ name });
    expect(result.placementZoneId).toBe(zone);
    expect(result.trace.resolutionSource).toBe('name_fallback');
    expect(result.trace.categoryTrace.winner.categoryId).toBe(zone);
  });

  it('respects product tags and avoids English substring matches', () => {
    expect(classifyPlacement({ name: 'Organic oat milk' }).productFamilyId).toBe('plant_drink');
    expect(classifyPlacement({ name: 'UHT milk' }).productFormId).toBe('ambient');
    expect(classifyPlacement({ name: 'Juicer' }).placementZoneId).toBe('other');
    expect(
      classifyPlacement({ name: 'Milk', categoryTags: ['en:oat-milks'] }).placementZoneId,
    ).toBe('ambient_milk_drinks');
    expect(classifyPlacement({ name: 'Breadboard' }).placementZoneId).toBe('other');
  });

  it.each([
    ['produce', 'fresh_produce'],
    ['convenience', 'deli'],
    ['hot_beverages', 'hot_drinks'],
    ['pantry_staples', 'rice_world_foods'],
    ['cooking_baking', 'oils_spices'],
    ['checkout', 'other'],
    ['dairy', 'chilled_dairy_eggs'],
  ] as const)('normalisiert Legacy-ID %s nach %s', (legacyId, zoneId) => {
    expect(normalizePlacementZoneId(legacyId)).toBe(zoneId);
  });

  it('ignoriert unbekannte und doppelte IDs in einer Markt-Reihenfolge', () => {
    const normalized = normalizePlacementOrder(['future_zone', 'produce', 'fresh_produce']);

    expect(normalized[0]).toBe('fresh_produce');
    expect(normalized).toHaveLength(27);
    expect(normalizePlacementZoneIdNullable('future_zone')).toBeNull();
  });
});

describe('classifyPlacement', () => {
  it.each(PLACEMENT_CLASSIFIER_FIXTURES)(
    'klassifiziert $name in die erwartete V2-Domäne',
    (fixture) => {
      expect(classifyPlacement(fixtureInput(fixture))).toMatchObject({
        ...fixture.expected,
        classifierVersion: PLACEMENT_CLASSIFIER_VERSION,
      });
      const result = classifyPlacement(fixtureInput(fixture));
      expect(result.confidence).toBeGreaterThanOrEqual(0);
      expect(result.confidence).toBeLessThanOrEqual(1);
    },
  );

  it('priorisiert spezifische OFF-Familien und liefert trotzdem die V2-Zone', () => {
    expect(
      classifyPlacement({
        name: 'Haferdrink',
        categoryTags: ['en:beverages', 'en:plant-based-foods'],
      }),
    ).toMatchObject({
      productFamilyId: 'plant_drink',
      productFormId: 'ambient',
      placementZoneId: 'ambient_milk_drinks',
    });
  });

  it('priorisiert Vitamingetränke vor den enthaltenen Frucht- und Gemüsewörtern', () => {
    const result = classifyPlacement({
      name: 'Salvus ACE Orangen-Karotten-Zitronen-Vitamingetränk',
    });

    expect(result).toMatchObject({
      productFamilyId: 'water_soft_drinks',
      productFormId: 'ambient',
      placementZoneId: 'cold_drinks',
    });
    expect(result.trace.categoryTrace.winner.categoryId).toBe('cold_drinks');

    for (const name of ['Orange', 'Karotte', 'Zitrone']) {
      expect(classifyPlacement({ name }).placementZoneId).toBe('fresh_produce');
    }
  });

  it('verwendet bei unbekanntem Signal die gültige Sonstiges-Zone', () => {
    const result = classifyPlacement({ name: 'Restposten XY' });
    expect(result.placementZoneId).toBe('other');
    expect(result.trace.evidence).toEqual({ kind: 'default', value: 'other' });
  });

  it('behandelt kurze Signale nur als vollständige Wörter', () => {
    expect(classifyPlacement({ name: 'Eis' }).placementZoneId).toBe('frozen');
    expect(classifyPlacement({ name: 'Ei' }).placementZoneId).toBe('chilled_dairy_eggs');
  });

  it('hält den vollständigen Legacy-Trace im V2-Trace fest', () => {
    const trace = explainPlacement({
      name: '2 Schnitzel vom Schwein',
      categoryTags: ['en:porks'],
      source: 'barcode',
    });
    expect(trace.classifierVersion).toBe(PLACEMENT_CLASSIFIER_VERSION);
    expect(trace.categoryTrace.winner.categoryId).toBe('meat_poultry');
    expect(trace.productFamilyId).toBe('meat');
    expect(trace.productFormId).toBe('chilled');
    expect(trace.placementZoneId).toBe('meat_poultry');
    expect(trace.resolutionSource).toBe('off_taxonomy');
  });
});
