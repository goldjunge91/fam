import { EXPIRY_BAR_TONE } from '@/features/inventory/expiry';
import type { LocalInventoryItem } from '@/features/inventory/use-inventory-items';

import { selectCookableItems } from './cookable-items';

// Fester Bezugstag, damit die Tests unabhaengig vom Ausfuehrungszeitpunkt sind.
const HEUTE = new Date(2026, 7, 10, 14, 30); // 10. August 2026, 14:30

// Lokale Mittagszeit, damit das Kalenderdatum in jeder Zeitzone stabil bleibt.
const am = (jahr: number, monat: number, tag: number) =>
  `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}T12:00:00`;

function artikel(id: string, overrides: Partial<LocalInventoryItem> = {}): LocalInventoryItem {
  return {
    id,
    household_id: 'household-1',
    location_id: null,
    product_id: null,
    name: `Artikel ${id}`,
    quantity: 1,
    unit: 'Stück',
    package_size: null,
    package_size_unit: null,
    expiry_date: null,
    added_by: null,
    created_at: '2026-01-01T00:00:00.000Z',
    location_kind: 'fridge',
    location_name: 'Kühlschrank',
    ...overrides,
  };
}

describe('selectCookableItems', () => {
  it('sortiert abgelaufene zuerst, dann aufsteigend nach MHD, ohne MHD ans Ende', () => {
    const liste = [
      artikel('ohne-mhd'),
      artikel('ok', { expiry_date: am(2026, 8, 30) }),
      artikel('bald', { expiry_date: am(2026, 8, 15) }),
      artikel('heute', { expiry_date: am(2026, 8, 10) }),
      artikel('gestern-abgelaufen', { expiry_date: am(2026, 8, 9) }),
      artikel('lange-abgelaufen', { expiry_date: am(2026, 8, 1) }),
    ];

    const sortiert = selectCookableItems(liste, HEUTE).map((eintrag) => eintrag.id);

    expect(sortiert).toEqual([
      'lange-abgelaufen',
      'gestern-abgelaufen',
      'heute',
      'bald',
      'ok',
      'ohne-mhd',
    ]);
  });

  it('behaelt abgelaufene Artikel waehlbar in der Liste', () => {
    const liste = [artikel('abgelaufen', { expiry_date: am(2026, 8, 1) })];

    expect(selectCookableItems(liste, HEUTE).map((eintrag) => eintrag.id)).toEqual(['abgelaufen']);
  });

  it('filtert Artikel ohne verwertbaren Namen, Menge oder Einheit', () => {
    const liste = [
      artikel('leerer-name', { name: '  ' }),
      artikel('keine-menge', { quantity: 0 }),
      artikel('negative-menge', { quantity: -2 }),
      artikel('keine-einheit', { unit: '' }),
      artikel('gueltig'),
    ];

    expect(selectCookableItems(liste, HEUTE).map((eintrag) => eintrag.id)).toEqual(['gueltig']);
  });
});

describe('EXPIRY_BAR_TONE', () => {
  it('spiegelt die MHD-Ampel des Vorrats-Screens', () => {
    expect(EXPIRY_BAR_TONE).toEqual({
      expired: 'danger',
      critical: 'danger',
      soon: 'warning',
      ok: 'success',
      none: 'transparent',
    });
  });
});
