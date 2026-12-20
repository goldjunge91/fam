import type { TFunction } from 'i18next';
import { type BrochureMarketGroupId, KAUFDA_SECTORS } from './kaufda-sectors';
import type { LocalBrochure, LocalBrochureStore } from './types';

export type BrochureMarketGroup = {
  id: BrochureMarketGroupId;
  stores: LocalBrochureStore[];
};

export function getBrochureMarketGroupLabel(t: TFunction, id: BrochureMarketGroupId): string {
  return t(`brochures.groups.${id}`);
}

const HOME_IMPROVEMENT_TERMS = [
  'bauhaus',
  'obi',
  'hornbach',
  'toom',
  'hagebau',
  'hagebaumarkt',
  'hellweg',
  'baumarkt',
  'bauking',
  'dehner',
];

const DRUGSTORE_TERMS = [
  'budni',
  'dm',
  'drogerie',
  'drogeriemarkt',
  'rossmann',
  'mueller',
  'douglas',
  'notino',
];

const GROCERY_TERMS = [
  'edeka',
  'kaufland',
  'rewe',
  'tegut',
  'marktkauf',
  'famila',
  'combi',
  'hit',
  'globus',
  'nahkauf',
  'alnatura',
  'biocompany',
];

function normalizedTokens(store: Pick<LocalBrochureStore, 'id' | 'name'>) {
  return `${store.id} ${store.name}`
    .toLocaleLowerCase('de-DE')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function hasAnyToken(tokens: readonly string[], terms: readonly string[]) {
  return terms.some((term) => tokens.includes(term));
}

function fallbackGroup(store: Pick<LocalBrochureStore, 'id' | 'name'>): BrochureMarketGroupId {
  const tokens = normalizedTokens(store);

  if (hasAnyToken(tokens, HOME_IMPROVEMENT_TERMS)) return 'homeImprovement';
  if (hasAnyToken(tokens, DRUGSTORE_TERMS)) return 'drugstore';
  if (hasAnyToken(tokens, ['aldi', 'lidl', 'netto', 'penny', 'norma'])) return 'discount';
  if (hasAnyToken(tokens, GROCERY_TERMS)) return 'supermarket';
  return 'other';
}

export function groupBrochureStores(
  stores: readonly LocalBrochureStore[],
  brochures: readonly Pick<LocalBrochure, 'storeId' | 'sectorIds'>[],
) {
  const sectorsByStore = new Map<string, Set<string>>();
  for (const { storeId, sectorIds } of brochures) {
    const sectors = sectorsByStore.get(storeId) ?? new Set<string>();
    for (const sector of sectorIds) sectors.add(sector);
    sectorsByStore.set(storeId, sectors);
  }

  const overview: BrochureMarketGroup[] = [];
  const filter: BrochureMarketGroup[] = [];
  const memberships = stores.map((store) => {
    const sectors = sectorsByStore.get(store.id);
    const ids = KAUFDA_SECTORS.filter((group) => sectors?.has(group.sectorId)).map(
      (group) => group.id,
    );
    // Older catalogs have no sector data. For overlaps, prefer the familiar store type.
    const preferred = fallbackGroup(store);
    const primary = ids.includes(preferred) ? preferred : (ids[0] ?? preferred);
    return { store, primary, ids: ids.length ? ids : [primary] };
  });
  for (const { id } of KAUFDA_SECTORS) {
    const members = memberships.filter((item) => item.ids.includes(id));
    if (!members.length) continue;
    filter.push({ id, stores: members.map((item) => item.store) });
    const mainStores = members.filter((item) => item.primary === id).map((item) => item.store);
    if (mainStores.length) overview.push({ id, stores: mainStores });
  }
  return { overview, filter };
}
